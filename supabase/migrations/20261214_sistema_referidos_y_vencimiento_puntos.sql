-- Sistema de referidos, tope de puntos y vencimiento de puntos a los seis meses.
-- Los códigos y las recompensas se gestionan en PostgreSQL para evitar duplicados
-- y mantener atómicos el cupo mensual y el crédito de puntos.

CREATE EXTENSION IF NOT EXISTS pg_cron;

ALTER TABLE public.perfiles
    ADD COLUMN IF NOT EXISTS codigo_referido text;

CREATE UNIQUE INDEX IF NOT EXISTS perfiles_codigo_referido_unique
    ON public.perfiles (codigo_referido)
    WHERE codigo_referido IS NOT NULL;

-- Cada lote representa puntos otorgados y conserva su propio vencimiento.
CREATE TABLE IF NOT EXISTS public.puntos_lotes (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id uuid NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
    puntos_restantes integer NOT NULL CHECK (puntos_restantes >= 0),
    origen text NOT NULL,
    creado_en timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    vence_en timestamptz NOT NULL,
    clave_idempotencia text NOT NULL UNIQUE
);

CREATE INDEX IF NOT EXISTS puntos_lotes_usuario_vencimiento_idx
    ON public.puntos_lotes (usuario_id, vence_en, id)
    WHERE puntos_restantes > 0;

-- El mes de cupo se fija al vincular, usando el calendario de Argentina.
CREATE TABLE IF NOT EXISTS public.referidos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    referidor_id uuid NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
    referido_id uuid NOT NULL UNIQUE REFERENCES public.perfiles(id) ON DELETE CASCADE,
    codigo_usado text NOT NULL,
    mes_cupo date NOT NULL,
    estado text NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'activo', 'recompensado', 'cancelado')),
    pedido_primera_compra_id bigint UNIQUE,
    puntos_referido_otorgados integer NOT NULL DEFAULT 0
        CHECK (puntos_referido_otorgados BETWEEN 0 AND 500),
    puntos_referidor_otorgados integer NOT NULL DEFAULT 0
        CHECK (puntos_referidor_otorgados BETWEEN 0 AND 500),
    creado_en timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    recompensado_en timestamptz,
    CONSTRAINT referidos_no_autorreferido CHECK (referidor_id <> referido_id)
);

CREATE INDEX IF NOT EXISTS referidos_referidor_mes_idx
    ON public.referidos (referidor_id, mes_cupo);

-- El trigger de entrega crea aquí un evento. La Edge Function procesa la cola.
CREATE TABLE IF NOT EXISTS public.referidos_push_outbox (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    referido_registro_id bigint NOT NULL UNIQUE
        REFERENCES public.referidos(id) ON DELETE CASCADE,
    destinatario_id uuid NOT NULL
        REFERENCES public.perfiles(id) ON DELETE CASCADE,
    tipo text NOT NULL DEFAULT 'primera_compra_referido',
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    estado text NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN ('pendiente', 'procesando', 'enviado', 'fallido', 'expirado')),
    intentos integer NOT NULL DEFAULT 0 CHECK (intentos >= 0),
    proximo_intento_en timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    expira_en timestamptz NOT NULL DEFAULT
        (pg_catalog.clock_timestamp() + interval '30 days'),
    creado_en timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    enviado_en timestamptz,
    ultimo_error text
);

ALTER TABLE public.referidos_push_outbox
    ADD COLUMN IF NOT EXISTS tipo text NOT NULL
        DEFAULT 'primera_compra_referido';
ALTER TABLE public.referidos_push_outbox
    ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS referidos_push_outbox_pendientes_idx
    ON public.referidos_push_outbox (proximo_intento_en, id)
    WHERE estado IN ('pendiente', 'procesando');

ALTER TABLE public.referidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puntos_lotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referidos_push_outbox ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.puntos_lotes
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.referidos_push_outbox
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.referidos
    FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.referidos TO authenticated;

DROP POLICY IF EXISTS "Usuarios ven sus referidos"
    ON public.referidos;
CREATE POLICY "Usuarios ven sus referidos"
    ON public.referidos
    FOR SELECT
    TO authenticated
    USING (
        referidor_id = (SELECT auth.uid())
        OR referido_id = (SELECT auth.uid())
    );

-- Un código aleatorio con índice único evita colisiones; el bloqueo asesor
-- serializa la comprobación incluso si se crean perfiles al mismo tiempo.
CREATE OR REPLACE FUNCTION public.nuevo_codigo_referido()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_codigo text;
BEGIN
    LOOP
        v_codigo := 'KB' || pg_catalog.upper(
            pg_catalog.substr(
                pg_catalog.replace(pg_catalog.gen_random_uuid()::text, '-', ''),
                1,
                16
            )
        );

        PERFORM pg_catalog.pg_advisory_xact_lock(
            pg_catalog.hashtextextended(v_codigo, 0)
        );

        IF NOT EXISTS (
            SELECT 1
            FROM public.perfiles AS p
            WHERE p.codigo_referido = v_codigo
        ) THEN
            RETURN v_codigo;
        END IF;
    END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION public.nuevo_codigo_referido()
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.generar_codigo_referido_perfil()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    NEW.codigo_referido := public.nuevo_codigo_referido();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.proteger_codigo_referido_perfil()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
    IF OLD.codigo_referido IS NOT NULL
       AND NEW.codigo_referido IS DISTINCT FROM OLD.codigo_referido THEN
        RAISE EXCEPTION 'El código de referido no se puede cambiar';
    END IF;

    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_perfiles_generar_codigo_referido
    ON public.perfiles;
CREATE TRIGGER trg_perfiles_generar_codigo_referido
    BEFORE INSERT ON public.perfiles
    FOR EACH ROW
    EXECUTE FUNCTION public.generar_codigo_referido_perfil();

DROP TRIGGER IF EXISTS trg_perfiles_proteger_codigo_referido
    ON public.perfiles;
CREATE TRIGGER trg_perfiles_proteger_codigo_referido
    BEFORE UPDATE OF codigo_referido ON public.perfiles
    FOR EACH ROW
    EXECUTE FUNCTION public.proteger_codigo_referido_perfil();

-- Completa los códigos de perfiles existentes. El helper es seguro al repetirse.
DO $backfill_codigos$
DECLARE
    v_usuario_id uuid;
BEGIN
    FOR v_usuario_id IN
        SELECT p.id
        FROM public.perfiles AS p
        WHERE p.codigo_referido IS NULL
        ORDER BY p.id
    LOOP
        UPDATE public.perfiles
           SET codigo_referido = public.nuevo_codigo_referido()
         WHERE id = v_usuario_id
           AND codigo_referido IS NULL;
    END LOOP;
END;
$backfill_codigos$;

ALTER TABLE public.perfiles
    ALTER COLUMN codigo_referido SET NOT NULL;

-- El límite se aplica a nuevas altas y a cualquier modificación del saldo.
CREATE OR REPLACE FUNCTION public.limitar_saldo_puntos_perfil()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
    IF NEW.puntos_acumulados IS NOT NULL THEN
        NEW.puntos_acumulados := LEAST(NEW.puntos_acumulados, 10000);
    END IF;

    IF NEW.puntos_disponibles IS NOT NULL THEN
        NEW.puntos_disponibles := LEAST(NEW.puntos_disponibles, 10000);
    END IF;

    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_perfiles_limitar_saldo_puntos
    ON public.perfiles;
CREATE TRIGGER trg_perfiles_limitar_saldo_puntos
    BEFORE INSERT OR UPDATE OF puntos_acumulados, puntos_disponibles
    ON public.perfiles
    FOR EACH ROW
    EXECUTE FUNCTION public.limitar_saldo_puntos_perfil();

-- Los saldos que ya existían al desplegar la migración vencen seis meses después.
INSERT INTO public.puntos_lotes (
    usuario_id,
    puntos_restantes,
    origen,
    vence_en,
    clave_idempotencia
)
SELECT
    p.id,
    LEAST(GREATEST(p.puntos_acumulados, 0), 10000),
    'saldo_inicial_migracion',
    pg_catalog.clock_timestamp() + interval '6 months',
    'saldo-inicial:' || p.id::text
FROM public.perfiles AS p
WHERE COALESCE(p.puntos_acumulados, 0) > 0
  AND NOT EXISTS (
      SELECT 1
      FROM public.puntos_lotes AS l
      WHERE l.usuario_id = p.id
  )
ON CONFLICT (clave_idempotencia) DO NOTHING;

UPDATE public.perfiles
   SET puntos_acumulados = LEAST(puntos_acumulados, 10000),
       puntos_disponibles = LEAST(puntos_disponibles, 10000)
 WHERE puntos_acumulados > 10000
    OR puntos_disponibles > 10000;

-- La inserción y las variaciones de saldo se convierten en lotes FIFO con seis
-- meses de vigencia. Los débitos consumen primero los puntos que vencen antes.
CREATE OR REPLACE FUNCTION public.sincronizar_lotes_puntos_perfil()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_delta integer;
    v_pendiente integer;
    v_consumir integer;
    v_lote record;
    v_origen text;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_delta := COALESCE(NEW.puntos_acumulados, 0);
        v_origen := CASE
            WHEN v_delta = 500 THEN 'bienvenida'
            ELSE 'saldo_inicial'
        END;

        IF v_delta > 0 THEN
            INSERT INTO public.puntos_lotes (
                usuario_id,
                puntos_restantes,
                origen,
                vence_en,
                clave_idempotencia
            )
            VALUES (
                NEW.id,
                v_delta,
                v_origen,
                pg_catalog.clock_timestamp() + interval '6 months',
                'perfil-inicial:' || NEW.id::text
            )
            ON CONFLICT (clave_idempotencia) DO NOTHING;
        END IF;

        RETURN NEW;
    END IF;

    v_delta := COALESCE(NEW.puntos_acumulados, 0)
             - COALESCE(OLD.puntos_acumulados, 0);

    IF v_delta > 0 THEN
        v_origen := COALESCE(
            NULLIF(pg_catalog.current_setting('app.puntos_origen', true), ''),
            'credito'
        );

        INSERT INTO public.puntos_lotes (
            usuario_id,
            puntos_restantes,
            origen,
            vence_en,
            clave_idempotencia
        )
        VALUES (
            NEW.id,
            v_delta,
            v_origen,
            pg_catalog.clock_timestamp() + interval '6 months',
            'credito:' || pg_catalog.gen_random_uuid()::text
        );
    ELSIF v_delta < 0 THEN
        v_pendiente := -v_delta;

        FOR v_lote IN
            SELECT l.id, l.puntos_restantes
            FROM public.puntos_lotes AS l
            WHERE l.usuario_id = NEW.id
              AND l.puntos_restantes > 0
            ORDER BY l.vence_en, l.creado_en, l.id
            FOR UPDATE
        LOOP
            EXIT WHEN v_pendiente = 0;

            v_consumir := LEAST(
                v_pendiente,
                v_lote.puntos_restantes
            );

            UPDATE public.puntos_lotes
               SET puntos_restantes = puntos_restantes - v_consumir
             WHERE id = v_lote.id;

            v_pendiente := v_pendiente - v_consumir;
        END LOOP;

        IF v_pendiente > 0 THEN
            RAISE EXCEPTION
                'El saldo de puntos no coincide con los lotes disponibles para el usuario %',
                NEW.id;
        END IF;
    END IF;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.sincronizar_lotes_puntos_perfil()
    FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_perfiles_lotes_puntos_insert
    ON public.perfiles;
CREATE TRIGGER trg_perfiles_lotes_puntos_insert
    AFTER INSERT ON public.perfiles
    FOR EACH ROW
    EXECUTE FUNCTION public.sincronizar_lotes_puntos_perfil();

DROP TRIGGER IF EXISTS trg_perfiles_lotes_puntos_update
    ON public.perfiles;
CREATE TRIGGER trg_perfiles_lotes_puntos_update
    AFTER UPDATE OF puntos_acumulados ON public.perfiles
    FOR EACH ROW
    WHEN (OLD.puntos_acumulados IS DISTINCT FROM NEW.puntos_acumulados)
    EXECUTE FUNCTION public.sincronizar_lotes_puntos_perfil();

-- Vincula un usuario autenticado a un código, reservando atómicamente un cupo.
CREATE OR REPLACE FUNCTION public.vincular_referido_usuario(
    p_referido_id uuid,
    p_codigo text
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_referidor_id uuid;
    v_referido public.perfiles%ROWTYPE;
    v_mes_cupo date;
    v_cantidad_mes integer;
    v_referido_id bigint;
BEGIN
    IF p_referido_id IS NULL OR NULLIF(pg_catalog.btrim(p_codigo), '') IS NULL THEN
        RAISE EXCEPTION 'El código de referido es obligatorio';
    END IF;

    SELECT p.*
      INTO v_referido
      FROM public.perfiles AS p
     WHERE p.id = p_referido_id
     FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró el perfil del referido';
    END IF;

    SELECT p.id
      INTO v_referidor_id
      FROM public.perfiles AS p
     WHERE p.codigo_referido = pg_catalog.upper(pg_catalog.btrim(p_codigo));

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El código de referido no existe';
    END IF;

    IF v_referidor_id = p_referido_id THEN
        RAISE EXCEPTION 'No se permite usar el propio código de referido';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.referidos AS r
        WHERE r.referido_id = p_referido_id
    ) THEN
        RAISE EXCEPTION 'Este perfil ya tiene un referidor vinculado';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.pedidos AS p
        WHERE p.id_de_usuario = p_referido_id
    ) THEN
        RAISE EXCEPTION 'No se puede vincular un código después de crear un pedido';
    END IF;

    -- Serializa las reservas de cupo de un mismo referidor.
    PERFORM 1
    FROM public.perfiles AS p
    WHERE p.id = v_referidor_id
    FOR UPDATE;

    v_mes_cupo := pg_catalog.date_trunc(
        'month',
        pg_catalog.clock_timestamp() AT TIME ZONE 'America/Argentina/Buenos_Aires'
    )::date;

    SELECT pg_catalog.count(*)::integer
      INTO v_cantidad_mes
      FROM public.referidos AS r
     WHERE r.referidor_id = v_referidor_id
       AND r.mes_cupo = v_mes_cupo;

    IF v_cantidad_mes >= 10 THEN
        RAISE EXCEPTION 'El referidor alcanzó el límite de 10 referidos del mes';
    END IF;

    INSERT INTO public.referidos (
        referidor_id,
        referido_id,
        codigo_usado,
        mes_cupo
    )
    VALUES (
        v_referidor_id,
        p_referido_id,
        pg_catalog.upper(pg_catalog.btrim(p_codigo)),
        v_mes_cupo
    )
    RETURNING id INTO v_referido_id;

    RETURN v_referido_id;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Este perfil ya tiene un referidor vinculado';
END;
$function$;

REVOKE ALL ON FUNCTION public.vincular_referido_usuario(uuid, text)
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.vincular_referido(p_codigo text)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_usuario_id uuid := auth.uid();
BEGIN
    IF v_usuario_id IS NULL THEN
        RAISE EXCEPTION 'Se requiere una sesión para vincular un código de referido';
    END IF;

    RETURN public.vincular_referido_usuario(v_usuario_id, p_codigo);
END;
$function$;

REVOKE ALL ON FUNCTION public.vincular_referido(text)
    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vincular_referido(text)
    TO authenticated;

-- Los registros de Registro pueden guardar el código en metadata de Auth. Este
-- trigger lo vincula al crear el perfil, incluso si hay confirmación de correo.
CREATE OR REPLACE FUNCTION public.vincular_codigo_referido_al_crear_perfil()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_codigo text;
BEGIN
    SELECT NULLIF(
        pg_catalog.btrim(u.raw_user_meta_data ->> 'codigo_referido'),
        ''
    )
      INTO v_codigo
      FROM auth.users AS u
     WHERE u.id = NEW.id;

    IF v_codigo IS NOT NULL THEN
        PERFORM public.vincular_referido_usuario(NEW.id, v_codigo);
    END IF;

    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_perfiles_vincular_codigo_referido
    ON public.perfiles;
CREATE TRIGGER trg_perfiles_vincular_codigo_referido
    AFTER INSERT ON public.perfiles
    FOR EACH ROW
    EXECUTE FUNCTION public.vincular_codigo_referido_al_crear_perfil();

-- Solo el primer pedido entregado del referido recompensa a ambas cuentas.
CREATE OR REPLACE FUNCTION public.otorgar_puntos_referido(
    p_usuario_id uuid,
    p_es_referidor boolean
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_antes integer;
    v_otorgados integer;
    v_origen_anterior text;
BEGIN
    SELECT COALESCE(p.puntos_acumulados, 0)
      INTO v_antes
      FROM public.perfiles AS p
     WHERE p.id = p_usuario_id
     FOR UPDATE;

    IF NOT FOUND THEN
        RETURN 0;
    END IF;

    v_origen_anterior := pg_catalog.current_setting('app.puntos_origen', true);
    PERFORM pg_catalog.set_config('app.puntos_origen', 'referido', true);

    v_otorgados := LEAST(500, GREATEST(10000 - v_antes, 0));

    UPDATE public.perfiles AS p
       SET puntos_acumulados = v_antes + v_otorgados,
           puntos_disponibles = LEAST(
               COALESCE(NULLIF(p.puntos_disponibles, 0), v_antes)
                   + v_otorgados,
               10000
           )
     WHERE p.id = p_usuario_id
     RETURNING p.puntos_acumulados - v_antes INTO v_otorgados;

    PERFORM pg_catalog.set_config(
        'app.puntos_origen',
        COALESCE(v_origen_anterior, ''),
        true
    );

    IF v_otorgados > 0 THEN
        INSERT INTO public.historial_puntos (
            usuario_id,
            tipo,
            puntos,
            descripcion
        )
        VALUES (
            p_usuario_id,
            'referido',
            v_otorgados,
            CASE
                WHEN p_es_referidor THEN 'Recompensa por invitar a un cliente'
                ELSE 'Puntos por primera compra entregada con referido'
            END
        );
    END IF;

    RETURN v_otorgados;
END;
$function$;

REVOKE ALL ON FUNCTION public.otorgar_puntos_referido(uuid, boolean)
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.procesar_primera_compra_referido()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_referido public.referidos%ROWTYPE;
    v_puntos_referido integer;
    v_puntos_referidor integer;
BEGIN
    IF NEW.estado IS DISTINCT FROM 'entregado'
       OR OLD.estado IS NOT DISTINCT FROM 'entregado'
       OR NEW.id_de_usuario IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT r.*
      INTO v_referido
      FROM public.referidos AS r
     WHERE r.referido_id = NEW.id_de_usuario
       AND r.estado = 'pendiente'
       AND r.pedido_primera_compra_id IS NULL
     FOR UPDATE;

    IF NOT FOUND THEN
        RETURN NEW;
    END IF;

    UPDATE public.referidos
       SET estado = 'activo',
           pedido_primera_compra_id = NEW.id
     WHERE id = v_referido.id;

    v_puntos_referido := public.otorgar_puntos_referido(
        v_referido.referido_id,
        false
    );

    v_puntos_referidor := public.otorgar_puntos_referido(
        v_referido.referidor_id,
        true
    );

    UPDATE public.referidos
       SET estado = 'recompensado',
           puntos_referido_otorgados = v_puntos_referido,
           puntos_referidor_otorgados = v_puntos_referidor,
           recompensado_en = pg_catalog.clock_timestamp()
     WHERE id = v_referido.id;

    INSERT INTO public.referidos_push_outbox (
        referido_registro_id,
        destinatario_id,
        tipo,
        payload
    )
    VALUES (
        v_referido.id,
        v_referido.referidor_id,
        'primera_compra_referido',
        pg_catalog.jsonb_build_object(
            'referido_id', v_referido.referido_id,
            'pedido_id', NEW.id,
            'puntos_referido', v_puntos_referido,
            'puntos_referidor', v_puntos_referidor
        )
    )
    ON CONFLICT (referido_id) DO NOTHING;

    RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.procesar_primera_compra_referido()
    FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_pedidos_recompensar_referido
    ON public.pedidos;
CREATE TRIGGER trg_pedidos_recompensar_referido
    AFTER UPDATE OF estado ON public.pedidos
    FOR EACH ROW
    WHEN (
        NEW.estado = 'entregado'
        AND OLD.estado IS DISTINCT FROM 'entregado'
    )
    EXECUTE FUNCTION public.procesar_primera_compra_referido();

-- Expira los lotes vencidos y registra el débito en el historial existente.
CREATE OR REPLACE FUNCTION public.expirar_puntos_vencidos()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_usuario record;
    v_saldo integer;
    v_vencidos integer;
    v_debito integer;
    v_perfiles_procesados integer := 0;
BEGIN
    FOR v_usuario IN
        SELECT DISTINCT l.usuario_id
        FROM public.puntos_lotes AS l
        WHERE l.puntos_restantes > 0
          AND l.vence_en <= pg_catalog.clock_timestamp()
        ORDER BY l.usuario_id
    LOOP
        SELECT COALESCE(p.puntos_acumulados, 0)
          INTO v_saldo
          FROM public.perfiles AS p
         WHERE p.id = v_usuario.usuario_id
         FOR UPDATE;

        IF NOT FOUND THEN
            CONTINUE;
        END IF;

        SELECT COALESCE(pg_catalog.sum(l.puntos_restantes), 0)::integer
          INTO v_vencidos
          FROM public.puntos_lotes AS l
         WHERE l.usuario_id = v_usuario.usuario_id
           AND l.puntos_restantes > 0
           AND l.vence_en <= pg_catalog.clock_timestamp();

        v_debito := LEAST(v_saldo, v_vencidos);

        IF v_debito > 0 THEN
            UPDATE public.perfiles
               SET puntos_acumulados = puntos_acumulados - v_debito
             WHERE id = v_usuario.usuario_id;

            INSERT INTO public.historial_puntos (
                usuario_id,
                tipo,
                puntos,
                descripcion
            )
            VALUES (
                v_usuario.usuario_id,
                'expiracion_puntos',
                -v_debito,
                'Vencimiento de puntos a los seis meses'
            );

            v_perfiles_procesados := v_perfiles_procesados + 1;
        END IF;

        UPDATE public.puntos_lotes
           SET puntos_restantes = 0
         WHERE usuario_id = v_usuario.usuario_id
           AND puntos_restantes > 0
           AND vence_en <= pg_catalog.clock_timestamp();
    END LOOP;

    RETURN v_perfiles_procesados;
END;
$function$;

REVOKE ALL ON FUNCTION public.expirar_puntos_vencidos()
    FROM PUBLIC, anon, authenticated;

-- Ejecuta la expiración cada hora. Reemplazar el job por nombre hace idempotente
-- la instalación y las reejecuciones de esta migración.
DO $programar_expiracion$
DECLARE
    v_job_id bigint;
BEGIN
    SELECT j.jobid
      INTO v_job_id
      FROM cron.job AS j
     WHERE j.jobname = 'krusty-expirar-puntos';

    IF v_job_id IS NOT NULL THEN
        PERFORM cron.unschedule(v_job_id);
    END IF;

    PERFORM cron.schedule(
        'krusty-expirar-puntos',
        '0 * * * *',
        'SELECT public.expirar_puntos_vencidos();'
    );
END;
$programar_expiracion$;

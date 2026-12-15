-- ETAPA 1: recuperacion de carritos abandonados
-- Propuesta sin cron ni Edge Function. Define snapshot, cola compartida,
-- sincronizacion minima y controles de frecuencia iniciales.

CREATE TABLE IF NOT EXISTS public.carritos_abandonados (
    usuario_id uuid PRIMARY KEY
        REFERENCES public.perfiles(id) ON DELETE CASCADE,
    carrito_id uuid NOT NULL DEFAULT pg_catalog.gen_random_uuid(),
    revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0),
    items jsonb NOT NULL DEFAULT '[]'::jsonb,
    actualizado_en timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    expira_en timestamptz NOT NULL DEFAULT
        (pg_catalog.clock_timestamp() + interval '7 days')
);

CREATE INDEX IF NOT EXISTS carritos_abandonados_expira_idx
    ON public.carritos_abandonados (expira_en)
    WHERE revision > 0;

CREATE TABLE IF NOT EXISTS public.marketing_push_outbox (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id uuid NOT NULL
        REFERENCES public.perfiles(id) ON DELETE CASCADE,
    campania_id text NOT NULL,
    carrito_id uuid,
    revision_carrito bigint,
    clave_idempotencia text NOT NULL UNIQUE,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    estado text NOT NULL DEFAULT 'pendiente'
        CHECK (estado IN (
            'pendiente',
            'procesando',
            'enviado',
            'fallido',
            'expirado',
            'cancelado'
        )),
    intentos integer NOT NULL DEFAULT 0 CHECK (intentos >= 0),
    proximo_intento_en timestamptz NOT NULL
        DEFAULT pg_catalog.clock_timestamp(),
    reclamo_hasta timestamptz NOT NULL DEFAULT
        (pg_catalog.clock_timestamp() + interval '1 day'),
    creado_en timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
    enviado_en timestamptz,
    ultimo_error text,
    convertido_pedido_id bigint
        REFERENCES public.pedidos(id) ON DELETE SET NULL,
    convertido_en timestamptz
);

CREATE INDEX IF NOT EXISTS marketing_push_outbox_pendientes_idx
    ON public.marketing_push_outbox (proximo_intento_en, id)
    WHERE estado IN ('pendiente', 'procesando');

CREATE INDEX IF NOT EXISTS marketing_push_outbox_usuario_creado_idx
    ON public.marketing_push_outbox (usuario_id, creado_en DESC);

CREATE INDEX IF NOT EXISTS marketing_push_outbox_conversion_idx
    ON public.marketing_push_outbox (convertido_pedido_id)
    WHERE convertido_pedido_id IS NOT NULL;

ALTER TABLE public.carritos_abandonados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_push_outbox ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.carritos_abandonados
    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.marketing_push_outbox
    FROM PUBLIC, anon, authenticated;

-- Sincroniza desde el dispositivo solo el identificador, cantidad y revision
-- minima del carrito. Requiere una sesion y nunca acepta usuario_id externo.
CREATE OR REPLACE FUNCTION public.sincronizar_carrito_abandonado(
    p_items jsonb
)
RETURNS TABLE (
    carrito_id uuid,
    revision bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_usuario_id uuid := auth.uid();
    v_items jsonb;
    v_resultado public.carritos_abandonados;
BEGIN
    IF v_usuario_id IS NULL THEN
        RAISE EXCEPTION 'Se requiere una sesion';
    END IF;

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
        RAISE EXCEPTION 'items debe ser un arreglo JSON';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_usuario_id::text, 0)
    );

    v_items := (
        SELECT COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id',
                    elemento -> 'id',
                    'cantidad',
                    elemento -> 'cantidad'
                )
                ORDER BY elemento ->> 'id'
            ),
            '[]'::jsonb
        )
        FROM jsonb_array_elements(p_items) AS elemento
        WHERE pg_catalog.length(pg_catalog.btrim(pg_catalog.coalesce(elemento ->> 'id', ''))) > 0
          AND pg_catalog.coalesce(
              pg_catalog.nullif(
                  pg_catalog.regexp_replace(elemento ->> 'cantidad', '[^0-9]', '', 'g'),
                  ''
              )::integer,
              0
          ) > 0
    );

    IF jsonb_array_length(v_items) = 0 THEN
        UPDATE public.marketing_push_outbox AS outbox
           SET estado = 'cancelado',
               ultimo_error = 'carrito vaciado'
         WHERE outbox.usuario_id = v_usuario_id
           AND outbox.campania_id = 'carrito_abandonado'
           AND outbox.estado IN ('pendiente', 'procesando');

        DELETE FROM public.carritos_abandonados
        WHERE usuario_id = v_usuario_id;

        RETURN;
    END IF;

    INSERT INTO public.carritos_abandonados AS carrito (
        usuario_id,
        revision,
        items,
        actualizado_en,
        expira_en
    )
    VALUES (
        v_usuario_id,
        1,
        v_items,
        pg_catalog.clock_timestamp(),
        pg_catalog.clock_timestamp() + interval '7 days'
    )
    ON CONFLICT (usuario_id) DO UPDATE
       SET revision = carrito.revision + 1,
           items = EXCLUDED.items,
           actualizado_en = EXCLUDED.actualizado_en,
           expira_en = EXCLUDED.expira_en
    RETURNING carrito.*
    INTO v_resultado;

    carrito_id := v_resultado.carrito_id;
    revision := v_resultado.revision;
    RETURN NEXT;
END;
$function$;

REVOKE ALL ON FUNCTION public.sincronizar_carrito_abandonado(jsonb)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sincronizar_carrito_abandonado(jsonb)
    TO authenticated;

COMMENT ON TABLE public.carritos_abandonados IS
    'Snapshot remoto vigente de carritos activos para usuarios autenticados.';

COMMENT ON TABLE public.marketing_push_outbox IS
    'Cola compartida de comunicaciones push; incluye contexto de conversion.';

COMMENT ON FUNCTION public.sincronizar_carrito_abandonado(jsonb) IS
    'Sincroniza el snapshot minimo del carrito del usuario autenticado.';

-- ETAPA 2: migracion correctiva y programacion de 45 minutos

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
    v_acepta_promociones boolean;
    v_resultado public.carritos_abandonados;
    v_clave text;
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

    SELECT p.acepta_promociones
      INTO v_acepta_promociones
      FROM public.perfiles AS p
     WHERE p.id = v_usuario_id;

    IF v_acepta_promociones IS DISTINCT FROM true THEN
        UPDATE public.marketing_push_outbox AS outbox
           SET estado = 'cancelado',
               ultimo_error = 'consentimiento retirado'
         WHERE outbox.usuario_id = v_usuario_id
           AND outbox.campania_id = 'carrito_abandonado'
           AND outbox.estado IN ('pendiente', 'procesando');

        DELETE FROM public.carritos_abandonados
        WHERE usuario_id = v_usuario_id;

        RETURN;
    END IF;

    WITH elementos AS (
        SELECT
            pg_catalog.btrim(elemento ->> 'id') AS producto_id,
            LEAST(
                999,
                GREATEST(
                    1,
                    pg_catalog.coalesce(
                        pg_catalog.nullif(
                            pg_catalog.regexp_replace(
                                elemento ->> 'cantidad',
                                '[^0-9]',
                                '',
                                'g'
                            ),
                            ''
                        )::integer,
                        0
                    )
                )
            ) AS cantidad
        FROM jsonb_array_elements(p_items) AS elemento
    ),
    normalizados AS (
        SELECT producto_id,
               pg_catalog.sum(cantidad)::integer AS cantidad
          FROM elementos
         WHERE producto_id <> ''
         GROUP BY producto_id
    )
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id',
                producto_id,
                'cantidad',
                LEAST(999, cantidad)
            )
            ORDER BY producto_id
        ),
        '[]'::jsonb
    )
      INTO v_items
      FROM normalizados;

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

    UPDATE public.marketing_push_outbox AS outbox
       SET estado = 'cancelado',
           ultimo_error = 'carrito actualizado'
     WHERE outbox.usuario_id = v_usuario_id
       AND outbox.campania_id = 'carrito_abandonado'
       AND outbox.estado IN ('pendiente', 'procesando');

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

    IF NOT EXISTS (
        SELECT 1
          FROM public.pedidos AS pedido
         WHERE pedido.id_de_usuario = v_usuario_id
           AND pedido.estado IN (
               'confirmado',
               'preparando',
               'listo',
               'en_camino',
               'entregado'
           )
           AND pedido.creado_en >= v_resultado.actualizado_en
    ) AND NOT EXISTS (
        SELECT 1
          FROM public.marketing_push_outbox AS outbox
         WHERE outbox.usuario_id = v_usuario_id
           AND outbox.campania_id = 'carrito_abandonado'
           AND outbox.estado = 'enviado'
           AND outbox.creado_en >=
               pg_catalog.clock_timestamp() - interval '7 days'
    ) THEN
        v_clave :=
            'carrito_abandonado:' ||
            v_resultado.carrito_id::text ||
            ':' ||
            v_resultado.revision::text;

        INSERT INTO public.marketing_push_outbox (
            usuario_id,
            campania_id,
            carrito_id,
            revision_carrito,
            clave_idempotencia,
            payload,
            proximo_intento_en,
            reclamo_hasta
        )
        VALUES (
            v_usuario_id,
            'carrito_abandonado',
            v_resultado.carrito_id,
            v_resultado.revision,
            v_clave,
            jsonb_build_object(
                'tipo',
                'carrito_abandonado',
                'carrito_id',
                v_resultado.carrito_id,
                'revision',
                v_resultado.revision
            ),
            pg_catalog.clock_timestamp() + interval '45 minutes',
            pg_catalog.clock_timestamp() + interval '24 hours'
        )
        ON CONFLICT (clave_idempotencia) DO NOTHING;
    END IF;

    carrito_id := v_resultado.carrito_id;
    revision := v_resultado.revision;
    RETURN NEXT;
END;
$function$;

REVOKE ALL ON FUNCTION public.sincronizar_carrito_abandonado(jsonb)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sincronizar_carrito_abandonado(jsonb)
    TO authenticated;

CREATE OR REPLACE FUNCTION public.reclamar_marketing_push_outbox()
RETURNS SETOF public.marketing_push_outbox
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_ahora timestamptz := pg_catalog.clock_timestamp();
BEGIN
    UPDATE public.marketing_push_outbox
       SET estado = 'expirado',
           ultimo_error = 'expirado'
     WHERE estado = 'pendiente'
       AND reclamo_hasta <= v_ahora;

    UPDATE public.marketing_push_outbox
       SET estado = 'expirado',
           ultimo_error = 'expirado'
     WHERE estado = 'procesando'
       AND reclamo_hasta <= v_ahora;

    UPDATE public.marketing_push_outbox
       SET estado = 'expirado',
           ultimo_error = 'reclamo vencido'
     WHERE estado = 'procesando'
       AND proximo_intento_en <= v_ahora - interval '10 minutes';

    RETURN QUERY
    WITH candidatos AS (
        SELECT outbox.id
          FROM public.marketing_push_outbox AS outbox
         WHERE outbox.estado IN ('pendiente', 'procesando')
           AND outbox.proximo_intento_en <= v_ahora
           AND outbox.reclamo_hasta > v_ahora
         ORDER BY outbox.proximo_intento_en ASC, outbox.id ASC
         LIMIT 50
         FOR UPDATE SKIP LOCKED
    ),
    reclamados AS (
        UPDATE public.marketing_push_outbox AS outbox
           SET estado = 'procesando',
               intentos = outbox.intentos + 1,
               proximo_intento_en =
                   v_ahora + interval '10 minutes'
          FROM candidatos
         WHERE outbox.id = candidatos.id
        RETURNING outbox.*
    )
    SELECT * FROM reclamados;
END;
$function$;

REVOKE ALL ON FUNCTION public.reclamar_marketing_push_outbox()
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reclamar_marketing_push_outbox()
    TO service_role;

COMMENT ON FUNCTION public.reclamar_marketing_push_outbox() IS
    'Reclama comunicaciones marketing con bloqueo no bloqueante.';

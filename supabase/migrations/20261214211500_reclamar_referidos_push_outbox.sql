-- Reclama hasta 50 eventos de push en una transacción y evita que dos
-- ejecuciones concurrentes procesen la misma fila.
CREATE OR REPLACE FUNCTION public.reclamar_referidos_push_outbox()
RETURNS SETOF public.referidos_push_outbox
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_ahora timestamptz := pg_catalog.clock_timestamp();
BEGIN
    -- Cierra eventos vencidos antes de reclamar los que todavía pueden enviarse.
    UPDATE public.referidos_push_outbox
       SET estado = 'expirado',
           ultimo_error = 'expirado'
     WHERE estado = 'pendiente'
       AND expira_en <= v_ahora;

    UPDATE public.referidos_push_outbox
       SET estado = 'expirado',
           ultimo_error = 'expirado'
     WHERE estado = 'procesando'
       AND proximo_intento_en <= v_ahora
       AND expira_en <= v_ahora;

    RETURN QUERY
    WITH candidatos AS (
        SELECT id
          FROM public.referidos_push_outbox
         WHERE estado IN ('pendiente', 'procesando')
           AND proximo_intento_en <= v_ahora
           AND expira_en > v_ahora
         ORDER BY proximo_intento_en ASC, id ASC
         LIMIT 50
         FOR UPDATE SKIP LOCKED
    ),
    reclamados AS (
        UPDATE public.referidos_push_outbox AS outbox
           SET estado = 'procesando',
               proximo_intento_en = v_ahora + interval '5 minutes'
          FROM candidatos
         WHERE outbox.id = candidatos.id
        RETURNING outbox.*
    )
    SELECT *
      FROM reclamados;
END;
$function$;

COMMENT ON FUNCTION public.reclamar_referidos_push_outbox()
    IS 'Reclama eventos pendientes de push de referidos con FOR UPDATE SKIP LOCKED.';

REVOKE ALL ON FUNCTION public.reclamar_referidos_push_outbox()
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reclamar_referidos_push_outbox()
    TO service_role;

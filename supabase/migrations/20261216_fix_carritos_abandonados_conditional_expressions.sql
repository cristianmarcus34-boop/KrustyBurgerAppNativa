-- COALESCE and NULLIF are SQL expressions, not schema-qualified functions.
-- Rewrite the installed function definition so the correction also applies
-- when the original migrations were run manually in the Supabase SQL Editor.
DO $migration$
DECLARE
    v_funcion regprocedure :=
        pg_catalog.to_regprocedure(
            'public.sincronizar_carrito_abandonado(jsonb)'
        );
    v_definicion text;
BEGIN
    IF v_funcion IS NULL THEN
        RAISE EXCEPTION
            'No existe public.sincronizar_carrito_abandonado(jsonb).';
    END IF;

    v_definicion := pg_catalog.pg_get_functiondef(v_funcion::oid);

    IF pg_catalog.strpos(
        pg_catalog.lower(v_definicion),
        'pg_catalog.coalesce('
    ) = 0
       AND pg_catalog.strpos(
           pg_catalog.lower(v_definicion),
           'pg_catalog.nullif('
       ) = 0 THEN
        RAISE EXCEPTION
            'La funcion no contiene las expresiones cualificadas esperadas; no se modifico.';
    END IF;

    v_definicion := pg_catalog.replace(
        v_definicion,
        'pg_catalog.coalesce(',
        'COALESCE('
    );
    v_definicion := pg_catalog.replace(
        v_definicion,
        'pg_catalog.nullif(',
        'NULLIF('
    );

    EXECUTE v_definicion;

    v_definicion := pg_catalog.pg_get_functiondef(v_funcion::oid);
    IF pg_catalog.strpos(
        pg_catalog.lower(v_definicion),
        'pg_catalog.coalesce('
    ) > 0
       OR pg_catalog.strpos(
           pg_catalog.lower(v_definicion),
           'pg_catalog.nullif('
       ) > 0 THEN
        RAISE EXCEPTION
            'La funcion aun contiene expresiones condicionales cualificadas.';
    END IF;
END;
$migration$;

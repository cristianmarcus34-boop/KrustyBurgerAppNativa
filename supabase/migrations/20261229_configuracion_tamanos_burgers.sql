CREATE TABLE IF NOT EXISTS public.configuracion_burgers (
    id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    recargo_super numeric(12, 2) NOT NULL DEFAULT 2000 CHECK (recargo_super >= 0),
    actualizado_en timestamp with time zone NOT NULL DEFAULT now()
);

INSERT INTO public.configuracion_burgers (id, recargo_super)
VALUES (1, 2000)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.configuracion_burgers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Todos pueden ver configuracion de burgers"
    ON public.configuracion_burgers;
CREATE POLICY "Todos pueden ver configuracion de burgers"
    ON public.configuracion_burgers
    FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Administradores actualizan configuracion de burgers"
    ON public.configuracion_burgers;
CREATE POLICY "Administradores actualizan configuracion de burgers"
    ON public.configuracion_burgers
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.perfiles AS perfil
            WHERE perfil.id = (SELECT auth.uid())
              AND perfil.rol = 'admin'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.perfiles AS perfil
            WHERE perfil.id = (SELECT auth.uid())
              AND perfil.rol = 'admin'
        )
    );

GRANT SELECT ON TABLE public.configuracion_burgers TO anon, authenticated;
GRANT UPDATE ON TABLE public.configuracion_burgers TO authenticated;

NOTIFY pgrst, 'reload schema';

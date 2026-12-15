ALTER TABLE public.ofertas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Todos pueden ver ofertas activas"
    ON public.ofertas;
CREATE POLICY "Todos pueden ver ofertas activas"
    ON public.ofertas
    FOR SELECT
    TO anon, authenticated
    USING (activa IS TRUE);

DROP POLICY IF EXISTS "Administradores gestionan ofertas"
    ON public.ofertas;
CREATE POLICY "Administradores gestionan ofertas"
    ON public.ofertas
    FOR ALL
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

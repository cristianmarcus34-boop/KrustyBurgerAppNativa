// hooks/useOnboardingPerfil.ts
// Hook que orquesta el flujo de onboarding post-registro:
// bienvenida → teléfono → cumpleaños.

import { useState, useEffect, useCallback, useRef } from 'react';
import { Perfil } from '../lib/tipos';
import {
    EstadoOnboarding,
    TipoDatoFaltante,
    leerEstadoOnboarding,
    marcarOfrecido,
    siguienteDatoFaltante,
} from '../utils/perfilOnboardingHelper';

interface UseOnboardingPerfilResult {
    /** El tipo de dato que hay que pedir ahora, o null si ya está todo. */
    tipoActual: TipoDatoFaltante | null;
    /** True mientras se está leyendo el estado inicial. */
    cargando: boolean;
    /** True si el flujo ya terminó (o no aplica). */
    completado: boolean;
    /** Marca el paso actual como completado/omitido y avanza al siguiente. */
    avanzar: () => Promise<void>;
    /** Fuerza el reinicio del flujo (útil si cambia el perfil). */
    reiniciar: () => void;
}

export function useOnboardingPerfil(
    perfil: Perfil | null,
    habilitado: boolean = true,
): UseOnboardingPerfilResult {
    const [tipoActual, setTipoActual] = useState<TipoDatoFaltante | null>(null);
    const [cargando, setCargando] = useState(true);
    const [completado, setCompletado] = useState(false);
    const [estado, setEstado] = useState<EstadoOnboarding | null>(null);

    const perfilIdRef = useRef<string | null>(null);
    const montadoRef = useRef(true);

    useEffect(() => {
        montadoRef.current = true;
        return () => {
            montadoRef.current = false;
        };
    }, []);

    // Cargar estado cuando cambia el perfil o se habilita
    useEffect(() => {
        if (!habilitado) {
            setCargando(false);
            setCompletado(true);
            setTipoActual(null);
            return;
        }

        if (!perfil?.id) {
            setCargando(false);
            setCompletado(true);
            setTipoActual(null);
            return;
        }

        // Si cambió el usuario, recargar
        if (perfilIdRef.current !== perfil.id) {
            perfilIdRef.current = perfil.id;
            setCargando(true);
            setCompletado(false);
            setTipoActual(null);
            setEstado(null);
        }

        let cancelado = false;

        (async () => {
            try {
                const estadoLeido = await leerEstadoOnboarding(perfil.id);
                if (cancelado || !montadoRef.current) return;

                setEstado(estadoLeido);

                const siguiente = siguienteDatoFaltante(perfil, estadoLeido, 'onboarding');
                setTipoActual(siguiente);
                setCompletado(siguiente === null);
            } catch (error) {
                console.error('❌ [onboarding] Error cargando estado:', error);
                if (!cancelado && montadoRef.current) {
                    setCompletado(true);
                    setTipoActual(null);
                }
            } finally {
                if (!cancelado && montadoRef.current) {
                    setCargando(false);
                }
            }
        })();

        return () => {
            cancelado = true;
        };
    }, [perfil, habilitado]);

    const avanzar = useCallback(async () => {
        if (!perfil?.id || !tipoActual) return;

        try {
            await marcarOfrecido(perfil.id, tipoActual);

            // Releer estado actualizado
            const estadoLeido = await leerEstadoOnboarding(perfil.id);
            if (!montadoRef.current) return;

            setEstado(estadoLeido);

            const siguiente = siguienteDatoFaltante(perfil, estadoLeido, 'onboarding');
            setTipoActual(siguiente);
            setCompletado(siguiente === null);
        } catch (error) {
            console.error('❌ [onboarding] Error avanzando:', error);
        }
    }, [perfil, tipoActual]);

    const reiniciar = useCallback(() => {
        perfilIdRef.current = null;
        setCargando(true);
        setCompletado(false);
        setTipoActual(null);
        setEstado(null);
    }, []);

    return {
        tipoActual,
        cargando,
        completado,
        avanzar,
        reiniciar,
    };
}
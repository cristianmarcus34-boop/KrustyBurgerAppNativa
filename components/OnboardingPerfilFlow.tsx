// components/OnboardingPerfilFlow.tsx
// Renderiza la secuencia de modales del onboarding:
// bienvenida → teléfono → cumpleaños.

import React, { useCallback } from 'react';
import { Perfil } from '../lib/tipos';
import ModalDatoFaltante from './ModalDatoFaltante';
import { useOnboardingPerfil } from '../hooks/useOnboardingPerfil';
import { parsearCumpleanosDDMMAAAA } from '../utils/perfilOnboardingHelper';
import { useToast } from './Toast';

interface Props {
    visible: boolean;
    perfil: Perfil | null;
    onCompletado: () => void;
    onGuardarDato: (campo: 'telefono' | 'fecha_nacimiento', valor: string) => Promise<void>;
}

export default function OnboardingPerfilFlow({
    visible,
    perfil,
    onCompletado,
    onGuardarDato,
}: Props) {
    const toast = useToast();
    const { tipoActual, cargando, completado, avanzar } = useOnboardingPerfil(
        visible ? perfil : null,
        visible,
    );

    const handleGuardar = useCallback(
        async (valor: string) => {
            if (!tipoActual) return;

            try {
                if (tipoActual === 'telefono') {
                    await onGuardarDato('telefono', valor.trim());
                    toast.exito('📱 Teléfono guardado');
                } else if (tipoActual === 'cumpleanos') {
                    const fechaISO = parsearCumpleanosDDMMAAAA(valor);
                    if (fechaISO) {
                        await onGuardarDato('fecha_nacimiento', fechaISO);
                        toast.exito('🎂 Cumpleaños guardado');
                    }
                }
                // bienvenida no guarda nada, solo avanza

                await avanzar();
            } catch (error) {
                console.error('❌ [OnboardingFlow] Error guardando:', error);
                toast.error('No pudimos guardar el dato. Intentá de nuevo.');
            }
        },
        [tipoActual, onGuardarDato, avanzar, toast],
    );

    const handleSaltar = useCallback(async () => {
        await avanzar();
    }, [avanzar]);

    // Cuando el flujo termina, notificar al padre
    React.useEffect(() => {
        if (!cargando && completado && visible) {
            onCompletado();
        }
    }, [cargando, completado, visible, onCompletado]);

    if (!visible || cargando || !tipoActual) {
        return null;
    }

    return (
        <ModalDatoFaltante
            visible={visible}
            tipo={tipoActual}
            nombreUsuario={perfil?.nombre_cliente || ''}
            valorInicial={
                tipoActual === 'telefono' ? perfil?.telefono || '' : ''
            }
            obligatorio={false}
            pasoActual={tipoActual === 'bienvenida' ? 1 : tipoActual === 'telefono' ? 2 : 3}
            totalPasos={3}
            onGuardar={handleGuardar}
            onSaltar={handleSaltar}
        />
    );
}
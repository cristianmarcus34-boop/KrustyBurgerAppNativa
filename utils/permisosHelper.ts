// utils/permisosHelper.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { notificacionService } from '../services/notificacionService';
import { supabase } from '../lib/supabase';

const getKeyPermisosVistos = (userId: string) =>
    `@krusty_permisos_onboarding_v1_${userId}`;

export async function marcarModalPermisosVisto(userId: string): Promise<void> {
    if (!userId) return;
    try {
        await AsyncStorage.setItem(getKeyPermisosVistos(userId), 'true');
    } catch (error) {
        console.error('❌ [permisosHelper] Error guardando marcarModalPermisosVisto:', error);
        throw error;
    }
}

export async function yaVioModalPermisos(userId: string): Promise<boolean> {
    if (!userId) return false;
    try {
        const valor = await AsyncStorage.getItem(getKeyPermisosVistos(userId));
        return valor === 'true';
    } catch (error) {
        console.error('❌ [permisosHelper] Error leyendo yaVioModalPermisos:', error);
        return false;
    }
}

/**
 * ✅ IMPORTANTE (Google Play compliance):
 * Este helper SOLO pide permisos de FOREGROUND (ubicación mientras la app está abierta).
 *
 * El permiso de BACKGROUND_LOCATION está BLOQUEADO en el manifest (app.config.js)
 * y NO se pide en ningún lado de la app.
 *
 * El repartidor usa un FOREGROUND SERVICE (notificación persistente visible)
 * para transmitir ubicación con la pantalla bloqueada, sin necesidad del
 * permiso de "siempre".
 */
export async function solicitarPermisosCompletosApp(userId: string) {
    try {
        // ─────────────────────────────────────────────
        // 1. Notificaciones
        // ─────────────────────────────────────────────
        const notifConcedida = await notificacionService.solicitarPermisos();
        console.log('🔔 [permisosHelper] notifConcedida =', notifConcedida);

        if (notifConcedida && userId) {
            const tokenRegistrado = await notificacionService.registrarToken(userId);
            console.log('🔔 [permisosHelper] tokenRegistrado =', tokenRegistrado);

            const { error: upsertError } = await supabase
                .from('push_subscriptions')
                .upsert(
                    {
                        usuario_id: userId,
                        is_active: true,
                        updated_at: new Date().toISOString(),
                    },
                    { onConflict: 'usuario_id' }
                );

            if (upsertError) {
                console.error('❌ [permisosHelper] Error upsert push_subscriptions:', upsertError);
            }
        } else {
            console.log('❌ [permisosHelper] Notificaciones NO concedidas — no se activa en BD');
        }

        // ─────────────────────────────────────────────
        // 2. Ubicación FOREGROUND (solo mientras la app está abierta)
        //    NO pedir BACKGROUND acá. El repartidor usa foreground service.
        // ─────────────────────────────────────────────
        const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
        console.log('📍 [permisosHelper] foreground status =', fgStatus);

        if (fgStatus !== 'granted') {
            console.log('⚠️ [permisosHelper] Foreground denegado, no se pide background');
            return;
        }

        // ⚠️ NO llamar a Location.requestBackgroundPermissionsAsync() acá.
        //    El permiso está bloqueado en el manifest y no se usa en ningún lado.
    } catch (error) {
        console.error('❌ [permisosHelper] Error solicitando permisos:', error);
    }
}

/**
 * ✅ NUEVO: Verifica si el usuario ya tiene los permisos concedidos,
 * sin volver a pedirlos. Útil para mostrar u ocultar el modal previo.
 */
export async function verificarPermisosActuales(): Promise<{
    notificaciones: boolean;
    ubicacion: boolean;
}> {
    try {
        const notifConcedida = await notificacionService.tienePermisos();
        const { status: fgStatus } = await Location.getForegroundPermissionsAsync();
        return {
            notificaciones: notifConcedida,
            ubicacion: fgStatus === 'granted',
        };
    } catch (error) {
        console.error('❌ [permisosHelper] Error verificando permisos:', error);
        return { notificaciones: false, ubicacion: false };
    }
}
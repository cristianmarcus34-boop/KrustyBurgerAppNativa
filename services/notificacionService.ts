// services/notificacionService.ts - V3 (push con nombre de repartidor + push al repartidor)
import * as Notifications from 'expo-notifications';
import { supabase } from '../lib/supabase';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatearPrecio } from '../lib/formateador';

// ============================================================
// ⚙️ CONFIG
// ============================================================
const EXPO_PUSH_API = 'https://exp.host/--/api/v2/push/send';
const NOTIFICACIONES_OCULTAS_KEY = '@notificaciones_ocultas';

const PROJECT_ID_ACTUAL = '709ab55b-7649-4a00-8a9c-a9dfd6aa2277';

const EXPO_BATCH_SIZE = 100;
const MAX_RETRIES = 2;

// ============================================================
// 🔗 NAVIGATION REF
// ============================================================
let navigationRef: any = null;
let isAppReady = false;
let notificacionesPendientes: any[] = [];

export const setNavigationRef = (ref: any) => {
    navigationRef = ref;
    isAppReady = true;
    console.log('✅ NavigationRef configurado');

    if (notificacionesPendientes.length > 0) {
        console.log(`📱 Procesando ${notificacionesPendientes.length} notificaciones pendientes...`);
        notificacionesPendientes.forEach((notif) => procesarNotificacion(notif));
        notificacionesPendientes = [];
    }
};

// ============================================================
// 📱 PROCESAR NOTIFICACIÓN
// ============================================================
const procesarNotificacion = (data: any) => {
    if (!navigationRef) {
        notificacionesPendientes.push(data);
        console.log('📱 Notificación guardada para después');
        return;
    }

    const tipo = data?.tipo || 'sistema';

    try {
        const { tiendaAutenticacion } = require('../stores/tiendaAutenticacion');
        const state = tiendaAutenticacion.getState();
        const { sesion } = state;

        if (!sesion) {
            console.log('🔒 Usuario no logueado, guardando notificación');
            notificacionesPendientes.push(data);
            navigationRef.navigate('Login');
            return;
        }
    } catch (error) {
        console.error('Error verificando sesión:', error);
        navigationRef.navigate('Login');
        return;
    }

    switch (tipo) {
        case 'carrito_abandonado':
            navigationRef.navigate('Principal', { screen: 'Carrito' });
            break;
        case 'pedido':
            if (data?.esParaAdmin) {
                navigationRef.navigate('GestionPedidos');
                break;
            }
            if (data?.esParaRepartidor) {
                navigationRef.navigate('Transmision');
                break;
            }
            if (data?.destino === 'Pedidos') {
                navigationRef.navigate('Principal', { screen: 'Pedidos' });
                break;
            }
            if (data?.pedidoId) {
                navigationRef.navigate('Seguimiento', { pedidoId: data.pedidoId });
            } else {
                navigationRef.navigate('NotificacionesUsuario');
            }
            break;
        case 'recompensa':
            navigationRef.navigate('Recompensas');
            break;
        case 'promocion':
        case 'oferta':
        case 'sistema':
        default:
            navigationRef.navigate('NotificacionesUsuario');
            break;
    }
};

// ============================================================
// 🔔 HANDLER GLOBAL
// ============================================================
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowList: true,
    }),
});

// ============================================================
// 🆔 OBTENER PROJECT ID
// ============================================================
const getProjectId = (): string => {
    try {
        const config = Constants.expoConfig as any;
        const fromConfig = config?.extra?.eas?.projectId || config?.projectId;
        if (fromConfig && typeof fromConfig === 'string' && fromConfig.length > 10) {
            return fromConfig;
        }
    } catch {
        // fallback
    }
    return PROJECT_ID_ACTUAL;
};

// ============================================================
// 🧰 HELPERS INTERNOS
// ============================================================
const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const esTokenExpoValido = (token: unknown): token is string => {
    return (
        typeof token === 'string' &&
        token.length > 20 &&
        (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
    );
};

const enviarLoteExpo = async (
    messages: any[],
): Promise<{ ok: boolean; data?: any[]; error?: any; detalles?: any }> => {
    if (!messages.length) return { ok: true, data: [] };

    let intento = 0;
    let ultimoError: any = null;

    while (intento <= MAX_RETRIES) {
        try {
            const response = await fetch(EXPO_PUSH_API, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Accept-Encoding': 'gzip, deflate',
                    'Content-Type': 'application/json',
                    'X-Expo-Project-Id': PROJECT_ID_ACTUAL,
                },
                body: JSON.stringify(messages),
            });

            const result = await response.json();

            if (result.errors && Array.isArray(result.errors) && result.errors.length > 0) {
                console.warn('⚠️ [Expo] Errores globales:', result.errors);
                return {
                    ok: false,
                    error: result.errors,
                    detalles: result.errors[0]?.details,
                };
            }

            return { ok: true, data: result.data || [] };
        } catch (err: any) {
            ultimoError = err;
            intento++;
            if (intento <= MAX_RETRIES) {
                console.warn(`⚠️ [Expo] Error de red (intento ${intento}/${MAX_RETRIES + 1}):`, err?.message);
                await esperar(500 * intento);
            }
        }
    }

    return { ok: false, error: ultimoError };
};

const procesarRespuestaExpo = (
    mensajes: any[],
    respuestas: any[],
): { exitos: number; fallidos: number; tokensInvalidos: string[] } => {
    let exitos = 0;
    let fallidos = 0;
    const tokensInvalidos: string[] = [];

    const tokensEnviados = mensajes.map((m) => m.to);

    (respuestas || []).forEach((resp: any, i: number) => {
        if (resp?.status === 'ok') {
            exitos++;
            return;
        }

        fallidos++;
        const token = tokensEnviados[i];
        const errorCode = resp?.details?.error || resp?.message;

        if (errorCode === 'DeviceNotRegistered' || errorCode === 'InvalidCredentials') {
            if (token) tokensInvalidos.push(token);
        }
    });

    return { exitos, fallidos, tokensInvalidos };
};

const desactivarTokensInvalidos = async (tokens: string[]) => {
    if (!tokens.length) return;
    try {
        const { error } = await supabase
            .from('dispositivos_push')
            .update({ activo: false })
            .in('expo_push_token', tokens);

        if (error) {
            console.warn('⚠️ No se pudieron desactivar tokens inválidos:', error.message);
        } else {
            console.log(`🧹 Desactivados ${tokens.length} tokens inválidos`);
        }
    } catch (err) {
        console.warn('⚠️ Error desactivando tokens inválidos:', err);
    }
};

// ============================================================
// 🚀 SERVICE
// ============================================================
export const notificacionService = {
    // ============================================================
    // 📱 REGISTRO Y PERMISOS
    // ============================================================

    async tienePermisos(): Promise<boolean> {
        try {
            const { status } = await Notifications.getPermissionsAsync();
            return status === 'granted';
        } catch (error) {
            console.error('❌ Error consultando permisos de notificaciones:', error);
            return false;
        }
    },

    async registrarToken(usuarioId: string): Promise<boolean> {
        try {
            if (!(await this.tienePermisos())) {
                console.log('🔕 No se registra el token: permisos no concedidos');
                return false;
            }

            const projectId = getProjectId();
            let token;

            try {
                token = await Notifications.getExpoPushTokenAsync({ projectId });
            } catch (expoError: any) {
                const mensajeError = expoError?.message || '';
                if (
                    mensajeError.includes('LoadBundle') ||
                    mensajeError.includes('Could not load bundle')
                ) {
                    console.warn('⚠️ [Notif] Advertencia menor de Firebase (Bundle ignorado):', mensajeError);
                    return false;
                }
                throw expoError;
            }

            if (!token?.data) return false;

            const plataforma = Platform.OS;

            const { error: errorDispositivo } = await supabase.rpc(
                'registrar_dispositivo_push',
                {
                    p_expo_push_token: token.data,
                    p_plataforma: plataforma,
                    p_expo_project_id: projectId,
                },
            );

            if (errorDispositivo) {
                console.error('❌ Error en dispositivos_push:', errorDispositivo);
                return false;
            }

            const { error: errorPerfil } = await supabase
                .from('perfiles')
                .update({
                    fcm_token: token.data,
                    ultimo_acceso: new Date().toISOString(),
                })
                .eq('id', usuarioId);

            if (errorPerfil) {
                console.warn('⚠️ Error actualizando perfiles.fcm_token:', errorPerfil);
            }

            try {
                const { error: errorSub } = await supabase
                    .from('push_subscriptions')
                    .upsert(
                        {
                            usuario_id: usuarioId,
                            is_active: true,
                            updated_at: new Date().toISOString(),
                        },
                        { onConflict: 'usuario_id' },
                    );

                if (errorSub) {
                    console.error('❌ Error upsert push_subscriptions:', errorSub);
                } else {
                    console.log('✅ push_subscriptions activado para', usuarioId);
                }
            } catch (errorSub) {
                console.error('❌ Excepción upsert push_subscriptions:', errorSub);
            }

            console.log('✅ Token registrado:', token.data);
            return true;
        } catch (error) {
            console.error('❌ Error registrando token:', error);
            return false;
        }
    },

    async obtenerTokenActual(): Promise<string | null> {
        try {
            const projectId = getProjectId();
            const token = await Notifications.getExpoPushTokenAsync({ projectId });
            return token.data;
        } catch (error) {
            console.warn('⚠️ Error obteniendo token actual:', error);
            return null;
        }
    },

    async desasociarUsuario(usuarioId: string): Promise<boolean> {
        if (!usuarioId) return false;

        try {
            const { error } = await supabase
                .from('dispositivos_push')
                .update({ usuario_actual_id: null })
                .eq('usuario_actual_id', usuarioId);

            if (error) {
                console.error('❌ Error desasociando:', error);
                return false;
            }

            console.log('✅ Usuario desasociado de dispositivos');
            return true;
        } catch (error) {
            console.error('❌ Error:', error);
            return false;
        }
    },

    async actualizarActividad(usuarioId?: string): Promise<boolean> {
        try {
            const token = await this.obtenerTokenActual();
            if (!token) return false;

            if (!usuarioId) return false;

            const { error } = await supabase.rpc('registrar_dispositivo_push', {
                p_expo_push_token: token,
                p_plataforma: Platform.OS,
                p_expo_project_id: getProjectId(),
            });

            if (error) {
                console.warn('⚠️ Error actualizando actividad:', error);
                return false;
            }

            return true;
        } catch (error) {
            console.warn('⚠️ Error:', error);
            return false;
        }
    },

    // ============================================================
    // 🎛️ CANALES ANDROID
    // ============================================================
    async configurarCanalesAndroid(): Promise<void> {
        if (Platform.OS !== 'android') return;

        try {
            await Notifications.setNotificationChannelAsync('promociones', {
                name: '🎪 Promociones Krusty',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#F5C518',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'krustyyotequieromucho.wav',
            });

            await Notifications.setNotificationChannelAsync('ofertas', {
                name: '💰 Ofertas Krusty',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF6F00',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('recompensa', {
                name: '🎁 Recompensas',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#EC407A',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'circopararapapa.wav',
            });

            await Notifications.setNotificationChannelAsync('pedidos', {
                name: '📦 Pedidos',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#E53935',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('pedidos_admin', {
                name: '🔔 Nuevos pedidos (admin)',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 500, 200, 500],
                lightColor: '#E53935',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('repartidor', {
                name: '🛵 Nuevos pedidos (repartidor)',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 500, 200, 500],
                lightColor: '#43A047',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('problemas_repartidor', {
                name: '⚠️ Problemas reportados',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 500, 200, 500, 200, 500],
                lightColor: '#FF6F00',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('sistema', {
                name: '⚙️ Sistema',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#42A5F5',
                enableVibrate: true,
                enableLights: true,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('default', {
                name: '🔔 General',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#B0B0B0',
                enableVibrate: true,
                enableLights: true,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('imagenes', {
                name: '🖼️ Promociones con imagen',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#F5C518',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: 'saxolisa.wav',
            });

            await Notifications.setNotificationChannelAsync('imagenes_v2', {
                name: '🖼️ Promociones con imagen',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#F5C518',
                enableVibrate: true,
                enableLights: true,
                bypassDnd: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
                sound: null,
            });

            console.log('✅ [Notif] Canales Android configurados');
        } catch (error) {
            console.error('❌ [Notif] Error configurando canales:', error);
        }
    },

    async solicitarPermisos(): Promise<boolean> {
        try {
            let { status } = await Notifications.getPermissionsAsync();

            if (status === 'granted') {
                console.log('✅ [Notif] Permisos ya concedidos');
                await this.configurarCanalesAndroid();
                return true;
            }

            if (status === 'denied') {
                console.log('⚠️ [Notif] Permiso denegado — requiere acción manual en ajustes');
                return false;
            }

            ({ status } = await Notifications.requestPermissionsAsync());

            if (status !== 'granted') {
                console.log('❌ [Notif] Permisos no concedidos tras solicitud');
                return false;
            }

            await this.configurarCanalesAndroid();

            console.log('✅ [Notif] Permisos concedidos y canales configurados');
            return true;
        } catch (error) {
            console.error('❌ [Notif] Error solicitando permisos:', error);
            return false;
        }
    },

    escucharNotificaciones() {
        const subscription = Notifications.addNotificationReceivedListener((n) => {
            console.log('📱 Notificación recibida:', n.request.content.title);
            console.log('   attachments:', (n.request.content as any).attachments);
            console.log('   data:', n.request.content.data);
        });

        const responseSubscription = Notifications.addNotificationResponseReceivedListener((n) => {
            console.log('👆 Click en notificación:', n.notification.request.content.data);
            procesarNotificacion(n.notification.request.content.data);
        });

        return { subscription, responseSubscription };
    },

    async procesarNotificacionInicial(): Promise<void> {
        try {
            const response = await Notifications.getLastNotificationResponseAsync();
            if (response) {
                const data = response.notification.request.content.data;
                if (navigationRef) {
                    procesarNotificacion(data);
                } else {
                    notificacionesPendientes.push(data);
                }
            }
        } catch (error) {
            console.error('Error procesando notificación inicial:', error);
        }
    },

    // ============================================================
    // 📤 ENVÍO
    // ============================================================

    async enviarNotificacionesMasivas(
        tokens: string[],
        titulo: string,
        mensaje: string,
        data?: any,
    ): Promise<{
        success: boolean;
        resultados?: { total: number; exitos: number; fallidos: number };
        errores?: any[];
    }> {
        try {
            const tokensValidos = (tokens || []).filter(esTokenExpoValido);

            if (!tokensValidos.length) {
                return { success: false, errores: ['No hay tokens válidos'] };
            }

            console.log('📷 ========== ENVIANDO ==========');
            console.log('📷 Tokens válidos:', tokensValidos.length, '| Título:', titulo);

            const construirMensaje = (token: string) => {
                const sonidoSeleccionado = data?.sonido;
                const imagenUrl = data?.imagen;

                const tieneImagen = !!(
                    imagenUrl &&
                    typeof imagenUrl === 'string' &&
                    imagenUrl.startsWith('https://')
                );

                const hasCustomSound =
                    !!sonidoSeleccionado &&
                    sonidoSeleccionado !== 'default' &&
                    !tieneImagen;

                let channelId = 'default';
                if (tieneImagen) {
                    channelId = 'imagenes_v2';
                } else if (data?.tipo === 'promocion') {
                    channelId = 'promociones';
                } else if (data?.tipo === 'oferta') {
                    channelId = 'ofertas';
                } else if (data?.tipo === 'recompensa') {
                    channelId = 'recompensa';
                } else if (data?.tipo === 'pedido') {
                    if (data?.problema) {
                        channelId = 'problemas_repartidor';
                    } else if (data?.esParaRepartidor) {
                        channelId = 'repartidor';
                    } else {
                        channelId = data?.esParaAdmin ? 'pedidos_admin' : 'pedidos';
                    }
                } else if (data?.tipo === 'sistema') {
                    channelId = 'sistema';
                }

                const msg: any = {
                    to: token,
                    title: titulo,
                    body: mensaje,
                    data: {
                        ...data,
                        screen: data?.screen || 'NotificacionesUsuario',
                        timestamp: Date.now(),
                    },
                    priority: 'high',
                    channelId,
                };

                if (hasCustomSound) {
                    msg.sound = sonidoSeleccionado.endsWith('.wav')
                        ? sonidoSeleccionado
                        : `${sonidoSeleccionado}.wav`;
                } else {
                    msg.sound = 'default';
                }

                if (tieneImagen) {
                    msg.richContent = { image: imagenUrl };
                    msg.image = imagenUrl;
                }

                return msg;
            };

            let exitosTotales = 0;
            let fallidosTotales = 0;
            const todosLosErrores: any[] = [];
            const tokensParaDesactivar: string[] = [];

            for (let i = 0; i < tokensValidos.length; i += EXPO_BATCH_SIZE) {
                const batch = tokensValidos.slice(i, i + EXPO_BATCH_SIZE);
                const messages = batch.map(construirMensaje);

                const res = await enviarLoteExpo(messages);

                if (!res.ok) {
                    const esMezclaProyectos = JSON.stringify(res.error || '').includes(
                        'PUSH_TOO_MANY_EXPERIENCE_IDS',
                    );

                    if (esMezclaProyectos) {
                        console.warn(
                            '⚠️ [Expo] Detectado PUSH_TOO_MANY_EXPERIENCE_IDS → enviando token por token',
                        );

                        for (const token of batch) {
                            const resIndividual = await enviarLoteExpo([construirMensaje(token)]);

                            if (resIndividual.ok) {
                                const { exitos, fallidos, tokensInvalidos } = procesarRespuestaExpo(
                                    [construirMensaje(token)],
                                    resIndividual.data || [],
                                );
                                exitosTotales += exitos;
                                fallidosTotales += fallidos;
                                tokensParaDesactivar.push(...tokensInvalidos);
                            } else {
                                fallidosTotales += 1;
                            }
                        }

                        todosLosErrores.push(res.error);
                        continue;
                    }

                    todosLosErrores.push(res.error);
                    continue;
                }

                const { exitos, fallidos, tokensInvalidos } = procesarRespuestaExpo(
                    messages,
                    res.data || [],
                );
                exitosTotales += exitos;
                fallidosTotales += fallidos;
                tokensParaDesactivar.push(...tokensInvalidos);
            }

            if (tokensParaDesactivar.length > 0) {
                desactivarTokensInvalidos(tokensParaDesactivar).catch(() => { });
            }

            console.log(
                `✅ Enviados: ${exitosTotales} OK, ${fallidosTotales} fallidos de ${tokensValidos.length}`,
            );

            return {
                success: fallidosTotales === 0,
                resultados: {
                    total: tokensValidos.length,
                    exitos: exitosTotales,
                    fallidos: fallidosTotales,
                },
                errores: todosLosErrores.length > 0 ? todosLosErrores : undefined,
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error en enviarNotificacionesMasivas:', error);
            return { success: false, errores: [error?.message || 'Error desconocido'] };
        }
    },

    async enviarNotificacionAUsuario(
        usuarioId: string,
        titulo: string,
        mensaje: string,
        tipo: string = 'sistema',
        imagen?: string,
        sonido?: string,
        datos?: Record<string, unknown>,
    ): Promise<{ success: boolean; enviados?: number; error?: any }> {
        try {
            if (tipo === 'promocion') {
                const { data: perfil, error: errorPerfil } = await supabase
                    .from('perfiles')
                    .select('acepta_promociones')
                    .eq('id', usuarioId)
                    .single();

                if (errorPerfil) {
                    return { success: false, error: errorPerfil };
                }

                if (!perfil?.acepta_promociones) {
                    return { success: false, error: 'El usuario no aceptó recibir promociones.' };
                }
            }

            try {
                const { error: insertError } = await supabase
                    .from('notificaciones_usuarios')
                    .insert({
                        usuario_id: usuarioId,
                        titulo,
                        mensaje,
                        tipo,
                        imagen_url: imagen || null,
                        created_at: new Date().toISOString(),
                    });

                if (insertError) {
                    console.warn('⚠️ [Notif] No se pudo guardar en historial:', insertError.message);
                }
            } catch (e) {
                console.warn('⚠️ [Notif] Excepción guardando en historial:', e);
            }

            const { data: dispositivos } = await supabase
                .from('dispositivos_push')
                .select('expo_push_token')
                .eq('usuario_actual_id', usuarioId)
                .eq('activo', true);

            if (!dispositivos || dispositivos.length === 0) {
                console.log('ℹ️ Usuario sin dispositivos activos');
                return { success: true, enviados: 0 };
            }

            const tokens = dispositivos
                .map((d: any) => d.expo_push_token)
                .filter(esTokenExpoValido);

            if (!tokens.length) {
                return { success: true, enviados: 0 };
            }

            const resultado = await this.enviarNotificacionesMasivas(tokens, titulo, mensaje, {
                tipo,
                imagen,
                sonido,
                ...datos,
            });

            return {
                success: resultado.success,
                enviados: resultado.resultados?.exitos ?? 0,
                error: resultado.errores?.[0],
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error enviando a usuario:', error);
            return { success: false, error: error?.message };
        }
    },

    async enviarNotificacionMasiva(
        titulo: string,
        mensaje: string,
        tipo: string = 'sistema',
        imagen?: string,
        sonido?: string,
    ): Promise<{
        success: boolean;
        resultados?: { total: number; exitos: number; fallidos: number };
        error?: any;
    }> {
        try {
            const hace60dias = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();

            let queryDispositivos = supabase
                .from('dispositivos_push')
                .select('usuario_actual_id, expo_push_token')
                .eq('activo', true)
                .gte('ultima_actividad', hace60dias);

            if (tipo === 'promocion') {
                const { data: perfilesConConsentimiento } = await supabase
                    .from('perfiles')
                    .select('id')
                    .eq('acepta_promociones', true);

                const ids = perfilesConConsentimiento?.map((p) => p.id) || [];
                if (!ids.length) return { success: true, resultados: { total: 0, exitos: 0, fallidos: 0 } };

                queryDispositivos = queryDispositivos.in('usuario_actual_id', ids);
            }

            const { data: dispositivos, error } = await queryDispositivos;
            if (error) throw error;
            if (!dispositivos || !dispositivos.length) {
                return { success: true, resultados: { total: 0, exitos: 0, fallidos: 0 } };
            }

            const tokens = dispositivos
                .map((d: any) => d.expo_push_token)
                .filter(esTokenExpoValido);

            const resultado = await this.enviarNotificacionesMasivas(tokens, titulo, mensaje, {
                tipo,
                imagen,
                sonido,
            });

            return {
                success: resultado.success,
                resultados: resultado.resultados,
                error: resultado.errores?.[0],
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error masiva:', error);
            return { success: false, error: error?.message };
        }
    },

    // ============================================================
    // 🔔 NOTIFICAR A ADMINS SOBRE NUEVO PEDIDO
    // ============================================================
    async notificarAdminsNuevoPedido(pedido: {
        id: number;
        cliente_nombre?: string;
        total?: number;
        cantidad_items?: number;
        tipo_entrega?: string;
        usuarioId?: string;
    }): Promise<{ success: boolean; enviados?: number; error?: any }> {
        try {
            console.log('🔔 [Notif] Notificando a admins sobre pedido #', pedido.id);

            const { data: admins, error: errorAdmins } = await supabase
                .from('perfiles')
                .select('id, nombre_cliente')
                .eq('rol', 'admin');

            if (errorAdmins) {
                console.error('❌ [Notif] Error buscando admins:', errorAdmins);
                return { success: false, error: errorAdmins.message };
            }

            if (!admins || !admins.length) {
                console.log('ℹ️ [Notif] No hay admins');
                return { success: true, enviados: 0 };
            }

            const idsAdmin = admins
                .map((a) => a.id)
                .filter((id) => !pedido.usuarioId || id !== pedido.usuarioId);

            if (!idsAdmin.length) {
                return { success: true, enviados: 0 };
            }

            const { data: dispositivos, error: errorDispositivos } = await supabase
                .from('dispositivos_push')
                .select('expo_push_token')
                .in('usuario_actual_id', idsAdmin)
                .eq('activo', true);

            if (errorDispositivos) {
                console.error('❌ [Notif] Error buscando dispositivos de admins:', errorDispositivos);
                return { success: false, error: errorDispositivos.message };
            }

            const tokens = (dispositivos || [])
                .map((d: any) => d.expo_push_token)
                .filter(esTokenExpoValido);

            if (!tokens.length) {
                console.log('ℹ️ [Notif] No hay tokens Expo válidos para admins');
                return { success: true, enviados: 0 };
            }

            const nombre = pedido.cliente_nombre || 'Cliente';
            const total = pedido.total ? formatearPrecio(pedido.total) : '';
            const cantidad = pedido.cantidad_items
                ? `${pedido.cantidad_items} producto${pedido.cantidad_items !== 1 ? 's' : ''}`
                : '';
            const tipo = pedido.tipo_entrega === 'retiro' ? '🏪 Retiro' : '🛵 Delivery';

            const titulo = `🔔 Nuevo pedido #${pedido.id}`;
            const cuerpo = [nombre, total, cantidad, tipo].filter(Boolean).join(' · ');

            const resultado = await this.enviarNotificacionesMasivas(tokens, titulo, cuerpo, {
                tipo: 'pedido',
                pedidoId: pedido.id,
                esParaAdmin: true,
                screen: 'GestionPedidos',
            });

            console.log('✅ [Notif] Admins notificados:', resultado.resultados);
            return {
                success: resultado.success,
                enviados: resultado.resultados?.exitos ?? 0,
                error: resultado.errores?.[0],
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error notificando admins:', error);
            return { success: false, error: error?.message };
        }
    },

    // ============================================================
    // 🛵 NUEVO: NOTIFICAR AL REPARTIDOR QUE TIENE UN PEDIDO ASIGNADO
    // ============================================================
    async notificarRepartidorPedidoAsignado(
        repartidorId: string,
        pedido: {
            id: number;
            cliente_nombre?: string;
            direccion?: string;
            total?: number;
            distancia_km?: number;
            tiempo_estimado?: number;
        },
    ): Promise<{ success: boolean; enviados?: number; error?: any }> {
        try {
            if (!repartidorId) {
                return { success: false, error: 'Sin repartidor' };
            }

            console.log('🛵 [Notif] Notificando al repartidor', repartidorId, 'pedido #', pedido.id);

            const { data: dispositivos } = await supabase
                .from('dispositivos_push')
                .select('expo_push_token')
                .eq('usuario_actual_id', repartidorId)
                .eq('activo', true);

            const tokens = (dispositivos || [])
                .map((d: any) => d.expo_push_token)
                .filter(esTokenExpoValido);

            if (!tokens.length) {
                console.log('ℹ️ [Notif] Repartidor sin tokens activos');
                return { success: true, enviados: 0 };
            }

            const nombre = pedido.cliente_nombre || 'Cliente';
            const total = pedido.total ? formatearPrecio(pedido.total) : '';
            const distancia = pedido.distancia_km
                ? `${pedido.distancia_km.toFixed(1)} km`
                : '';
            const tiempo = pedido.tiempo_estimado
                ? `${pedido.tiempo_estimado} min`
                : '';

            const titulo = `🛵 Nuevo pedido #${pedido.id}`;
            const cuerpo = [
                nombre,
                distancia,
                tiempo,
                total,
            ].filter(Boolean).join(' · ') || 'Tenés un pedido asignado';

            const resultado = await this.enviarNotificacionesMasivas(tokens, titulo, cuerpo, {
                tipo: 'pedido',
                pedidoId: pedido.id,
                esParaRepartidor: true,
                screen: 'Transmision',
            });

            return {
                success: resultado.success,
                enviados: resultado.resultados?.exitos ?? 0,
                error: resultado.errores?.[0],
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error notificando al repartidor:', error);
            return { success: false, error: error?.message };
        }
    },

    // ============================================================
    // ⚠️ NOTIFICAR A ADMINS SOBRE PROBLEMA REPORTADO
    // ============================================================
    async notificarAdminsProblemaPedido(opts: {
        pedidoId: number;
        motivo: 'cliente_ausente' | 'direccion_incorrecta' | 'cliente_rechazo' | 'otro';
        detalle?: string;
        repartidorNombre?: string;
    }): Promise<{ success: boolean; enviados?: number; error?: any }> {
        try {
            const { pedidoId, motivo, detalle, repartidorNombre } = opts;

            console.log('⚠️ [Notif] Reportando problema en pedido #', pedidoId, '→', motivo);

            const MOTIVOS_TEXTO: Record<string, string> = {
                cliente_ausente: 'Cliente ausente',
                direccion_incorrecta: 'Dirección incorrecta',
                cliente_rechazo: 'Cliente rechazó el pedido',
                otro: 'Otro problema',
            };

            const motivoTexto = MOTIVOS_TEXTO[motivo] || 'Problema reportado';

            const { data: admins } = await supabase
                .from('perfiles')
                .select('id')
                .eq('rol', 'admin');

            if (!admins || !admins.length) {
                return { success: true, enviados: 0 };
            }

            const idsAdmin = admins.map((a) => a.id);

            const { data: dispositivos } = await supabase
                .from('dispositivos_push')
                .select('expo_push_token')
                .in('usuario_actual_id', idsAdmin)
                .eq('activo', true);

            const tokens = (dispositivos || [])
                .map((d: any) => d.expo_push_token)
                .filter(esTokenExpoValido);

            if (!tokens.length) {
                return { success: true, enviados: 0 };
            }

            const titulo = `⚠️ Problema en pedido #${pedidoId}`;
            const cuerpoPartes = [
                motivoTexto,
                repartidorNombre ? `Repartidor: ${repartidorNombre}` : null,
                detalle ? `"${detalle}"` : null,
            ].filter(Boolean);
            const cuerpo = cuerpoPartes.join(' · ');

            const resultado = await this.enviarNotificacionesMasivas(tokens, titulo, cuerpo, {
                tipo: 'pedido',
                pedidoId,
                esParaAdmin: true,
                problema: motivo,
                screen: 'GestionPedidos',
            });

            return {
                success: resultado.success,
                enviados: resultado.resultados?.exitos ?? 0,
                error: resultado.errores?.[0],
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error notificando problema:', error);
            return { success: false, error: error?.message };
        }
    },

    // ============================================================
    // 🎪 NOTIFICAR AL CLIENTE CAMBIO DE ESTADO
    // ============================================================
    async notificarClienteCambioEstado(
        clienteId: string,
        pedidoId: number,
        nuevoEstado: string,
        repartidorNombre?: string,
    ): Promise<{ success: boolean; enviados?: number; error?: any }> {
        try {
            if (!clienteId) return { success: false, error: 'Sin cliente' };

            console.log(`🎪 [Notif] Notificando a cliente ${clienteId} cambio a "${nuevoEstado}"`);

            const textos: Record<string, { titulo: string; cuerpo: string }> = {
                confirmado: {
                    titulo: '🎪 ¡Hey hey!',
                    cuerpo: `Tu pedido #${pedidoId} ya fue confirmado, ¿eh?`,
                },
                preparando: {
                    titulo: '🍔 ¡Manos a la obra!',
                    cuerpo: `Estamos cocinando tu pedido #${pedidoId} como un Krusty de verdad`,
                },
                listo: {
                    titulo: '🎉 ¡Listo, muchacho!',
                    cuerpo: `Tu pedido #${pedidoId} está listo. ¡A comer!`,
                },
                en_camino: {
                    titulo: '🛵 ¡Salió volando!',
                    cuerpo: repartidorNombre
                        ? `Tu pedido #${pedidoId} está en camino con ${repartidorNombre}. Llega en un toque`
                        : `Tu pedido #${pedidoId} está en camino. Llega en un toque`,
                },
                entregado: {
                    titulo: '🎊 ¡Buen provecho!',
                    cuerpo: `Disfrutá tu pedido #${pedidoId}. No te atragantes, ¿eh?`,
                },
                cancelado: {
                    titulo: '😢 ¡Ay, no!',
                    cuerpo: `Tu pedido #${pedidoId} fue cancelado. ¡No llores, volvé a pedir!`,
                },
            };

            const texto = textos[nuevoEstado];
            if (!texto) {
                console.log('ℹ️ [Notif] Estado sin texto definido:', nuevoEstado);
                return { success: true, enviados: 0 };
            }

            try {
                await supabase
                    .from('notificaciones_usuarios')
                    .insert({
                        usuario_id: clienteId,
                        titulo: texto.titulo,
                        mensaje: texto.cuerpo,
                        tipo: 'pedido',
                        leida: false,
                        created_at: new Date().toISOString(),
                    });
            } catch (e) {
                console.warn('⚠️ No se pudo guardar en historial:', e);
            }

            const { data: dispositivos } = await supabase
                .from('dispositivos_push')
                .select('expo_push_token')
                .eq('usuario_actual_id', clienteId)
                .eq('activo', true);

            if (!dispositivos || !dispositivos.length) {
                return { success: true, enviados: 0 };
            }

            const tokens = dispositivos
                .map((d: any) => d.expo_push_token)
                .filter(esTokenExpoValido);

            const resultado = await this.enviarNotificacionesMasivas(
                tokens,
                texto.titulo,
                texto.cuerpo,
                { tipo: 'pedido', pedidoId, screen: 'Seguimiento' },
            );

            return {
                success: resultado.success,
                enviados: resultado.resultados?.exitos ?? 0,
                error: resultado.errores?.[0],
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error notificando al cliente:', error);
            return { success: false, error: error?.message };
        }
    },

    async notificarClienteCerca(clienteId: string, pedidoId: number): Promise<{
        success: boolean;
        enviados?: number;
        error?: any;
    }> {
        try {
            if (!clienteId) return { success: false, error: 'Sin cliente' };

            const titulo = '🤡 ¡Ya casi llega!';
            const mensaje = `Tu pedido #${pedidoId} está a menos de 200 metros. ¡Prepará la mesa, que Krusty no espera ni a la pausa comercial!`;

            try {
                await supabase
                    .from('notificaciones_usuarios')
                    .insert({
                        usuario_id: clienteId,
                        titulo,
                        mensaje,
                        tipo: 'pedido',
                        leida: false,
                        created_at: new Date().toISOString(),
                    });
            } catch (e) {
                console.warn('⚠️ No se pudo guardar en historial (cerca):', e);
            }

            const { data: dispositivos } = await supabase
                .from('dispositivos_push')
                .select('expo_push_token')
                .eq('usuario_actual_id', clienteId)
                .eq('activo', true);

            if (!dispositivos || !dispositivos.length) {
                return { success: true, enviados: 0 };
            }

            const tokens = dispositivos
                .map((d: any) => d.expo_push_token)
                .filter(esTokenExpoValido);

            const resultado = await this.enviarNotificacionesMasivas(tokens, titulo, mensaje, {
                tipo: 'pedido',
                pedidoId,
                screen: 'Seguimiento',
            });

            return {
                success: resultado.success,
                enviados: resultado.resultados?.exitos ?? 0,
                error: resultado.errores?.[0],
            };
        } catch (error: any) {
            console.error('❌ [Notif] Error aviso de cercanía:', error);
            return { success: false, error: error?.message };
        }
    },

    // ============================================================
    // 📥 NOTIFICACIONES
    // ============================================================

    async obtenerNotificacionesOcultas(usuarioId: string): Promise<number[]> {
        try {
            const key = `${NOTIFICACIONES_OCULTAS_KEY}_${usuarioId}`;
            const data = await AsyncStorage.getItem(key);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Error obteniendo ocultas:', error);
            return [];
        }
    },

    async guardarNotificacionesOcultas(usuarioId: string, ids: number[]): Promise<void> {
        try {
            const key = `${NOTIFICACIONES_OCULTAS_KEY}_${usuarioId}`;
            await AsyncStorage.setItem(key, JSON.stringify(ids));
        } catch (error) {
            console.error('Error guardando ocultas:', error);
        }
    },

    async ocultarNotificacion(usuarioId: string, id: number): Promise<boolean> {
        try {
            const ocultas = await this.obtenerNotificacionesOcultas(usuarioId);
            if (!ocultas.includes(id)) {
                ocultas.push(id);
                await this.guardarNotificacionesOcultas(usuarioId, ocultas);
            }
            return true;
        } catch (error) {
            console.error('Error ocultando:', error);
            return false;
        }
    },

    async ocultarTodasNotificaciones(usuarioId: string): Promise<boolean> {
        try {
            const { data, error } = await supabase
                .from('notificaciones_usuarios')
                .select('id')
                .eq('usuario_id', usuarioId);

            if (error) throw error;

            const ids = data?.map((n) => n.id) || [];
            await this.guardarNotificacionesOcultas(usuarioId, ids);
            return true;
        } catch (error) {
            console.error('Error ocultando todas:', error);
            return false;
        }
    },

    async mostrarTodasNotificaciones(usuarioId: string): Promise<void> {
        try {
            const key = `${NOTIFICACIONES_OCULTAS_KEY}_${usuarioId}`;
            await AsyncStorage.removeItem(key);
        } catch (error) {
            console.error('Error mostrando todas:', error);
        }
    },

    async obtenerNotificaciones(usuarioId: string, soloNoLeidas: boolean = false) {
        if (!usuarioId) return [];

        let query = supabase
            .from('notificaciones_usuarios')
            .select('*')
            .eq('usuario_id', usuarioId)
            .order('created_at', { ascending: false });

        if (soloNoLeidas) query = query.eq('leida', false);

        const { data, error } = await query;
        if (error) {
            console.error('Error obteniendo:', error);
            return [];
        }

        const ocultas = await this.obtenerNotificacionesOcultas(usuarioId);
        return data?.filter((n) => !ocultas.includes(n.id)) || [];
    },

    async marcarComoLeida(notificacionId: number): Promise<boolean> {
        const { error } = await supabase
            .from('notificaciones_usuarios')
            .update({ leida: true })
            .eq('id', notificacionId);
        return !error;
    },

    async marcarTodasComoLeidas(usuarioId: string): Promise<boolean> {
        if (!usuarioId) return false;
        const { error } = await supabase
            .from('notificaciones_usuarios')
            .update({ leida: true })
            .eq('usuario_id', usuarioId)
            .eq('leida', false);
        return !error;
    },

    // ============================================================
    // 📊 HISTORIAL (ADMIN)
    // ============================================================

    async guardarNotificacionEnviada(
        titulo: string,
        mensaje: string,
        tipo: string,
        segmento: string,
        enviados: number,
    ) {
        try {
            const { data, error } = await supabase.rpc('guardar_notificacion_enviada', {
                p_titulo: titulo,
                p_mensaje: mensaje,
                p_tipo: tipo,
                p_segmento: segmento,
                p_enviados: enviados,
            });
            return { success: !error, data };
        } catch (error) {
            console.error('❌ Error:', error);
            return { success: false };
        }
    },

    async guardarNotificacionesMultiples(
        usuariosIds: string[],
        titulo: string,
        mensaje: string,
        tipo: string,
        imagenUrl?: string,
    ) {
        if (!usuariosIds?.length) return { success: false, error: 'No hay usuarios' };
        try {
            const { error } = await supabase.rpc('guardar_notificaciones_multiples', {
                p_usuarios_ids: usuariosIds,
                p_titulo: titulo,
                p_mensaje: mensaje,
                p_tipo: tipo,
                p_imagen_url: imagenUrl || null,
            });
            return { success: !error, error };
        } catch (error) {
            return { success: false, error };
        }
    },

    async obtenerHistorial() {
        try {
            const { data, error } = await supabase
                .from('notificaciones_enviadas')
                .select('*')
                .order('creado_en', { ascending: false })
                .limit(20);
            return { success: !error, data: data || [] };
        } catch (error) {
            return { success: false, data: [] };
        }
    },

    async obtenerNotificacionesAdmin(adminId: string, soloNoLeidas: boolean = false) {
        if (!adminId) return [];

        let query = supabase
            .from('notificaciones_usuarios')
            .select('*')
            .eq('usuario_id', adminId)
            .order('created_at', { ascending: false });

        if (soloNoLeidas) query = query.eq('leida', false);

        const { data, error } = await query;
        if (error) console.error('Error:', error);
        return data || [];
    },

    async eliminarNotificacion(notificacionId: number): Promise<boolean> {
        console.warn('⚠️ eliminarNotificacion deprecado. Usar ocultarNotificacion.');
        const { error } = await supabase
            .from('notificaciones_usuarios')
            .delete()
            .eq('id', notificacionId);
        return !error;
    },

    // ============================================================
    // 📊 CONTADORES
    // ============================================================

    async contarDispositivosActivos(): Promise<number> {
        try {
            const { count } = await supabase
                .from('dispositivos_push')
                .select('*', { count: 'exact', head: true })
                .eq('activo', true);
            return count || 0;
        } catch {
            return 0;
        }
    },

    async contarUsuariosAlcanzables(): Promise<number> {
        try {
            const { data } = await supabase
                .from('dispositivos_push')
                .select('usuario_actual_id')
                .eq('activo', true)
                .not('usuario_actual_id', 'is', null);

            const usuariosUnicos = new Set(data?.map((d: any) => d.usuario_actual_id));
            return usuariosUnicos.size;
        } catch {
            return 0;
        }
    },
};
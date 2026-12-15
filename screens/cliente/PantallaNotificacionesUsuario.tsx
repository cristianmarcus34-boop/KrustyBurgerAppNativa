// screens/cliente/PantallaNotificacionesUsuario.tsx
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
    Image,
    Modal,
    useWindowDimensions,
    Linking,
} from 'react-native';
import { AppAlert as Alert } from '../../components/Toast';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { notificacionService } from '../../services/notificacionService';
import { tiendaAutenticacion } from '../../stores/tiendaAutenticacion';
import { TOKENS } from '../../lib/colores';
import { useColores, type PaletaTema } from '../../lib/theme';
import { FUENTES } from '../../lib/fuentes';
import { verificarPermisosActuales } from '../../utils/permisosHelper';

// ============================================================
// 🎯 HOOK RESPONSIVE
// ============================================================
const useResponsive = () => {
    const { width, height } = useWindowDimensions();
    const isTablet = width >= 768;
    const isDesktop = width >= 1024;
    const isSmallPhone = width < 375;

    const getValor = useCallback((valores: { tablet: any; normal: any; small: any }) => {
        if (isDesktop || isTablet) return valores.tablet;
        if (isSmallPhone) return valores.small;
        return valores.normal;
    }, [isDesktop, isTablet, isSmallPhone]);

    const spacing = (base: number) => {
        if (isTablet) return base * 1.5;
        if (isSmallPhone) return base * 0.75;
        return base;
    };

    return { isTablet, isDesktop, isSmallPhone, width, height, getValor, spacing };
};

// ✅ FUNCIONES PARA TIPOS DE NOTIFICACIONES
const getIconForTipo = (tipo: string) => {
    const map: any = {
        promocion: '🎉',
        oferta: '💰',
        recompensa: '🎁',
        sistema: '⚙️',
        pedido: '📦',
    };
    return map[tipo] || '📱';
};

const getColorForTipo = (tipo: string, colores: PaletaTema) => {
    const map: any = {
        promocion: colores.accentSecondary,
        oferta: colores.success,
        recompensa: colores.rosa,
        sistema: colores.info,
        pedido: colores.accent,
    };
    return map[tipo] || colores.textTertiary;
};

export default function PantallaNotificacionesUsuario(props: any) {
    // ✅ NUEVO: traemos sesion y cargando del store
    const { perfil, sesion, cargando: cargandoAuth } = tiendaAutenticacion();
    const responsive = useResponsive();
    const insets = useSafeAreaInsets();
    const colores = useColores();
    const styles = useMemo(() => crearEstilos(colores), [colores]);
    const [notificaciones, setNotificaciones] = useState<any[]>([]);
    const [notificacionesOcultas, setNotificacionesOcultas] = useState<number[]>([]);
    const [cargando, setCargando] = useState(true);
    const [refrescando, setRefrescando] = useState(false);
    const [notificacionesPermitidas, setNotificacionesPermitidas] = useState(false);
    const [cargandoPermisos, setCargandoPermisos] = useState(false);

    // ✅ Estados para el modal
    const [modalVisible, setModalVisible] = useState(false);
    const [notificacionAOcultar, setNotificacionAOcultar] = useState<number | null>(null);
    const [ocultandoTodas, setOcultandoTodas] = useState(false);

    // ============================================================
    // 🔒 GUARD DE SESIÓN
    // ============================================================
    useEffect(() => {
        if (!cargandoAuth && !sesion) {
            console.log('🔒 [Notificaciones] Sin sesión → redirigiendo a Login');

            Alert.alert(
                'Iniciá sesión',
                'Necesitás una cuenta para ver tus notificaciones.',
                [
                    {
                        text: 'Volver',
                        style: 'cancel',
                        onPress: () => props.navigation.goBack(),
                    },
                    {
                        text: 'Iniciar sesión',
                        onPress: () => props.navigation.replace('Login'),
                    },
                    {
                        text: 'Registrarme',
                        onPress: () => props.navigation.replace('Registro'),
                    },
                ],
                { cancelable: false }
            );
        }
    }, [sesion, cargandoAuth]);

    // ✅ FIX: Ahora depende de perfil?.id
    useFocusEffect(
        useCallback(() => {
            if (perfil?.id) {
                cargarNotificaciones();
            }
        }, [perfil?.id])
    );

    useFocusEffect(
        useCallback(() => {
            let activa = true;
            void verificarPermisosActuales().then(({ notificaciones }) => {
                if (activa) setNotificacionesPermitidas(notificaciones);
            });
            return () => {
                activa = false;
            };
        }, [])
    );

    // ✅ FIX: Si cambia perfil, resetea y recarga
    useEffect(() => {
        if (!perfil?.id) {
            setNotificaciones([]);
            setNotificacionesOcultas([]);
            setCargando(false);
            return;
        }
        cargarNotificaciones();
    }, [perfil?.id]);

    const cargarNotificaciones = async () => {
        if (!perfil?.id) {
            setCargando(false);
            return;
        }

        setCargando(true);
        try {
            const data = await notificacionService.obtenerNotificaciones(perfil.id);
            const ocultas = await notificacionService.obtenerNotificacionesOcultas(perfil.id);

            setNotificaciones(data);
            setNotificacionesOcultas(ocultas);
        } catch (error) {
            console.error('Error cargando notificaciones:', error);
        } finally {
            setCargando(false);
            setRefrescando(false);
        }
    };

    const activarNotificaciones = async () => {
        if (!perfil?.id || cargandoPermisos) return;
        setCargandoPermisos(true);

        try {
            const permisoConcedido = await notificacionService.solicitarPermisos();
            if (!permisoConcedido) {
                setNotificacionesPermitidas(false);
                Alert.alert(
                    'Activá las notificaciones',
                    'Podés habilitarlas desde los ajustes de tu dispositivo para recibir avisos de pedidos, referidos y ofertas.',
                    [
                        { text: 'Ahora no', style: 'cancel' },
                        {
                            text: 'Abrir ajustes',
                            onPress: () => {
                                void Linking.openSettings().catch((error) => {
                                    console.error('Error abriendo ajustes de notificaciones:', error);
                                    Alert.alert('No se pudieron abrir los ajustes', 'Revisá los permisos desde la configuración del dispositivo.');
                                });
                            },
                        },
                    ],
                );
                return;
            }

            const tokenRegistrado = await notificacionService.registrarToken(perfil.id);
            if (!tokenRegistrado) {
                throw new Error('No pudimos registrar este dispositivo para recibir notificaciones.');
            }

            setNotificacionesPermitidas(true);
            Alert.alert('¡Listo!', 'Las notificaciones quedaron activadas en este dispositivo.');
        } catch (error) {
            console.error('Error activando notificaciones:', error);
            Alert.alert(
                'No se pudieron activar',
                error instanceof Error ? error.message : 'Intentá nuevamente en unos minutos.',
            );
        } finally {
            setCargandoPermisos(false);
        }
    };

    const marcarComoLeida = async (id: number) => {
        await notificacionService.marcarComoLeida(id);
        cargarNotificaciones();
    };

    const marcarTodasComoLeidas = async () => {
        if (!perfil?.id) return;
        await notificacionService.marcarTodasComoLeidas(perfil.id);
        cargarNotificaciones();
        Alert.alert('✅ Leídas', 'Todas las notificaciones fueron marcadas como leídas.');
    };

    const ocultarNotificacion = async (id: number) => {
        if (!perfil?.id) return;
        const exito = await notificacionService.ocultarNotificacion(perfil.id, id);
        if (exito) {
            setNotificaciones(prev => prev.filter(n => n.id !== id));
            setNotificacionesOcultas(prev => [...prev, id]);
            Alert.alert('🙈 Ocultada', 'La notificación fue ocultada para ti.');
        } else {
            Alert.alert('❌ Error', 'No se pudo ocultar la notificación');
        }
        setModalVisible(false);
        setNotificacionAOcultar(null);
    };

    const ocultarTodasNotificaciones = async () => {
        if (!perfil?.id) return;
        setOcultandoTodas(true);
        const exito = await notificacionService.ocultarTodasNotificaciones(perfil.id);
        setOcultandoTodas(false);
        if (exito) {
            const ids = notificaciones.map(n => n.id);
            setNotificaciones([]);
            setNotificacionesOcultas(prev => [...prev, ...ids]);
            Alert.alert('🙈 Ocultadas', 'Todas las notificaciones fueron ocultadas.');
        } else {
            Alert.alert('❌ Error', 'No se pudieron ocultar las notificaciones');
        }
    };

    const restaurarTodasNotificaciones = async () => {
        if (!perfil?.id) return;
        await notificacionService.mostrarTodasNotificaciones(perfil.id);
        setNotificacionesOcultas([]);
        cargarNotificaciones();
        Alert.alert('👀 Restauradas', 'Todas las notificaciones ocultas fueron restauradas.');
    };

    const confirmarOcultar = (id: number) => {
        setNotificacionAOcultar(id);
        setModalVisible(true);
    };

    const confirmarOcultarTodas = () => {
        Alert.alert(
            '🙈 Ocultar todas',
            '¿Quieres ocultar todas las notificaciones? Podrás restaurarlas después.',
            [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Ocultar todas', style: 'destructive', onPress: ocultarTodasNotificaciones }
            ]
        );
    };

    const noLeidas = notificaciones.filter(n => !n.leida).length;

    const isTablet = responsive.isTablet;
    const isSmallPhone = responsive.isSmallPhone;
    const paddingHorizontal = isTablet ? 40 : isSmallPhone ? 12 : 16;
    const tituloSize = isTablet ? 28 : isSmallPhone ? 20 : 24;

    // ============================================================
    // 🔒 RENDER TEMPRANO: invitado o cargando auth → spinner
    // ============================================================
    if (cargandoAuth || !sesion) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colores.accent} />
                <Text style={[styles.loadingText, { color: colores.textSecondary }]}>
                    {cargandoAuth ? 'Verificando sesión...' : 'Redirigiendo...'}
                </Text>
            </View>
        );
    }

    if (cargando) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colores.accent} />
                <Text style={[styles.loadingText, { color: colores.textSecondary }]}>
                    Cargando notificaciones...
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={[colores.gradientStart, colores.gradientEnd]}
                style={styles.backgroundGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />

            {/* ✅ HEADER */}
            <View style={[
                styles.header,
                {
                    paddingTop: insets.top + 16,
                    paddingHorizontal: paddingHorizontal,
                    paddingBottom: isTablet ? 16 : 12,
                }
            ]}>
                <TouchableOpacity onPress={() => props.navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={isTablet ? 28 : 24} color={colores.surface} />
                </TouchableOpacity>

                <Text style={[styles.title, { fontSize: tituloSize, color: colores.surface }]}>
                    🔔 Notificaciones
                </Text>

                <View style={styles.headerActions}>
                    <TouchableOpacity onPress={cargarNotificaciones} style={styles.iconButton}>
                        <Ionicons name="refresh" size={isTablet ? 24 : 20} color={colores.surface} />
                    </TouchableOpacity>

                    {notificaciones.length > 0 && (
                        <TouchableOpacity onPress={confirmarOcultarTodas} style={styles.iconButton}>
                            <Ionicons name="eye-off-outline" size={isTablet ? 24 : 20} color={colores.surface} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* ✅ CONTADOR DE NO LEÍDAS */}
            {noLeidas > 0 && (
                <View style={[
                    styles.counterContainer,
                    {
                        backgroundColor: colores.accent + '15',
                        borderBottomColor: colores.accent + '20',
                        paddingHorizontal: paddingHorizontal,
                        paddingVertical: isTablet ? 10 : 8,
                    }
                ]}>
                    <Text style={[styles.counterText, { color: colores.textSecondary, fontSize: isTablet ? 14 : 13 }]}>
                        🔔 {noLeidas} notificación{noLeidas !== 1 ? 'es' : ''} sin leer
                    </Text>
                    <TouchableOpacity onPress={marcarTodasComoLeidas} activeOpacity={0.7}>
                        <Text style={[styles.markAllText, { color: colores.accent, fontSize: isTablet ? 13 : 12 }]}>
                            Marcar todas como leídas
                        </Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* ✅ OPCIONES DE RECUPERACIÓN */}
            {notificacionesOcultas.length > 0 && (
                <TouchableOpacity
                    style={[
                        styles.restaurarContainer,
                        {
                            backgroundColor: colores.verde + '15',
                            borderBottomColor: colores.verde + '20',
                            paddingHorizontal: paddingHorizontal,
                            paddingVertical: isTablet ? 10 : 8,
                        }
                    ]}
                    onPress={restaurarTodasNotificaciones}
                    activeOpacity={0.7}
                >
                    <Ionicons name="refresh-circle-outline" size={isTablet ? 22 : 18} color={colores.verde} />
                    <Text style={[styles.restaurarTexto, { color: colores.verde, fontSize: isTablet ? 14 : 13 }]}>
                        Restaurar {notificacionesOcultas.length} notificación{notificacionesOcultas.length !== 1 ? 'es' : ''} oculta{notificacionesOcultas.length !== 1 ? 's' : ''}
                    </Text>
                </TouchableOpacity>
            )}

            {/* ✅ LISTA DE NOTIFICACIONES */}
            <ScrollView
                contentContainerStyle={[
                    styles.scroll,
                    {
                        paddingHorizontal: paddingHorizontal,
                        paddingBottom: insets.bottom + 20,
                        paddingTop: isTablet ? 8 : 4,
                    }
                ]}
                refreshControl={
                    <RefreshControl
                        refreshing={refrescando}
                        onRefresh={cargarNotificaciones}
                        tintColor={colores.accent}
                        colors={[colores.accent]}
                    />
                }
                showsVerticalScrollIndicator={false}
            >
                {!notificacionesPermitidas && (
                    <View
                        style={[
                            styles.permissionBanner,
                            {
                                backgroundColor: colores.surface,
                                borderColor: colores.accent + '35',
                                shadowColor: colores.cardShadow,
                            },
                        ]}
                    >
                        <View style={styles.permissionBannerHeader}>
                            <View
                                style={[
                                    styles.permissionBannerIcon,
                                    { backgroundColor: colores.accent + '15' },
                                ]}
                            >
                                <Ionicons name="notifications-outline" size={20} color={colores.accent} />
                            </View>
                            <View style={styles.permissionBannerCopy}>
                                <Text style={[styles.permissionBannerTitle, { color: colores.text }]}>
                                    Activá las notificaciones para no perderte nada
                                </Text>
                                <Text style={[styles.permissionBannerText, { color: colores.textSecondary }]}>
                                    Te avisamos de pedidos en camino, puntos por invitar amigos y ofertas especiales.
                                </Text>
                            </View>
                        </View>
                        <TouchableOpacity
                            style={[styles.permissionBannerButton, { backgroundColor: colores.accent }]}
                            onPress={activarNotificaciones}
                            disabled={cargandoPermisos}
                            accessibilityRole="button"
                            accessibilityLabel="Activar notificaciones push"
                            activeOpacity={0.8}
                        >
                            {cargandoPermisos ? (
                                <ActivityIndicator size="small" color={colores.blanco} />
                            ) : (
                                <Ionicons name="notifications" size={18} color={colores.blanco} />
                            )}
                            <Text style={[styles.permissionBannerButtonText, { color: colores.blanco }]}>
                                {cargandoPermisos ? 'Activando...' : 'Activar notificaciones'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {notificaciones.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="notifications-off-outline" size={isTablet ? 80 : 60} color={colores.textTertiary + '40'} />
                        <Text style={[styles.emptyText, { fontSize: isTablet ? 20 : isSmallPhone ? 16 : 18, color: colores.text }]}>
                            No tienes notificaciones
                        </Text>
                        <Text style={[styles.emptySubtext, { fontSize: isTablet ? 15 : isSmallPhone ? 12 : 13, color: colores.textSecondary }]}>
                            {notificacionesOcultas.length > 0
                                ? `Tienes ${notificacionesOcultas.length} ocultas. Toca arriba para restaurarlas.`
                                : '¡Estás al día! 🎉'}
                        </Text>
                    </View>
                ) : (
                    notificaciones.map((item) => {
                        const hasImage = item.imagen_url || item.imagen;
                        const imageUrl = item.imagen_url || item.imagen;
                        const tipoColor = getColorForTipo(item.tipo, colores);

                        return (
                            <View
                                key={item.id}
                                style={[
                                    styles.notificacionItem,
                                    !item.leida && styles.notificacionNoLeida,
                                    {
                                        backgroundColor: colores.surface,
                                        borderColor: !item.leida ? tipoColor + '30' : colores.border,
                                        borderRadius: isTablet ? 16 : isSmallPhone ? 10 : 12,
                                        shadowColor: colores.cardShadow,
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 1,
                                        shadowRadius: 4,
                                        elevation: 2,
                                    }
                                ]}
                            >
                                <TouchableOpacity
                                    style={styles.notificacionContent}
                                    onPress={() => marcarComoLeida(item.id)}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.notificacionHeader}>
                                        <View style={styles.notificacionTipo}>
                                            <Text style={[styles.notificacionIcono, { fontSize: isTablet ? 18 : 16 }]}>
                                                {getIconForTipo(item.tipo)}
                                            </Text>
                                            <Text style={[styles.notificacionTipoText, { color: tipoColor, fontSize: isTablet ? 12 : 11 }]}>
                                                {item.tipo.toUpperCase()}
                                            </Text>
                                        </View>
                                        <View style={styles.notificacionHeaderRight}>
                                            {!item.leida && <View style={[styles.notificacionNoLeidaDot, { backgroundColor: tipoColor }]} />}
                                            <TouchableOpacity
                                                onPress={() => confirmarOcultar(item.id)}
                                                style={styles.ocultarButton}
                                                activeOpacity={0.7}
                                            >
                                                <Ionicons name="eye-off-outline" size={isTablet ? 20 : 18} color={colores.textTertiary} />
                                            </TouchableOpacity>
                                        </View>
                                    </View>

                                    {hasImage && (
                                        <View style={[
                                            styles.bannerContainer,
                                            {
                                                borderRadius: isTablet ? 10 : isSmallPhone ? 6 : 8,
                                                borderColor: colores.border,
                                                backgroundColor: colores.surfaceHover,
                                            }
                                        ]}>
                                            <Image
                                                source={{ uri: imageUrl }}
                                                style={styles.bannerImage}
                                                resizeMode="cover"
                                            />
                                        </View>
                                    )}

                                    <Text style={[styles.notificacionTitulo, { fontSize: isTablet ? 16 : isSmallPhone ? 14 : 15, color: colores.text }]}>
                                        {item.titulo}
                                    </Text>
                                    <Text style={[styles.notificacionMensaje, { fontSize: isTablet ? 14 : isSmallPhone ? 12 : 13, color: colores.textSecondary }]}>
                                        {item.mensaje}
                                    </Text>
                                    <Text style={[styles.notificacionFecha, { fontSize: isTablet ? 12 : isSmallPhone ? 10 : 11, color: colores.textTertiary }]}>
                                        {new Date(item.created_at).toLocaleDateString('es-AR', {
                                            day: '2-digit',
                                            month: 'short',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        );
                    })
                )}
            </ScrollView>

            {/* ✅ MODAL DE CONFIRMACIÓN */}
            <Modal
                visible={modalVisible}
                transparent
                animationType="fade"
                statusBarTranslucent={true}
            >
                <View style={styles.modalOverlay}>
                    <View style={[
                        styles.modalContainer,
                        {
                            backgroundColor: colores.surface,
                            borderRadius: isTablet ? 24 : 20,
                            padding: isTablet ? 32 : 24,
                            maxWidth: isTablet ? 400 : 340,
                            borderColor: colores.border,
                        }
                    ]}>
                        <View style={[
                            styles.modalIconContainer,
                            {
                                backgroundColor: colores.accent + '15',
                                width: isTablet ? 72 : 64,
                                height: isTablet ? 72 : 64,
                                borderRadius: isTablet ? 36 : 32,
                            }
                        ]}>
                            <Ionicons name="eye-off-outline" size={isTablet ? 52 : 48} color={colores.accent} />
                        </View>
                        <Text style={[styles.modalTitle, { fontSize: isTablet ? 20 : 18, color: colores.text }]}>
                            Ocultar notificación
                        </Text>
                        <Text style={[styles.modalMessage, { fontSize: isTablet ? 15 : 14, color: colores.textSecondary }]}>
                            Esta notificación se ocultará solo para ti. Podrás restaurarla después.
                        </Text>
                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[
                                    styles.modalButton,
                                    styles.modalButtonCancel,
                                    {
                                        backgroundColor: colores.surfaceHover,
                                        borderColor: colores.border,
                                        borderRadius: isTablet ? 14 : 12,
                                        paddingVertical: isTablet ? 14 : 12,
                                    }
                                ]}
                                onPress={() => {
                                    setModalVisible(false);
                                    setNotificacionAOcultar(null);
                                }}
                                activeOpacity={0.7}
                            >
                                <Text style={[styles.modalButtonCancelText, { fontSize: isTablet ? 15 : 14, color: colores.textSecondary }]}>
                                    Cancelar
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.modalButton,
                                    styles.modalButtonOcultar,
                                    {
                                        backgroundColor: colores.accent,
                                        borderRadius: isTablet ? 14 : 12,
                                        paddingVertical: isTablet ? 14 : 12,
                                    }
                                ]}
                                onPress={() => {
                                    if (notificacionAOcultar !== null) {
                                        ocultarNotificacion(notificacionAOcultar);
                                    }
                                }}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="eye-off-outline" size={isTablet ? 20 : 18} color={colores.surface} />
                                <Text style={[styles.modalButtonOcultarText, { fontSize: isTablet ? 15 : 14, color: colores.surface }]}>
                                    Ocultar
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ✅ INDICADOR DE CARGA */}
            {ocultandoTodas && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color={colores.accent} />
                    <Text style={[styles.loadingOverlayText, { color: colores.textSecondary, fontSize: 14 }]}>
                        Ocultando notificaciones...
                    </Text>
                </View>
            )}
        </View>
    );
}

// ============================================================
// 🎨 ESTILOS ADAPTADOS AL TEMA
// ============================================================
const crearEstilos = (colores: PaletaTema) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colores.fondo,
    },
    backgroundGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colores.fondo,
    },
    loadingText: {
        fontFamily: FUENTES.display,
        marginTop: 12,
        opacity: 0.6,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: colores.surface + '10',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    iconButton: {
        padding: 8,
    },
    backButton: {
        padding: 4,
    },
    title: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        flex: 1,
        textAlign: 'center',
        letterSpacing: 0.5,
    },
    markAllText: {
        fontFamily: FUENTES.regular,
        fontWeight: '500',
        opacity: 0.8,
    },
    scroll: {
        flexGrow: 1,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        marginTop: 12,
        textAlign: 'center',
    },
    emptySubtext: {
        fontFamily: FUENTES.regular,
        textAlign: 'center',
        marginTop: 4,
        opacity: 0.6,
    },
    notificacionItem: {
        marginBottom: 10,
        borderWidth: 1,
        overflow: 'hidden',
    },
    notificacionContent: {
        padding: 16,
    },
    notificacionNoLeida: {
        borderWidth: 2,
    },
    notificacionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    notificacionHeaderRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    notificacionTipo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    notificacionIcono: {
        fontWeight: 'bold',
    },
    notificacionTipoText: {
        fontFamily: FUENTES.regular,
        fontWeight: 'bold',
        opacity: 0.8,
    },
    notificacionNoLeidaDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    ocultarButton: {
        padding: 4,
    },
    notificacionTitulo: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        marginBottom: 4,
    },
    notificacionMensaje: {
        fontFamily: FUENTES.regular,
        marginBottom: 6,
        opacity: 0.7,
    },
    notificacionFecha: {
        fontFamily: FUENTES.regular,
        opacity: 0.4,
    },
    bannerContainer: {
        marginTop: 8,
        marginBottom: 10,
        overflow: 'hidden',
        borderWidth: 1,
        width: '100%',
        aspectRatio: 16 / 9,
    },
    bannerImage: {
        width: '100%',
        height: '100%',
    },
    counterContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    counterText: {
        fontFamily: FUENTES.regular,
        fontWeight: '500',
        opacity: 0.8,
    },
    restaurarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderBottomWidth: 1,
        gap: 8,
    },
    restaurarTexto: {
        fontFamily: FUENTES.regular,
        fontWeight: '500',
    },
    permissionBanner: {
        marginBottom: TOKENS.spacing.md,
        padding: TOKENS.spacing.md,
        borderWidth: 1,
        borderRadius: TOKENS.radius.lg,
        ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
    },
    permissionBannerHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: TOKENS.spacing.sm,
    },
    permissionBannerIcon: {
        width: TOKENS.spacing.xl,
        height: TOKENS.spacing.xl,
        borderRadius: TOKENS.radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
    permissionBannerCopy: {
        flex: 1,
        gap: TOKENS.spacing.xs,
    },
    permissionBannerTitle: {
        fontFamily: FUENTES.display,
        fontSize: TOKENS.typography.fontSize.md,
        lineHeight: TOKENS.typography.lineHeight.md,
    },
    permissionBannerText: {
        fontFamily: FUENTES.regular,
        fontSize: TOKENS.typography.fontSize.sm,
        lineHeight: TOKENS.typography.lineHeight.md,
    },
    permissionBannerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: TOKENS.spacing.sm,
        marginTop: TOKENS.spacing.md,
        paddingVertical: TOKENS.spacing.sm,
        paddingHorizontal: TOKENS.spacing.md,
        borderRadius: TOKENS.radius.md,
    },
    permissionBannerButtonText: {
        fontFamily: FUENTES.display,
        fontSize: TOKENS.typography.fontSize.sm,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        width: '90%',
        alignItems: 'center',
        borderWidth: 1,
    },
    modalIconContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    modalTitle: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        marginBottom: 8,
    },
    modalMessage: {
        fontFamily: FUENTES.regular,
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 20,
        opacity: 0.8,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    modalButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 6,
        borderWidth: 1,
    },
    modalButtonCancel: {
        borderWidth: 1,
    },
    modalButtonCancelText: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
    },
    modalButtonOcultar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    modalButtonOcultarText: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
    },
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999,
    },
    loadingOverlayText: {
        fontFamily: FUENTES.regular,
        marginTop: 12,
        opacity: 0.7,
    },
});
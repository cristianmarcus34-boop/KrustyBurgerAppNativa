// screens/PantallaBienvenida.tsx - V4 FRANQUICIA + AYUDA + ESTADO DE APERTURA
import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    useWindowDimensions,
    ScrollView,
    Animated,
    Image,
    Linking,
    Modal,
    Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Colores, Sizes } from '../lib/colores';
import { FUENTES, TAMANOS_DISPLAY } from '../lib/fuentes';
import { tiendaAutenticacion } from '../stores/tiendaAutenticacion';
import OnboardingPerfilFlow from '../components/OnboardingPerfilFlow';
import { useEstadoApertura } from '../utils/horarioAtencion';
import { useTema } from '../lib/theme';

const logoImage = require('../assets/logo-krusty.png');

// 📱 Número de soporte (cambialo por el real)
const TELEFONO_SOPORTE = '5491138305837'; // sin +, sin espacios

export default function PantallaBienvenida({ navigation }: any) {
    const { width: winWidth, height: winHeight } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const { esOscuro, tema, toggleTema } = useTema();
    const colorFondo = esOscuro ? '#0D0D0D' : (Colores.fondoClaro || '#F5F2ED');
    const colorSuperficie = tema.colors.surface;
    const colorTexto = tema.colors.text;
    const colorBorde = tema.colors.border;

    const { perfil, sesion, actualizarPerfil } = tiendaAutenticacion();

    // ✅ Estado de apertura dinámico (se actualiza cada minuto)
    const estadoApertura = useEstadoApertura();

    const [featureExpandido, setFeatureExpandido] = useState<number | null>(null);
    const [mostrarOnboarding, setMostrarOnboarding] = useState(false);
    const [mostrarModalAyuda, setMostrarModalAyuda] = useState(false);
    const pantallaCompacta = winHeight - insets.top - insets.bottom < 650;

    // ✅ Animaciones
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.92)).current;
    const translateY = useRef(new Animated.Value(50)).current;
    const logoScale = useRef(new Animated.Value(0.8)).current;

    // ✅ Features como pilares de franquicia
    const pilares = [
        {
            icon: 'restaurant',
            titulo: 'Hamburguesas premium',
            desc: 'Carne 100% de primera calidad',
            color: Colores.secundario,
            iconBg: Colores.secundario + '15',
            badge: null,
        },
        {
            icon: 'star',
            titulo: 'Puntos Krusty',
            desc: 'Ganá y canjeá recompensas',
            color: Colores.primario,
            iconBg: Colores.primario + '15',
            badge: '+500 pts',
        },
        {
            icon: 'bicycle',
            titulo: 'Delivery en vivo',
            desc: 'Seguí tu pedido en tiempo real',
            color: Colores.verdeKrusty,
            iconBg: Colores.verdeKrusty + '15',
            badge: null,
        },
        {
            icon: 'shield-checkmark',
            titulo: 'Pago seguro',
            desc: 'Efectivo, transferencia o QR',
            color: Colores.azulHomero,
            iconBg: Colores.azulHomero + '15',
            badge: null,
        },
    ];

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 10,
                tension: 50,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: 0,
                duration: 700,
                useNativeDriver: true,
            }),
            Animated.spring(logoScale, {
                toValue: 1,
                friction: 8,
                tension: 40,
                delay: 200,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    // ✅ Detectar registro reciente y disparar onboarding
    useEffect(() => {
        if (!sesion || !perfil?.id) return;

        const creado = (perfil as any)?.created_at;
        if (creado) {
            const minutos = (Date.now() - new Date(creado).getTime()) / 60000;
            if (minutos < 5) {
                setMostrarOnboarding(true);
            }
        }
    }, [sesion, perfil?.id]);

    const isTablet = winWidth >= 768;
    const isSmallPhone = winWidth < 375;

    // ✅ Tamaños
    const logoSize = isTablet ? 140 : pantallaCompacta ? 80 : isSmallPhone ? 100 : 115;
    const buttonTextSize = isTablet ? 16 : isSmallPhone ? 13 : 15;
    const buttonPadding = isTablet ? 14 : pantallaCompacta || isSmallPhone ? 9 : 12;
    const featureIconSize = isTablet ? 26 : isSmallPhone ? 20 : 22;
    const paddingHorizontal = isTablet ? 48 : isSmallPhone ? 20 : 24;
    const paddingTop = insets.top + (isTablet ? 24 : pantallaCompacta ? 8 : 16);

    const abrirWebAgencia = async () => {
        const url = 'https://www.agenciadigitalpowa.com.ar';
        try {
            const supported = await Linking.canOpenURL(url);
            if (supported) {
                await Linking.openURL(url);
            } else {
                console.log("No se puede abrir la URL: " + url);
            }
        } catch (error) {
            console.error("Error al abrir el enlace:", error);
        }
    };

    const handleGuardarDatoOnboarding = async (
        campo: 'telefono' | 'fecha_nacimiento',
        valor: string,
    ) => {
        const resultado = await actualizarPerfil({ [campo]: valor } as any);
        if (!resultado.success) {
            throw new Error(resultado.error || 'No se pudo guardar');
        }
    };

    // 🆕 Abrir WhatsApp con mensaje pre-cargado
    const abrirWhatsAppSoporte = async (mensaje: string) => {
        setMostrarModalAyuda(false);
        const texto = encodeURIComponent(mensaje);
        const url = `https://wa.me/${TELEFONO_SOPORTE}?text=${texto}`;
        try {
            const supported = await Linking.canOpenURL(url);
            if (supported) {
                await Linking.openURL(url);
            } else {
                console.warn('No se puede abrir WhatsApp');
            }
        } catch (error) {
            console.error('Error abriendo WhatsApp:', error);
        }
    };

    // 🆕 Handlers del modal de ayuda
    const handleHacerPedido = () => {
        setMostrarModalAyuda(false);
        navigation.navigate('Principal', { screen: 'Menu' });
    };

    const handleProblemaApp = () => {
        abrirWhatsAppSoporte('Hola, necesito ayuda con la app de Krusty Burger.');
    };

    const handleConsultarPedido = () => {
        abrirWhatsAppSoporte('Hola, quiero consultar por mi pedido.');
    };

    return (
        <View style={[estilos.contenedor, { backgroundColor: colorFondo }]}>
            {/* ✅ Fondo con gradiente suave */}
            <LinearGradient
                colors={esOscuro ? ['#0D0D0D', '#171717', '#0D0D0D'] : [Colores.fondoClaro || '#F5F2ED', '#FFFFFF', Colores.fondoClaro || '#F5F2ED']}
                style={estilos.fondoGradiente}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />

            {/* ✅ Textura sutil de puntos */}
            <View pointerEvents="none" style={[estilos.texturaPuntos, { opacity: esOscuro ? 0.18 : 1 }]}>
                {Array.from({ length: 30 }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            estilos.puntoTextura,
                            {
                                top: `${(i * 13) % 100}%`,
                                left: `${(i * 27) % 100}%`,
                                opacity: 0.06,
                            },
                        ]}
                    />
                ))}
            </View>

            {/* 🆕 BOTÓN DE AYUDA (reemplaza el selector de idioma) */}
            <TouchableOpacity
                style={[estilos.ayudaSelector, { top: insets.top + 16, backgroundColor: colorSuperficie, borderColor: colorBorde }]}
                onPress={() => setMostrarModalAyuda(true)}
                activeOpacity={0.7}
            >
                <Ionicons name="help-circle-outline" size={18} color={colorTexto} />
                <Text style={[estilos.ayudaSelectorTexto, { color: colorTexto }]}>Ayuda</Text>
            </TouchableOpacity>

            <ScrollView
                contentContainerStyle={[
                    estilos.scroll,
                    {
                        paddingHorizontal: paddingHorizontal,
                        paddingTop: paddingTop,
                        paddingBottom: insets.bottom + 24,
                        justifyContent: pantallaCompacta ? 'flex-start' : 'center',
                    }
                ]}
                showsVerticalScrollIndicator={false}
                bounces={false}
            >
                {/* ✅ HEADER DE FRANQUICIA */}
                <Animated.View
                    style={[
                        estilos.headerFranquicia,
                        {
                            opacity: fadeAnim,
                            transform: [{ scale: logoScale }, { translateY: translateY }],
                            marginBottom: isTablet ? 24 : pantallaCompacta ? 12 : 20,
                        }
                    ]}
                >
                    {/* Selector de tema a la izquierda del logo */}
                    <View style={estilos.logoConTemaRow}>
                        <TouchableOpacity
                            onPress={() => { void toggleTema(); }}
                            activeOpacity={0.75}
                            accessibilityRole="button"
                            accessibilityLabel={esOscuro ? 'Activar modo claro' : 'Activar modo oscuro'}
                            accessibilityHint="Cambia el tema de toda la aplicación"
                            style={[
                                estilos.botonTemaBienvenida,
                                {
                                    backgroundColor: tema.colors.surface,
                                    borderColor: tema.colors.border,
                                    left: '50%',
                                    transform: [{ translateX: -(logoSize / 2 + 14 + 42) }],
                                },
                            ]}
                        >
                            <Ionicons
                                name={esOscuro ? 'sunny-outline' : 'moon-outline'}
                                size={22}
                                color={tema.colors.text}
                            />
                        </TouchableOpacity>

                        {/* Sello con logo */}
                        <View style={estilos.logoSelloWrap}>
                            <LinearGradient
                                colors={[Colores.secundario, Colores.secundarioOscuro]}
                                style={estilos.logoSelloBorde}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                            >
                                <View style={[estilos.logoSelloInterior, { backgroundColor: colorSuperficie }]}>
                                    <Image
                                        source={logoImage}
                                        style={[
                                            estilos.logoImage,
                                            {
                                                width: logoSize,
                                                height: logoSize,
                                            }
                                        ]}
                                        resizeMode="contain"
                                    />
                                </View>
                            </LinearGradient>

                            {/* Badge de "Desde 2024" */}
                            <View style={[estilos.badgeDesde, { backgroundColor: Colores.secundario }]}>
                                <Text style={estilos.badgeDesdeTexto}>Desde 2024</Text>
                            </View>
                        </View>
                    </View>

                    {/* Tagline */}
                    <Text style={[estilos.tagline, {
                        color: colorTexto,
                        fontSize: isTablet ? 15 : isSmallPhone ? 12 : 13,
                    }]}>
                        Carne de verdad, sabor honesto
                    </Text>

                    {/* Ubicación */}
                    <View style={estilos.ubicacionRow}>
                        <Ionicons name="location" size={isTablet ? 14 : 12} color={tema.colors.text} />
                        <Text style={[estilos.ubicacionTexto, {
                            color: colorTexto,
                            opacity: esOscuro ? 0.72 : 0.8,
                            fontSize: isTablet ? 13 : isSmallPhone ? 10 : 11,
                        }]}>
                            San Francisco Solano, Quilmes
                        </Text>
                    </View>

                    {/* 🆕 BADGE DE ESTADO DE APERTURA */}
                    <View style={[
                        estilos.estadoBadge,
                        {
                            backgroundColor: estadoApertura.abierto
                                ? Colores.verdeKrusty + '15'
                                : Colores.secundario + '15',
                            borderColor: estadoApertura.abierto
                                ? Colores.verdeKrusty + '40'
                                : Colores.secundario + '40',
                        }
                    ]}>
                        <View style={[
                            estilos.estadoDot,
                            {
                                backgroundColor: estadoApertura.abierto
                                    ? Colores.verdeKrusty
                                    : Colores.secundario,
                            }
                        ]} />
                        <Text style={[
                            estilos.estadoTexto,
                            {
                                color: estadoApertura.abierto
                                    ? Colores.verdeKrusty
                                    : Colores.secundario,
                            }
                        ]}>
                            {estadoApertura.textoBadge}
                        </Text>
                    </View>
                </Animated.View>

                {/* ✅ PILARES DE FRANQUICIA (grid 2 columnas) */}
                <Animated.View
                    style={[
                        estilos.pilaresGrid,
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: translateY }],
                            marginBottom: isTablet ? 24 : pantallaCompacta ? 12 : 20,
                        }
                    ]}
                >
                    {pilares.map((pilar, index) => (
                        <View
                            key={index}
                            style={[
                                estilos.pilarCard,
                                {
                                    backgroundColor: colorSuperficie,
                                    borderColor: esOscuro ? colorBorde : pilar.color + '20',
                                    paddingVertical: isTablet ? 16 : pantallaCompacta ? 10 : 12,
                                    paddingHorizontal: isTablet ? 14 : 10,
                                }
                            ]}
                        >
                            <View style={[estilos.pilarIconWrap, { backgroundColor: pilar.iconBg }]}>
                                <Ionicons
                                    name={pilar.icon as any}
                                    size={featureIconSize}
                                    color={pilar.color}
                                />
                            </View>
                            <View style={estilos.pilarTextoWrap}>
                                <Text style={[estilos.pilarTitulo, {
                                    fontSize: isTablet ? 13 : isSmallPhone ? 11 : 12,
                                    color: colorTexto,
                                }]}>
                                    {pilar.titulo}
                                </Text>
                                <Text style={[estilos.pilarDesc, {
                                    fontSize: isTablet ? 11 : isSmallPhone ? 9 : 10,
                                    color: colorTexto,
                                    opacity: esOscuro ? 0.72 : 0.8,
                                }]}>
                                    {pilar.desc}
                                </Text>
                            </View>
                            {pilar.badge && (
                                <View style={[estilos.pilarBadge, { backgroundColor: pilar.color }]}>
                                    <Text style={estilos.pilarBadgeTexto}>{pilar.badge}</Text>
                                </View>
                            )}
                        </View>
                    ))}
                </Animated.View>

                {/* ✅ LÍNEA DECORATIVA */}
                <View style={estilos.lineaDecorativa}>
                    <View style={estilos.lineaSegmento} />
                    <Ionicons name="restaurant" size={14} color={colorTexto} />
                    <View style={estilos.lineaSegmento} />
                </View>

                {/* ✅ BOTONES CON JERARQUÍA */}
                <Animated.View
                    style={[
                        estilos.botones,
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: translateY }],
                            gap: isTablet ? 12 : 10,
                            marginBottom: isTablet ? 24 : pantallaCompacta ? 12 : 20,
                        }
                    ]}
                >
                    {/* Botón principal: Iniciar sesión */}
                    <TouchableOpacity
                        style={estilos.botonIngresar}
                        onPress={() => navigation.navigate('Login')}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={[Colores.secundario, Colores.secundarioOscuro]}
                            style={[
                                estilos.botonGradient,
                                {
                                    borderRadius: Sizes.radius.md,
                                    paddingVertical: buttonPadding + 2,
                                }
                            ]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <View style={estilos.botonIconWrap}>
                                <Ionicons name="log-in" size={buttonTextSize} color={Colores.textoClaro} />
                            </View>
                            <View style={estilos.botonTextoWrap}>
                                <Text style={[
                                    estilos.botonIngresarTexto,
                                    {
                                        fontSize: isTablet ? 17 : isSmallPhone ? 14 : 15,
                                    }
                                ]}>
                                    Iniciar sesión
                                </Text>
                                <Text style={[estilos.botonSubtexto, {
                                    fontSize: isTablet ? 12 : isSmallPhone ? 10 : 11,
                                }]}>
                                    Ya sos parte del club
                                </Text>
                            </View>
                            <Ionicons name="arrow-forward" size={18} color={Colores.textoClaro} />
                        </LinearGradient>
                    </TouchableOpacity>

                    {/* Botón secundario: Crear cuenta */}
                    <TouchableOpacity
                        style={[
                            estilos.botonRegistro,
                            { backgroundColor: colorSuperficie, borderColor: Colores.primario },
                            {
                                padding: buttonPadding + 2,
                                borderRadius: Sizes.radius.md,
                                borderWidth: isTablet ? 2 : 1.5,
                                borderColor: Colores.primario,
                            }
                        ]}
                        onPress={() => navigation.navigate('Registro')}
                        activeOpacity={0.8}
                    >
                        <View style={[estilos.botonIconWrapSecundario, { backgroundColor: Colores.primario + '15' }]}>
                            <Ionicons name="person-add" size={buttonTextSize + 2} color={Colores.primario} />
                        </View>
                        <View style={estilos.botonTextoWrap}>
                            <Text style={[
                                estilos.botonRegistroTexto,
                                {
                                    fontSize: isTablet ? 17 : isSmallPhone ? 14 : 15,
                                }
                            ]}>
                                Crear cuenta
                            </Text>
                            <Text style={[estilos.botonSubtexto, {
                                fontSize: isTablet ? 12 : isSmallPhone ? 10 : 11,
                                color: colorTexto,
                                opacity: esOscuro ? 0.72 : 0.8,
                            }]}>
                                500 puntos de bienvenida
                            </Text>
                        </View>
                        <View style={[estilos.badgeNuevo, { backgroundColor: Colores.primario }]}>
                            <Text style={estilos.badgeNuevoTexto}>GRATIS</Text>
                        </View>
                    </TouchableOpacity>

                    {/* Botón terciario: Ver el menú */}
                    <TouchableOpacity
                        style={[
                            estilos.botonMenu,
                            {
                                padding: buttonPadding + 2,
                                borderRadius: Sizes.radius.md,
                                borderWidth: 1.5,
                                borderColor: esOscuro ? colorBorde : Colores.textoGris + '30',
                            }
                        ]}
                        onPress={() => navigation.navigate('Principal', { screen: 'Menu' })}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="restaurant-outline" size={buttonTextSize} color={colorTexto} />
                        <Text style={[
                            estilos.botonMenuTexto,
                            {
                                fontSize: isTablet ? 15 : isSmallPhone ? 13 : 14,
                            }
                        ]}>
                            Ver el menú
                        </Text>
                    </TouchableOpacity>
                </Animated.View>

                {/* ✅ BADGES DE CONFIANZA */}
                <Animated.View style={[estilos.badgesConfianza, { opacity: fadeAnim }]}>
                    <View style={[estilos.badgeConfianza, { backgroundColor: colorSuperficie, borderColor: colorBorde }]}>
                        <Ionicons name="shield-checkmark" size={12} color={Colores.verdeKrusty} />
                        <Text style={[estilos.badgeConfianzaTexto, { color: colorTexto }]}>Pago seguro</Text>
                    </View>
                    <View style={[estilos.badgeConfianza, { backgroundColor: colorSuperficie, borderColor: colorBorde }]}>
                        <Ionicons name="time" size={12} color={Colores.azulHomero} />
                        <Text style={[estilos.badgeConfianzaTexto, { color: colorTexto }]}>Delivery 30 min</Text>
                    </View>
                    <View style={[estilos.badgeConfianza, { backgroundColor: colorSuperficie, borderColor: colorBorde }]}>
                        <Ionicons name="headset" size={12} color={Colores.secundario} />
                        <Text style={[estilos.badgeConfianzaTexto, { color: colorTexto }]}>Soporte 24/7</Text>
                    </View>
                </Animated.View>

                {/* ✅ FOOTER CON SELLO DE CALIDAD */}
                <Animated.View style={[estilos.footerContainer, { opacity: fadeAnim }]}>
                    <View style={estilos.footerDivider} />

                    <Text style={[estilos.footer, {
                        fontSize: isTablet ? 11 : 9,
                        color: colorTexto,
                        opacity: esOscuro ? 0.75 : 0.85,
                    }]}>
                        © 2026 Krusty Burger · Todos los derechos reservados
                    </Text>

                    <Text style={[estilos.version, {
                        fontSize: isTablet ? 9 : 8,
                        color: colorTexto,
                    }]}>
                        v1.0.0
                    </Text>

                    <View style={estilos.agenciaContainer}>
                        <TouchableOpacity
                            style={[estilos.agenciaContent, { backgroundColor: colorSuperficie, borderColor: colorBorde }]}
                            onPress={abrirWebAgencia}
                            activeOpacity={0.7}
                        >
                            <Image
                                source={require('../assets/logo-agencia.png')}
                                style={{
                                    width: isTablet ? 32 : 28,
                                    height: isTablet ? 32 : 28,
                                    resizeMode: 'contain',
                                }}
                            />
                            <View>
                                <Text style={[estilos.agenciaTexto, {
                                    fontSize: isTablet ? 11 : 9,
                                    color: colorTexto,
                                }]}>
                                    Desarrollo Digital Powa
                                </Text>
                                <Text style={[estilos.agenciaSubtexto, {
                                    fontSize: isTablet ? 9 : 8,
                                    color: colorTexto,
                                }]}>
                                    Socio tecnológico oficial
                                </Text>
                            </View>
                            <Ionicons
                                name="open-outline"
                                size={isTablet ? 12 : 10}
                                color={Colores.primario}
                            />
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </ScrollView>

            {/* 🆕 MODAL DE AYUDA */}
            <Modal
                visible={mostrarModalAyuda}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setMostrarModalAyuda(false)}
            >
                <Pressable
                    style={estilos.modalOverlay}
                    onPress={() => setMostrarModalAyuda(false)}
                >
                    <Pressable
                        style={[estilos.modalContent, { backgroundColor: colorSuperficie }]}
                        onPress={(e) => e.stopPropagation()}
                    >
                        {/* Header del modal */}
                        <View style={estilos.modalHeader}>
                            <View style={estilos.modalIconWrap}>
                                <Ionicons name="help-circle" size={26} color={Colores.secundario} />
                            </View>
                            <Text style={[estilos.modalTitulo, { color: colorTexto }]}>¿En qué te ayudamos?</Text>
                            <Text style={[estilos.modalSubtitulo, { color: colorTexto, opacity: 0.75 }]}>
                                Elegí la opción que mejor se adapte a tu caso.
                            </Text>

                            {/* 🆕 ESTADO DE APERTURA EN EL MODAL */}
                            <View style={[
                                estilos.modalEstadoWrap,
                                {
                                    backgroundColor: estadoApertura.abierto
                                        ? Colores.verdeKrusty + '10'
                                        : Colores.secundario + '10',
                                }
                            ]}>
                                <Ionicons
                                    name={estadoApertura.abierto ? 'checkmark-circle' : 'time-outline'}
                                    size={14}
                                    color={estadoApertura.abierto ? Colores.verdeKrusty : Colores.secundario}
                                />
                                <Text style={[
                                    estilos.modalEstadoTexto,
                                    {
                                        color: estadoApertura.abierto
                                            ? Colores.verdeKrusty
                                            : Colores.secundario,
                                    }
                                ]}>
                                    {estadoApertura.textoLargo}
                                </Text>
                            </View>
                        </View>

                        {/* Opción 1: Hacer un pedido */}
                        <TouchableOpacity
                            style={[estilos.modalOpcion, { backgroundColor: esOscuro ? '#242424' : Colores.fondoClaro + '80', borderColor: colorBorde }]}
                            onPress={handleHacerPedido}
                            activeOpacity={0.7}
                        >
                            <View style={[estilos.modalOpcionIcon, { backgroundColor: Colores.primario + '15' }]}>
                                <Ionicons name="restaurant" size={20} color={Colores.primario} />
                            </View>
                            <View style={estilos.modalOpcionTexto}>
                                <Text style={[estilos.modalOpcionTitulo, { color: colorTexto }]}>Hacer un pedido</Text>
                                <Text style={[estilos.modalOpcionDesc, { color: colorTexto, opacity: 0.72 }]}>Ir al menú y pedir en la app</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={colorTexto} />
                        </TouchableOpacity>

                        {/* Opción 2: Problema con la app */}
                        <TouchableOpacity
                            style={[estilos.modalOpcion, { backgroundColor: esOscuro ? '#242424' : Colores.fondoClaro + '80', borderColor: colorBorde }]}
                            onPress={handleProblemaApp}
                            activeOpacity={0.7}
                        >
                            <View style={[estilos.modalOpcionIcon, { backgroundColor: Colores.secundario + '15' }]}>
                                <Ionicons name="construct-outline" size={20} color={Colores.secundario} />
                            </View>
                            <View style={estilos.modalOpcionTexto}>
                                <Text style={[estilos.modalOpcionTitulo, { color: colorTexto }]}>Problema con la app</Text>
                                <Text style={[estilos.modalOpcionDesc, { color: colorTexto, opacity: 0.72 }]}>Errores, pagos o funcionamiento</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={colorTexto} />
                        </TouchableOpacity>

                        {/* Opción 3: Consultar por pedido */}
                        <TouchableOpacity
                            style={[estilos.modalOpcion, { backgroundColor: esOscuro ? '#242424' : Colores.fondoClaro + '80', borderColor: colorBorde }]}
                            onPress={handleConsultarPedido}
                            activeOpacity={0.7}
                        >
                            <View style={[estilos.modalOpcionIcon, { backgroundColor: Colores.verdeKrusty + '15' }]}>
                                <Ionicons name="receipt-outline" size={20} color={Colores.verdeKrusty} />
                            </View>
                            <View style={estilos.modalOpcionTexto}>
                                <Text style={[estilos.modalOpcionTitulo, { color: colorTexto }]}>Consultar por mi pedido</Text>
                                <Text style={[estilos.modalOpcionDesc, { color: colorTexto, opacity: 0.72 }]}>Estado, demoras o cambios</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={colorTexto} />
                        </TouchableOpacity>

                        {/* Nota */}
                        <Text style={[estilos.modalNota, { color: colorTexto, opacity: 0.72 }]}>
                            Para pedidos, usá siempre el menú de la app. Así podemos coordinar todo más rápido.
                        </Text>

                        {/* Botón cerrar */}
                        <TouchableOpacity
                            style={[estilos.modalCerrar, { backgroundColor: esOscuro ? '#303030' : Colores.fondoClaro }]}
                            onPress={() => setMostrarModalAyuda(false)}
                            activeOpacity={0.7}
                        >
                            <Text style={[estilos.modalCerrarTexto, { color: colorTexto }]}>Cerrar</Text>
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* ✅ ONBOARDING POST-REGISTRO */}
            <OnboardingPerfilFlow
                visible={mostrarOnboarding}
                perfil={perfil}
                onCompletado={() => setMostrarOnboarding(false)}
                onGuardarDato={handleGuardarDatoOnboarding}
            />
        </View>
    );
}

// ============================================================
// 🎨 ESTILOS
// ============================================================
const estilos = StyleSheet.create({
    contenedor: {
        flex: 1,
        backgroundColor: Colores.fondoClaro,
    },
    fondoGradiente: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    texturaPuntos: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    puntoTextura: {
        position: 'absolute',
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: Colores.textoOscuro,
    },
    scroll: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // ============================================================
    // AYUDA (reemplaza idioma)
    // ============================================================
    ayudaSelector: {
        position: 'absolute',
        right: 20,
        zIndex: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: Colores.fondoBlanco,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: Sizes.radius.full,
        borderWidth: 1,
        borderColor: Colores.fondoClaro,
        shadowColor: Colores.textoOscuro + '06',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 4,
        elevation: 2,
    },
    ayudaSelectorTexto: {
        color: Colores.textoOscuro,
        fontSize: 12,
        fontWeight: '600',
    },

    // ============================================================
    // HEADER FRANQUICIA
    // ============================================================
    headerFranquicia: {
        alignItems: 'center',
        width: '100%',
    },
    logoConTemaRow: {
        width: '100%',
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    botonTemaBienvenida: {
        position: 'absolute',
        zIndex: 2,
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        elevation: 3,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
    },
    logoSelloWrap: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoSelloBorde: {
        padding: 4,
        borderRadius: 999,
        shadowColor: Colores.secundario,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 14,
        elevation: 8,
    },
    logoSelloInterior: {
        backgroundColor: Colores.fondoBlanco,
        borderRadius: 999,
        padding: 8,
    },
    logoImage: {
        backgroundColor: 'transparent',
        borderRadius: 999,
    },
    badgeDesde: {
        position: 'absolute',
        bottom: -4,
        right: -8,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        borderWidth: 2,
        borderColor: Colores.fondoBlanco,
        shadowColor: Colores.textoOscuro,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
    },
    badgeDesdeTexto: {
        color: Colores.textoClaro,
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.5,
        fontFamily: FUENTES.regular,
    },
    tagline: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        color: Colores.textoOscuro,
        marginTop: 16,
        fontStyle: 'italic',
        textAlign: 'center',
        letterSpacing: 0.3,
    },
    ubicacionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 6,
    },
    ubicacionTexto: {
        fontFamily: FUENTES.regular,
        color: Colores.textoGris,
        letterSpacing: 0.2,
    },

    // 🆕 ESTADO DE APERTURA
    estadoBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
        marginTop: 10,
    },
    estadoDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    estadoTexto: {
        fontFamily: FUENTES.regular,
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    modalEstadoWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
        marginTop: 10,
        width: '100%',
    },
    modalEstadoTexto: {
        fontFamily: FUENTES.regular,
        fontSize: 11,
        flex: 1,
        lineHeight: 15,
    },

    // ============================================================
    // PILARES (grid 2 columnas)
    // ============================================================
    pilaresGrid: {
        width: '100%',
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 10,
    },
    pilarCard: {
        flexBasis: '48%',
        flexGrow: 0,
        flexShrink: 0,
        borderRadius: Sizes.radius.md,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        shadowColor: Colores.textoOscuro + '06',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 6,
        elevation: 2,
        position: 'relative',
    },
    pilarIconWrap: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    pilarTextoWrap: {
        flex: 1,
        minWidth: 0,
    },
    pilarTitulo: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        letterSpacing: 0.2,
    },
    pilarDesc: {
        fontFamily: FUENTES.regular,
        marginTop: 1,
        opacity: 0.85,
    },
    pilarBadge: {
        position: 'absolute',
        top: 6,
        right: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 999,
    },
    pilarBadgeTexto: {
        color: Colores.textoClaro,
        fontSize: 8,
        fontWeight: '700',
        fontFamily: FUENTES.regular,
    },

    // ============================================================
    // LÍNEA DECORATIVA
    // ============================================================
    lineaDecorativa: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        gap: 10,
        marginVertical: 8,
    },
    lineaSegmento: {
        flex: 1,
        height: 1,
        backgroundColor: Colores.textoGris + '20',
    },

    // ============================================================
    // BOTONES
    // ============================================================
    botones: {
        width: '100%',
    },
    botonIngresar: {
        minHeight: 56,
        overflow: 'hidden',
        borderRadius: Sizes.radius.md,
        shadowColor: Colores.secundario,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 14,
        elevation: 8,
    },
    botonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        width: '100%',
        paddingHorizontal: 16,
        minHeight: 56,
    },
    botonIconWrap: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    botonTextoWrap: {
        flex: 1,
    },
    botonIngresarTexto: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        color: Colores.textoClaro,
        letterSpacing: 0.5,
    },
    botonSubtexto: {
        fontFamily: FUENTES.regular,
        marginTop: 1,
        letterSpacing: 0.2,
    },
    botonRegistro: {
        flexDirection: 'row',
        minHeight: 56,
        backgroundColor: Colores.fondoBlanco,
        borderRadius: Sizes.radius.md,
        alignItems: 'center',
        gap: 10,
        borderWidth: 1.5,
        borderColor: Colores.primario,
        shadowColor: Colores.textoOscuro + '06',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 4,
        elevation: 2,
    },
    botonIconWrapSecundario: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    botonRegistroTexto: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        color: Colores.primario,
        letterSpacing: 0.5,
    },
    badgeNuevo: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },
    badgeNuevoTexto: {
        color: Colores.textoClaro,
        fontSize: 8,
        fontWeight: '700',
        fontFamily: FUENTES.regular,
        letterSpacing: 0.3,
    },
    botonMenu: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: 'transparent',
    },
    botonMenuTexto: {
        fontFamily: FUENTES.display,
        fontWeight: '400',
        color: Colores.textoGris,
        letterSpacing: 0.3,
    },

    // ============================================================
    // BADGES DE CONFIANZA
    // ============================================================
    badgesConfianza: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
        width: '100%',
        marginBottom: 16,
    },
    badgeConfianza: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: Colores.fondoBlanco,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: Colores.fondoClaro,
    },
    badgeConfianzaTexto: {
        fontFamily: FUENTES.regular,
        fontSize: 10,
        color: Colores.textoGris,
        fontWeight: '500',
    },

    // ============================================================
    // FOOTER
    // ============================================================
    footerContainer: {
        width: '100%',
        alignItems: 'center',
        paddingTop: 6,
        marginTop: 6,
    },
    footerDivider: {
        width: '60%',
        height: 1,
        marginBottom: 10,
        backgroundColor: Colores.fondoClaro,
    },
    footer: {
        fontFamily: FUENTES.regular,
        color: Colores.textoGris,
        textAlign: 'center',
        fontWeight: '500',
    },
    version: {
        fontFamily: FUENTES.regular,
        color: Colores.textoGris,
        textAlign: 'center',
        marginTop: 3,
    },
    agenciaContainer: {
        marginTop: 12,
        alignItems: 'center',
        width: '100%',
    },
    agenciaContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: Colores.fondoBlanco,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: Sizes.radius.full,
        borderWidth: 1,
        borderColor: Colores.fondoClaro,
        shadowColor: Colores.textoOscuro + '06',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 4,
        elevation: 2,
    },
    agenciaTexto: {
        fontFamily: FUENTES.regular,
        color: Colores.textoGris,
        fontWeight: '600',
        letterSpacing: 0.3,
    },
    agenciaSubtexto: {
        fontFamily: FUENTES.regular,
        color: Colores.textoGris,
        marginTop: 1,
        letterSpacing: 0.2,
    },

    // ============================================================
    // MODAL DE AYUDA
    // ============================================================
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 380,
        backgroundColor: Colores.fondoBlanco,
        borderRadius: 24,
        padding: 20,
        shadowColor: Colores.textoOscuro,
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.3,
        shadowRadius: 40,
        elevation: 20,
    },
    modalHeader: {
        alignItems: 'center',
        marginBottom: 20,
    },
    modalIconWrap: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: Colores.secundario + '12',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    modalTitulo: {
        fontFamily: FUENTES.display,
        fontSize: 18,
        color: Colores.textoOscuro,
        textAlign: 'center',
        marginBottom: 4,
        letterSpacing: 0.3,
    },
    modalSubtitulo: {
        fontFamily: FUENTES.regular,
        fontSize: 12,
        color: Colores.textoGris,
        textAlign: 'center',
        lineHeight: 18,
    },
    modalOpcion: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 14,
        backgroundColor: Colores.fondoClaro + '80',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: Colores.fondoClaro,
    },
    modalOpcionIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    modalOpcionTexto: {
        flex: 1,
        minWidth: 0,
    },
    modalOpcionTitulo: {
        fontFamily: FUENTES.display,
        fontSize: 13,
        color: Colores.textoOscuro,
        letterSpacing: 0.2,
    },
    modalOpcionDesc: {
        fontFamily: FUENTES.regular,
        fontSize: 11,
        color: Colores.textoGris,
        marginTop: 1,
    },
    modalNota: {
        fontFamily: FUENTES.regular,
        fontSize: 10,
        color: Colores.textoGris,
        textAlign: 'center',
        marginTop: 8,
        marginBottom: 14,
        fontStyle: 'italic',
        lineHeight: 14,
    },
    modalCerrar: {
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: Colores.fondoClaro,
        alignItems: 'center',
    },
    modalCerrarTexto: {
        fontFamily: FUENTES.display,
        fontSize: 13,
        color: Colores.textoGris,
        letterSpacing: 0.3,
    },
});
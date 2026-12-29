// screens/cliente/PantallaCheckout.tsx - V10 (Modal de transferencia mejorado + permisos amigables)
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    Animated,
    ActivityIndicator,
    Linking,
    useWindowDimensions,
    Platform,
    Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import Animated2, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    withSpring,
    withSequence,
    interpolate,
    Extrapolate,
} from 'react-native-reanimated';
import { TouchableRipple } from 'react-native-paper';

import { tiendaCarrito } from '../../stores/tiendaCarrito';
import { tiendaConfiguracionBurger } from '../../stores/tiendaConfiguracionBurger';
import { tiendaPedidos } from '../../stores/tiendaPedidos';
import { tiendaAutenticacion } from '../../stores/tiendaAutenticacion';
import { useColores, type PaletaTema } from '../../lib/theme';
import { FUENTES } from '../../lib/fuentes';
import { servicioEnvios } from '../../lib/servicioEnvios';
import { useToast, Toast, AppAlert as Alert } from '../../components/Toast';
import { UbicacionGuardada } from '../../lib/tipos';
import { formatearPrecio } from '../../lib/formateador';
import {
    ALIAS_TRANSFERENCIA,
    CUENTA_TRANSFERENCIA,
    TITULAR_TRANSFERENCIA,
    WHATSAPP_LOCAL,
} from '../../lib/datosTransferencia';
import { useBeneficios } from '../../hooks/useBeneficios';
import { cuponService } from '../../lib/cupones/cuponService';
import { calcularResumenPedido } from '../../services/servicioPreciosPedido';
import { supabase } from '../../lib/supabase';
import { notificacionService } from '../../services/notificacionService';
import BotonUsarMiUbicacion from '../../components/BotonUsarMiUbicacion';
import { DireccionNormalizada } from '../../utils/ubicacionHelper';
import { solicitarPermisosCompletosApp } from '../../utils/permisosHelper';
import ModalDatoFaltante from '../../components/ModalDatoFaltante';
import ModalPermisosCheckout from '../../components/ModalPermisosCheckout';
import MapaSelector from '../../components/Mapa';
import {
    obtenerClaveElementoCarrito,
    obtenerDescripcionTamanoBurger,
    obtenerPrecioElementoCarrito,
    obtenerTamanoBurger,
} from '../../lib/burgers';

const obtenerMinimoCompraParaPuntos = (puntos: number): number => {
    if (puntos <= 500) return 8500;
    if (puntos <= 1000) return 17000;
    if (puntos <= 2000) return 25500;
    return 34000;
};

// ============================================================
// 🧮 SISTEMA DE TAMAÑOS RESPONSIVE
// ============================================================
interface TamanosCheckout {
    paddingHorizontal: number;
    headerTopPadding: number;
    headerBottomPadding: number;
    tituloSize: number;
    backIconSize: number;
    stepSize: number;
    stepLineWidth: number;
    stepLabelSize: number;
    sectionIconSize: number;
    sectionIconContainer: number;
    sectionTitleSize: number;
    sectionSubtitleSize: number;
    sectionMarginTop: number;
    sectionAccentWidth: number;
    sectionAccentHeight: number;
    cardPadding: number;
    cardRadius: number;
    cardMarginBottom: number;
    inputSize: number;
    inputPaddingH: number;
    inputPaddingV: number;
    inputIconSize: number;
    inputMinHeight: number;
    inputRadius: number;
    inputLabelSize: number;
    optionPadding: number;
    optionRadius: number;
    optionIconSize: number;
    optionTextSize: number;
    optionPriceSize: number;
    direccionPadding: number;
    direccionRadius: number;
    direccionLabelSize: number;
    direccionTextSize: number;
    direccionBadgeSize: number;
    infoEnvioPadding: number;
    infoEnvioRadius: number;
    infoEnvioTextSize: number;
    infoEnvioIconSize: number;
    efectivoPadding: number;
    efectivoRadius: number;
    efectivoTitleSize: number;
    efectivoSubtitleSize: number;
    efectivoInputSize: number;
    efectivoInputPaddingV: number;
    vueltoPadding: number;
    vueltoRadius: number;
    vueltoLabelSize: number;
    vueltoMontoSize: number;
    vueltoIconSize: number;
    resumenTextSize: number;
    resumenValorSize: number;
    totalTextSize: number;
    totalPriceSize: number;
    botonPaddingV: number;
    botonRadius: number;
    botonTextSize: number;
    botonIconSize: number;
    productoTextSize: number;
    productoPrecioSize: number;
    modalPadding: number;
    modalRadius: number;
    modalIconSize: number;
    modalTitleSize: number;
    modalTextSize: number;
    modalSubtextSize: number;
    modalDotSize: number;
    transModalWidth: number;
    transModalRadius: number;
    transModalHeaderPaddingV: number;
    transModalHeaderIconSize: number;
    transModalHeaderTitleSize: number;
    transModalBodyPadding: number;
    transModalMensajeSize: number;
    transModalAliasPadding: number;
    transModalAliasLabelSize: number;
    transModalAliasTextoSize: number;
    transModalCbuPadding: number;
    transModalCbuLabelSize: number;
    transModalCbuTextoSize: number;
    transModalMontoPadding: number;
    transModalMontoLabelSize: number;
    transModalMontoTextoSize: number;
    transModalPedidoIdSize: number;
    transModalBotonPaddingV: number;
    transModalBotonRadius: number;
    transModalBotonTextSize: number;
    transModalBotonIconSize: number;
    transModalFooterSize: number;
    beneficiosPadding: number;
    beneficiosRadius: number;
    beneficiosIconSize: number;
    beneficiosEmojiSize: number;
    beneficiosTitleSize: number;
    beneficiosDescSize: number;
    beneficioTagTextSize: number;
    beneficioTagIconSize: number;
    beneficioTagPaddingH: number;
    beneficioTagPaddingV: number;
    beneficioTagRadius: number;
}

const calcularTamanosCheckout = (
    width: number,
    height: number,
    isTablet: boolean,
    isDesktop: boolean,
    isSmallPhone: boolean,
): TamanosCheckout => {
    const paddingHorizontal = isDesktop ? 40 : isTablet ? 32 : isSmallPhone ? 14 : 18;
    const headerTopPadding = isDesktop ? 20 : isTablet ? 18 : isSmallPhone ? 8 : 12;
    const headerBottomPadding = isDesktop ? 16 : isTablet ? 14 : isSmallPhone ? 10 : 12;
    const tituloSize = isDesktop ? 22 : isTablet ? 20 : isSmallPhone ? 16 : 18;
    const backIconSize = isDesktop ? 24 : isTablet ? 22 : isSmallPhone ? 18 : 20;
    const stepSize = isDesktop ? 28 : isTablet ? 26 : isSmallPhone ? 20 : 24;
    const stepLineWidth = isDesktop ? 60 : isTablet ? 50 : isSmallPhone ? 30 : 40;
    const stepLabelSize = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 9 : 10;
    const sectionIconSize = isDesktop ? 20 : isTablet ? 19 : isSmallPhone ? 16 : 18;
    const sectionIconContainer = isDesktop ? 40 : isTablet ? 38 : isSmallPhone ? 32 : 36;
    const sectionTitleSize = isDesktop ? 20 : isTablet ? 19 : isSmallPhone ? 16 : 18;
    const sectionSubtitleSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
    const sectionMarginTop = isDesktop ? 28 : isTablet ? 25 : isSmallPhone ? 18 : 22;
    const sectionAccentWidth = 4;
    const sectionAccentHeight = isDesktop ? 38 : isTablet ? 36 : isSmallPhone ? 30 : 34;
    const cardPadding = isDesktop ? 24 : isTablet ? 21 : isSmallPhone ? 16 : 19;
    const cardRadius = isDesktop ? 22 : isTablet ? 20 : isSmallPhone ? 16 : 18;
    const cardMarginBottom = isDesktop ? 20 : isTablet ? 18 : isSmallPhone ? 13 : 16;
    const inputSize = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 13 : 13.5;
    const inputPaddingH = isDesktop ? 16 : isTablet ? 15 : isSmallPhone ? 12 : 14;
    const inputPaddingV = isDesktop ? 14 : isTablet ? 12 : isSmallPhone ? 10 : 12;
    const inputIconSize = isDesktop ? 20 : isTablet ? 19 : isSmallPhone ? 16 : 17;
    const inputMinHeight = isDesktop ? 58 : isTablet ? 56 : isSmallPhone ? 50 : 52;
    const inputRadius = isDesktop ? 16 : isSmallPhone ? 12 : 14;
    const inputLabelSize = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 10 : 11;
    const optionPadding = isDesktop ? 20 : isTablet ? 18 : isSmallPhone ? 14 : 16;
    const optionRadius = isDesktop ? 18 : isTablet ? 16 : isSmallPhone ? 12 : 14;
    const optionIconSize = isDesktop ? 24 : isTablet ? 22 : isSmallPhone ? 18 : 20;
    const optionTextSize = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 12 : 13;
    const optionPriceSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 11 : 12;
    const direccionPadding = isDesktop ? 16 : isTablet ? 14 : isSmallPhone ? 10 : 12;
    const direccionRadius = isDesktop ? 16 : isTablet ? 14 : isSmallPhone ? 12 : 14;
    const direccionLabelSize = isDesktop ? 13 : isTablet ? 12 : isSmallPhone ? 10 : 11;
    const direccionTextSize = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 12 : 13;
    const direccionBadgeSize = isDesktop ? 11 : isTablet ? 10 : isSmallPhone ? 9 : 10;
    const infoEnvioPadding = isDesktop ? 14 : isTablet ? 12 : isSmallPhone ? 10 : 12;
    const infoEnvioRadius = isDesktop ? 12 : isSmallPhone ? 8 : 10;
    const infoEnvioTextSize = isDesktop ? 13 : isTablet ? 12 : isSmallPhone ? 11 : 12;
    const infoEnvioIconSize = isDesktop ? 16 : isTablet ? 15 : isSmallPhone ? 14 : 15;
    const efectivoPadding = isDesktop ? 16 : isTablet ? 14 : isSmallPhone ? 12 : 13;
    const efectivoRadius = isDesktop ? 12 : isSmallPhone ? 10 : 11;
    const efectivoTitleSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
    const efectivoSubtitleSize = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 11 : 11;
    const efectivoInputSize = isDesktop ? 17 : isTablet ? 17 : isSmallPhone ? 15 : 16;
    const efectivoInputPaddingV = isDesktop ? 10 : isTablet ? 10 : isSmallPhone ? 8 : 9;
    const vueltoPadding = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 10 : 11;
    const vueltoRadius = isDesktop ? 10 : isSmallPhone ? 8 : 9;
    const vueltoLabelSize = isDesktop ? 12 : isTablet ? 12 : isSmallPhone ? 11 : 12;
    const vueltoMontoSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 16 : 17;
    const vueltoIconSize = isDesktop ? 20 : isTablet ? 19 : isSmallPhone ? 18 : 19;
    const resumenTextSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
    const resumenValorSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
    const totalTextSize = isDesktop ? 17 : isTablet ? 16 : isSmallPhone ? 14 : 15;
    const totalPriceSize = isDesktop ? 22 : isTablet ? 20 : isSmallPhone ? 18 : 20;
    const botonPaddingV = isDesktop ? 22 : isTablet ? 21 : isSmallPhone ? 18 : 20;
    const botonRadius = isDesktop ? 16 : isSmallPhone ? 12 : 14;
    const botonTextSize = isDesktop ? 16 : isTablet ? 15 : isSmallPhone ? 14 : 15;
    const botonIconSize = isDesktop ? 22 : isTablet ? 20 : isSmallPhone ? 18 : 20;
    const productoTextSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
    const productoPrecioSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
    const modalPadding = isDesktop ? 40 : isTablet ? 34 : isSmallPhone ? 24 : 28;
    const modalRadius = isDesktop ? 28 : isTablet ? 26 : isSmallPhone ? 22 : 24;
    const modalIconSize = isDesktop ? 80 : isTablet ? 72 : isSmallPhone ? 54 : 64;
    const modalTitleSize = isDesktop ? 22 : isTablet ? 21 : isSmallPhone ? 17 : 19;
    const modalTextSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
    const modalSubtextSize = isDesktop ? 13 : isTablet ? 12 : isSmallPhone ? 11 : 12;
    const modalDotSize = isSmallPhone ? 8 : 10;
    const transModalWidth = isDesktop ? 500 : isTablet ? 480 : width * 0.92;
    const transModalRadius = isSmallPhone ? 16 : 20;
    const transModalHeaderPaddingV = isSmallPhone ? 12 : 14;
    const transModalHeaderIconSize = isSmallPhone ? 26 : 30;
    const transModalHeaderTitleSize = isSmallPhone ? 15 : 17;
    const transModalBodyPadding = isSmallPhone ? 16 : 20;
    const transModalMensajeSize = isSmallPhone ? 12 : 13;
    const transModalAliasPadding = isSmallPhone ? 12 : 14;
    const transModalAliasLabelSize = isSmallPhone ? 10 : 11;
    const transModalAliasTextoSize = isSmallPhone ? 14 : 16;
    const transModalCbuPadding = isSmallPhone ? 10 : 12;
    const transModalCbuLabelSize = isSmallPhone ? 9 : 10;
    const transModalCbuTextoSize = isSmallPhone ? 12 : 13;
    const transModalMontoPadding = isSmallPhone ? 10 : 12;
    const transModalMontoLabelSize = isSmallPhone ? 11 : 12;
    const transModalMontoTextoSize = isSmallPhone ? 22 : 26;
    const transModalPedidoIdSize = isSmallPhone ? 12 : 13;
    const transModalBotonPaddingV = isSmallPhone ? 11 : 13;
    const transModalBotonRadius = isSmallPhone ? 10 : 12;
    const transModalBotonTextSize = isSmallPhone ? 12 : 13;
    const transModalBotonIconSize = isSmallPhone ? 17 : 19;
    const transModalFooterSize = isSmallPhone ? 10 : 11;
    const beneficiosPadding = isSmallPhone ? 12 : 14;
    const beneficiosRadius = isSmallPhone ? 12 : 14;
    const beneficiosIconSize = isSmallPhone ? 32 : 36;
    const beneficiosEmojiSize = isSmallPhone ? 16 : 18;
    const beneficiosTitleSize = isSmallPhone ? 13 : 14;
    const beneficiosDescSize = isSmallPhone ? 11 : 12;
    const beneficioTagTextSize = isSmallPhone ? 11 : 12;
    const beneficioTagIconSize = isSmallPhone ? 12 : 14;
    const beneficioTagPaddingH = isSmallPhone ? 8 : 10;
    const beneficioTagPaddingV = isSmallPhone ? 4 : 5;
    const beneficioTagRadius = isSmallPhone ? 8 : 10;

    return {
        paddingHorizontal, headerTopPadding, headerBottomPadding, tituloSize, backIconSize,
        stepSize, stepLineWidth, stepLabelSize,
        sectionIconSize, sectionIconContainer, sectionTitleSize, sectionSubtitleSize,
        sectionMarginTop, sectionAccentWidth, sectionAccentHeight,
        cardPadding, cardRadius, cardMarginBottom,
        inputSize, inputPaddingH, inputPaddingV, inputIconSize, inputMinHeight, inputRadius, inputLabelSize,
        optionPadding, optionRadius, optionIconSize, optionTextSize, optionPriceSize,
        direccionPadding, direccionRadius, direccionLabelSize, direccionTextSize, direccionBadgeSize,
        infoEnvioPadding, infoEnvioRadius, infoEnvioTextSize, infoEnvioIconSize,
        efectivoPadding, efectivoRadius, efectivoTitleSize, efectivoSubtitleSize,
        efectivoInputSize, efectivoInputPaddingV,
        vueltoPadding, vueltoRadius, vueltoLabelSize, vueltoMontoSize, vueltoIconSize,
        resumenTextSize, resumenValorSize, totalTextSize, totalPriceSize,
        botonPaddingV, botonRadius, botonTextSize, botonIconSize,
        productoTextSize, productoPrecioSize,
        modalPadding, modalRadius, modalIconSize, modalTitleSize, modalTextSize, modalSubtextSize, modalDotSize,
        transModalWidth, transModalRadius, transModalHeaderPaddingV, transModalHeaderIconSize, transModalHeaderTitleSize,
        transModalBodyPadding, transModalMensajeSize, transModalAliasPadding, transModalAliasLabelSize,
        transModalAliasTextoSize, transModalCbuPadding, transModalCbuLabelSize, transModalCbuTextoSize,
        transModalMontoPadding, transModalMontoLabelSize, transModalMontoTextoSize, transModalPedidoIdSize,
        transModalBotonPaddingV, transModalBotonRadius, transModalBotonTextSize, transModalBotonIconSize,
        transModalFooterSize,
        beneficiosPadding, beneficiosRadius, beneficiosIconSize, beneficiosEmojiSize,
        beneficiosTitleSize, beneficiosDescSize,
        beneficioTagTextSize, beneficioTagIconSize, beneficioTagPaddingH, beneficioTagPaddingV, beneficioTagRadius,
    };
};

type ModoDireccion = 'vista' | 'texto' | 'formulario';

const asegurarPermisosUbicacion = async (): Promise<boolean> => {
    try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') return true;
        const { status: nuevoStatus } = await Location.requestForegroundPermissionsAsync();
        if (nuevoStatus === 'granted') return true;
        return false;
    } catch (error) {
        return false;
    }
};

const obtenerDireccionDesdeCoordenadas = async (lat: number, lng: number): Promise<string | null> => {
    try {
        const tienePermiso = await asegurarPermisosUbicacion();
        if (!tienePermiso) return null;
        const resultados = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (resultados && resultados.length > 0) {
            const lugar = resultados[0];
            const partes = [
                lugar.street || lugar.name,
                lugar.streetNumber,
                lugar.district,
                lugar.city,
                lugar.region,
            ].filter(Boolean);
            return partes.join(', ') || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        }
        return null;
    } catch (error) {
        return null;
    }
};

// ============================================================
// 🎨 COLORES SEMÁNTICOS
// ============================================================
const construirColores = (colores: PaletaTema) => ({
    bg: colores.fondo,
    card: colores.surface,
    cardBorder: colores.border,
    text: colores.text,
    textSec: colores.textSecondary,
    textTer: colores.textTertiary,
    accent: '#D71920',
    accentSoft: '#D7192012',
    accentBorder: '#D7192028',
    accentSecondary: '#A80F17',
    accentPanel: '#D719200C',
    accentPanelBorder: '#D7192028',
    secondaryPanel: colores.surface,
    secondaryPanelBorder: colores.border,
    success: colores.success,
    successSoft: colores.success + '12',
    successBorder: colores.success + '25',
    info: colores.info,
    infoSoft: colores.info + '12',
    infoBorder: colores.info + '25',
    infoPanel: colores.surface,
    infoPanelBorder: colores.border,
    purplePanel: colores.surface,
    purplePanelBorder: colores.border,
    warning: colores.warning,
    warningPanel: colores.warning + '18',
    warningPanelBorder: colores.warning + '45',
    danger: colores.danger,
});

type SemanticColors = ReturnType<typeof construirColores>;

// ============================================================
// 🚀 STEPS VISUALES
// ============================================================
const StepsBar: React.FC<{
    pasoActual: 0 | 1 | 2;
    tamanos: TamanosCheckout;
    C: SemanticColors;
}> = ({ pasoActual, tamanos, C }) => {
    const pasos = ['Carrito', 'Checkout', 'Listo'];
    return (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            {pasos.map((paso, i) => {
                const activo = i <= pasoActual;
                const esActual = i === pasoActual;
                return (
                    <React.Fragment key={paso}>
                        <View style={{ alignItems: 'center' }}>
                            <View
                                style={{
                                    width: tamanos.stepSize,
                                    height: tamanos.stepSize,
                                    borderRadius: tamanos.stepSize / 2,
                                    backgroundColor: activo ? C.accent : C.bg,
                                    borderWidth: 2,
                                    borderColor: activo ? C.accent : C.cardBorder,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                {i < pasoActual ? (
                                    <Ionicons name="checkmark" size={tamanos.stepSize * 0.55} color="#FFF" />
                                ) : (
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            color: activo ? '#FFF' : C.textTer,
                                            fontSize: tamanos.stepSize * 0.42,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        {i + 1}
                                    </Text>
                                )}
                            </View>
                            <Text
                                style={{
                                    fontFamily: FUENTES.display,
                                    fontSize: tamanos.stepLabelSize,
                                    color: esActual ? C.accent : C.textTer,
                                    marginTop: 4,
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                {paso}
                            </Text>
                        </View>
                        {i < pasos.length - 1 && (
                            <View
                                style={{
                                    width: tamanos.stepLineWidth,
                                    height: 2,
                                    backgroundColor: i < pasoActual ? C.accent : C.cardBorder,
                                    marginHorizontal: 6,
                                    marginBottom: 16,
                                }}
                            />
                        )}
                    </React.Fragment>
                );
            })}
        </View>
    );
};

// ============================================================
// 🎨 HEADER DE SECCIÓN
// ============================================================
const SectionHeader: React.FC<{
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    color: string;
    tamanos: TamanosCheckout;
    C: SemanticColors;
}> = ({ icon, title, subtitle, color, tamanos, C }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View
            style={{
                width: tamanos.sectionAccentWidth,
                height: tamanos.sectionAccentHeight,
                borderRadius: tamanos.sectionAccentWidth / 2,
                backgroundColor: color,
                marginRight: 12,
            }}
        />
        <View
            style={{
                width: tamanos.sectionIconContainer,
                height: tamanos.sectionIconContainer,
                borderRadius: tamanos.sectionIconContainer / 2,
                backgroundColor: color + '15',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 12,
            }}
        >
            <Ionicons name={icon} size={tamanos.sectionIconSize} color={color} />
        </View>
        <View style={{ flex: 1 }}>
            <Text
                style={{
                    fontFamily: FUENTES.display,
                    fontSize: tamanos.sectionTitleSize,
                    fontWeight: '700',
                    color: C.text,
                    letterSpacing: -0.3,
                    lineHeight: tamanos.sectionTitleSize * 1.2,
                    includeFontPadding: false,
                }}
                allowFontScaling={false}
            >
                {title}
            </Text>
            {subtitle && (
                <Text
                    style={{
                        fontFamily: FUENTES.regular,
                        fontSize: tamanos.sectionSubtitleSize,
                        color: C.textSec,
                        fontWeight: '500',
                        marginTop: 2,
                        includeFontPadding: false,
                        lineHeight: tamanos.sectionSubtitleSize * 1.3,
                    }}
                    allowFontScaling={false}
                >
                    {subtitle}
                </Text>
            )}
        </View>
    </View>
);

// ============================================================
// 🏠 COMPONENTE PRINCIPAL
// ============================================================
export default function PantallaCheckout(props: any) {
    const insets = useSafeAreaInsets();
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();

    const colores = useColores();
    const estilos = useMemo(() => crearEstilos(colores), [colores]);
    const C = useMemo(() => construirColores(colores), [colores]);

    const isTablet = screenWidth >= 768;
    const isDesktop = screenWidth >= 1024;
    const isSmallPhone = screenWidth < 375;

    const tamanos = useMemo(
        () => calcularTamanosCheckout(screenWidth, screenHeight, isTablet, isDesktop, isSmallPhone),
        [screenWidth, screenHeight, isTablet, isDesktop, isSmallPhone],
    );

    const { elementos, vaciarCarrito, calcularTotal } = tiendaCarrito();
    const recargoSuper = tiendaConfiguracionBurger((state) => state.recargoSuper);
    const cargarConfiguracionBurger = tiendaConfiguracionBurger((state) => state.cargarConfiguracion);
    const { crearPedido } = tiendaPedidos();
    const {
        perfil,
        sesion,
        cargando: cargandoAuth,
        actualizarPerfil,
        ubicacionSeleccionada: ubicacionStore,
        guardarUbicacionTemporal,
        cargarUbicacionTemporal,
        limpiarUbicacionTemporal,
    } = tiendaAutenticacion();

    const { nivel, beneficios, calcularDescuento, tieneEnvioGratis, descripcionBeneficios } =
        useBeneficios(perfil?.puntos_acumulados || 0, perfil?.id);

    const toast = useToast();

    useEffect(() => {
        void cargarConfiguracionBurger();
    }, [cargarConfiguracionBurger]);

    const cuponAplicado = props.route?.params?.cuponAplicado || null;
    const cuponPuntosRecibido = props.route?.params?.cuponPuntosAplicado || null;
    const puntosUsadosRecibidos = Number(cuponPuntosRecibido?.puntos_usados) || 0;
    const minimoCompraPuntos = obtenerMinimoCompraParaPuntos(puntosUsadosRecibidos);
    const subtotalParaValidarPuntos = calcularTotal();
    const hayConflictoCuponPuntos = Boolean(cuponAplicado && cuponPuntosRecibido);
    const puntosNoCumplenMinimo = Boolean(
        cuponPuntosRecibido &&
        !hayConflictoCuponPuntos &&
        puntosUsadosRecibidos > 0 &&
        subtotalParaValidarPuntos < minimoCompraPuntos,
    );
    const cuponPuntosAplicado =
        hayConflictoCuponPuntos || puntosNoCumplenMinimo
            ? null
            : cuponPuntosRecibido;
    const ubicacionRecibida = props.route?.params?.ubicacionGuardada || null;

    const [totalFinal, setTotalFinal] = useState(0);
    const [subtotal, setSubtotal] = useState(0);
    const [descuentoNivelAplicado, setDescuentoNivelAplicado] = useState(0);
    const [envioGratisAplicado, setEnvioGratisAplicado] = useState(false);

    const [direccion, setDireccion] = useState('');
    const [direccionCompleta, setDireccionCompleta] = useState('');
    const [telefono, setTelefono] = useState('');
    const [metodoPago, setMetodoPago] = useState('efectivo');
    const [tipoEntrega, setTipoEntrega] = useState('domicilio');
    const [notas, setNotas] = useState('');
    const [mostrarModalExito, setMostrarModalExito] = useState(false);
    const [cargando, setCargando] = useState(false);
    const [guardandoPerfil, setGuardandoPerfil] = useState(false);
    const [cargandoUbicacion, setCargandoUbicacion] = useState(true);

    const [montoConQuePaga, setMontoConQuePaga] = useState<string>('');
    const [vueltoCalculado, setVueltoCalculado] = useState<number>(0);
    const [mostrarVuelto, setMostrarVuelto] = useState(false);

    const [mostrarModalTransferencia, setMostrarModalTransferencia] = useState(false);
    const [pedidoIdTransferencia, setPedidoIdTransferencia] = useState<number | null>(null);
    const [datoCopiado, setDatoCopiado] = useState<'alias' | 'cbu' | null>(null);
    const [mostrarModalTelefono, setMostrarModalTelefono] = useState(false);

    // 🆕 Modal de permisos amigable
    const [mostrarModalPermisosCheckout, setMostrarModalPermisosCheckout] = useState(false);
    const [permisosOmitidos, setPermisosOmitidos] = useState(false);

    const [mostrarMapa, setMostrarMapa] = useState(false);
    const [ubicacionSeleccionada, setUbicacionSeleccionada] = useState<{
        latitude: number;
        longitude: number;
    } | null>(
        ubicacionRecibida
            ? {
                latitude: ubicacionRecibida.latitude,
                longitude: ubicacionRecibida.longitude,
            }
            : null,
    );

    const [direccionDelPerfil, setDireccionDelPerfil] = useState(false);

    const [costoEnvioCalculado, setCostoEnvioCalculado] = useState(0);
    const [distanciaCliente, setDistanciaCliente] = useState<number | null>(null);
    const [distanciaFormateada, setDistanciaFormateada] = useState('');
    const [tiempoEstimado, setTiempoEstimado] = useState(0);
    const [calculandoEnvio, setCalculandoEnvio] = useState(false);
    const [envioDisponible, setEnvioDisponible] = useState(true);
    const [mensajeEnvio, setMensajeEnvio] = useState('');

    const [modoDireccion, setModoDireccion] = useState<ModoDireccion>('vista');
    const [direccionInput, setDireccionInput] = useState('');
    const [verificandoDireccion, setVerificandoDireccion] = useState(false);
    const [camposManuales, setCamposManuales] = useState({
        calle: '',
        numero: '',
        piso: '',
        departamento: '',
        barrio: '',
        ciudad: '',
        codigoPostal: '',
    });
    const [errorDireccion, setErrorDireccion] = useState<string | null>(null);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideUpAnim = useRef(new Animated.Value(20)).current;
    const dot1Anim = useRef(new Animated.Value(0)).current;
    const dot2Anim = useRef(new Animated.Value(0)).current;
    const dot3Anim = useRef(new Animated.Value(0)).current;

    const shineX = useSharedValue(-1);
    const shineStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: shineX.value * 350 }],
    }));

    const ultimaUbicacionCalculada = useRef<string>('');
    const avisoGuardPuntosMostrado = useRef(false);

    useEffect(() => {
        if (!hayConflictoCuponPuntos && !puntosNoCumplenMinimo) {
            avisoGuardPuntosMostrado.current = false;
            return;
        }
        if (avisoGuardPuntosMostrado.current) return;

        avisoGuardPuntosMostrado.current = true;
        if (hayConflictoCuponPuntos) {
            toast.advertencia('No podés usar cupón y puntos al mismo tiempo.');
        } else {
            toast.advertencia(
                `Para usar ${puntosUsadosRecibidos} puntos, el pedido debe ser de al menos ${formatearPrecio(minimoCompraPuntos)}. Los puntos no se aplicarán.`,
            );
        }
    }, [
        hayConflictoCuponPuntos,
        puntosNoCumplenMinimo,
        puntosUsadosRecibidos,
        minimoCompraPuntos,
        toast,
    ]);

    const precioUnitario = (precio: any) => (typeof precio === 'number' ? precio : Number(precio));

    const calcularVuelto = (montoPago: string) => {
        const pago = parseFloat(montoPago.replace(',', '.'));
        if (isNaN(pago) || pago <= 0) {
            setVueltoCalculado(0);
            setMostrarVuelto(false);
            return;
        }
        const vuelto = pago - totalFinal;
        if (vuelto >= 0) {
            setVueltoCalculado(vuelto);
            setMostrarVuelto(true);
        } else {
            setVueltoCalculado(0);
            setMostrarVuelto(false);
        }
    };

    useEffect(() => {
        if (!cargandoAuth && !sesion) {
            Alert.alert(
                'Iniciá sesión',
                'Necesitás una cuenta para confirmar tu pedido.',
                [
                    { text: 'Volver al carrito', style: 'cancel', onPress: () => props.navigation.goBack() },
                    { text: 'Iniciar sesión', onPress: () => props.navigation.replace('Login') },
                    { text: 'Registrarme', onPress: () => props.navigation.replace('Registro') },
                ],
                { cancelable: false },
            );
        }
    }, [sesion, cargandoAuth]);

    useEffect(() => {
        shineX.value = withRepeat(withTiming(1, { duration: 2200 }), -1, false);
    }, []);

    useEffect(() => {
        if (!sesion) return;
        cargarDatosPerfil();
        servicioEnvios.inicializar();

        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.timing(slideUpAnim, { toValue: 0, duration: 450, useNativeDriver: true }),
        ]).start();

        if (ubicacionRecibida) {
            setUbicacionSeleccionada({
                latitude: ubicacionRecibida.latitude,
                longitude: ubicacionRecibida.longitude,
            });
            setDireccion(ubicacionRecibida.direccion || '');
            setDireccionCompleta(ubicacionRecibida.direccion || '');
            setDireccionDelPerfil(false);
            setCargandoUbicacion(false);
            if (ubicacionRecibida.direccion) guardarUbicacionTemporal(ubicacionRecibida);
        } else {
            cargarUbicacionDesdeStore();
        }
    }, [sesion]);

    useEffect(() => {
        if (perfil) {
            if (perfil.telefono && !telefono) setTelefono(perfil.telefono);

            const partesDireccion: string[] = [];
            if (perfil.direccion_calle) partesDireccion.push(perfil.direccion_calle);
            if (perfil.direccion_numero) partesDireccion.push(perfil.direccion_numero);
            if (perfil.direccion_piso) partesDireccion.push(`Piso ${perfil.direccion_piso}`);
            if (perfil.direccion_departamento) partesDireccion.push(`Depto ${perfil.direccion_departamento}`);
            if (perfil.direccion_barrio) partesDireccion.push(perfil.direccion_barrio);
            if (perfil.direccion_ciudad) partesDireccion.push(perfil.direccion_ciudad);
            if (perfil.direccion_codigo_postal) partesDireccion.push(`CP ${perfil.direccion_codigo_postal}`);

            const direccionCompletaPerfil = partesDireccion.length > 0 ? partesDireccion.join(', ') : '';

            if (direccionCompletaPerfil && !ubicacionSeleccionada && !ubicacionRecibida) {
                setDireccion(direccionCompletaPerfil);
                setDireccionCompleta(direccionCompletaPerfil);
                setDireccionDelPerfil(true);
            }
        }
    }, [perfil]);

    useEffect(() => {
        const totalActual = calcularTotal();
        const descuentoNivel = beneficios ? calcularDescuento(totalActual) : 0;
        const envioGratisNivel = beneficios ? tieneEnvioGratis(totalActual) : false;

        const resumen = calcularResumenPedido({
            subtotal: totalActual,
            cuponAplicado,
            cuponPuntosAplicado,
            descuentoNivel,
            costoEnvio: tipoEntrega === 'retiro' ? 0 : costoEnvioCalculado,
            tipoEntrega,
            envioGratisNivel,
        });

        setSubtotal(resumen.subtotal);
        setDescuentoNivelAplicado(resumen.descuentoNivel);
        setEnvioGratisAplicado(resumen.envioGratis);
        setTotalFinal(resumen.totalFinal);
    }, [
        costoEnvioCalculado,
        tipoEntrega,
        calcularTotal,
        beneficios,
        cuponAplicado,
        cuponPuntosAplicado,
        calcularDescuento,
        tieneEnvioGratis,
        recargoSuper,
    ]);

    const cargarUbicacionDesdeStore = async () => {
        setCargandoUbicacion(true);
        try {
            const ubicacionCargada = await cargarUbicacionTemporal();
            if (ubicacionCargada) {
                setUbicacionSeleccionada({
                    latitude: ubicacionCargada.latitude,
                    longitude: ubicacionCargada.longitude,
                });
                setDireccion(ubicacionCargada.direccion || '');
                setDireccionCompleta(ubicacionCargada.direccion || '');
                setDireccionDelPerfil(false);
                setCargandoUbicacion(false);
                return;
            }
            if (ubicacionStore) {
                setUbicacionSeleccionada({
                    latitude: ubicacionStore.latitude,
                    longitude: ubicacionStore.longitude,
                });
                setDireccion(ubicacionStore.direccion || '');
                setDireccionCompleta(ubicacionStore.direccion || '');
                setDireccionDelPerfil(false);
                setCargandoUbicacion(false);
                return;
            }
            await obtenerUbicacionActual();
        } catch (error) {
            await obtenerUbicacionActual();
        } finally {
            setCargandoUbicacion(false);
        }
    };

    const cargarDatosPerfil = () => {
        if (perfil) {
            setTelefono(perfil.telefono || '');
            const partesDireccion: string[] = [];
            if (perfil.direccion_calle) partesDireccion.push(perfil.direccion_calle);
            if (perfil.direccion_numero) partesDireccion.push(perfil.direccion_numero);
            if (perfil.direccion_piso) partesDireccion.push(`Piso ${perfil.direccion_piso}`);
            if (perfil.direccion_departamento) partesDireccion.push(`Depto ${perfil.direccion_departamento}`);
            if (perfil.direccion_barrio) partesDireccion.push(perfil.direccion_barrio);
            if (perfil.direccion_ciudad) partesDireccion.push(perfil.direccion_ciudad);
            if (perfil.direccion_codigo_postal) partesDireccion.push(`CP ${perfil.direccion_codigo_postal}`);

            const direccionCompletaPerfil = partesDireccion.length > 0 ? partesDireccion.join(', ') : '';
            if (direccionCompletaPerfil && !ubicacionStore && !ubicacionRecibida) {
                setDireccion(direccionCompletaPerfil);
                setDireccionCompleta(direccionCompletaPerfil);
                setDireccionDelPerfil(true);
            }
        }
    };

    const guardarDireccionEnPerfil = async () => {
        if (!perfil?.id) return;
        setGuardandoPerfil(true);
        try {
            const datosActualizados: any = {};
            if (telefono) datosActualizados.telefono = telefono;
            if (camposManuales.calle) datosActualizados.direccion_calle = camposManuales.calle;
            if (camposManuales.numero) datosActualizados.direccion_numero = camposManuales.numero;
            if (camposManuales.piso) datosActualizados.direccion_piso = camposManuales.piso;
            if (camposManuales.departamento) datosActualizados.direccion_departamento = camposManuales.departamento;
            if (camposManuales.barrio) datosActualizados.direccion_barrio = camposManuales.barrio;
            if (camposManuales.ciudad) datosActualizados.direccion_ciudad = camposManuales.ciudad;
            if (camposManuales.codigoPostal) datosActualizados.direccion_codigo_postal = camposManuales.codigoPostal;
            if (Object.keys(datosActualizados).length > 0) await actualizarPerfil(datosActualizados);
        } catch (error) {
        } finally {
            setGuardandoPerfil(false);
        }
    };

    const calcularCostoEnvio = async (lat: number, lng: number) => {
        setCalculandoEnvio(true);
        try {
            const resultado = await servicioEnvios.calcularCostoEnvio(lat, lng);
            if (resultado.esValido && resultado.dentroCobertura) {
                setCostoEnvioCalculado(resultado.costo);
                setDistanciaCliente(resultado.distancia);
                setDistanciaFormateada(resultado.distanciaFormateada);
                setTiempoEstimado(resultado.tiempoEstimado);
                setEnvioDisponible(true);
                setMensajeEnvio('');
            } else {
                setEnvioDisponible(false);
                setMensajeEnvio(resultado.mensaje || 'No disponible');
                setCostoEnvioCalculado(0);
                setDistanciaFormateada('');
                setTiempoEstimado(0);
            }
        } catch (error) {
            setEnvioDisponible(false);
            setMensajeEnvio('Error al calcular el envío');
        } finally {
            setCalculandoEnvio(false);
        }
    };

    useEffect(() => {
        if (!ubicacionSeleccionada || tipoEntrega !== 'domicilio') {
            if (tipoEntrega === 'retiro') {
                setCostoEnvioCalculado(0);
                setEnvioDisponible(true);
                setDistanciaFormateada('');
                setTiempoEstimado(0);
                ultimaUbicacionCalculada.current = '';
            }
            return;
        }

        const key = `${ubicacionSeleccionada.latitude.toFixed(6)},${ubicacionSeleccionada.longitude.toFixed(6)}`;
        if (ultimaUbicacionCalculada.current === key) return;
        ultimaUbicacionCalculada.current = key;
        calcularCostoEnvio(ubicacionSeleccionada.latitude, ubicacionSeleccionada.longitude);
    }, [ubicacionSeleccionada, tipoEntrega]);

    useEffect(() => {
        if (mostrarModalExito) {
            const animateDot = (anim: Animated.Value, delay: number) =>
                Animated.loop(
                    Animated.sequence([
                        Animated.delay(delay),
                        Animated.timing(anim, { toValue: 1, duration: 400, useNativeDriver: true }),
                        Animated.timing(anim, { toValue: 0.3, duration: 400, useNativeDriver: true }),
                        Animated.delay(200),
                    ]),
                );
            Animated.parallel([
                animateDot(dot1Anim, 0),
                animateDot(dot2Anim, 200),
                animateDot(dot3Anim, 400),
            ]).start();
        } else {
            dot1Anim.setValue(0);
            dot2Anim.setValue(0);
            dot3Anim.setValue(0);
        }
    }, [mostrarModalExito]);

    const obtenerUbicacionActual = async () => {
        try {
            const tienePermiso = await asegurarPermisosUbicacion();
            if (!tienePermiso) return;
            const ubicacion = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const { latitude, longitude } = ubicacion.coords;
            setUbicacionSeleccionada({ latitude, longitude });
            const direccionObtenida = await obtenerDireccionDesdeCoordenadas(latitude, longitude);
            if (direccionObtenida) {
                setDireccionCompleta(direccionObtenida);
                setDireccion(direccionObtenida);
                setDireccionDelPerfil(false);
                await guardarUbicacionTemporal({ latitude, longitude, direccion: direccionObtenida });
            }
        } catch (error) { }
    };

    const abrirEdicionDireccion = () => {
        setDireccionInput(direccionCompleta || direccion || '');
        setErrorDireccion(null);
        setModoDireccion('texto');
    };

    const cancelarEdicionDireccion = () => {
        setModoDireccion('vista');
        setErrorDireccion(null);
        setDireccionInput('');
    };

    const verificarDireccionTexto = async () => {
        const texto = direccionInput.trim();
        if (texto.length < 5) {
            setErrorDireccion('Ingresá una dirección más completa');
            return;
        }
        setVerificandoDireccion(true);
        setErrorDireccion(null);
        try {
            const tienePermiso = await asegurarPermisosUbicacion();
            if (!tienePermiso) {
                setErrorDireccion('Necesitamos permiso de ubicación para verificar');
                setVerificandoDireccion(false);
                return;
            }
            const resultados = await Location.geocodeAsync(texto);
            if (resultados && resultados.length > 0) {
                const { latitude, longitude } = resultados[0];
                const direccionFormateada = await obtenerDireccionDesdeCoordenadas(latitude, longitude);
                setUbicacionSeleccionada({ latitude, longitude });
                setDireccion(texto);
                setDireccionCompleta(direccionFormateada || texto);
                setDireccionDelPerfil(false);
                await guardarUbicacionTemporal({
                    latitude,
                    longitude,
                    direccion: direccionFormateada || texto,
                    seleccionadaPorUsuario: true,
                });
                setCamposManuales({
                    calle: '',
                    numero: '',
                    piso: '',
                    departamento: '',
                    barrio: '',
                    ciudad: '',
                    codigoPostal: '',
                });
                setModoDireccion('vista');
                toast.exito('📍 Dirección verificada');
            } else {
                setErrorDireccion('No pudimos encontrar esa dirección. Completala manualmente:');
                setModoDireccion('formulario');
                setCamposManuales({
                    calle: texto,
                    numero: '',
                    piso: '',
                    departamento: '',
                    barrio: '',
                    ciudad: '',
                    codigoPostal: '',
                });
            }
        } catch (error) {
            setErrorDireccion('Hubo un error al verificar. Completala manualmente:');
            setModoDireccion('formulario');
        } finally {
            setVerificandoDireccion(false);
        }
    };

    const aplicarDireccionManual = async () => {
        if (!camposManuales.calle || !camposManuales.numero) {
            setErrorDireccion('Completá al menos calle y número');
            return;
        }
        setVerificandoDireccion(true);
        setErrorDireccion(null);

        const partes = [
            `${camposManuales.calle} ${camposManuales.numero}`,
            camposManuales.piso ? `Piso ${camposManuales.piso}` : '',
            camposManuales.departamento ? `Depto ${camposManuales.departamento}` : '',
            camposManuales.barrio,
            camposManuales.ciudad,
            camposManuales.codigoPostal ? `CP ${camposManuales.codigoPostal}` : '',
        ].filter(Boolean);

        const direccionConstruida = partes.join(', ');

        try {
            const tienePermiso = await asegurarPermisosUbicacion();
            if (!tienePermiso) {
                setErrorDireccion('Necesitamos permiso de ubicación para calcular el envío');
                setVerificandoDireccion(false);
                return;
            }
            const resultados = await Location.geocodeAsync(direccionConstruida);
            if (resultados && resultados.length > 0) {
                const { latitude, longitude } = resultados[0];
                setUbicacionSeleccionada({ latitude, longitude });
                setDireccion(direccionConstruida);
                setDireccionCompleta(direccionConstruida);
                setDireccionDelPerfil(false);
                await guardarUbicacionTemporal({
                    latitude,
                    longitude,
                    direccion: direccionConstruida,
                    seleccionadaPorUsuario: true,
                });
                setModoDireccion('vista');
                toast.exito('📍 Dirección guardada');
            } else {
                Alert.alert(
                    '📍 Necesitamos tu ubicación exacta',
                    'No pudimos ubicar esa dirección en el mapa. Elegí tu ubicación exacta con el mapa para continuar.',
                    [
                        { text: 'Cancelar', style: 'cancel' },
                        { text: 'Abrir mapa', onPress: () => setMostrarMapa(true) },
                    ],
                );
            }
        } catch (error) {
            setErrorDireccion('Hubo un error al verificar la dirección');
        } finally {
            setVerificandoDireccion(false);
        }
    };

    const volverAlModoTexto = () => {
        setModoDireccion('texto');
        setErrorDireccion(null);
    };

    const handleVolverAlCarrito = async () => {
        if (ubicacionSeleccionada) {
            const direccionObtenida = await obtenerDireccionDesdeCoordenadas(
                ubicacionSeleccionada.latitude,
                ubicacionSeleccionada.longitude,
            );
            const ubicacionCompleta: UbicacionGuardada = {
                latitude: ubicacionSeleccionada.latitude,
                longitude: ubicacionSeleccionada.longitude,
                direccion: direccionObtenida || `${ubicacionSeleccionada.latitude}, ${ubicacionSeleccionada.longitude}`,
                seleccionadaPorUsuario: true,
            };
            await guardarUbicacionTemporal(ubicacionCompleta);
        }
        props.navigation.goBack();
    };

    const handleConfirmarUbicacion = async (ubicacion: {
        latitude: number;
        longitude: number;
        direccion: string;
    }) => {
        setUbicacionSeleccionada({ latitude: ubicacion.latitude, longitude: ubicacion.longitude });
        setDireccion(ubicacion.direccion);
        setDireccionCompleta(ubicacion.direccion);
        setDireccionDelPerfil(false);
        setCamposManuales({
            calle: '',
            numero: '',
            piso: '',
            departamento: '',
            barrio: '',
            ciudad: '',
            codigoPostal: '',
        });
        await guardarUbicacionTemporal({
            latitude: ubicacion.latitude,
            longitude: ubicacion.longitude,
            direccion: ubicacion.direccion,
            seleccionadaPorUsuario: true,
        });
        setMostrarMapa(false);
        setModoDireccion('vista');
        setErrorDireccion(null);
        toast.exito('📍 Ubicación seleccionada correctamente');
    };

    const handleUbicacionActual = async (direccion: DireccionNormalizada) => {
        console.log('📍 [Checkout] Ubicación obtenida:', direccion);

        setUbicacionSeleccionada({
            latitude: direccion.latitude,
            longitude: direccion.longitude,
        });

        setCamposManuales({
            calle: direccion.calle,
            numero: direccion.numero,
            piso: direccion.piso,
            departamento: direccion.departamento,
            barrio: direccion.barrio,
            ciudad: direccion.ciudad,
            codigoPostal: direccion.codigoPostal,
        });

        const direccionTexto = direccion.direccionCompleta || direccion.calle || 'Ubicación actual';
        setDireccion(direccionTexto);
        setDireccionCompleta(direccionTexto);
        setDireccionDelPerfil(false);

        await guardarUbicacionTemporal({
            latitude: direccion.latitude,
            longitude: direccion.longitude,
            direccion: direccionTexto,
            seleccionadaPorUsuario: true,
        });

        setModoDireccion('vista');
        setErrorDireccion(null);

        toast.exito('📍 Ubicación detectada correctamente');
    };

    const handleGuardarTelefonoCheckout = async (valor: string) => {
        const limpio = valor.trim();
        if (limpio.length < 6) return;

        setTelefono(limpio);
        setMostrarModalTelefono(false);

        if (perfil?.id) {
            try {
                await actualizarPerfil({ telefono: limpio });
            } catch (error) {
                console.warn('⚠️ No se pudo guardar el teléfono en el perfil:', error);
            }
        }

        toast.exito('📱 Teléfono guardado');
    };

    const copiarAlias = async () => {
        await Clipboard.setStringAsync(ALIAS_TRANSFERENCIA);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
        setDatoCopiado('alias');
        toast.exito('¡Alias copiado!');
        setTimeout(() => setDatoCopiado(null), 2000);
    };

    const copiarCbu = async () => {
        const cbuLimpio = CUENTA_TRANSFERENCIA.replace(/^CBU:\s*/i, '').trim();
        await Clipboard.setStringAsync(cbuLimpio);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
        setDatoCopiado('cbu');
        toast.exito('¡CBU copiado!');
        setTimeout(() => setDatoCopiado(null), 2000);
    };

    const enviarComprobanteWhatsApp = async () => {
        const texto = `Hola! Te envío el comprobante de transferencia por ${formatearPrecio(totalFinal)} del pedido #${pedidoIdTransferencia}.`;
        const url = `https://wa.me/${WHATSAPP_LOCAL}?text=${encodeURIComponent(texto)}`;
        try {
            await Linking.openURL(url);
        } catch {
            toast.error('No se pudo abrir WhatsApp');
        }
    };

    const abrirBanco = async () => {
        const schemes = ['mercadopago://', 'mercadopago.com.ar://', 'mp://', 'mercadopago://home'];
        for (const scheme of schemes) {
            try {
                const puedeAbrir = await Linking.canOpenURL(scheme);
                if (puedeAbrir) {
                    await Linking.openURL(scheme);
                    toast.exito('📱 Abriendo Mercado Pago');
                    return;
                }
            } catch { }
        }
        try {
            await Linking.openURL('https://www.mercadopago.com.ar/');
            toast.info('🌐 Abriendo Mercado Pago web');
        } catch {
            toast.error('No se pudo abrir Mercado Pago');
        }
    };

    // 🆕 Lógica central de crear pedido (sin chequeo de permisos)
    const ejecutarCreacionPedido = async () => {
        if (!sesion || !perfil?.id) {
            Alert.alert('Iniciá sesión', 'Necesitás una cuenta para confirmar el pedido.');
            return;
        }

        if (!direccion && tipoEntrega === 'domicilio') {
            toast.advertencia('Ingresa una dirección de entrega');
            return;
        }
        const metodoPagoAlCrear = metodoPago;

        const telefonoValido = telefono && telefono.trim().length >= 6;
        if (!telefonoValido) {
            setMostrarModalTelefono(true);
            return;
        }

        let recargoSuperActual = recargoSuper;
        if (elementos.some((elemento) => obtenerTamanoBurger(elemento) === 'super')) {
            const configuracion = await cargarConfiguracionBurger();
            if (!configuracion.success) {
                toast.error('No se pudo verificar el precio de Súper. Reintentá antes de confirmar.');
                return;
            }
            recargoSuperActual = tiendaConfiguracionBurger.getState().recargoSuper;
        }

        const totalActual = calcularTotal();
        const descuentoNivel = beneficios ? calcularDescuento(totalActual) : 0;
        const envioGratisNivel = beneficios ? tieneEnvioGratis(totalActual) : false;
        const resumen = calcularResumenPedido({
            subtotal: totalActual,
            cuponAplicado,
            cuponPuntosAplicado,
            descuentoNivel,
            costoEnvio: tipoEntrega === 'retiro' ? 0 : costoEnvioCalculado,
            tipoEntrega,
            envioGratisNivel,
        });

        const totalFinalActual = resumen.totalFinal;
        setSubtotal(resumen.subtotal);
        setDescuentoNivelAplicado(resumen.descuentoNivel);
        setEnvioGratisAplicado(resumen.envioGratis);
        setTotalFinal(totalFinalActual);

        if (metodoPago === 'efectivo') {
            const pago = parseFloat(montoConQuePaga.replace(',', '.'));
            if (isNaN(pago) || pago < totalFinalActual) {
                toast.advertencia('El monto ingresado es insuficiente');
                return;
            }
        }

        setCargando(true);
        await guardarDireccionEnPerfil();

        const items = elementos.map((e) => {
            const tamano = obtenerTamanoBurger(e);
            const descripcionTamano = tamano ? obtenerDescripcionTamanoBurger(tamano) : '';
            const precioUnitarioActual = obtenerPrecioElementoCarrito(e, recargoSuperActual);
            return {
                producto_id: e.producto.id,
                nombre: descripcionTamano
                    ? `${e.producto.nombre} (${descripcionTamano})`
                    : e.producto.nombre,
                cantidad: e.cantidad,
                precio_unitario: precioUnitarioActual,
                total: precioUnitarioActual * e.cantidad,
                descripcion: [e.producto.descripcion || '', descripcionTamano].filter(Boolean).join(' · '),
                imagen: e.producto.imagen || '',
                ...(tamano
                    ? {
                        tamano,
                        peso_gramos: tamano === 'super' ? 125 : 85,
                        pan: tamano === 'super' ? 'Pan artesano' : 'Pan de sésamo',
                    }
                    : {}),
            };
        });

        const datosPedido: any = {
            id_de_usuario: perfil?.id,
            cliente_nombre: perfil?.nombre_cliente,
            telefono,
            direccion: tipoEntrega === 'retiro' ? 'Retiro en local' : direccionCompleta || direccion || 'Sin dirección',
            estado: 'pendiente',
            total_parcial: resumen.subtotal,
            total: resumen.totalFinal,
            costo_envio: resumen.costoEnvioFinal,
            items_json: items,
            metodo_pago: metodoPagoAlCrear,
            tipo_entrega: tipoEntrega,
            notas,
            puntos_usados: cuponPuntosAplicado?.puntos_usados || 0,
            lat_cliente: ubicacionSeleccionada?.latitude || null,
            lng_cliente: ubicacionSeleccionada?.longitude || null,
            distancia_km: distanciaCliente,
            tiempo_estimado: tiempoEstimado,
            descuento_nivel: resumen.descuentoNivel,
            descuento_cupon: resumen.descuentoCupon,
            descuento_puntos: resumen.descuentoPuntos,
            envio_gratis: resumen.envioGratis,
            nivel_cliente: nivel?.nombre || 'Bronce',
        };

        if (metodoPago === 'efectivo' && montoConQuePaga && mostrarVuelto) {
            datosPedido.monto_pago = parseFloat(montoConQuePaga.replace(',', '.'));
            datosPedido.vuelto = vueltoCalculado;
        }

        const resultado = await crearPedido(datosPedido);
        if (resultado.error) {
            toast.error(resultado.error);
            setCargando(false);
            return;
        }

        const pedidoId = resultado.id;
        if (!pedidoId) {
            toast.error('Error: No se pudo obtener el ID del pedido');
            setCargando(false);
            return;
        }

        // ✅ Notificar admins
        try {
            await notificacionService.notificarAdminsNuevoPedido({
                id: pedidoId,
                cliente_nombre: perfil?.nombre_cliente,
                total: resumen.totalFinal,
                cantidad_items: elementos.length,
                tipo_entrega: tipoEntrega,
            });
        } catch (err) {
            console.warn('⚠️ Error notificando admins (no rompe el flujo):', err);
        }

        // ✅ Finalizar cupón
        if (cuponAplicado?.id && perfil?.id) {
            try {
                await cuponService.finalizarCuponPedido(cuponAplicado.id, perfil.id, pedidoId);
            } catch (err) {
                console.warn('⚠️ Error finalizando cupón (no rompe el flujo):', err);
            }
        }

        if (cuponPuntosAplicado?.puntos_usados > 0 && perfil?.id && pedidoId) {
            try {
                const { data: canjesRecientes } = await supabase
                    .from('canjes')
                    .select('id')
                    .eq('usuario_id', perfil.id)
                    .eq('puntos_usados', cuponPuntosAplicado.puntos_usados)
                    .eq('usado_en_pedido', false)
                    .order('fecha', { ascending: false })
                    .limit(1);

                if (canjesRecientes && canjesRecientes.length > 0) {
                    const canjeId = canjesRecientes[0].id;
                    await supabase
                        .from('canjes')
                        .update({ usado_en_pedido: true, pedido_id: pedidoId })
                        .eq('id', canjeId);
                }
            } catch (error) { }
        }

        vaciarCarrito();
        try {
            await limpiarUbicacionTemporal();
        } catch (err) {
            console.warn('⚠️ Error limpiando ubicación temporal (no rompe el flujo):', err);
        }

        if (metodoPagoAlCrear === 'transferencia') {
            setCargando(false);
            setMostrarModalExito(false);
            setMostrarModalTransferencia(true);
            setPedidoIdTransferencia(pedidoId);
            return;
        }

        setCargando(false);
        setMostrarModalExito(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
        setTimeout(() => {
            setMostrarModalExito(false);
            props.navigation.replace('Seguimiento', { pedidoId });
        }, 2800);
    };

    // ✅ confirmarPedido: chequea permisos y abre el modal amigable
    const confirmarPedido = async () => {
        if (!sesion || !perfil?.id) {
            Alert.alert('Iniciá sesión', 'Necesitás una cuenta para confirmar el pedido.');
            return;
        }

        // Si el usuario ya omitió los permisos antes, saltamos el chequeo
        if (permisosOmitidos) {
            await ejecutarCreacionPedido();
            return;
        }

        const tieneNotif = await notificacionService.tienePermisos();
        const { status: locStatus } = await Location.getForegroundPermissionsAsync();

        if (!tieneNotif || locStatus !== 'granted') {
            setMostrarModalPermisosCheckout(true);
            return;
        }

        await ejecutarCreacionPedido();
    };

    const cerrarModalTransferencia = () => {
        setMostrarModalTransferencia(false);
        setMostrarModalExito(false); // ✅ por si quedó abierto
        const pedidoId = pedidoIdTransferencia;
        setPedidoIdTransferencia(null);
        if (pedidoId) {
            props.navigation.replace('Seguimiento', { pedidoId, transferenciaPendiente: true });
        }
    };

    const resumenUI = calcularResumenPedido({
        subtotal: calcularTotal(),
        cuponAplicado,
        cuponPuntosAplicado,
        descuentoNivel: beneficios ? calcularDescuento(calcularTotal()) : 0,
        costoEnvio: tipoEntrega === 'retiro' ? 0 : costoEnvioCalculado,
        tipoEntrega,
        envioGratisNivel: beneficios ? tieneEnvioGratis(calcularTotal()) : false,
    });
    const descuentoPuntos = resumenUI.descuentoPuntos;
    const descuentoCuponUI = resumenUI.descuentoCupon;
    const envioGratisCupon = resumenUI.envioGratisPorCupon;

    const metodosPago = [
        { id: 'efectivo', label: 'Efectivo', icono: 'cash-outline' },
        { id: 'transferencia', label: 'Transferir', icono: 'swap-horizontal-outline' },
    ];

    const tiposEntrega = [
        {
            id: 'domicilio',
            label: 'Delivery',
            subtitle: 'Te lo llevamos a tu puerta',
            icono: 'home-outline',
            costo: envioGratisAplicado ? 0 : envioDisponible && costoEnvioCalculado > 0 ? costoEnvioCalculado : 0,
        },
        { id: 'retiro', label: 'Retiro en local', subtitle: 'Pasás a buscarlo', icono: 'storefront-outline', costo: 0 },
    ];

    const renderLoaderDots = () => {
        const dots = [{ anim: dot1Anim }, { anim: dot2Anim }, { anim: dot3Anim }];
        return dots.map((dot, index) => {
            const opacity = dot.anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
            const scale = dot.anim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] });
            return (
                <Animated.View
                    key={index}
                    style={{
                        width: tamanos.modalDotSize,
                        height: tamanos.modalDotSize,
                        borderRadius: tamanos.modalDotSize / 2,
                        backgroundColor: C.accent,
                        opacity,
                        transform: [{ scale }],
                    }}
                />
            );
        });
    };

    if (cargandoAuth || !sesion) {
        return (
            <View style={[estilos.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={C.accent} />
                <Text
                    style={{
                        fontFamily: FUENTES.display,
                        marginTop: 16,
                        color: C.textSec,
                        fontSize: 14,
                        includeFontPadding: false,
                    }}
                    allowFontScaling={false}
                >
                    {cargandoAuth ? 'Verificando sesión...' : 'Redirigiendo...'}
                </Text>
                <Toast
                    visible={toast.visible}
                    mensaje={toast.mensaje}
                    tipo={toast.tipo}
                    ocultar={toast.ocultar}
                />
            </View>
        );
    }

    return (
        <View style={estilos.container}>
            <LinearGradient
                colors={[colores.fondo, colores.surface, colores.fondo]}
                style={estilos.backgroundGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />

            {/* HEADER CHECKOUT */}
            <View style={{ position: 'relative' }}>
                <LinearGradient
                    colors={['#17191F', '#252A33']}
                    style={[
                        StyleSheet.absoluteFill,
                        {
                            borderBottomLeftRadius: 30,
                            borderBottomRightRadius: 30,
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.22,
                            shadowRadius: 18,
                        },
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                />

                <View
                    style={[
                        estilos.header,
                        {
                            paddingTop: insets.top + tamanos.headerTopPadding,
                            paddingHorizontal: tamanos.paddingHorizontal,
                            paddingBottom: tamanos.headerBottomPadding,
                        },
                    ]}
                >
                    <TouchableOpacity
                        style={estilos.backButtonGlass}
                        onPress={handleVolverAlCarrito}
                        activeOpacity={0.7}
                        hitSlop={8}
                    >
                        <Ionicons name="arrow-back" size={tamanos.backIconSize} color="#FFF" />
                    </TouchableOpacity>
                    <Text
                        style={[estilos.title, { fontSize: tamanos.tituloSize, color: '#FFF' }]}
                        allowFontScaling={false}
                        numberOfLines={1}
                    >
                        Confirmar Pedido
                    </Text>
                    <View style={{ width: tamanos.backIconSize + 16 }} />
                </View>

                <View
                    style={[
                        estilos.stepsContainer,
                        {
                            paddingHorizontal: tamanos.paddingHorizontal,
                            paddingTop: 16,
                            paddingBottom: 22,
                        },
                    ]}
                >
                    <StepsBar pasoActual={1} tamanos={tamanos} C={C} />
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ flex: 1 }}
                contentContainerStyle={[
                    estilos.scroll,
                    {
                        paddingHorizontal: tamanos.paddingHorizontal,
                        paddingBottom: insets.bottom + 132,
                        paddingTop: tamanos.sectionMarginTop + 4,
                    },
                ]}
            >
                {/* 🎁 BENEFICIOS DE NIVEL */}
                {perfil && beneficios && (nivel || beneficios.descuento > 0 || beneficios.envioGratis) && (
                    <Animated.View
                        style={{
                            opacity: fadeAnim,
                            transform: [{ translateY: slideUpAnim }],
                            marginBottom: tamanos.cardMarginBottom,
                            marginTop: tamanos.sectionMarginTop,
                        }}
                    >
                        <View style={{ borderRadius: tamanos.beneficiosRadius, overflow: 'hidden' }}>
                            <LinearGradient
                                colors={[C.accent + '18', C.accentSecondary + '08']}
                                style={StyleSheet.absoluteFill}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                            />
                            <View
                                style={{
                                    padding: tamanos.beneficiosPadding,
                                    borderWidth: 1,
                                    borderColor: C.accentBorder,
                                    borderRadius: tamanos.beneficiosRadius,
                                }}
                            >
                                <View style={estilos.beneficiosHeader}>
                                    <View
                                        style={{
                                            width: tamanos.beneficiosIconSize,
                                            height: tamanos.beneficiosIconSize,
                                            borderRadius: tamanos.beneficiosIconSize / 2,
                                            backgroundColor: C.accent + '20',
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <Text style={{ fontSize: tamanos.beneficiosEmojiSize }} allowFontScaling={false}>
                                            {nivel?.icono || '⭐'}
                                        </Text>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.display,
                                                fontSize: tamanos.beneficiosTitleSize,
                                                color: C.accent,
                                                fontWeight: '700',
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            {nivel?.nombre || 'Cliente'}
                                        </Text>
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.regular,
                                                fontSize: tamanos.beneficiosDescSize,
                                                color: C.textSec,
                                                includeFontPadding: false,
                                                marginTop: 2,
                                            }}
                                            allowFontScaling={false}
                                            numberOfLines={2}
                                        >
                                            {descripcionBeneficios || 'Acumulá puntos para subir de nivel'}
                                        </Text>
                                    </View>
                                </View>

                                <View style={estilos.beneficiosList}>
                                    {beneficios.descuento > 0 && (
                                        <View
                                            style={[
                                                estilos.beneficioTag,
                                                {
                                                    paddingHorizontal: tamanos.beneficioTagPaddingH,
                                                    paddingVertical: tamanos.beneficioTagPaddingV,
                                                    borderRadius: tamanos.beneficioTagRadius,
                                                    backgroundColor: colores.surface,
                                                    borderColor: colores.border,
                                                },
                                            ]}
                                        >
                                            <Ionicons name="pricetag-outline" size={tamanos.beneficioTagIconSize} color={C.accent} />
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.regular,
                                                    fontSize: tamanos.beneficioTagTextSize,
                                                    color: C.accent,
                                                    fontWeight: '600',
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                {beneficios.descuento}% OFF
                                            </Text>
                                        </View>
                                    )}
                                    {beneficios.envioGratis && (
                                        <View
                                            style={[
                                                estilos.beneficioTag,
                                                {
                                                    paddingHorizontal: tamanos.beneficioTagPaddingH,
                                                    paddingVertical: tamanos.beneficioTagPaddingV,
                                                    borderRadius: tamanos.beneficioTagRadius,
                                                    backgroundColor: colores.surface,
                                                    borderColor: colores.border,
                                                },
                                            ]}
                                        >
                                            <Ionicons name="bicycle-outline" size={tamanos.beneficioTagIconSize} color={C.success} />
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.regular,
                                                    fontSize: tamanos.beneficioTagTextSize,
                                                    color: C.success,
                                                    fontWeight: '600',
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                Envío gratis
                                            </Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        </View>
                    </Animated.View>
                )}

                {/* 📞 CONTACTO */}
                <Animated.View
                    style={{
                        opacity: fadeAnim,
                        transform: [{ translateY: slideUpAnim }],
                        marginBottom: tamanos.cardMarginBottom,
                    }}
                >
                    <View
                        style={[
                            estilos.card,
                            {
                                padding: tamanos.cardPadding,
                                borderRadius: tamanos.cardRadius,
                                backgroundColor: colores.surface,
                                borderColor: C.accentPanelBorder,
                            },
                        ]}
                    >
                        <View style={{ marginBottom: 14 }}>
                            <SectionHeader
                                icon="person-outline"
                                title="Datos de contacto"
                                subtitle="¿A qué número te avisamos?"
                                color={C.accent}
                                tamanos={tamanos}
                                C={C}
                            />
                        </View>
                        <Text
                            style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, marginBottom: 6, color: colores.textSecondary }]}
                            allowFontScaling={false}
                        >
                            Teléfono / WhatsApp
                        </Text>
                        <View
                            style={[
                                estilos.inputWrap,
                                {
                                    borderRadius: tamanos.inputRadius,
                                    minHeight: tamanos.inputMinHeight,
                                    paddingHorizontal: tamanos.inputPaddingH,
                                    borderColor: telefono ? C.successBorder : colores.border,
                                    backgroundColor: telefono ? C.successSoft : colores.fondo,
                                },
                            ]}
                        >
                            <Ionicons
                                name={telefono ? 'checkmark-circle' : 'call-outline'}
                                size={tamanos.inputIconSize}
                                color={telefono ? C.success : C.textTer}
                            />
                            <TextInput
                                style={{
                                    fontFamily: FUENTES.regular,
                                    fontSize: tamanos.inputSize,
                                    color: C.text,
                                    flex: 1,
                                    paddingVertical: tamanos.inputPaddingV,
                                    marginLeft: 10,
                                    includeFontPadding: false,
                                    textAlignVertical: 'center',
                                }}
                                value={telefono}
                                onChangeText={setTelefono}
                                placeholder="Ej: 11 1234 5678"
                                placeholderTextColor={C.textTer}
                                keyboardType="phone-pad"
                                selectionColor={C.accent}
                                allowFontScaling={false}
                            />
                        </View>
                        {perfil?.telefono && (
                            <Text
                                style={{
                                    fontFamily: FUENTES.regular,
                                    fontSize: tamanos.inputLabelSize,
                                    color: C.success,
                                    marginTop: 6,
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                ✓ Cargado desde tu perfil
                            </Text>
                        )}
                    </View>
                </Animated.View>

                {/* 🚚 TIPO DE ENTREGA */}
                <Animated.View
                    style={[
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: slideUpAnim }],
                            marginBottom: tamanos.cardMarginBottom,
                        },
                        estilos.card,
                        {
                            padding: tamanos.cardPadding,
                            borderRadius: Math.max(tamanos.cardRadius, 18),
                            backgroundColor: C.accentPanel,
                            borderColor: C.accentPanelBorder,
                        },
                    ]}
                >
                    <View style={{ marginBottom: 14 }}>
                        <SectionHeader
                            icon="bicycle-outline"
                            title="Tipo de entrega"
                            subtitle="¿Cómo lo querés recibir?"
                            color={C.accent}
                            tamanos={tamanos}
                            C={C}
                        />
                    </View>

                    <View style={{ gap: isTablet ? 10 : 8 }}>
                        {tiposEntrega.map((t) => {
                            const isSelected = tipoEntrega === t.id;
                            return (
                                <TouchableRipple
                                    key={t.id}
                                    onPress={() => {
                                        Haptics.selectionAsync().catch(() => { });
                                        setTipoEntrega(t.id);
                                    }}
                                    borderless
                                    rippleColor={C.accent + '15'}
                                    style={[
                                        estilos.optionCard,
                                        {
                                            padding: tamanos.optionPadding,
                                            borderRadius: tamanos.optionRadius,
                                            backgroundColor: isSelected ? C.accentSoft : colores.fondo,
                                            borderColor: isSelected ? C.accent : colores.border,
                                            borderWidth: isSelected ? 1.5 : 1,
                                        },
                                    ]}
                                >
                                    <View style={estilos.optionInner}>
                                        <View
                                            style={[
                                                estilos.optionIconWrap,
                                                {
                                                    width: tamanos.optionIconSize + 16,
                                                    height: tamanos.optionIconSize + 16,
                                                    borderRadius: (tamanos.optionIconSize + 16) / 2,
                                                    backgroundColor: isSelected ? C.accent + '20' : colores.surface,
                                                },
                                            ]}
                                        >
                                            <Ionicons
                                                name={t.icono as any}
                                                size={tamanos.optionIconSize}
                                                color={isSelected ? C.accent : C.textSec}
                                            />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 12 }}>
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.display,
                                                    fontSize: tamanos.optionTextSize,
                                                    color: isSelected ? C.text : C.textSec,
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                {t.label}
                                            </Text>
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.regular,
                                                    fontSize: tamanos.sectionSubtitleSize,
                                                    color: C.textSec,
                                                    marginTop: 2,
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                {t.subtitle}
                                            </Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end' }}>
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.display,
                                                    fontSize: tamanos.optionPriceSize,
                                                    color: isSelected ? C.accent : C.textSec,
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                {t.costo === 0 ? 'GRATIS' : formatearPrecio(t.costo)}
                                            </Text>
                                            {isSelected && (
                                                <Ionicons name="checkmark-circle" size={16} color={C.accent} style={{ marginTop: 4 }} />
                                            )}
                                        </View>
                                    </View>
                                </TouchableRipple>
                            );
                        })}
                    </View>
                </Animated.View>

                {/* 📍 DIRECCIÓN */}
                {tipoEntrega === 'domicilio' && (
                    <Animated.View
                        style={[
                            {
                                opacity: fadeAnim,
                                transform: [{ translateY: slideUpAnim }],
                                marginBottom: tamanos.cardMarginBottom,
                            },
                            estilos.card,
                            {
                                padding: tamanos.cardPadding,
                                borderRadius: tamanos.cardRadius,
                                backgroundColor: C.infoPanel,
                                borderColor: C.infoPanelBorder,
                            },
                        ]}
                    >
                        <View style={{ marginBottom: 14 }}>
                            <SectionHeader
                                icon="location-outline"
                                title="Dirección de entrega"
                                subtitle="¿Dónde te lo llevamos?"
                                color={C.info}
                                tamanos={tamanos}
                                C={C}
                            />
                        </View>

                        {modoDireccion === 'vista' && (
                            <>
                                <View style={{ marginBottom: 10 }}>
                                    <BotonUsarMiUbicacion
                                        onUbicacionObtenida={handleUbicacionActual}
                                        texto="Usar mi ubicación actual"
                                        variante="primario"
                                    />
                                </View>

                                <View
                                    style={[
                                        estilos.card,
                                        {
                                            padding: tamanos.cardPadding,
                                            borderRadius: tamanos.cardRadius,
                                            borderColor: direccionDelPerfil ? C.successBorder : colores.border,
                                            backgroundColor: direccionDelPerfil ? C.successSoft : colores.fondo,
                                        },
                                    ]}
                                >
                                    <View style={estilos.direccionHeader}>
                                        <Ionicons
                                            name={direccionDelPerfil ? 'checkmark-circle' : 'location'}
                                            size={tamanos.direccionBadgeSize + 6}
                                            color={direccionDelPerfil ? C.success : C.info}
                                        />
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.display,
                                                fontSize: tamanos.direccionLabelSize,
                                                color: direccionDelPerfil ? C.success : C.info,
                                                marginLeft: 6,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            {direccionDelPerfil ? 'Dirección guardada' : 'Dirección actual'}
                                        </Text>
                                    </View>

                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: tamanos.direccionTextSize,
                                            color: C.text,
                                            lineHeight: 20,
                                            marginTop: 8,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                        numberOfLines={3}
                                    >
                                        {direccion || 'No hay dirección cargada'}
                                    </Text>

                                    <View style={estilos.direccionActions}>
                                        <TouchableOpacity
                                            onPress={abrirEdicionDireccion}
                                            style={[
                                                estilos.smallButton,
                                                {
                                                    backgroundColor: C.accentSoft,
                                                    paddingHorizontal: 12,
                                                    paddingVertical: 8,
                                                    borderRadius: 10,
                                                },
                                            ]}
                                            activeOpacity={0.7}
                                        >
                                            <Ionicons name="pencil" size={14} color={C.accent} />
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.display,
                                                    fontSize: 12,
                                                    color: C.accent,
                                                    marginLeft: 4,
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                Editar
                                            </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            onPress={async () => {
                                                const tienePermiso = await asegurarPermisosUbicacion();
                                                if (!tienePermiso) {
                                                    toast.advertencia('Necesitamos permiso de ubicación para el mapa');
                                                    return;
                                                }
                                                setMostrarMapa(true);
                                            }}
                                            style={[
                                                estilos.smallButton,
                                                {
                                                    backgroundColor: C.infoSoft,
                                                    paddingHorizontal: 12,
                                                    paddingVertical: 8,
                                                    borderRadius: 10,
                                                },
                                            ]}
                                            activeOpacity={0.7}
                                        >
                                            <Ionicons name="map" size={14} color={C.info} />
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.display,
                                                    fontSize: 12,
                                                    color: C.info,
                                                    marginLeft: 4,
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                Mapa
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {ubicacionSeleccionada && !calculandoEnvio && tipoEntrega === 'domicilio' && (
                                    <View
                                        style={[
                                            estilos.infoEnvioBox,
                                            {
                                                padding: tamanos.infoEnvioPadding,
                                                borderRadius: tamanos.infoEnvioRadius,
                                                marginTop: 10,
                                                borderColor: colores.border,
                                                backgroundColor: colores.fondo,
                                            },
                                        ]}
                                    >
                                        {distanciaFormateada ? (
                                            <View style={estilos.infoEnvioRow}>
                                                <Ionicons name="navigate" size={tamanos.infoEnvioIconSize} color={C.info} />
                                                <Text
                                                    style={{
                                                        fontFamily: FUENTES.regular,
                                                        fontSize: tamanos.infoEnvioTextSize,
                                                        color: C.textSec,
                                                        marginLeft: 8,
                                                        includeFontPadding: false,
                                                    }}
                                                    allowFontScaling={false}
                                                >
                                                    Distancia:{' '}
                                                    <Text style={{ color: C.text, fontWeight: '600' }}>{distanciaFormateada}</Text>
                                                </Text>
                                            </View>
                                        ) : null}
                                        {envioDisponible ? (
                                            <>
                                                <View style={estilos.infoEnvioRow}>
                                                    <Ionicons
                                                        name="cash-outline"
                                                        size={tamanos.infoEnvioIconSize}
                                                        color={envioGratisAplicado ? C.success : C.textSec}
                                                    />
                                                    <Text
                                                        style={{
                                                            fontFamily: FUENTES.regular,
                                                            fontSize: tamanos.infoEnvioTextSize,
                                                            color: C.textSec,
                                                            marginLeft: 8,
                                                            includeFontPadding: false,
                                                        }}
                                                        allowFontScaling={false}
                                                    >
                                                        Envío:{' '}
                                                        <Text
                                                            style={{
                                                                color: envioGratisAplicado ? C.success : C.text,
                                                                fontWeight: '600',
                                                            }}
                                                        >
                                                            {envioGratisAplicado ? 'GRATIS' : formatearPrecio(costoEnvioCalculado)}
                                                        </Text>
                                                    </Text>
                                                </View>
                                                {tiempoEstimado > 0 && (
                                                    <View style={estilos.infoEnvioRow}>
                                                        <Ionicons name="time-outline" size={tamanos.infoEnvioIconSize} color={C.textSec} />
                                                        <Text
                                                            style={{
                                                                fontFamily: FUENTES.regular,
                                                                fontSize: tamanos.infoEnvioTextSize,
                                                                color: C.textSec,
                                                                marginLeft: 8,
                                                                includeFontPadding: false,
                                                            }}
                                                            allowFontScaling={false}
                                                        >
                                                            Llega en{' '}
                                                            <Text style={{ color: C.text, fontWeight: '600' }}>{tiempoEstimado} min</Text>
                                                        </Text>
                                                    </View>
                                                )}
                                            </>
                                        ) : (
                                            <View style={estilos.infoEnvioRow}>
                                                <Ionicons name="warning-outline" size={tamanos.infoEnvioIconSize} color={C.warning} />
                                                <Text
                                                    style={{
                                                        fontFamily: FUENTES.regular,
                                                        fontSize: tamanos.infoEnvioTextSize,
                                                        color: C.warning,
                                                        marginLeft: 8,
                                                        flex: 1,
                                                        includeFontPadding: false,
                                                    }}
                                                    allowFontScaling={false}
                                                >
                                                    {mensajeEnvio}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                )}

                                {calculandoEnvio && tipoEntrega === 'domicilio' && (
                                    <View
                                        style={[
                                            estilos.infoEnvioBox,
                                            {
                                                padding: tamanos.infoEnvioPadding,
                                                borderRadius: tamanos.infoEnvioRadius,
                                                marginTop: 10,
                                                borderColor: colores.border,
                                                backgroundColor: colores.fondo,
                                            },
                                        ]}
                                    >
                                        <View style={estilos.infoEnvioRow}>
                                            <ActivityIndicator size="small" color={C.accent} />
                                            <Text
                                                style={{
                                                    fontFamily: FUENTES.regular,
                                                    fontSize: tamanos.infoEnvioTextSize,
                                                    color: C.textSec,
                                                    marginLeft: 8,
                                                    includeFontPadding: false,
                                                }}
                                                allowFontScaling={false}
                                            >
                                                Calculando envío...
                                            </Text>
                                        </View>
                                    </View>
                                )}
                            </>
                        )}

                        {modoDireccion === 'texto' && (
                            <View
                                style={[
                                    estilos.card,
                                    {
                                        padding: tamanos.cardPadding,
                                        borderRadius: tamanos.cardRadius,
                                        marginTop: 12,
                                        borderColor: C.accent,
                                        borderWidth: 1.5,
                                        backgroundColor: colores.surface,
                                    },
                                ]}
                            >
                                <View style={estilos.direccionHeader}>
                                    <Ionicons name="pencil" size={tamanos.direccionBadgeSize + 6} color={C.accent} />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            fontSize: tamanos.direccionLabelSize + 1,
                                            color: C.accent,
                                            marginLeft: 6,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        Editar dirección
                                    </Text>
                                </View>

                                <TextInput
                                    style={[
                                        estilos.textArea,
                                        {
                                            fontSize: tamanos.inputSize,
                                            paddingHorizontal: tamanos.inputPaddingH,
                                            paddingVertical: tamanos.inputPaddingV,
                                            borderRadius: tamanos.inputRadius,
                                            marginTop: 10,
                                            color: colores.text,
                                            backgroundColor: colores.fondo,
                                            borderColor: colores.border,
                                        },
                                    ]}
                                    value={direccionInput}
                                    onChangeText={setDireccionInput}
                                    placeholder="Ej: Av. Corrientes 1234, CABA"
                                    placeholderTextColor={C.textTer}
                                    selectionColor={C.accent}
                                    autoFocus
                                    multiline
                                    allowFontScaling={false}
                                />

                                {errorDireccion && (
                                    <View style={estilos.errorRow}>
                                        <Ionicons name="alert-circle" size={14} color={C.danger} />
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.regular,
                                                fontSize: 12,
                                                color: C.danger,
                                                marginLeft: 6,
                                                flex: 1,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            {errorDireccion}
                                        </Text>
                                    </View>
                                )}

                                <View style={estilos.direccionActions}>
                                    <TouchableOpacity
                                        onPress={verificarDireccionTexto}
                                        disabled={verificandoDireccion}
                                        style={[
                                            estilos.actionButtonPrimary,
                                            {
                                                paddingVertical: 10,
                                                paddingHorizontal: 16,
                                                borderRadius: 10,
                                                opacity: verificandoDireccion ? 0.6 : 1,
                                                backgroundColor: C.accent,
                                            },
                                        ]}
                                        activeOpacity={0.8}
                                    >
                                        {verificandoDireccion ? (
                                            <ActivityIndicator size="small" color="#FFF" />
                                        ) : (
                                            <Ionicons name="search" size={14} color="#FFF" />
                                        )}
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.display,
                                                fontSize: 13,
                                                color: '#FFF',
                                                marginLeft: 6,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            {verificandoDireccion ? 'Verificando...' : 'Verificar'}
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        onPress={cancelarEdicionDireccion}
                                        style={[
                                            estilos.actionButtonSecondary,
                                            {
                                                paddingVertical: 10,
                                                paddingHorizontal: 14,
                                                borderRadius: 10,
                                                backgroundColor: colores.fondo,
                                                borderColor: colores.border,
                                            },
                                        ]}
                                        activeOpacity={0.7}
                                    >
                                        <Ionicons name="close" size={14} color={C.textSec} />
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.display,
                                                fontSize: 12,
                                                color: C.textSec,
                                                marginLeft: 6,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            Cancelar
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {modoDireccion === 'formulario' && (
                            <View
                                style={[
                                    estilos.card,
                                    {
                                        padding: tamanos.cardPadding,
                                        borderRadius: tamanos.cardRadius,
                                        marginTop: 12,
                                        borderColor: C.warning,
                                        borderWidth: 1.5,
                                        backgroundColor: colores.surface,
                                    },
                                ]}
                            >
                                <View style={estilos.direccionHeader}>
                                    <Ionicons name="warning" size={tamanos.direccionBadgeSize + 6} color={C.warning} />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            fontSize: tamanos.direccionLabelSize + 1,
                                            color: C.warning,
                                            marginLeft: 6,
                                            flex: 1,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        {errorDireccion || 'Completá la dirección manualmente'}
                                    </Text>
                                </View>

                                <View style={{ marginTop: 12 }}>
                                    <Text
                                        style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, color: colores.textSecondary }]}
                                        allowFontScaling={false}
                                    >
                                        Calle *
                                    </Text>
                                    <TextInput
                                        style={[
                                            estilos.textInput,
                                            {
                                                fontSize: tamanos.inputSize,
                                                paddingHorizontal: tamanos.inputPaddingH,
                                                paddingVertical: tamanos.inputPaddingV,
                                                borderRadius: tamanos.inputRadius,
                                                marginTop: 4,
                                                color: colores.text,
                                                backgroundColor: colores.fondo,
                                                borderColor: colores.border,
                                            },
                                        ]}
                                        value={camposManuales.calle}
                                        onChangeText={(t) => setCamposManuales((prev) => ({ ...prev, calle: t }))}
                                        placeholder="Ej: Av. Corrientes"
                                        placeholderTextColor={C.textTer}
                                        selectionColor={C.accent}
                                        allowFontScaling={false}
                                    />
                                </View>

                                <View style={{ marginTop: 10 }}>
                                    <Text
                                        style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, color: colores.textSecondary }]}
                                        allowFontScaling={false}
                                    >
                                        Número *
                                    </Text>
                                    <TextInput
                                        style={[
                                            estilos.textInput,
                                            {
                                                fontSize: tamanos.inputSize,
                                                paddingHorizontal: tamanos.inputPaddingH,
                                                paddingVertical: tamanos.inputPaddingV,
                                                borderRadius: tamanos.inputRadius,
                                                marginTop: 4,
                                                color: colores.text,
                                                backgroundColor: colores.fondo,
                                                borderColor: colores.border,
                                            },
                                        ]}
                                        value={camposManuales.numero}
                                        onChangeText={(t) => setCamposManuales((prev) => ({ ...prev, numero: t }))}
                                        placeholder="Ej: 1234"
                                        placeholderTextColor={C.textTer}
                                        keyboardType="number-pad"
                                        selectionColor={C.accent}
                                        allowFontScaling={false}
                                    />
                                </View>

                                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, color: colores.textSecondary }]}
                                            allowFontScaling={false}
                                        >
                                            Piso
                                        </Text>
                                        <TextInput
                                            style={[
                                                estilos.textInput,
                                                {
                                                    fontSize: tamanos.inputSize,
                                                    paddingHorizontal: tamanos.inputPaddingH,
                                                    paddingVertical: tamanos.inputPaddingV,
                                                    borderRadius: tamanos.inputRadius,
                                                    marginTop: 4,
                                                    color: colores.text,
                                                    backgroundColor: colores.fondo,
                                                    borderColor: colores.border,
                                                },
                                            ]}
                                            value={camposManuales.piso}
                                            onChangeText={(t) => setCamposManuales((prev) => ({ ...prev, piso: t }))}
                                            placeholder="3"
                                            placeholderTextColor={C.textTer}
                                            selectionColor={C.accent}
                                            allowFontScaling={false}
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, color: colores.textSecondary }]}
                                            allowFontScaling={false}
                                        >
                                            Depto
                                        </Text>
                                        <TextInput
                                            style={[
                                                estilos.textInput,
                                                {
                                                    fontSize: tamanos.inputSize,
                                                    paddingHorizontal: tamanos.inputPaddingH,
                                                    paddingVertical: tamanos.inputPaddingV,
                                                    borderRadius: tamanos.inputRadius,
                                                    marginTop: 4,
                                                    color: colores.text,
                                                    backgroundColor: colores.fondo,
                                                    borderColor: colores.border,
                                                },
                                            ]}
                                            value={camposManuales.departamento}
                                            onChangeText={(t) => setCamposManuales((prev) => ({ ...prev, departamento: t }))}
                                            placeholder="A"
                                            placeholderTextColor={C.textTer}
                                            selectionColor={C.accent}
                                            allowFontScaling={false}
                                        />
                                    </View>
                                </View>

                                <View style={{ marginTop: 10 }}>
                                    <Text
                                        style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, color: colores.textSecondary }]}
                                        allowFontScaling={false}
                                    >
                                        Barrio
                                    </Text>
                                    <TextInput
                                        style={[
                                            estilos.textInput,
                                            {
                                                fontSize: tamanos.inputSize,
                                                paddingHorizontal: tamanos.inputPaddingH,
                                                paddingVertical: tamanos.inputPaddingV,
                                                borderRadius: tamanos.inputRadius,
                                                marginTop: 4,
                                                color: colores.text,
                                                backgroundColor: colores.fondo,
                                                borderColor: colores.border,
                                            },
                                        ]}
                                        value={camposManuales.barrio}
                                        onChangeText={(t) => setCamposManuales((prev) => ({ ...prev, barrio: t }))}
                                        placeholder="Ej: San Nicolás"
                                        placeholderTextColor={C.textTer}
                                        selectionColor={C.accent}
                                        allowFontScaling={false}
                                    />
                                </View>

                                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                                    <View style={{ flex: 2 }}>
                                        <Text
                                            style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, color: colores.textSecondary }]}
                                            allowFontScaling={false}
                                        >
                                            Ciudad
                                        </Text>
                                        <TextInput
                                            style={[
                                                estilos.textInput,
                                                {
                                                    fontSize: tamanos.inputSize,
                                                    paddingHorizontal: tamanos.inputPaddingH,
                                                    paddingVertical: tamanos.inputPaddingV,
                                                    borderRadius: tamanos.inputRadius,
                                                    marginTop: 4,
                                                    color: colores.text,
                                                    backgroundColor: colores.fondo,
                                                    borderColor: colores.border,
                                                },
                                            ]}
                                            value={camposManuales.ciudad}
                                            onChangeText={(t) => setCamposManuales((prev) => ({ ...prev, ciudad: t }))}
                                            placeholder="CABA"
                                            placeholderTextColor={C.textTer}
                                            selectionColor={C.accent}
                                            allowFontScaling={false}
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, color: colores.textSecondary }]}
                                            allowFontScaling={false}
                                        >
                                            CP
                                        </Text>
                                        <TextInput
                                            style={[
                                                estilos.textInput,
                                                {
                                                    fontSize: tamanos.inputSize,
                                                    paddingHorizontal: tamanos.inputPaddingH,
                                                    paddingVertical: tamanos.inputPaddingV,
                                                    borderRadius: tamanos.inputRadius,
                                                    marginTop: 4,
                                                    color: colores.text,
                                                    backgroundColor: colores.fondo,
                                                    borderColor: colores.border,
                                                },
                                            ]}
                                            value={camposManuales.codigoPostal}
                                            onChangeText={(t) => setCamposManuales((prev) => ({ ...prev, codigoPostal: t }))}
                                            placeholder="1043"
                                            placeholderTextColor={C.textTer}
                                            keyboardType="number-pad"
                                            selectionColor={C.accent}
                                            allowFontScaling={false}
                                        />
                                    </View>
                                </View>

                                <View style={[estilos.direccionActions, { marginTop: 14 }]}>
                                    <TouchableOpacity
                                        onPress={aplicarDireccionManual}
                                        disabled={verificandoDireccion}
                                        style={[
                                            estilos.actionButtonPrimary,
                                            {
                                                paddingVertical: 10,
                                                paddingHorizontal: 16,
                                                borderRadius: 10,
                                                opacity: verificandoDireccion ? 0.6 : 1,
                                                backgroundColor: C.accent,
                                            },
                                        ]}
                                        activeOpacity={0.8}
                                    >
                                        {verificandoDireccion ? (
                                            <ActivityIndicator size="small" color="#FFF" />
                                        ) : (
                                            <Ionicons name="checkmark-circle" size={14} color="#FFF" />
                                        )}
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.display,
                                                fontSize: 13,
                                                color: '#FFF',
                                                marginLeft: 6,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            {verificandoDireccion ? 'Verificando...' : 'Confirmar'}
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        onPress={volverAlModoTexto}
                                        style={[
                                            estilos.actionButtonSecondary,
                                            {
                                                paddingVertical: 10,
                                                paddingHorizontal: 14,
                                                borderRadius: 10,
                                                backgroundColor: colores.fondo,
                                                borderColor: colores.border,
                                            },
                                        ]}
                                        activeOpacity={0.7}
                                    >
                                        <Ionicons name="arrow-back" size={14} color={C.textSec} />
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.display,
                                                fontSize: 12,
                                                color: C.textSec,
                                                marginLeft: 6,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            Volver
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </Animated.View>
                )}

                {mostrarMapa && (
                    <MapaSelector
                        visible={mostrarMapa}
                        onClose={() => setMostrarMapa(false)}
                        onConfirmar={handleConfirmarUbicacion}
                        ubicacionInicial={ubicacionSeleccionada || undefined}
                        direccionInicial={direccion}
                        titulo="📍 Seleccioná tu ubicación"
                    />
                )}

                {/* 💳 MÉTODO DE PAGO */}
                <Animated.View
                    style={[
                        {
                            opacity: fadeAnim,
                            transform: [{ translateY: slideUpAnim }],
                            marginBottom: tamanos.cardMarginBottom,
                        },
                        estilos.card,
                        {
                            padding: tamanos.cardPadding,
                            borderRadius: tamanos.cardRadius,
                            backgroundColor: C.purplePanel,
                            borderColor: C.purplePanelBorder,
                        },
                    ]}
                >
                    <View style={{ marginBottom: 14 }}>
                        <SectionHeader
                            icon="card-outline"
                            title="Método de pago"
                            subtitle="¿Cómo vas a pagar?"
                            color={colores.morado}
                            tamanos={tamanos}
                            C={C}
                        />
                    </View>

                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        {metodosPago.map((m) => {
                            const isSelected = metodoPago === m.id;
                            return (
                                <TouchableRipple
                                    key={m.id}
                                    onPress={() => {
                                        Haptics.selectionAsync().catch(() => { });
                                        setMetodoPago(m.id);
                                        if (m.id !== 'efectivo') {
                                            setMontoConQuePaga('');
                                            setVueltoCalculado(0);
                                            setMostrarVuelto(false);
                                        }
                                    }}
                                    borderless
                                    rippleColor={C.accent + '15'}
                                    style={[
                                        estilos.payMethodCard,
                                        {
                                            padding: tamanos.optionPadding,
                                            borderRadius: tamanos.optionRadius,
                                            backgroundColor: isSelected ? C.accentSoft : colores.fondo,
                                            borderColor: isSelected ? C.accent : colores.border,
                                            borderWidth: isSelected ? 1.5 : 1,
                                        },
                                    ]}
                                >
                                    <View style={estilos.payMethodInner}>
                                        <Ionicons
                                            name={m.icono as any}
                                            size={tamanos.optionIconSize}
                                            color={isSelected ? C.accent : C.textSec}
                                        />
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.display,
                                                fontSize: tamanos.optionTextSize,
                                                color: isSelected ? C.text : C.textSec,
                                                marginTop: 6,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            {m.label}
                                        </Text>
                                    </View>
                                </TouchableRipple>
                            );
                        })}
                    </View>

                    {metodoPago === 'efectivo' && (
                        <View
                            style={[
                                estilos.card,
                                {
                                    padding: tamanos.efectivoPadding,
                                    borderRadius: tamanos.efectivoRadius,
                                    marginTop: 10,
                                    backgroundColor: colores.fondo,
                                    borderColor: colores.border,
                                },
                            ]}
                        >
                            <Text
                                style={{
                                    fontFamily: FUENTES.regular,
                                    fontSize: tamanos.efectivoSubtitleSize,
                                    color: C.textSec,
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                Total a pagar:{' '}
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        color: C.accent,
                                        fontSize: tamanos.efectivoTitleSize,
                                    }}
                                >
                                    {formatearPrecio(totalFinal)}
                                </Text>
                            </Text>

                            <Text
                                style={[estilos.inputLabel, { fontSize: tamanos.inputLabelSize, marginTop: 10, color: colores.textSecondary }]}
                                allowFontScaling={false}
                            >
                                ¿Con cuánto vas a pagar?
                            </Text>
                            <View
                                style={[
                                    estilos.inputWrap,
                                    {
                                        borderRadius: tamanos.inputRadius,
                                        minHeight: tamanos.inputMinHeight,
                                        paddingHorizontal: tamanos.inputPaddingH,
                                        marginTop: 6,
                                        borderColor: mostrarVuelto ? C.successBorder : colores.border,
                                        backgroundColor: mostrarVuelto ? C.successSoft : colores.surface,
                                    },
                                ]}
                            >
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.efectivoInputSize,
                                        color: C.textSec,
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    $
                                </Text>
                                <TextInput
                                    style={{
                                        flex: 1,
                                        fontSize: tamanos.efectivoInputSize,
                                        color: C.text,
                                        paddingVertical: tamanos.efectivoInputPaddingV,
                                        fontFamily: FUENTES.display,
                                        marginLeft: 4,
                                        includeFontPadding: false,
                                    }}
                                    value={montoConQuePaga}
                                    onChangeText={(text) => {
                                        const cleaned = text.replace(/[^0-9.]/g, '');
                                        setMontoConQuePaga(cleaned);
                                        calcularVuelto(cleaned);
                                    }}
                                    placeholder="0.00"
                                    placeholderTextColor={C.textTer}
                                    keyboardType="decimal-pad"
                                    selectionColor={C.accent}
                                    allowFontScaling={false}
                                />
                            </View>

                            {mostrarVuelto && vueltoCalculado > 0 && (
                                <View
                                    style={[
                                        estilos.vueltoBox,
                                        {
                                            padding: tamanos.vueltoPadding,
                                            borderRadius: tamanos.vueltoRadius,
                                            marginTop: 10,
                                            backgroundColor: C.successSoft,
                                            borderColor: C.successBorder,
                                        },
                                    ]}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Ionicons name="cash-outline" size={tamanos.vueltoIconSize} color={C.success} />
                                        <Text
                                            style={{
                                                fontFamily: FUENTES.regular,
                                                fontSize: tamanos.vueltoLabelSize,
                                                color: C.text,
                                                marginLeft: 8,
                                                includeFontPadding: false,
                                            }}
                                            allowFontScaling={false}
                                        >
                                            Tu vuelto
                                        </Text>
                                    </View>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            fontSize: tamanos.vueltoMontoSize,
                                            color: C.success,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        {formatearPrecio(vueltoCalculado)}
                                    </Text>
                                </View>
                            )}

                            {montoConQuePaga && !mostrarVuelto && parseFloat(montoConQuePaga) > 0 && (
                                <View style={[estilos.errorRow, { marginTop: 10 }]}>
                                    <Ionicons name="alert-circle" size={14} color={C.warning} />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: 12,
                                            color: C.warning,
                                            marginLeft: 6,
                                            flex: 1,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        El monto es menor al total ({formatearPrecio(totalFinal)})
                                    </Text>
                                </View>
                            )}

                            {(!montoConQuePaga || (montoConQuePaga && !mostrarVuelto)) && (
                                <TouchableOpacity
                                    style={{
                                        marginTop: 10,
                                        paddingVertical: 8,
                                        paddingHorizontal: 12,
                                        borderRadius: 8,
                                        backgroundColor: C.accentSoft,
                                        alignSelf: 'flex-start',
                                    }}
                                    onPress={() => {
                                        const totalStr = totalFinal.toFixed(2);
                                        setMontoConQuePaga(totalStr);
                                        calcularVuelto(totalStr);
                                    }}
                                    activeOpacity={0.7}
                                >
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            fontSize: 12,
                                            color: C.accent,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        💡 Pagar con el monto exacto
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </Animated.View>

                {/* 📝 NOTAS */}
                <Animated.View
                    style={{
                        opacity: fadeAnim,
                        transform: [{ translateY: slideUpAnim }],
                        marginBottom: tamanos.cardMarginBottom,
                    }}
                >
                    <View
                        style={[
                            estilos.card,
                            {
                                padding: tamanos.cardPadding,
                                borderRadius: tamanos.cardRadius,
                                backgroundColor: C.warningPanel,
                                borderColor: C.warningPanelBorder,
                            },
                        ]}
                    >
                        <View
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                marginBottom: 12,
                                gap: 10,
                            }}
                        >
                            <View
                                style={{
                                    width: tamanos.sectionIconContainer,
                                    height: tamanos.sectionIconContainer,
                                    borderRadius: tamanos.sectionIconContainer / 2,
                                    backgroundColor: C.warningPanel,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Ionicons name="create-outline" size={tamanos.sectionIconSize} color={C.warning} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.sectionTitleSize,
                                        lineHeight: tamanos.sectionTitleSize * 1.2,
                                        color: C.text,
                                        fontWeight: '700',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    Notas para tu pedido
                                </Text>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.regular,
                                        fontSize: tamanos.sectionSubtitleSize,
                                        lineHeight: tamanos.sectionSubtitleSize * 1.3,
                                        color: C.textSec,
                                        marginTop: 3,
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    Preferencias o indicaciones especiales (opcional)
                                </Text>
                            </View>
                        </View>
                        <TextInput
                            style={[
                                estilos.textArea,
                                {
                                    fontSize: tamanos.inputSize,
                                    paddingHorizontal: tamanos.inputPaddingH,
                                    paddingVertical: tamanos.inputPaddingV,
                                    borderRadius: tamanos.inputRadius,
                                    minHeight: isSmallPhone ? 88 : 96,
                                    color: colores.text,
                                    backgroundColor: colores.surface,
                                    borderColor: colores.border,
                                },
                            ]}
                            value={notas}
                            onChangeText={setNotas}
                            placeholder="Ej: sin cebolla, extra queso..."
                            placeholderTextColor={C.textTer}
                            multiline
                            numberOfLines={3}
                            selectionColor={C.accent}
                            allowFontScaling={false}
                        />
                    </View>
                </Animated.View>

                {/* 🛒 PRODUCTOS */}
                <Animated.View
                    style={{
                        opacity: fadeAnim,
                        transform: [{ translateY: slideUpAnim }],
                        marginBottom: tamanos.cardMarginBottom,
                    }}
                >
                    <View
                        style={[
                            estilos.card,
                            {
                                padding: tamanos.cardPadding,
                                borderRadius: tamanos.cardRadius,
                                backgroundColor: colores.surface,
                                borderColor: C.secondaryPanelBorder,
                            },
                        ]}
                    >
                        <View style={{ marginBottom: 14 }}>
                            <SectionHeader
                                icon="bag-handle-outline"
                                title={`Tu pedido (${elementos.length})`}
                                subtitle="Productos en el carrito"
                                color={C.warning}
                                tamanos={tamanos}
                                C={C}
                            />
                        </View>
                        {elementos.map((e, i) => {
                            const tamano = obtenerTamanoBurger(e);
                            return (
                            <View
                                key={obtenerClaveElementoCarrito(e)}
                                style={[
                                    estilos.productRow,
                                    {
                                        paddingVertical: 10,
                                        borderBottomWidth: i < elementos.length - 1 ? 1 : 0,
                                        borderBottomColor: colores.border,
                                    },
                                ]}
                            >
                                <View style={[estilos.productQty, { backgroundColor: C.accentSoft }]}>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            fontSize: 12,
                                            color: C.accent,
                                            fontWeight: '700',
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        {e.cantidad}x
                                    </Text>
                                </View>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.regular,
                                        fontSize: tamanos.productoTextSize,
                                        color: C.text,
                                        flex: 1,
                                        marginLeft: 10,
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                    numberOfLines={1}
                                >
                                    {e.producto.nombre}
                                    {tamano ? ` · ${obtenerDescripcionTamanoBurger(tamano)}` : ''}
                                </Text>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.productoPrecioSize,
                                        color: C.text,
                                        fontWeight: '700',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    {formatearPrecio(
                                        obtenerPrecioElementoCarrito(e, recargoSuper) * e.cantidad,
                                    )}
                                </Text>
                            </View>
                            );
                        })}
                    </View>
                </Animated.View>

                {/* 📊 RESUMEN */}
                <Animated.View
                    style={{
                        opacity: fadeAnim,
                        transform: [{ translateY: slideUpAnim }],
                        marginBottom: tamanos.cardMarginBottom,
                    }}
                >
                    <View
                        style={[
                            estilos.card,
                            {
                                padding: tamanos.cardPadding,
                                borderRadius: tamanos.cardRadius,
                                backgroundColor: C.secondaryPanel,
                                borderColor: C.secondaryPanelBorder,
                            },
                        ]}
                    >
                        <View style={{ marginBottom: 14 }}>
                            <SectionHeader
                                icon="receipt-outline"
                                title="Resumen"
                                subtitle="Detalle de tu pedido"
                                color={C.warning}
                                tamanos={tamanos}
                                C={C}
                            />
                        </View>
                        <View style={estilos.summaryRow}>
                            <Text
                                style={{
                                    fontFamily: FUENTES.regular,
                                    fontSize: tamanos.resumenTextSize,
                                    color: C.textSec,
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                Subtotal
                            </Text>
                            <Text
                                style={{
                                    fontFamily: FUENTES.display,
                                    fontSize: tamanos.resumenValorSize,
                                    color: C.text,
                                    fontWeight: '600',
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                {formatearPrecio(subtotal)}
                            </Text>
                        </View>

                        {descuentoNivelAplicado > 0 && (
                            <View style={[estilos.summaryRow, { marginTop: 6 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Ionicons name="pricetag-outline" size={14} color={C.success} />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: tamanos.resumenTextSize,
                                            color: C.success,
                                            marginLeft: 6,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        Descuento {nivel?.nombre}
                                    </Text>
                                </View>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.resumenValorSize,
                                        color: C.success,
                                        fontWeight: '600',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    -{formatearPrecio(descuentoNivelAplicado)}
                                </Text>
                            </View>
                        )}

                        {descuentoPuntos > 0 && (
                            <View style={[estilos.summaryRow, { marginTop: 6 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Ionicons name="star-outline" size={14} color={C.success} />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: tamanos.resumenTextSize,
                                            color: C.success,
                                            marginLeft: 6,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        Descuento por puntos
                                    </Text>
                                </View>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.resumenValorSize,
                                        color: C.success,
                                        fontWeight: '600',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    -{formatearPrecio(descuentoPuntos)}
                                </Text>
                            </View>
                        )}

                        {descuentoCuponUI > 0 && (
                            <View style={[estilos.summaryRow, { marginTop: 6 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Ionicons name="ticket-outline" size={14} color={C.success} />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: tamanos.resumenTextSize,
                                            color: C.success,
                                            marginLeft: 6,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        Descuento cupón
                                    </Text>
                                </View>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.resumenValorSize,
                                        color: C.success,
                                        fontWeight: '600',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    -{formatearPrecio(descuentoCuponUI)}
                                </Text>
                            </View>
                        )}

                        {tipoEntrega === 'domicilio' && (
                            <View style={[estilos.summaryRow, { marginTop: 6 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Ionicons name="bicycle-outline" size={14} color={C.textSec} />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: tamanos.resumenTextSize,
                                            color: C.textSec,
                                            marginLeft: 6,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        Envío
                                    </Text>
                                </View>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.resumenValorSize,
                                        color: envioGratisAplicado || envioGratisCupon ? C.success : C.text,
                                        fontWeight: '600',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    {envioGratisAplicado || envioGratisCupon
                                        ? 'GRATIS'
                                        : calculandoEnvio
                                            ? 'Calculando...'
                                            : formatearPrecio(costoEnvioCalculado)}
                                </Text>
                            </View>
                        )}

                        <View style={[estilos.summaryRow, estilos.summaryTotal, { borderColor: C.warningPanelBorder, backgroundColor: C.warningPanel, marginTop: 16, paddingHorizontal: 16, paddingVertical: 15 }]}>
                            <Text
                                style={{
                                    fontFamily: FUENTES.display,
                                    fontSize: tamanos.totalTextSize,
                                    color: C.text,
                                    fontWeight: '700',
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                Total
                            </Text>
                            <Text
                                style={{
                                    fontFamily: FUENTES.display,
                                    fontSize: tamanos.totalPriceSize,
                                    color: C.warning,
                                    fontWeight: '700',
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                {formatearPrecio(totalFinal)}
                            </Text>
                        </View>
                    </View>
                </Animated.View>

                {/* 🚀 BOTÓN CONFIRMAR */}
                <Animated.View
                    style={{
                        opacity: fadeAnim,
                        transform: [{ translateY: slideUpAnim }],
                    }}
                >
                    <TouchableOpacity
                        style={[
                            estilos.botonConfirmar,
                            {
                                borderRadius: tamanos.botonRadius,
                                shadowColor: C.accent,
                            },
                        ]}
                        onPress={confirmarPedido}
                        disabled={cargando}
                        activeOpacity={0.9}
                    >
                        <LinearGradient
                            colors={[C.accent, C.accentSecondary]}
                            style={[
                                estilos.botonGradient,
                                {
                                    minHeight: isSmallPhone ? 60 : isDesktop ? 68 : isTablet ? 66 : 64,
                                    paddingVertical: tamanos.botonPaddingV,
                                },
                            ]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <Animated2.View
                                style={[
                                    {
                                        position: 'absolute',
                                        top: 0,
                                        bottom: 0,
                                        width: 80,
                                        backgroundColor: 'rgba(255,255,255,0.25)',
                                        transform: [{ skewX: '-20deg' }],
                                    },
                                    shineStyle,
                                ]}
                                pointerEvents="none"
                            />
                            {cargando ? (
                                <ActivityIndicator size="small" color="#FFF" />
                            ) : (
                                <>
                                    <Ionicons name="checkmark-circle" size={tamanos.botonIconSize} color="#FFF" />
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            fontSize: tamanos.botonTextSize,
                                            lineHeight: tamanos.botonTextSize + 6,
                                            color: '#FFF',
                                            fontWeight: '700',
                                            includeFontPadding: true,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        Confirmar pedido
                                    </Text>
                                </>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </Animated.View>
            </ScrollView>

            {/* MODAL EXITO */}
            <Modal
                visible={mostrarModalExito}
                transparent
                animationType="fade"
                statusBarTranslucent
            >
                <View
                    style={{
                        flex: 1,
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: 20,
                    }}
                >
                    <View
                        style={{
                            backgroundColor: colores.surface,
                            borderRadius: tamanos.modalRadius,
                            padding: tamanos.modalPadding,
                            alignItems: 'center',
                            width: '100%',
                            maxWidth: 380,
                            borderWidth: 1,
                            borderColor: C.accentBorder,
                        }}
                    >
                        <View
                            style={{
                                width: tamanos.modalIconSize,
                                height: tamanos.modalIconSize,
                                borderRadius: tamanos.modalIconSize / 2,
                                backgroundColor: C.successSoft,
                                justifyContent: 'center',
                                alignItems: 'center',
                                marginBottom: 16,
                            }}
                        >
                            <Ionicons name="checkmark-circle" size={tamanos.modalIconSize * 0.6} color={C.success} />
                        </View>
                        <Text
                            style={{
                                fontFamily: FUENTES.display,
                                fontSize: tamanos.modalTitleSize,
                                color: C.success,
                                fontWeight: '700',
                                textAlign: 'center',
                                includeFontPadding: false,
                                marginBottom: 8,
                            }}
                            allowFontScaling={false}
                        >
                            ¡Pedido confirmado! 🎉
                        </Text>
                        <Text
                            style={{
                                fontFamily: FUENTES.regular,
                                fontSize: tamanos.modalTextSize,
                                color: C.textSec,
                                textAlign: 'center',
                                includeFontPadding: false,
                                marginBottom: 16,
                            }}
                            allowFontScaling={false}
                        >
                            Estamos preparando tu pedido. Te avisamos cuando salga.
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                            {renderLoaderDots()}
                        </View>
                    </View>
                </View>
            </Modal>

            {/* MODAL TRANSFERENCIA MEJORADO */}
            <Modal
                visible={mostrarModalTransferencia}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={cerrarModalTransferencia}
            >
                <View
                    style={{
                        flex: 1,
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: 20,
                    }}
                >
                    <View
                        style={{
                            backgroundColor: colores.surface,
                            borderRadius: tamanos.transModalRadius,
                            borderWidth: 1,
                            borderColor: colores.border,
                            width: tamanos.transModalWidth,
                            maxWidth: 400,
                            overflow: 'hidden',
                        }}
                    >
                        <LinearGradient
                            colors={[C.accent, C.accentSecondary]}
                            style={{
                                paddingVertical: tamanos.transModalHeaderPaddingV,
                                paddingHorizontal: 20,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 10,
                            }}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <Ionicons name="swap-horizontal" size={tamanos.transModalHeaderIconSize} color="#FFF" />
                            <Text
                                style={{
                                    fontFamily: FUENTES.display,
                                    fontSize: tamanos.transModalHeaderTitleSize,
                                    color: '#FFF',
                                    fontWeight: '700',
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                Datos para transferir
                            </Text>
                        </LinearGradient>

                        <ScrollView
                            style={{ maxHeight: 540 }}
                            contentContainerStyle={{ padding: tamanos.transModalBodyPadding }}
                            showsVerticalScrollIndicator={false}
                        >
                            <Text
                                style={{
                                    fontFamily: FUENTES.regular,
                                    fontSize: tamanos.transModalMensajeSize,
                                    color: C.textSec,
                                    textAlign: 'center',
                                    marginBottom: 14,
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                Transferí el monto exacto. WhatsApp se abrirá con un mensaje listo; adjuntá el comprobante antes de enviarlo.
                            </Text>

                            {/* TITULAR */}
                            <View
                                style={{
                                    backgroundColor: colores.fondo,
                                    borderRadius: 10,
                                    paddingVertical: 9,
                                    paddingHorizontal: 12,
                                    marginBottom: 10,
                                    borderWidth: 1,
                                    borderColor: colores.border,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 8,
                                }}
                            >
                                <Text
                                    style={{
                                        fontFamily: FUENTES.regular,
                                        fontSize: 12,
                                        color: C.textTer,
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    Titular
                                </Text>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: 13,
                                        color: C.text,
                                        fontWeight: '600',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    {TITULAR_TRANSFERENCIA}
                                </Text>
                            </View>

                            {/* ALIAS */}
                            <TouchableOpacity
                                style={{
                                    backgroundColor: C.accentSoft,
                                    borderRadius: 12,
                                    padding: tamanos.transModalAliasPadding,
                                    marginBottom: 10,
                                }}
                                onPress={copiarAlias}
                                activeOpacity={0.75}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: tamanos.transModalAliasLabelSize,
                                            color: C.textTer,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        ALIAS
                                    </Text>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: 11,
                                            color: C.accent,
                                            fontWeight: '600',
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        {datoCopiado === 'alias' ? '¡Copiado!' : 'Tocar para copiar'}
                                    </Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.display,
                                            fontSize: tamanos.transModalAliasTextoSize,
                                            color: C.accent,
                                            fontWeight: '700',
                                            flex: 1,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                        selectable
                                    >
                                        {ALIAS_TRANSFERENCIA}
                                    </Text>
                                    <Ionicons
                                        name={datoCopiado === 'alias' ? 'checkmark-circle' : 'copy-outline'}
                                        size={20}
                                        color={C.accent}
                                    />
                                </View>
                            </TouchableOpacity>

                            {/* CBU / CVU */}
                            <TouchableOpacity
                                style={{
                                    backgroundColor: C.infoSoft,
                                    borderRadius: 12,
                                    padding: tamanos.transModalCbuPadding,
                                    marginBottom: 12,
                                }}
                                onPress={copiarCbu}
                                activeOpacity={0.75}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: tamanos.transModalCbuLabelSize,
                                            color: C.textTer,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        CBU / CVU
                                    </Text>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.regular,
                                            fontSize: 11,
                                            color: C.info,
                                            fontWeight: '600',
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                    >
                                        {datoCopiado === 'cbu' ? '¡Copiado!' : 'Tocar para copiar'}
                                    </Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                    <Text
                                        style={{
                                            fontFamily: FUENTES.mono,
                                            fontSize: tamanos.transModalCbuTextoSize,
                                            color: C.info,
                                            flex: 1,
                                            includeFontPadding: false,
                                        }}
                                        allowFontScaling={false}
                                        selectable
                                    >
                                        {CUENTA_TRANSFERENCIA.replace(/^CBU:\s*/i, '')}
                                    </Text>
                                    <Ionicons
                                        name={datoCopiado === 'cbu' ? 'checkmark-circle' : 'copy-outline'}
                                        size={18}
                                        color={C.info}
                                    />
                                </View>
                            </TouchableOpacity>

                            {/* MONTO A TRANSFERIR */}
                            <View
                                style={{
                                    backgroundColor: C.successSoft,
                                    borderRadius: 12,
                                    padding: tamanos.transModalMontoPadding,
                                    marginBottom: 16,
                                    alignItems: 'center',
                                }}
                            >
                                <Text
                                    style={{
                                        fontFamily: FUENTES.regular,
                                        fontSize: tamanos.transModalMontoLabelSize,
                                        color: C.textTer,
                                        marginBottom: 4,
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    MONTO A TRANSFERIR
                                </Text>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.transModalMontoTextoSize,
                                        color: C.success,
                                        fontWeight: '700',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    {formatearPrecio(totalFinal)}
                                </Text>
                                <Text
                                    style={{
                                        fontFamily: FUENTES.regular,
                                        fontSize: tamanos.transModalPedidoIdSize,
                                        color: C.textSec,
                                        marginTop: 6,
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    Pedido #{pedidoIdTransferencia}
                                </Text>
                            </View>

                            {/* ABRIR MERCADO PAGO */}
                            <TouchableOpacity
                                style={{
                                    backgroundColor: C.accent,
                                    paddingVertical: tamanos.transModalBotonPaddingV,
                                    borderRadius: tamanos.transModalBotonRadius,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8,
                                    marginBottom: 10,
                                }}
                                onPress={abrirBanco}
                                activeOpacity={0.85}
                            >
                                <Ionicons name="open-outline" size={tamanos.transModalBotonIconSize} color="#FFF" />
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.transModalBotonTextSize,
                                        color: '#FFF',
                                        fontWeight: '700',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    Abrir Mercado Pago
                                </Text>
                            </TouchableOpacity>

                            {/* ENVIAR COMPROBANTE POR WHATSAPP */}
                            <TouchableOpacity
                                style={{
                                    backgroundColor: '#25D366',
                                    paddingVertical: tamanos.transModalBotonPaddingV,
                                    borderRadius: tamanos.transModalBotonRadius,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8,
                                    marginBottom: 10,
                                }}
                                onPress={enviarComprobanteWhatsApp}
                                activeOpacity={0.85}
                            >
                                <Ionicons name="logo-whatsapp" size={tamanos.transModalBotonIconSize} color="#FFF" />
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.transModalBotonTextSize,
                                        color: '#FFF',
                                        fontWeight: '700',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    Avisar por WhatsApp
                                </Text>
                            </TouchableOpacity>

                            {/* YA TRANSFERÍ */}
                            <TouchableOpacity
                                style={{
                                    backgroundColor: C.success,
                                    paddingVertical: tamanos.transModalBotonPaddingV,
                                    borderRadius: tamanos.transModalBotonRadius,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8,
                                }}
                                onPress={cerrarModalTransferencia}
                                activeOpacity={0.85}
                            >
                                <Ionicons name="checkmark-circle" size={tamanos.transModalBotonIconSize} color="#FFF" />
                                <Text
                                    style={{
                                        fontFamily: FUENTES.display,
                                        fontSize: tamanos.transModalBotonTextSize,
                                        color: '#FFF',
                                        fontWeight: '700',
                                        includeFontPadding: false,
                                    }}
                                    allowFontScaling={false}
                                >
                                    Ya transferí
                                </Text>
                            </TouchableOpacity>

                            <Text
                                style={{
                                    fontFamily: FUENTES.regular,
                                    fontSize: tamanos.transModalFooterSize,
                                    color: C.textTer,
                                    textAlign: 'center',
                                    marginTop: 12,
                                    includeFontPadding: false,
                                }}
                                allowFontScaling={false}
                            >
                                El pedido queda pendiente hasta que recibamos y validemos el comprobante.
                            </Text>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* MODAL TELÉFONO */}
            <ModalDatoFaltante
                visible={mostrarModalTelefono}
                tipo="telefono"
                nombreUsuario={perfil?.nombre_cliente || ''}
                valorInicial={telefono}
                obligatorio
                onGuardar={handleGuardarTelefonoCheckout}
                onSaltar={() => setMostrarModalTelefono(false)}
            />

            {/* 🆕 MODAL PERMISOS CHECKOUT */}
            <ModalPermisosCheckout
                visible={mostrarModalPermisosCheckout}
                onAceptar={async () => {
                    setMostrarModalPermisosCheckout(false);
                    if (perfil?.id) {
                        await solicitarPermisosCompletosApp(perfil.id);
                    }
                    // Reintentar la creación del pedido después de pedir permisos
                    setPermisosOmitidos(true);
                    await ejecutarCreacionPedido();
                }}
                onOmitir={async () => {
                    setMostrarModalPermisosCheckout(false);
                    setPermisosOmitidos(true);
                    // Continuar con el pedido sin permisos
                    await ejecutarCreacionPedido();
                }}
            />
            <Toast
                visible={toast.visible}
                mensaje={toast.mensaje}
                tipo={toast.tipo}
                ocultar={toast.ocultar}
            />
        </View>
    );
}

const crearEstilos = (colores: PaletaTema) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: colores.fondo },
        backgroundGradient: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
        },
        scroll: { flexGrow: 1 },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
        },
        backButtonGlass: {
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.18)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.28)',
        },
        title: {
            fontFamily: FUENTES.display,
            fontWeight: '800',
            letterSpacing: 0.25,
        },
        stepsContainer: {
            alignItems: 'center',
        },
        beneficiosHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginBottom: 10,
        },
        beneficiosList: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8,
        },
        beneficioTag: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            borderWidth: 1,
        },
        card: {
            borderWidth: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 5 },
            shadowOpacity: 0.075,
            shadowRadius: 14,
            elevation: 3,
        },
        inputLabel: {
            fontFamily: FUENTES.regular,
            fontWeight: '600',
        },
        inputWrap: {
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.035,
            shadowRadius: 6,
            elevation: 1,
        },
        optionCard: {
            overflow: 'hidden',
            borderWidth: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.045,
            shadowRadius: 9,
            elevation: 2,
        },
        optionInner: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        optionIconWrap: {
            alignItems: 'center',
            justifyContent: 'center',
        },
        direccionHeader: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        direccionActions: {
            flexDirection: 'row',
            gap: 8,
            marginTop: 12,
            flexWrap: 'wrap',
        },
        smallButton: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        infoEnvioBox: {
            borderWidth: 1,
            gap: 6,
        },
        infoEnvioRow: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        errorRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
        },
        textArea: {
            fontFamily: FUENTES.regular,
            borderWidth: 1,
            textAlignVertical: 'top',
        },
        textInput: {
            fontFamily: FUENTES.regular,
            borderWidth: 1,
        },
        actionButtonPrimary: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
        },
        actionButtonSecondary: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            borderWidth: 1,
        },
        payMethodCard: {
            flex: 1,
            overflow: 'hidden',
            borderWidth: 1,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.045,
            shadowRadius: 9,
            elevation: 2,
        },
        payMethodInner: {
            alignItems: 'center',
        },
        vueltoBox: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderWidth: 1,
        },
        productRow: {
            flexDirection: 'row',
            alignItems: 'center',
        },
        productQty: {
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 8,
            minWidth: 36,
            alignItems: 'center',
        },
        summaryRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
        },
        summaryTotal: {
            borderTopWidth: 0,
            borderWidth: 1,
            borderRadius: 16,
        },
        botonConfirmar: {
            overflow: 'hidden',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.30,
            shadowRadius: 20,
            elevation: 10,
        },
        botonGradient: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            paddingHorizontal: 20,
        },
    });

// screens/cliente/PantallaCarrito.tsx - V5 Lujo (tokens + tipografía proporcional + escala contenida)
import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  Animated,
  ActivityIndicator,
  useWindowDimensions,
  TextInput,
} from 'react-native';
import { AppAlert as Alert, Toast, useToast } from '../../components/Toast';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated2, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  withRepeat,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { TouchableRipple } from 'react-native-paper';

import { tiendaCarrito } from '../../stores/tiendaCarrito';
import { tiendaAutenticacion } from '../../stores/tiendaAutenticacion';
import { supabase } from '../../lib/supabase';
import { useColores, type PaletaTema } from '../../lib/theme';
import { FUENTES } from '../../lib/fuentes';
import {
  Shadows,
  getTypographyProporcional,
  TOKENS,
} from '../../lib/colores';
import { servicioEnvios } from '../../lib/servicioEnvios';
import { UbicacionGuardada } from '../../lib/tipos';
import { formatearPrecio } from '../../lib/formateador';
import { cuponService } from '../../lib/cupones/cuponService';
import { useBeneficios } from '../../hooks/useBeneficios';
import { calcularResumenPedido } from '../../services/servicioPreciosPedido';
import {
  obtenerClaveElementoCarrito,
  obtenerDescripcionTamanoBurger,
  obtenerPrecioElementoCarrito,
  obtenerTamanoBurger,
} from '../../lib/burgers';
import { tiendaConfiguracionBurger } from '../../stores/tiendaConfiguracionBurger';

// ============================================================
// 📌 CONSTANTES
// ============================================================
const MAX_PORCENTAJE_PUNTOS = 0.25;
const MINIMO_PARA_PUNTOS = 8500;
const MINIMO_PUNTOS_CANJE = 100;
const VALOR_POR_PUNTO = 100;
const SWIPE_THRESHOLD = -90;

const obtenerMinimoCompraParaPuntos = (puntos: number): number => {
  if (puntos <= 500) return 8500;
  if (puntos <= 1000) return 17000;
  if (puntos <= 2000) return 25500;
  return 34000;
};

// ============================================================
// 🧮 SISTEMA DE TAMAÑOS RESPONSIVE (escala contenida)
// ============================================================
interface TamanosCarrito {
  padding: number;
  headerPaddingTop: number;
  headerPaddingBottom: number;
  tituloSize: number;
  subtituloSize: number;
  backIconSize: number;
  backButtonSize: number;
  itemPadding: number;
  itemRadius: number;
  itemImageSize: number;
  itemImageRadius: number;
  itemEmojiSize: number;
  itemNameSize: number;
  itemPriceSize: number;
  controlButtonSize: number;
  controlIconSize: number;
  controlQuantitySize: number;
  deleteIconSize: number;
  footerMarginTop: number;
  footerPadding: number;
  footerRadius: number;
  puntosPaddingV: number;
  puntosPaddingH: number;
  puntosTextSize: number;
  puntosLabelSize: number;
  puntosChevronSize: number;
  avisoPaddingV: number;
  avisoPaddingH: number;
  avisoTextoSize: number;
  avisoSubSize: number;
  nivelPadding: number;
  nivelEmojiSize: number;
  nivelTituloSize: number;
  nivelDetalleSize: number;
  summaryPadding: number;
  summaryRadius: number;
  summaryLabelSize: number;
  summaryValueSize: number;
  totalLabelSize: number;
  totalPriceSize: number;
  cuponTextSize: number;
  cuponSubtextSize: number;
  cuponIconSize: number;
  cuponPaddingH: number;
  cuponPaddingV: number;
  cuponRadius: number;
  ahorroPaddingV: number;
  ahorroPaddingH: number;
  ahorroEmojiSize: number;
  ahorroTextoSize: number;
  ahorroRadius: number;
  checkoutPaddingV: number;
  checkoutRadius: number;
  checkoutTextSize: number;
  checkoutIconSize: number;
  checkoutPricePaddingH: number;
  checkoutPricePaddingV: number;
  checkoutPriceTextSize: number;
  checkoutPriceRadius: number;
  emptyButtonPaddingV: number;
  emptyButtonPaddingH: number;
  emptyButtonRadius: number;
  emptyIconSize: number;
  emptyButtonTextSize: number;
  emptyButtonIconSize: number;
  emptyCartIconSize: number;
  emptyTextSize: number;
  emptySubtextSize: number;
  cuponVacioPadding: number;
  cuponVacioRadius: number;
  cuponVacioIconSize: number;
  cuponVacioTituloSize: number;
  cuponVacioDetalleSize: number;
  vaciarPaddingV: number;
  vaciarTextSize: number;
  modalLoginPadding: number;
  modalLoginRadius: number;
  modalLoginIconSize: number;
  modalLoginTitleSize: number;
  modalLoginTextSize: number;
  modalLoginButtonPaddingV: number;
  modalLoginButtonRadius: number;
  modalLoginButtonTextSize: number;
  modalLoginButtonIconSize: number;
  modalLoginLinkSize: number;
  modalPuntosPadding: number;
  modalPuntosRadius: number;
  modalPuntosWidth: number;
  modalPuntosTitleSize: number;
  modalPuntosSubtitleSize: number;
  modalPuntosInfoPadding: number;
  modalPuntosInfoRadius: number;
  modalPuntosInfoLabelSize: number;
  modalPuntosInfoValueSize: number;
  modalPuntosInputLabelSize: number;
  modalPuntosInputRadius: number;
  modalPuntosInputBtnPaddingH: number;
  modalPuntosInputBtnPaddingV: number;
  modalPuntosInputBtnIconSize: number;
  modalPuntosInputFieldSize: number;
  modalPuntosInputFieldPaddingH: number;
  modalPuntosInputFieldPaddingV: number;
  modalPuntosHintSize: number;
  modalPuntosDescuentoPadding: number;
  modalPuntosDescuentoRadius: number;
  modalPuntosDescuentoLabelSize: number;
  modalPuntosDescuentoValueSize: number;
  modalPuntosBotonesPaddingV: number;
  modalPuntosBotonesRadius: number;
  modalPuntosBotonesTextSize: number;
  modalPuntosMinimoSize: number;
}

const calcularTamanosCarrito = (
  width: number,
  height: number,
  isTablet: boolean,
  isDesktop: boolean,
  isSmallPhone: boolean,
): TamanosCarrito => {
  const padding = isDesktop ? 36 : isTablet ? 28 : isSmallPhone ? 12 : 16;
  const headerPaddingTop = isDesktop ? 14 : isTablet ? 14 : isSmallPhone ? 8 : 10;
  const headerPaddingBottom = isDesktop ? 10 : isTablet ? 10 : isSmallPhone ? 8 : 8;
  const tituloSize = isDesktop ? 24 : isTablet ? 22 : isSmallPhone ? 18 : 20;
  const subtituloSize = isDesktop ? 13 : isTablet ? 12 : isSmallPhone ? 11 : 11;
  const backIconSize = isDesktop ? 22 : isTablet ? 21 : isSmallPhone ? 18 : 20;
  const backButtonSize = isDesktop ? 42 : isTablet ? 40 : isSmallPhone ? 34 : 38;
  const itemPadding = isDesktop ? 14 : isTablet ? 14 : isSmallPhone ? 10 : 12;
  const itemRadius = isDesktop ? 16 : isTablet ? 16 : isSmallPhone ? 14 : 16;
  const itemImageSize = isDesktop ? 76 : isTablet ? 72 : isSmallPhone ? 56 : 64;
  const itemImageRadius = isDesktop ? 12 : isSmallPhone ? 10 : 11;
  const itemEmojiSize = isDesktop ? 30 : isTablet ? 28 : isSmallPhone ? 22 : 26;
  const itemNameSize = isDesktop ? 16 : isTablet ? 15 : isSmallPhone ? 13 : 14;
  const itemPriceSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 14 : 16;
  const controlButtonSize = isDesktop ? 32 : isTablet ? 30 : isSmallPhone ? 24 : 28;
  const controlIconSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 14 : 16;
  const controlQuantitySize = isDesktop ? 16 : isTablet ? 15 : isSmallPhone ? 13 : 14;
  const deleteIconSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 14 : 16;

  // FOOTER + TIPOGRAFÍA (escala legible)
  const footerMarginTop = isDesktop ? 18 : isTablet ? 16 : isSmallPhone ? 12 : 14;
  const footerPadding = isDesktop ? 20 : isTablet ? 18 : isSmallPhone ? 16 : 18;
  const footerRadius = isDesktop ? 20 : isTablet ? 18 : isSmallPhone ? 16 : 18;
  const puntosPaddingV = isDesktop ? 13 : isTablet ? 12 : isSmallPhone ? 10 : 12;
  const puntosPaddingH = isDesktop ? 18 : isTablet ? 16 : isSmallPhone ? 14 : 16;
  const puntosTextSize = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 13 : 14;
  const puntosLabelSize = isDesktop ? 12 : isTablet ? 12 : isSmallPhone ? 11 : 12;
  const puntosChevronSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 15 : 16;
  const avisoPaddingV = isDesktop ? 13 : isTablet ? 12 : isSmallPhone ? 10 : 12;
  const avisoPaddingH = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
  const avisoTextoSize = isDesktop ? 13 : isTablet ? 13 : isSmallPhone ? 12 : 13;
  const avisoSubSize = isDesktop ? 11 : isTablet ? 11 : isSmallPhone ? 10 : 11;
  const nivelPadding = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
  const nivelEmojiSize = isDesktop ? 24 : isTablet ? 22 : isSmallPhone ? 18 : 20;
  const nivelTituloSize = isDesktop ? 14 : isTablet ? 14 : isSmallPhone ? 13 : 14;
  const nivelDetalleSize = isDesktop ? 11 : isTablet ? 11 : isSmallPhone ? 10 : 11;
  const summaryPadding = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 12 : 14;
  const summaryRadius = isDesktop ? 14 : isSmallPhone ? 12 : 12;
  const summaryLabelSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
  const summaryValueSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
  const totalLabelSize = isDesktop ? 17 : isTablet ? 17 : isSmallPhone ? 16 : 17;
  const totalPriceSize = isDesktop ? 23 : isTablet ? 22 : isSmallPhone ? 19 : 21;
  const cuponTextSize = isDesktop ? 13 : isTablet ? 13 : isSmallPhone ? 12 : 13;
  const cuponSubtextSize = isDesktop ? 11 : isTablet ? 11 : isSmallPhone ? 10 : 11;
  const cuponIconSize = isDesktop ? 18 : isSmallPhone ? 16 : 17;
  const cuponPaddingH = isDesktop ? 10 : isSmallPhone ? 8 : 9;
  const cuponPaddingV = isDesktop ? 8 : isSmallPhone ? 6 : 7;
  const cuponRadius = isDesktop ? 10 : 8;
  const ahorroPaddingV = isDesktop ? 12 : isTablet ? 12 : isSmallPhone ? 10 : 11;
  const ahorroPaddingH = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 11 : 13;
  const ahorroEmojiSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 15 : 16;
  const ahorroTextoSize = isDesktop ? 15 : isTablet ? 15 : isSmallPhone ? 13 : 14;
  const ahorroRadius = isDesktop ? 12 : isSmallPhone ? 10 : 10;
  const checkoutPaddingV = isDesktop ? 17 : isTablet ? 16 : isSmallPhone ? 14 : 15;
  const checkoutRadius = isDesktop ? 16 : isSmallPhone ? 12 : 14;
  const checkoutTextSize = isDesktop ? 17 : isTablet ? 16 : isSmallPhone ? 14 : 16;
  const checkoutIconSize = isDesktop ? 20 : isTablet ? 19 : isSmallPhone ? 18 : 19;
  const checkoutPricePaddingH = isDesktop ? 12 : isSmallPhone ? 8 : 10;
  const checkoutPricePaddingV = isDesktop ? 5 : isSmallPhone ? 3 : 4;
  const checkoutPriceTextSize = isDesktop ? 14 : isTablet ? 14 : isSmallPhone ? 12 : 14;
  const checkoutPriceRadius = isDesktop ? 12 : isSmallPhone ? 8 : 10;
  const emptyButtonPaddingV = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 11 : 12;
  const emptyButtonPaddingH = isDesktop ? 28 : isTablet ? 26 : isSmallPhone ? 20 : 24;
  const emptyButtonRadius = isDesktop ? 14 : isSmallPhone ? 10 : 12;
  const emptyIconSize = isDesktop ? 22 : isTablet ? 20 : isSmallPhone ? 18 : 19;
  const emptyButtonTextSize = isDesktop ? 15 : isTablet ? 15 : isSmallPhone ? 13 : 14;
  const emptyButtonIconSize = isDesktop ? 22 : isTablet ? 20 : isSmallPhone ? 18 : 19;
  const emptyCartIconSize = isDesktop ? 100 : isTablet ? 90 : isSmallPhone ? 60 : 78;
  const emptyTextSize = isDesktop ? 20 : isTablet ? 19 : isSmallPhone ? 16 : 18;
  const emptySubtextSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 12 : 13;
  const cuponVacioPadding = isSmallPhone ? 12 : 14;
  const cuponVacioRadius = isSmallPhone ? 10 : 12;
  const cuponVacioIconSize = isSmallPhone ? 20 : 22;
  const cuponVacioTituloSize = isSmallPhone ? 11 : 12;
  const cuponVacioDetalleSize = isSmallPhone ? 10 : 11;
  const vaciarPaddingV = isSmallPhone ? 6 : 8;
  const vaciarTextSize = isSmallPhone ? 11 : 12;

  const modalLoginPadding = isDesktop ? 26 : isTablet ? 24 : isSmallPhone ? 18 : 22;
  const modalLoginRadius = isDesktop ? 22 : isSmallPhone ? 16 : 18;
  const modalLoginIconSize = isDesktop ? 52 : isTablet ? 52 : isSmallPhone ? 40 : 46;
  const modalLoginTitleSize = isDesktop ? 17 : isTablet ? 16 : isSmallPhone ? 14 : 15;
  const modalLoginTextSize = isDesktop ? 13 : isTablet ? 12 : isSmallPhone ? 11 : 12;
  const modalLoginButtonPaddingV = isDesktop ? 12 : isTablet ? 12 : isSmallPhone ? 10 : 11;
  const modalLoginButtonRadius = isDesktop ? 11 : isSmallPhone ? 9 : 10;
  const modalLoginButtonTextSize = isDesktop ? 13 : isTablet ? 13 : isSmallPhone ? 11 : 12;
  const modalLoginButtonIconSize = isDesktop ? 17 : isSmallPhone ? 14 : 15;
  const modalLoginLinkSize = isDesktop ? 12 : isSmallPhone ? 10 : 11;
  const modalPuntosPadding = isDesktop ? 24 : isTablet ? 22 : isSmallPhone ? 14 : 18;
  const modalPuntosRadius = isDesktop ? 22 : isSmallPhone ? 16 : 20;
  const modalPuntosWidth = isDesktop ? width * 0.5 : isTablet ? width * 0.6 : width * 0.92;
  const modalPuntosTitleSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 14 : 15;
  const modalPuntosSubtitleSize = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 10 : 10;
  const modalPuntosInfoPadding = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 9 : 10;
  const modalPuntosInfoRadius = isDesktop ? 10 : isSmallPhone ? 8 : 9;
  const modalPuntosInfoLabelSize = isDesktop ? 11 : isTablet ? 10 : isSmallPhone ? 9 : 9;
  const modalPuntosInfoValueSize = isDesktop ? 20 : isTablet ? 18 : isSmallPhone ? 15 : 16;
  const modalPuntosInputLabelSize = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 10 : 10;
  const modalPuntosInputRadius = isDesktop ? 10 : isSmallPhone ? 7 : 9;
  const modalPuntosInputBtnPaddingH = isDesktop ? 14 : isTablet ? 12 : isSmallPhone ? 10 : 11;
  const modalPuntosInputBtnPaddingV = isDesktop ? 12 : isTablet ? 10 : isSmallPhone ? 8 : 9;
  const modalPuntosInputBtnIconSize = isDesktop ? 20 : isTablet ? 18 : isSmallPhone ? 16 : 17;
  const modalPuntosInputFieldSize = isDesktop ? 18 : isTablet ? 16 : isSmallPhone ? 14 : 15;
  const modalPuntosInputFieldPaddingH = isDesktop ? 10 : isTablet ? 9 : isSmallPhone ? 7 : 8;
  const modalPuntosInputFieldPaddingV = isDesktop ? 8 : isTablet ? 7 : isSmallPhone ? 5 : 6;
  const modalPuntosHintSize = isDesktop ? 10 : isTablet ? 9 : isSmallPhone ? 8 : 9;
  const modalPuntosDescuentoPadding = isDesktop ? 10 : isTablet ? 10 : isSmallPhone ? 7 : 9;
  const modalPuntosDescuentoRadius = isDesktop ? 10 : isSmallPhone ? 8 : 9;
  const modalPuntosDescuentoLabelSize = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 10 : 11;
  const modalPuntosDescuentoValueSize = isDesktop ? 18 : isTablet ? 16 : isSmallPhone ? 14 : 15;
  const modalPuntosBotonesPaddingV = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 9 : 10;
  const modalPuntosBotonesRadius = isDesktop ? 11 : isSmallPhone ? 9 : 10;
  const modalPuntosBotonesTextSize = isDesktop ? 12 : isTablet ? 11 : isSmallPhone ? 10 : 11;
  const modalPuntosMinimoSize = isDesktop ? 10 : isTablet ? 9 : isSmallPhone ? 8 : 9;

  return {
    padding,
    headerPaddingTop, headerPaddingBottom, tituloSize, subtituloSize,
    backIconSize, backButtonSize,
    itemPadding, itemRadius, itemImageSize, itemImageRadius, itemEmojiSize,
    itemNameSize, itemPriceSize, controlButtonSize, controlIconSize, controlQuantitySize, deleteIconSize,
    footerMarginTop, footerPadding, footerRadius,
    puntosPaddingV, puntosPaddingH, puntosTextSize, puntosLabelSize, puntosChevronSize,
    avisoPaddingV, avisoPaddingH, avisoTextoSize, avisoSubSize,
    nivelPadding, nivelEmojiSize, nivelTituloSize, nivelDetalleSize,
    summaryPadding, summaryRadius, summaryLabelSize, summaryValueSize, totalLabelSize, totalPriceSize,
    cuponTextSize, cuponSubtextSize, cuponIconSize, cuponPaddingH, cuponPaddingV, cuponRadius,
    ahorroPaddingV, ahorroPaddingH, ahorroEmojiSize, ahorroTextoSize, ahorroRadius,
    checkoutPaddingV, checkoutRadius, checkoutTextSize, checkoutIconSize,
    checkoutPricePaddingH, checkoutPricePaddingV, checkoutPriceTextSize, checkoutPriceRadius,
    emptyButtonPaddingV, emptyButtonPaddingH, emptyButtonRadius, emptyIconSize, emptyButtonTextSize, emptyButtonIconSize,
    emptyCartIconSize, emptyTextSize, emptySubtextSize,
    cuponVacioPadding, cuponVacioRadius, cuponVacioIconSize, cuponVacioTituloSize, cuponVacioDetalleSize,
    vaciarPaddingV, vaciarTextSize,
    modalLoginPadding, modalLoginRadius, modalLoginIconSize, modalLoginTitleSize, modalLoginTextSize,
    modalLoginButtonPaddingV, modalLoginButtonRadius, modalLoginButtonTextSize, modalLoginButtonIconSize, modalLoginLinkSize,
    modalPuntosPadding, modalPuntosRadius, modalPuntosWidth, modalPuntosTitleSize, modalPuntosSubtitleSize,
    modalPuntosInfoPadding, modalPuntosInfoRadius, modalPuntosInfoLabelSize, modalPuntosInfoValueSize,
    modalPuntosInputLabelSize, modalPuntosInputRadius, modalPuntosInputBtnPaddingH, modalPuntosInputBtnPaddingV,
    modalPuntosInputBtnIconSize, modalPuntosInputFieldSize, modalPuntosInputFieldPaddingH, modalPuntosInputFieldPaddingV,
    modalPuntosHintSize, modalPuntosDescuentoPadding, modalPuntosDescuentoRadius, modalPuntosDescuentoLabelSize,
    modalPuntosDescuentoValueSize, modalPuntosBotonesPaddingV, modalPuntosBotonesRadius, modalPuntosBotonesTextSize,
    modalPuntosMinimoSize,
  };
};

// ============================================================
// 🎴 ITEM CON SWIPE-TO-DELETE
// ============================================================
interface ItemCarritoProps {
  item: any;
  tamanos: TamanosCarrito;
  onAumentar: (id: string) => void;
  onDisminuir: (id: string) => void;
  onEliminar: (id: string) => void;
  onPressItem: (item: any) => void;
  recargoSuper: number;
  colores: PaletaTema;
  estilos: any;
}

const ItemCarrito: React.FC<ItemCarritoProps> = ({
  item, tamanos, onAumentar, onDisminuir, onEliminar, onPressItem, colores, estilos, recargoSuper,
}) => {
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const itemScale = useSharedValue(1);
  const claveElemento = obtenerClaveElementoCarrito(item);
  const tamanoBurger = obtenerTamanoBurger(item);
  const precioUnitario = obtenerPrecioElementoCarrito(item, recargoSuper);

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .failOffsetY([-10, 10])
    .onStart(() => {
      startX.value = translateX.value;
    })
    .onUpdate((e) => {
      const next = startX.value + e.translationX;
      translateX.value = next < 0 ? next : next * 0.15;
    })
    .onEnd((e) => {
      if (e.translationX < SWIPE_THRESHOLD || e.velocityX < -700) {
        translateX.value = withTiming(-500, { duration: 220 });
        runOnJS(triggerHaptic)();
        runOnJS(onEliminar)(claveElemento);
      } else {
        translateX.value = withSpring(0, { damping: 18, stiffness: 220 });
      }
    });

  const itemStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: itemScale.value },
    ],
  }));

  const trashStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      translateX.value,
      [SWIPE_THRESHOLD, -20],
      [1, 0],
      Extrapolate.CLAMP,
    );
    return {
      opacity: progress,
      transform: [{ scale: 0.8 + progress * 0.2 }],
    };
  });

  const itemNameTypo = getTypographyProporcional(tamanos.itemNameSize, {
    lineHeightRatio: 1.3,
    letterSpacing: 0,
  });
  const itemPriceTypo = getTypographyProporcional(tamanos.itemPriceSize, {
    lineHeightRatio: 1.2,
    letterSpacing: -0.2,
  });
  return (
    <View style={estilos.swipeContainer}>
      <Animated2.View style={[estilos.trashBackground, trashStyle]}>
        <LinearGradient
          colors={['#E53935', '#B71C1C']}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        />
        <Ionicons name="trash" size={tamanos.deleteIconSize} color="#FFF" />
        <Text style={estilos.trashText} allowFontScaling={false}>
          Eliminar
        </Text>
      </Animated2.View>

      <GestureDetector gesture={pan}>
        <Animated2.View style={[itemStyle]}>
          <TouchableRipple
            onPress={() => onPressItem(item)}
            borderless
            rippleColor={colores.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}
            style={[
              estilos.item,
              {
                padding: tamanos.itemPadding,
                borderRadius: tamanos.itemRadius,
                backgroundColor: colores.surface,
                borderColor: colores.border,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              {item.producto.imagen ? (
                <View
                  style={[
                    estilos.imagenWrap,
                    {
                      width: tamanos.itemImageSize,
                      height: tamanos.itemImageSize,
                      borderRadius: tamanos.itemImageRadius,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: item.producto.imagen }}
                    style={estilos.imagen}
                    contentFit="cover"
                    transition={200}
                    placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4' }}
                    cachePolicy="memory-disk"
                  />
                </View>
              ) : (
                <View
                  style={[
                    estilos.imagenPlaceholder,
                    {
                      width: tamanos.itemImageSize,
                      height: tamanos.itemImageSize,
                      borderRadius: tamanos.itemImageRadius,
                      backgroundColor: colores.surfaceHover,
                    },
                  ]}
                >
                  <Ionicons name="fast-food" size={tamanos.itemEmojiSize} color={colores.accent} />
                </View>
              )}

              <View style={estilos.itemInfo}>
                <Text
                  style={[
                    estilos.itemNombre,
                    itemNameTypo,
                    { color: colores.text },
                  ]}
                  numberOfLines={1}
                  allowFontScaling={false}
                >
                  {item.producto.nombre}
                </Text>
                {tamanoBurger && (
                  <Text
                    style={{ color: colores.textSecondary, fontSize: tamanos.itemPriceSize - 3, marginTop: 2 }}
                    numberOfLines={1}
                    allowFontScaling={false}
                  >
                    {obtenerDescripcionTamanoBurger(tamanoBurger)}
                  </Text>
                )}
                <Text
                  style={[
                    estilos.itemPrecioUnitario,
                    { fontSize: tamanos.itemPriceSize - 3, color: colores.textSecondary },
                  ]}
                  allowFontScaling={false}
                >
                  {formatearPrecio(precioUnitario)}{' '}
                  c/u
                </Text>
                <Text
                  style={[
                    estilos.itemPrecioTotal,
                    itemPriceTypo,
                    { color: colores.accent },
                  ]}
                  allowFontScaling={false}
                >
                  {formatearPrecio(
                    precioUnitario * item.cantidad
                  )}
                </Text>
              </View>

              <View style={estilos.controles}>
                <TouchableOpacity
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    onDisminuir(claveElemento);
                  }}
                  style={[
                    estilos.botonControl,
                    {
                      width: tamanos.controlButtonSize,
                      height: tamanos.controlButtonSize,
                      borderRadius: tamanos.controlButtonSize / 2,
                      backgroundColor: colores.accentSecondary,
                    },
                  ]}
                  activeOpacity={0.7}
                  hitSlop={4}
                >
                  <Ionicons name="remove" size={tamanos.controlIconSize} color={colores.text} />
                </TouchableOpacity>

                <Text
                  style={[
                    estilos.cantidad,
                    { fontSize: tamanos.controlQuantitySize, color: colores.text },
                  ]}
                  allowFontScaling={false}
                >
                  {item.cantidad}
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    onAumentar(claveElemento);
                  }}
                  style={[
                    estilos.botonControl,
                    {
                      width: tamanos.controlButtonSize,
                      height: tamanos.controlButtonSize,
                      borderRadius: tamanos.controlButtonSize / 2,
                      backgroundColor: colores.accentSecondary,
                    },
                  ]}
                  activeOpacity={0.7}
                  hitSlop={4}
                >
                  <Ionicons name="add" size={tamanos.controlIconSize} color={colores.text} />
                </TouchableOpacity>
              </View>
            </View>
          </TouchableRipple>
        </Animated2.View>
      </GestureDetector>
    </View>
  );
};

// ============================================================
// 🏠 COMPONENTE PRINCIPAL
// ============================================================
export default function PantallaCarrito(props: any) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const colores = useColores();
  const estilos = useMemo(() => crearEstilos(colores), [colores]);
  const toast = useToast();

  const isTablet = screenWidth >= 768;
  const isDesktop = screenWidth >= 1024;
  const isSmallPhone = screenWidth < 375;

  const tamanos = useMemo(
    () => calcularTamanosCarrito(screenWidth, screenHeight, isTablet, isDesktop, isSmallPhone),
    [screenWidth, screenHeight, isTablet, isDesktop, isSmallPhone],
  );

  const { elementos, aumentarCantidad, disminuirCantidad, quitarProducto, vaciarCarrito, calcularTotal } = tiendaCarrito();
  const recargoSuper = tiendaConfiguracionBurger((state) => state.recargoSuper);
  const cargarConfiguracionBurger = tiendaConfiguracionBurger((state) => state.cargarConfiguracion);
  const {
    perfil,
    sesion,
    ubicacionSeleccionada: ubicacionStore,
    cargarUbicacionTemporal,
    guardarUbicacionTemporal,
    limpiarUbicacionTemporal,
  } = tiendaAutenticacion();

  const { nivel, beneficios, calcularDescuento, tieneEnvioGratis } = useBeneficios(
    perfil?.puntos_acumulados || 0,
    perfil?.id,
  );

  const [mostrarModalLogin, setMostrarModalLogin] = useState(false);
  const [mostrarModalPuntos, setMostrarModalPuntos] = useState(false);
  const [puntosSeleccionados, setPuntosSeleccionados] = useState(0);
  const [puntosMaximos, setPuntosMaximos] = useState(0);
  const [puntosOriginales, setPuntosOriginales] = useState(0);
  const [puntosOriginalesAntesCanje, setPuntosOriginalesAntesCanje] = useState(0);
  const [canjeandoPuntos, setCanjeandoPuntos] = useState(false);
  const [cuponPuntosAplicado, setCuponPuntosAplicado] = useState<any>(null);
  const [cuponAplicado, setCuponAplicado] = useState<any>(
    () => props.route?.params?.cuponAplicado || null,
  );
  const cuponPuntosAplicadoRef = useRef<any>(null);
  const canjeandoPuntosRef = useRef(false);
  const intentoRecuperarCupon = useRef(false);
  const [inputPuntos, setInputPuntos] = useState('');

  const [costoEnvioEstimado, setCostoEnvioEstimado] = useState(0);
  const [distanciaEstimada, setDistanciaEstimada] = useState<number | null>(null);
  const [distanciaFormateada, setDistanciaFormateada] = useState('');
  const [calculandoEnvio, setCalculandoEnvio] = useState(false);
  const [envioDisponible, setEnvioDisponible] = useState(true);
  const [mensajeEnvio, setMensajeEnvio] = useState('');
  const [ubicacionGuardada, setUbicacionGuardada] = useState<UbicacionGuardada | null>(null);
  const [cargandoUbicacion, setCargandoUbicacion] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;

  const shineX = useSharedValue(-1);
  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shineX.value * 300 }],
  }));

  useEffect(() => {
    shineX.value = withRepeat(
      withTiming(1, { duration: 2200 }),
      -1,
      false,
    );
  }, []);

  useEffect(() => {
    void cargarConfiguracionBurger();
  }, [cargarConfiguracionBurger]);

  const total = calcularTotal();
  const totalProductos = elementos.reduce((sum, item) => sum + item.cantidad, 0);
  const hayProductosEnCarrito = elementos.length > 0;

  // ============================================================
  // REGLAS DE PUNTOS
  // ============================================================
  const puedeUsarPuntos = useMemo(() => {
    if (!perfil?.id) return false;
    return total >= MINIMO_PARA_PUNTOS;
  }, [total, perfil?.id]);

  const faltaParaUsarPuntos = useMemo(() => {
    if (total >= MINIMO_PARA_PUNTOS) return 0;
    return MINIMO_PARA_PUNTOS - total;
  }, [total]);

  const puntosMaximosPermitidos = useMemo(() => {
    if (!puedeUsarPuntos) return 0;
    const maxEnPesos = total * MAX_PORCENTAJE_PUNTOS;
    const maxEnPuntos = Math.floor(maxEnPesos / VALOR_POR_PUNTO) * VALOR_POR_PUNTO;
    return maxEnPuntos;
  }, [total, puedeUsarPuntos]);

  const porcentajeDescuentoNivel = useMemo(() => {
    if (!beneficios) return 0;
    return beneficios.descuento || 0;
  }, [beneficios]);

  // ============================================================
  // EFECTOS
  // ============================================================
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideUpAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (perfil) {
      cargarPuntosUsuario();
    } else {
      setPuntosMaximos(0);
      setPuntosOriginales(0);
      setPuntosOriginalesAntesCanje(0);
      setInputPuntos('');
      setPuntosSeleccionados(0);
      setCuponPuntosAplicado(null);
      cuponPuntosAplicadoRef.current = null;
    }
  }, [perfil]);

  useEffect(() => {
    const cuponRecibido = props.route?.params?.cuponAplicado;
    if (!cuponRecibido) return;
    if (cuponPuntosAplicadoRef.current || canjeandoPuntosRef.current) {
      toast.error('No podés usar cupón y puntos al mismo tiempo.');
      return;
    }
    setCuponAplicado(cuponRecibido);
  }, [props.route?.params?.cuponAplicado]);

  useEffect(() => {
    if (!perfil?.id || cuponAplicado || intentoRecuperarCupon.current) return;
    intentoRecuperarCupon.current = true;

    const recuperarCuponDisponible = async () => {
      const cuponesDisponibles = await cuponService.obtenerCuponesDisponibles(perfil.id);
      const cuponReservado = cuponesDisponibles[0]?.cupon;
      if (!cuponReservado) return;
      if (cuponPuntosAplicadoRef.current || canjeandoPuntosRef.current) {
        toast.error('No podés usar cupón y puntos al mismo tiempo.');
        return;
      }
      setCuponAplicado(cuponReservado);
    };

    recuperarCuponDisponible();
  }, [perfil?.id, cuponAplicado]);

  useEffect(() => {
    cargarUbicacionDesdeStore();
  }, []);

  useEffect(() => {
    if (ubicacionGuardada && hayProductosEnCarrito) {
      calcularEnvioEstimado();
    } else {
      setCostoEnvioEstimado(0);
      setDistanciaEstimada(null);
      setDistanciaFormateada('');
      setEnvioDisponible(true);
      setMensajeEnvio('');
    }
  }, [
    ubicacionGuardada?.latitude,
    ubicacionGuardada?.longitude,
    hayProductosEnCarrito,
  ]);

  useFocusEffect(
    useCallback(() => {
      const recargarUbicacion = async () => {
        if (perfil) {
          const partesDireccion: string[] = [];
          if (perfil.direccion_calle) partesDireccion.push(perfil.direccion_calle);
          if (perfil.direccion_numero) partesDireccion.push(perfil.direccion_numero);
          if (perfil.direccion_piso) partesDireccion.push(`Piso ${perfil.direccion_piso}`);
          if (perfil.direccion_departamento) partesDireccion.push(`Depto ${perfil.direccion_departamento}`);
          if (perfil.direccion_barrio) partesDireccion.push(perfil.direccion_barrio);
          if (perfil.direccion_ciudad) partesDireccion.push(perfil.direccion_ciudad);
          if (perfil.direccion_codigo_postal) partesDireccion.push(`CP ${perfil.direccion_codigo_postal}`);

          const direccionCompleta = partesDireccion.length > 0 ? partesDireccion.join(', ') : '';

          if (direccionCompleta) {
            const ubicacionPerfil: UbicacionGuardada = {
              latitude: perfil.lat_cliente || -34.77584884737912,
              longitude: perfil.lng_cliente || -58.29228960479398,
              direccion: direccionCompleta,
              seleccionadaPorUsuario: false,
            };
            setUbicacionGuardada(ubicacionPerfil);
            await guardarUbicacionTemporal(ubicacionPerfil);
            setCargandoUbicacion(false);
            return;
          }
        }

        const ubicacionCargada = await cargarUbicacionTemporal();
        if (ubicacionCargada) {
          setUbicacionGuardada(ubicacionCargada);
          setCargandoUbicacion(false);
          return;
        }

        const ubicacionDefault: UbicacionGuardada = {
          latitude: -34.77584884737912,
          longitude: -58.29228960479398,
          direccion: 'Calle 881 5003, San Francisco Solano, Partido de Quilmes, Buenos Aires',
          seleccionadaPorUsuario: false,
        };
        setUbicacionGuardada(ubicacionDefault);
        await guardarUbicacionTemporal(ubicacionDefault);
        setCargandoUbicacion(false);
      };

      recargarUbicacion();
    }, [perfil]),
  );

  // ============================================================
  // FUNCIONES DE CARGA
  // ============================================================
  const cargarUbicacionDesdeStore = async () => {
    setCargandoUbicacion(true);
    try {
      const ubicacionCargada = await cargarUbicacionTemporal();
      if (ubicacionCargada) {
        setUbicacionGuardada(ubicacionCargada);
        setCargandoUbicacion(false);
        return;
      }
      if (ubicacionStore) {
        setUbicacionGuardada(ubicacionStore);
        setCargandoUbicacion(false);
        return;
      }
      const ubicacionDefault: UbicacionGuardada = {
        latitude: -34.77584884737912,
        longitude: -58.29228960479398,
        direccion: 'Calle 881 5003, San Francisco Solano, Partido de Quilmes, Buenos Aires',
        seleccionadaPorUsuario: false,
      };
      setUbicacionGuardada(ubicacionDefault);
      await guardarUbicacionTemporal(ubicacionDefault);
    } catch (error) {
      console.error('❌ [Carrito] Error cargando ubicación:', error);
    } finally {
      setCargandoUbicacion(false);
    }
  };

  const calcularEnvioEstimado = async () => {
    if (!ubicacionGuardada) return;
    setCalculandoEnvio(true);
    try {
      const resultado = await servicioEnvios.calcularCostoEnvio(
        ubicacionGuardada.latitude,
        ubicacionGuardada.longitude,
      );
      if (resultado.esValido && resultado.dentroCobertura) {
        setCostoEnvioEstimado(resultado.costo);
        setDistanciaEstimada(resultado.distancia);
        setDistanciaFormateada(resultado.distanciaFormateada);
        setEnvioDisponible(true);
        setMensajeEnvio('');
      } else {
        setEnvioDisponible(false);
        setMensajeEnvio(resultado.mensaje || 'No disponible');
        setCostoEnvioEstimado(0);
        setDistanciaEstimada(null);
      }
    } catch (error) {
      console.error('Error calculando envío:', error);
      setEnvioDisponible(false);
      setMensajeEnvio('Error al calcular envío');
      setCostoEnvioEstimado(0);
    } finally {
      setCalculandoEnvio(false);
    }
  };

  const cargarPuntosUsuario = async () => {
    if (!perfil?.id) return;
    try {
      const { data, error } = await supabase
        .from('perfiles')
        .select('puntos_acumulados')
        .eq('id', perfil.id)
        .single();
      if (error) throw error;
      const puntos = data?.puntos_acumulados || 0;
      setPuntosMaximos(puntos);
      setPuntosOriginales(puntos);
      setPuntosOriginalesAntesCanje(0);
      setInputPuntos('');
    } catch (error) {
      console.error('Error cargando puntos:', error);
      setPuntosMaximos(0);
      setPuntosOriginales(0);
    }
  };

  // ============================================================
  // MANEJADORES DE PUNTOS
  // ============================================================
  const restaurarPuntos = async () => {
    if (!perfil?.id) return;
    const puntosARestaurar =
      cuponPuntosAplicado?.puntos_antes_canje || puntosOriginalesAntesCanje || puntosOriginales;
    if (puntosARestaurar === 0) return;

    try {
      const { error: updateError } = await supabase
        .from('perfiles')
        .update({ puntos_acumulados: puntosARestaurar })
        .eq('id', perfil.id);

      if (updateError) {
        console.error('❌ Error restaurando puntos:', updateError);
        return;
      }

      setPuntosMaximos(puntosARestaurar);
      setPuntosOriginales(puntosARestaurar);
      setPuntosOriginalesAntesCanje(0);
      cuponPuntosAplicadoRef.current = null;
      setCuponPuntosAplicado(null);
      setPuntosSeleccionados(0);
      setInputPuntos('');
      await cargarPuntosUsuario();
    } catch (error) {
      console.error('❌ Error restaurando puntos:', error);
    }
  };

  const quitarDescuento = () => {
    Haptics.selectionAsync().catch(() => { });
    restaurarPuntos();
  };

  const handleInputPuntos = (text: string) => {
    const num = parseInt(text) || 0;
    if (num < 0) return;
    const limitado = Math.min(num, puntosMaximosPermitidos, puntosMaximos);
    setInputPuntos(limitado.toString());
    setPuntosSeleccionados(limitado);
  };

  const canjearPuntos = async () => {
    if (canjeandoPuntosRef.current) return;
    if (cuponAplicado) {
      toast.error('No podés usar puntos y cupón al mismo tiempo.');
      return;
    }
    if (puntosSeleccionados < MINIMO_PUNTOS_CANJE) {
      Alert.alert(
        `Mínimo ${MINIMO_PUNTOS_CANJE} puntos`,
        `Necesitás al menos ${MINIMO_PUNTOS_CANJE} puntos para canjear (${formatearPrecio(MINIMO_PUNTOS_CANJE)} de descuento)`,
      );
      return;
    }
    const minimoCompra = obtenerMinimoCompraParaPuntos(puntosSeleccionados);
    if (total < minimoCompra) {
      toast.advertencia(
        `Para canjear ${puntosSeleccionados} puntos, el pedido debe ser de al menos ${formatearPrecio(minimoCompra)}. Agregá ${formatearPrecio(minimoCompra - total)} más.`,
      );
      return;
    }
    if (puntosSeleccionados > puntosMaximos) {
      Alert.alert('Puntos insuficientes', `Tenés ${puntosMaximos} puntos disponibles`);
      return;
    }
    if (puntosSeleccionados > puntosMaximosPermitidos) {
      Alert.alert(
        'Tope máximo alcanzado',
        `El máximo que podés canjear es ${puntosMaximosPermitidos} pts (25% del total)`,
      );
      return;
    }

    const descuentoEnPesos = Math.floor(puntosSeleccionados / VALOR_POR_PUNTO) * VALOR_POR_PUNTO;
    const puntosAntesCanje = puntosMaximos;

    canjeandoPuntosRef.current = true;
    setCanjeandoPuntos(true);
    try {
      const { data: recompensa, error: recompensaError } = await supabase
        .from('recompensas')
        .select('id')
        .eq('nombre', 'Descuento por puntos')
        .single();
      if (recompensaError) throw recompensaError;

      const { error: updateError } = await supabase
        .from('perfiles')
        .update({ puntos_acumulados: puntosMaximos - puntosSeleccionados })
        .eq('id', perfil!.id);
      if (updateError) throw updateError;

      const { error: canjeError } = await supabase
        .from('canjes')
        .insert({
          usuario_id: perfil!.id,
          recompensa_id: recompensa.id,
          puntos_usados: puntosSeleccionados,
          usado_en_pedido: false,
          created_at: new Date().toISOString(),
        });
      if (canjeError) throw canjeError;

      setPuntosOriginalesAntesCanje(puntosAntesCanje);
      setPuntosMaximos(puntosMaximos - puntosSeleccionados);
      setPuntosOriginales(puntosOriginales - puntosSeleccionados);

      const cuponVirtual = {
        id: Date.now(),
        recompensas: {
          nombre: `${formatearPrecio(descuentoEnPesos)} de descuento`,
          descripcion: `Canjeado por ${puntosSeleccionados} puntos`,
          tipo: 'DESCUENTO_FIJO',
          valor_descuento: descuentoEnPesos,
        },
        puntos_usados: puntosSeleccionados,
        puntos_antes_canje: puntosAntesCanje,
      };

      cuponPuntosAplicadoRef.current = cuponVirtual;
      setCuponPuntosAplicado(cuponVirtual);
      setMostrarModalPuntos(false);
      setPuntosSeleccionados(0);
      setInputPuntos('');

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });

      Alert.alert(
        '🎉 ¡Éxito!',
        `Canjeaste ${puntosSeleccionados} puntos por ${formatearPrecio(descuentoEnPesos)} de descuento`,
        [{ text: '¡Genial!' }],
      );

      await cargarPuntosUsuario();
    } catch (error) {
      console.error('Error canjeando puntos:', error);
      Alert.alert('❌ Error', 'No se pudo canjear los puntos. Intentá de nuevo.');
    } finally {
      canjeandoPuntosRef.current = false;
      setCanjeandoPuntos(false);
    }
  };

  const cancelarCanje = () => {
    setPuntosSeleccionados(0);
    setInputPuntos('');
    setMostrarModalPuntos(false);
  };

  // ============================================================
  // CÁLCULOS
  // ============================================================
  const descuentoNivel = beneficios ? calcularDescuento(total) : 0;
  const envioGratisNivel = beneficios ? tieneEnvioGratis(total) : false;

  const resumenPedido = calcularResumenPedido({
    subtotal: total,
    cuponAplicado,
    cuponPuntosAplicado,
    descuentoNivel,
    costoEnvio: envioDisponible ? costoEnvioEstimado : 0,
    tipoEntrega: 'domicilio',
    envioGratisNivel,
  });

  const descuentoPuntos = resumenPedido.descuentoPuntos;
  const descuentoCupon = resumenPedido.descuentoCupon;
  const descuento = resumenPedido.descuentoTotal;
  const cuponEsEnvioGratis = resumenPedido.envioGratisPorCupon;
  const cuponEsDescuento = String(cuponAplicado?.tipo || '').toLowerCase() === 'descuento';
  const envioGratisPorPuntos = resumenPedido.envioGratisPorPuntos;
  const envioGratisPorCupon = resumenPedido.envioGratisPorCupon;
  const totalFinal = resumenPedido.totalFinal;

  const ahorroPorEnvio =
    envioGratisPorPuntos || envioGratisPorCupon || envioGratisNivel ? costoEnvioEstimado : 0;
  const ahorroTotal = descuento + ahorroPorEnvio;
  const mostrarAhorro = ahorroTotal > 0;

  const padding = tamanos.padding;

  // ============================================================
  // MANEJADORES DE ITEM
  // ============================================================
  const handleEliminarItem = useCallback((claveElemento: string) => {
    quitarProducto(claveElemento);
  }, [quitarProducto]);

  const handlePressItem = useCallback((item: any) => {
    if (item?.producto) {
      props.navigation.navigate('DetalleProducto', {
        producto: item.producto,
        tamanoBurger: obtenerTamanoBurger(item) || undefined,
      });
    }
  }, [props.navigation]);

  const renderItem = useCallback(
    ({ item }: { item: any }) => (
      <ItemCarrito
        item={item}
        tamanos={tamanos}
        onAumentar={aumentarCantidad}
        onDisminuir={disminuirCantidad}
        onEliminar={handleEliminarItem}
        onPressItem={handlePressItem}
        colores={colores}
        estilos={estilos}
        recargoSuper={recargoSuper}
      />
    ),
    [tamanos, aumentarCantidad, disminuirCantidad, handleEliminarItem, handlePressItem, colores, estilos, recargoSuper],
  );

  // ============================================================
  // EMPTY STATE
  // ============================================================
  if (elementos.length === 0) {
    return (
      <View style={estilos.container}>
        <LinearGradient
          colors={[colores.fondo, colores.surface, colores.fondo]}
          style={estilos.backgroundGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />

        <View
          style={[
            estilos.headerMini,
            {
              paddingTop: insets.top + tamanos.headerPaddingTop,
              paddingHorizontal: padding,
              paddingBottom: tamanos.headerPaddingBottom,
              borderBottomLeftRadius: 28,
              borderBottomRightRadius: 28,
              overflow: 'hidden',
              elevation: 5,
            },
          ]}
        >
          <LinearGradient
            colors={['#17191F', '#252A33']}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            pointerEvents="none"
          />
          <TouchableOpacity
            onPress={() => props.navigation.goBack()}
            style={[
              estilos.backButtonGlass,
              {
                width: tamanos.backButtonSize,
                height: tamanos.backButtonSize,
                borderRadius: tamanos.backButtonSize / 2,
                backgroundColor: 'rgba(255,255,255,0.16)',
                borderColor: 'rgba(255,255,255,0.28)',
              },
            ]}
            activeOpacity={0.7}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={tamanos.backIconSize} color="#FFF" />
          </TouchableOpacity>
          <Text
            style={[estilos.headerTitleMini, { fontSize: tamanos.tituloSize, color: '#FFF' }]}
            allowFontScaling={false}
          >
            Carrito
          </Text>
          <View style={{ width: tamanos.backButtonSize }} />
        </View>

        <View style={estilos.emptyContainer}>
          <View
            style={[
              estilos.emptyIconCircle,
              {
                backgroundColor: colores.accent + '10',
                borderColor: colores.accent + '18',
              },
            ]}
          >
            <Ionicons
              name="cart-outline"
              size={tamanos.emptyCartIconSize * 0.6}
              color={colores.accent}
            />
          </View>
          <Text
            style={[estilos.emptyText, { fontSize: tamanos.emptyTextSize, color: colores.text }]}
            allowFontScaling={false}
          >
            Tu carrito está vacío
          </Text>
          <Text
            style={[
              estilos.emptySubtext,
              { fontSize: tamanos.emptySubtextSize, color: colores.textSecondary },
            ]}
            allowFontScaling={false}
          >
            Agregá productos del menú para empezar
          </Text>

          {cuponAplicado && (
            <View
              style={[
                estilos.cuponVacioCard,
                {
                  padding: tamanos.cuponVacioPadding,
                  borderRadius: tamanos.cuponVacioRadius,
                  backgroundColor: colores.surface,
                  borderColor: colores.accent + '30',
                },
              ]}
            >
              <View
                style={[
                  estilos.cuponVacioIconWrap,
                  { backgroundColor: colores.accent + '12' },
                ]}
              >
                <Ionicons
                  name="ticket-outline"
                  size={tamanos.cuponVacioIconSize}
                  color={colores.accent}
                />
              </View>
              <View style={estilos.cuponVacioContenido}>
                <Text
                  style={[
                    estilos.cuponVacioTitulo,
                    { fontSize: tamanos.cuponVacioTituloSize, color: colores.text },
                  ]}
                  allowFontScaling={false}
                >
                  Cupón listo: {cuponAplicado.codigo || 'Aplicado'}
                </Text>
                <Text
                  style={[
                    estilos.cuponVacioDetalle,
                    { fontSize: tamanos.cuponVacioDetalleSize, color: colores.textSecondary },
                  ]}
                  allowFontScaling={false}
                >
                  {cuponAplicado.titulo || 'Se aplicará al confirmar tu pedido.'}
                </Text>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[estilos.emptyButton, { borderRadius: tamanos.emptyButtonRadius }]}
            onPress={() => props.navigation.navigate('Principal', { screen: 'Menu' })}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={[colores.accent, colores.accentSecondary]}
              style={[
                estilos.emptyButtonGradient,
                {
                  paddingHorizontal: tamanos.emptyButtonPaddingH,
                  paddingVertical: tamanos.emptyButtonPaddingV,
                },
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons
                name="restaurant"
                size={tamanos.emptyButtonIconSize}
                color="#FFF"
              />
              <Text
                style={[
                  estilos.emptyButtonText,
                  { fontSize: tamanos.emptyButtonTextSize, color: '#FFF' },
                ]}
                allowFontScaling={false}
              >
                Ir al Menú
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
        <Toast
          visible={toast.visible}
          mensaje={toast.mensaje}
          tipo={toast.tipo}
          ocultar={toast.ocultar}
        />
      </View>
    );
  }

  // ============================================================
  // RENDER PRINCIPAL
  // ============================================================
  return (
    <View style={estilos.container}>
      <LinearGradient
        colors={[colores.fondo, colores.surface, colores.fondo]}
        style={estilos.backgroundGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <Animated.View
        style={[
          estilos.header,
          {
            paddingTop: insets.top + tamanos.headerPaddingTop,
            paddingHorizontal: padding,
            paddingBottom: tamanos.headerPaddingBottom,
            opacity: fadeAnim,
            transform: [{ translateY: slideUpAnim }],
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
            overflow: 'hidden',
            elevation: 5,
          },
        ]}
      >
        <LinearGradient
          colors={['#17191F', '#252A33']}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          pointerEvents="none"
        />
        <TouchableOpacity
          onPress={() => props.navigation.goBack()}
          style={[
            estilos.backButtonGlass,
            {
              width: tamanos.backButtonSize,
              height: tamanos.backButtonSize,
              borderRadius: tamanos.backButtonSize / 2,
              backgroundColor: 'rgba(255,255,255,0.16)',
              borderColor: 'rgba(255,255,255,0.28)',
            },
          ]}
          activeOpacity={0.7}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={tamanos.backIconSize} color="#FFF" />
        </TouchableOpacity>

        <View style={estilos.headerTitleBlock}>
          <Text
            style={[estilos.headerTitle, { fontSize: tamanos.tituloSize, color: '#FFF' }]}
            allowFontScaling={false}
            numberOfLines={1}
          >
            Carrito
          </Text>
          <Text style={[estilos.headerSubtitle, { color: 'rgba(255,255,255,0.78)', fontSize: tamanos.subtituloSize }]} allowFontScaling={false}>
            {totalProductos} {totalProductos === 1 ? 'producto' : 'productos'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
            vaciarCarrito();
          }}
          style={[
            estilos.trashAllButton,
            {
              width: tamanos.backButtonSize,
              height: tamanos.backButtonSize,
              borderRadius: tamanos.backButtonSize / 2,
              backgroundColor: 'rgba(255,255,255,0.16)',
              borderColor: 'rgba(255,255,255,0.28)',
            },
          ]}
          activeOpacity={0.7}
          hitSlop={8}
        >
          <Ionicons name="trash-outline" size={tamanos.backIconSize} color="#FFF" />
        </TouchableOpacity>
      </Animated.View>

      <FlatList
        data={elementos}
        keyExtractor={obtenerClaveElementoCarrito}
        contentContainerStyle={[
          estilos.list,
          {
            paddingHorizontal: padding,
            paddingTop: 6,
            paddingBottom: 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={renderItem}
        ListFooterComponent={
          <View
            style={[
              estilos.footerContainer,
              {
                marginTop: tamanos.footerMarginTop,
                padding: tamanos.footerPadding,
                borderRadius: tamanos.footerRadius,
                backgroundColor: colores.surface,
                borderColor: colores.border,
              },
            ]}
          >
            {/* BOTÓN DE PUNTOS */}
            {puedeUsarPuntos ? (
              <>
                <TouchableOpacity
                  style={[
                    estilos.puntosButton,
                    {
                      borderRadius: tamanos.footerRadius - 4,
                      marginBottom: cuponAplicado ? TOKENS.spacing.xs : 10,
                      overflow: 'hidden',
                      borderColor: colores.accentSecondary + '40',
                      opacity: cuponAplicado ? 0.55 : 1,
                    },
                  ]}
                  onPress={() => {
                    if (cuponAplicado) {
                      toast.error('No podés usar puntos y cupón al mismo tiempo.');
                      return;
                    }
                    Haptics.selectionAsync().catch(() => { });
                    if (cuponPuntosAplicado) {
                      setPuntosMaximos(puntosOriginalesAntesCanje || puntosOriginales);
                    }
                    setPuntosSeleccionados(0);
                    setInputPuntos('');
                    setMostrarModalPuntos(true);
                  }}
                  disabled={Boolean(cuponAplicado)}
                  accessibilityState={{ disabled: Boolean(cuponAplicado) }}
                  accessibilityHint={
                    cuponAplicado ? 'No podés usar puntos y cupón al mismo tiempo.' : undefined
                  }
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={[colores.accentSecondary + '28', colores.accentSecondary + '10']}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  />
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: tamanos.puntosPaddingV,
                      paddingHorizontal: tamanos.puntosPaddingH,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View
                        style={[
                          estilos.puntosStarWrap,
                          { backgroundColor: colores.accentSecondary },
                        ]}
                      >
                        <Ionicons name="star" size={14} color="#FFF" />
                      </View>
                      <Text
                        style={[
                          estilos.puntosButtonText,
                          { color: colores.text, fontSize: tamanos.puntosTextSize },
                        ]}
                        allowFontScaling={false}
                      >
                        {puntosMaximos} pts disponibles
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text
                        style={[
                          estilos.puntosButtonLabel,
                          {
                            color: colores.accent,
                            fontSize: tamanos.puntosLabelSize,
                            backgroundColor: colores.accent + '15',
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 999,
                          },
                        ]}
                        allowFontScaling={false}
                      >
                        Canjear
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={tamanos.puntosChevronSize}
                        color={colores.accent}
                      />
                    </View>
                  </View>
                </TouchableOpacity>
                {cuponAplicado && (
                  <Text
                    style={{
                      color: colores.textSecondary,
                      fontSize: TOKENS.typography.fontSize.sm,
                      textAlign: 'center',
                      marginBottom: TOKENS.spacing.sm,
                    }}
                    allowFontScaling={false}
                  >
                    No podés usar puntos y cupón al mismo tiempo.
                  </Text>
                )}
              </>
            ) : sesion && !puedeUsarPuntos ? (
              <View
                style={[
                  estilos.avisoMinimo,
                  {
                    paddingVertical: tamanos.avisoPaddingV,
                    paddingHorizontal: tamanos.avisoPaddingH,
                    borderRadius: tamanos.footerRadius - 4,
                    marginBottom: 10,
                    backgroundColor: colores.isDark ? 'rgba(255,167,38,0.15)' : '#FFF3E0',
                    borderColor: colores.isDark ? 'rgba(255,167,38,0.4)' : '#FFB74D',
                  },
                ]}
              >
                <Ionicons name="information-circle" size={16} color={colores.warning} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      estilos.avisoMinimoTexto,
                      { color: colores.warning, fontSize: tamanos.avisoTextoSize },
                    ]}
                    allowFontScaling={false}
                  >
                    Agregá {formatearPrecio(faltaParaUsarPuntos)} más para usar tus {puntosMaximos} pts
                  </Text>
                  <Text
                    style={[
                      estilos.avisoMinimoSub,
                      { color: colores.warning, fontSize: tamanos.avisoSubSize },
                    ]}
                    allowFontScaling={false}
                  >
                    Mínimo de compra: {formatearPrecio(MINIMO_PARA_PUNTOS)}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* BADGE NIVEL */}
            {sesion && nivel && (
              <View
                style={[
                  estilos.nivelBadge,
                  {
                    backgroundColor: (nivel.color || colores.accentSecondary) + '15',
                    borderColor: (nivel.color || colores.accentSecondary) + '40',
                    padding: tamanos.nivelPadding,
                    borderRadius: tamanos.footerRadius - 4,
                  },
                ]}
              >
                <Text style={{ fontSize: tamanos.nivelEmojiSize }} allowFontScaling={false}>
                  {nivel.icono || '🏆'}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      estilos.nivelBadgeTitulo,
                      {
                        color: nivel.color || colores.accentSecondary,
                        fontSize: tamanos.nivelTituloSize,
                      },
                    ]}
                    allowFontScaling={false}
                  >
                    Nivel {nivel.nombre || 'Sin nivel'}
                  </Text>
                  <Text
                    style={[
                      estilos.nivelBadgeDetalle,
                      { color: colores.textSecondary, fontSize: tamanos.nivelDetalleSize },
                    ]}
                    allowFontScaling={false}
                  >
                    {porcentajeDescuentoNivel > 0
                      ? `Tenés ${porcentajeDescuentoNivel}% de descuento en todos tus pedidos`
                      : 'Sumá puntos para desbloquear descuentos'}
                  </Text>
                </View>
              </View>
            )}

            {/* RESUMEN */}
            <View
              style={[
                estilos.summary,
                {
                  backgroundColor: colores.surfaceHover,
                  borderColor: colores.border,
                  borderRadius: tamanos.summaryRadius,
                  padding: tamanos.summaryPadding,
                },
              ]}
            >
              <View style={estilos.summaryRow}>
                <Text
                  style={[
                    estilos.summaryLabel,
                    { color: colores.textSecondary, fontSize: tamanos.summaryLabelSize },
                  ]}
                  allowFontScaling={false}
                >
                  Productos ({totalProductos})
                </Text>
                <Text
                  style={[
                    estilos.summaryValue,
                    { color: colores.text, fontSize: tamanos.summaryValueSize },
                  ]}
                  allowFontScaling={false}
                >
                  {formatearPrecio(total)}
                </Text>
              </View>

              <View style={estilos.summaryRow}>
                <Text
                  style={[
                    estilos.summaryLabel,
                    { color: colores.textSecondary, fontSize: tamanos.summaryLabelSize },
                  ]}
                  allowFontScaling={false}
                >
                  Envío
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.xs }}>
                  <Text
                    style={[
                      estilos.summaryValue,
                      { color: colores.text, fontSize: tamanos.summaryValueSize },
                      (envioGratisPorPuntos || envioGratisPorCupon || envioGratisNivel) && {
                        color: colores.success,
                      },
                    ]}
                    allowFontScaling={false}
                  >
                    {calculandoEnvio && distanciaEstimada === null && !mensajeEnvio &&
                      !envioGratisPorPuntos && !envioGratisPorCupon && !envioGratisNivel
                      ? 'Calculando…'
                      : envioGratisPorPuntos || envioGratisPorCupon || envioGratisNivel
                        ? 'GRATIS'
                        : envioDisponible
                          ? formatearPrecio(costoEnvioEstimado)
                          : mensajeEnvio || '$0'}
                  </Text>
                  {calculandoEnvio && (
                    <ActivityIndicator size="small" color={colores.accent} />
                  )}
                </View>
              </View>

              {descuentoNivel > 0 && (
                <View style={estilos.summaryRow}>
                  <Text
                    style={[
                      estilos.summaryLabel,
                      { color: colores.success, fontSize: tamanos.summaryLabelSize },
                    ]}
                    allowFontScaling={false}
                  >
                    Descuento {nivel?.nombre || ''}
                  </Text>
                  <Text
                    style={[
                      estilos.summaryValue,
                      { color: colores.success, fontSize: tamanos.summaryValueSize },
                    ]}
                    allowFontScaling={false}
                  >
                    -{formatearPrecio(descuentoNivel)}
                  </Text>
                </View>
              )}

              {descuentoPuntos > 0 && (
                <View style={estilos.summaryRow}>
                  <Text
                    style={[
                      estilos.summaryLabel,
                      { color: colores.success, fontSize: tamanos.summaryLabelSize },
                    ]}
                    allowFontScaling={false}
                  >
                    Descuento por puntos
                  </Text>
                  <Text
                    style={[
                      estilos.summaryValue,
                      { color: colores.success, fontSize: tamanos.summaryValueSize },
                    ]}
                    allowFontScaling={false}
                  >
                    -{formatearPrecio(descuentoPuntos)}
                  </Text>
                </View>
              )}

              {descuentoCupon > 0 && (
                <View style={estilos.summaryRow}>
                  <Text
                    style={[
                      estilos.summaryLabel,
                      { color: colores.success, fontSize: tamanos.summaryLabelSize },
                    ]}
                    allowFontScaling={false}
                  >
                    Descuento cupón
                  </Text>
                  <Text
                    style={[
                      estilos.summaryValue,
                      { color: colores.success, fontSize: tamanos.summaryValueSize },
                    ]}
                    allowFontScaling={false}
                  >
                    -{formatearPrecio(descuentoCupon)}
                  </Text>
                </View>
              )}

              {cuponPuntosAplicado && (
                <View
                  style={[
                    estilos.cuponAplicado,
                    {
                      backgroundColor: colores.success + '15',
                      borderColor: colores.success + '30',
                      borderRadius: tamanos.cuponRadius,
                      paddingHorizontal: tamanos.cuponPaddingH,
                      paddingVertical: tamanos.cuponPaddingV,
                    },
                  ]}
                >
                  <Ionicons name="star" size={tamanos.cuponIconSize - 3} color={colores.success} />
                  <Text
                    style={[
                      estilos.cuponAplicadoText,
                      { color: colores.success, fontSize: tamanos.cuponTextSize },
                    ]}
                    numberOfLines={1}
                    allowFontScaling={false}
                  >
                    {cuponPuntosAplicado.recompensas?.nombre}
                  </Text>
                  <TouchableOpacity onPress={quitarDescuento} activeOpacity={0.7} hitSlop={6}>
                    <Ionicons name="close-circle" size={tamanos.cuponIconSize} color={colores.accent} />
                  </TouchableOpacity>
                </View>
              )}

              {cuponAplicado && (
                <View
                  style={[
                    estilos.cuponAplicado,
                    {
                      backgroundColor: colores.success + '15',
                      borderColor: colores.success + '30',
                      borderRadius: tamanos.cuponRadius,
                      paddingHorizontal: tamanos.cuponPaddingH,
                      paddingVertical: tamanos.cuponPaddingV,
                    },
                  ]}
                >
                  <Ionicons name="ticket" size={tamanos.cuponIconSize - 3} color={colores.success} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        estilos.cuponAplicadoText,
                        { color: colores.success, fontSize: tamanos.cuponTextSize },
                      ]}
                      numberOfLines={1}
                      allowFontScaling={false}
                    >
                      {cuponAplicado.codigo || 'Cupón aplicado'}
                    </Text>
                    <Text
                      style={[
                        estilos.cuponAplicadoSubtext,
                        { color: colores.textSecondary, fontSize: tamanos.cuponSubtextSize },
                      ]}
                      numberOfLines={1}
                      allowFontScaling={false}
                    >
                      {cuponAplicado.titulo || 'Cupón disponible'}
                      {cuponEsEnvioGratis ? ' · Envío gratis' : ''}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setCuponAplicado(null)} activeOpacity={0.7} hitSlop={6}>
                    <Ionicons name="close-circle" size={tamanos.cuponIconSize} color={colores.accent} />
                  </TouchableOpacity>
                </View>
              )}

              {mostrarAhorro && (
                <View
                  style={[
                    estilos.ahorroContainer,
                    {
                      paddingVertical: tamanos.ahorroPaddingV,
                      paddingHorizontal: tamanos.ahorroPaddingH,
                      borderRadius: tamanos.ahorroRadius,
                      marginTop: 8,
                      borderColor: colores.success + '30',
                    },
                  ]}
                >
                  <LinearGradient
                    colors={[colores.success + '20', colores.success + '08']}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  />
                  <Ionicons name="pricetag" size={tamanos.ahorroEmojiSize} color={colores.success} />
                  <Text
                    style={[
                      estilos.ahorroTexto,
                      { fontSize: tamanos.ahorroTextoSize, color: colores.success },
                    ]}
                    allowFontScaling={false}
                  >
                    ¡Ahorrás {formatearPrecio(ahorroTotal)}!
                  </Text>
                </View>
              )}

              <View style={[estilos.summaryRow, estilos.summaryTotal, { borderTopColor: colores.border }]}>
                <Text
                  style={[
                    estilos.totalLabel,
                    { color: colores.text, fontSize: tamanos.totalLabelSize },
                  ]}
                  allowFontScaling={false}
                >
                  Total
                </Text>
                <Text
                  style={[
                    estilos.totalPrice,
                    { color: colores.accent, fontSize: tamanos.totalPriceSize },
                  ]}
                  allowFontScaling={false}
                >
                  {formatearPrecio(totalFinal)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                estilos.checkoutButton,
                {
                  borderRadius: tamanos.checkoutRadius,
                  shadowColor: colores.accent,
                },
              ]}
              onPress={async () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
                if (!perfil || !perfil.id) {
                  setMostrarModalLogin(true);
                  return;
                }
                if (elementos.some((elemento) => obtenerTamanoBurger(elemento) === 'super')) {
                  const configuracion = await cargarConfiguracionBurger();
                  if (!configuracion.success) {
                    toast.error('No se pudo verificar el precio de Súper. Reintentá antes de continuar.');
                    return;
                  }
                }
                props.navigation.navigate('Checkout', {
                  cuponPuntosAplicado,
                  cuponAplicado,
                  ubicacionGuardada,
                });
              }}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={[colores.accent, colores.accentSecondary]}
                style={[
                  estilos.checkoutButtonGradient,
                  { paddingVertical: tamanos.checkoutPaddingV },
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

                <Ionicons name="cart" size={tamanos.checkoutIconSize} color="#FFF" />
                <Text
                  style={[
                    estilos.checkoutButtonText,
                    { fontSize: tamanos.checkoutTextSize, color: '#FFF' },
                  ]}
                  allowFontScaling={false}
                >
                  Finalizar compra
                </Text>
                <View
                  style={[
                    estilos.checkoutPrice,
                    {
                      backgroundColor: 'rgba(255,255,255,0.16)',
                      paddingHorizontal: tamanos.checkoutPricePaddingH,
                      paddingVertical: tamanos.checkoutPricePaddingV,
                      borderRadius: tamanos.checkoutPriceRadius,
                      borderColor: 'rgba(255,255,255,0.22)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      estilos.checkoutPriceText,
                      { fontSize: tamanos.checkoutPriceTextSize, color: '#FFF' },
                    ]}
                    allowFontScaling={false}
                  >
                    {formatearPrecio(totalFinal)}
                  </Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[estilos.emptyCartButton, { paddingVertical: tamanos.vaciarPaddingV }]}
              onPress={vaciarCarrito}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  estilos.emptyCartText,
                  { fontSize: tamanos.vaciarTextSize, color: colores.textTertiary },
                ]}
                allowFontScaling={false}
              >
                Vaciar carrito
              </Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* MODAL LOGIN */}
      <Modal visible={mostrarModalLogin} transparent animationType="fade">
        <View style={estilos.modalOverlay}>
          <View
            style={[
              estilos.modal,
              {
                backgroundColor: colores.surface,
                borderRadius: tamanos.modalLoginRadius,
                padding: tamanos.modalLoginPadding,
              },
            ]}
          >
            <View
              style={[
                estilos.modalIconCircle,
                { backgroundColor: colores.accent + '12' },
              ]}
            >
              <Ionicons name="lock-closed" size={tamanos.modalLoginIconSize * 0.6} color={colores.accent} />
            </View>
            <Text
              style={[estilos.modalTitle, { fontSize: tamanos.modalLoginTitleSize, color: colores.text }]}
              allowFontScaling={false}
            >
              Necesitás una cuenta
            </Text>
            <Text
              style={[
                estilos.modalText,
                { color: colores.textSecondary, fontSize: tamanos.modalLoginTextSize },
              ]}
              allowFontScaling={false}
            >
              Para hacer tu pedido tenés que iniciar sesión o registrarte.
            </Text>

            <View style={estilos.modalButtons}>
              <TouchableOpacity
                style={[
                  estilos.modalButton,
                  estilos.modalCancel,
                  {
                    paddingVertical: tamanos.modalLoginButtonPaddingV,
                    borderRadius: tamanos.modalLoginButtonRadius,
                    backgroundColor: colores.surfaceHover,
                    borderColor: colores.border,
                  },
                ]}
                onPress={() => setMostrarModalLogin(false)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    estilos.modalCancelText,
                    { color: colores.textSecondary, fontSize: tamanos.modalLoginButtonTextSize },
                  ]}
                  allowFontScaling={false}
                >
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  estilos.modalButton,
                  estilos.modalConfirm,
                  {
                    paddingVertical: tamanos.modalLoginButtonPaddingV,
                    borderRadius: tamanos.modalLoginButtonRadius,
                  },
                ]}
                onPress={() => {
                  setMostrarModalLogin(false);
                  props.navigation.navigate('Login');
                }}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={[colores.accent, colores.accentSecondary]}
                  style={StyleSheet.absoluteFill}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                />
                <Ionicons
                  name="log-in"
                  size={tamanos.modalLoginButtonIconSize}
                  color="#FFF"
                />
                <Text
                  style={[
                    estilos.modalConfirmText,
                    { color: '#FFF', fontSize: tamanos.modalLoginButtonTextSize },
                  ]}
                  allowFontScaling={false}
                >
                  Ingresar
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={{ marginTop: 12, paddingVertical: 6 }}
              onPress={() => {
                setMostrarModalLogin(false);
                props.navigation.navigate('Registro');
              }}
              activeOpacity={0.7}
            >
              <Text
                style={{
                  fontFamily: FUENTES.regular,
                  fontSize: tamanos.modalLoginLinkSize,
                  color: colores.accent,
                  textAlign: 'center',
                  textDecorationLine: 'underline',
                  includeFontPadding: false,
                }}
                allowFontScaling={false}
              >
                ¿No tenés cuenta? Registrate gratis
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL PUNTOS */}
      <Modal visible={mostrarModalPuntos} transparent animationType="slide">
        <View style={estilos.modalOverlay}>
          <View
            style={[
              estilos.modalPuntos,
              {
                backgroundColor: colores.surface,
                borderColor: colores.border,
                borderRadius: tamanos.modalPuntosRadius,
                width: tamanos.modalPuntosWidth,
                maxWidth: 450,
                padding: tamanos.modalPuntosPadding,
                borderWidth: 1,
                alignSelf: 'center',
              },
            ]}
          >
            <View style={estilos.modalPuntosHandle}>
              <View style={[estilos.modalPuntosHandleBar, { backgroundColor: colores.textTertiary }]} />
            </View>

            <View style={{ marginBottom: 4 }}>
              <Text
                style={[
                  estilos.modalPuntosTitle,
                  {
                    fontSize: tamanos.modalPuntosTitleSize,
                    color: colores.text,
                    textAlign: 'center',
                  },
                ]}
                allowFontScaling={false}
              >
                Canjear Puntos
              </Text>
              <Text
                style={[
                  estilos.modalPuntosSubtitle,
                  {
                    fontSize: tamanos.modalPuntosSubtitleSize,
                    color: colores.textSecondary,
                    textAlign: 'center',
                    marginBottom: 12,
                  },
                ]}
                allowFontScaling={false}
              >
                Ingresá cuántos puntos querés canjear
              </Text>
            </View>

            <View
              style={{
                backgroundColor: colores.accentSecondary + '08',
                borderRadius: tamanos.modalPuntosInfoRadius,
                padding: tamanos.modalPuntosInfoPadding,
                marginBottom: 12,
                borderWidth: 1,
                borderColor: colores.accentSecondary + '20',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View>
                <Text
                  style={{
                    fontSize: tamanos.modalPuntosInfoLabelSize,
                    color: colores.textSecondary,
                    fontWeight: '500',
                    includeFontPadding: false,
                  }}
                  allowFontScaling={false}
                >
                  Disponibles
                </Text>
                <Text
                  style={{
                    fontSize: tamanos.modalPuntosInfoValueSize,
                    color: colores.accentSecondary,
                    fontFamily: FUENTES.display,
                    includeFontPadding: false,
                  }}
                  allowFontScaling={false}
                >
                  {puntosMaximos} pts
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text
                  style={{
                    fontSize: tamanos.modalPuntosInfoLabelSize,
                    color: colores.textSecondary,
                    fontWeight: '500',
                    includeFontPadding: false,
                  }}
                  allowFontScaling={false}
                >
                  Máximo canje
                </Text>
                <Text
                  style={{
                    fontSize: tamanos.modalPuntosInfoValueSize,
                    color: colores.accent,
                    fontFamily: FUENTES.display,
                    includeFontPadding: false,
                  }}
                  allowFontScaling={false}
                >
                  {Math.min(puntosMaximos, puntosMaximosPermitidos)} pts
                </Text>
              </View>
            </View>

            <View style={{ width: '100%', marginBottom: 12 }}>
              <Text
                style={{
                  fontSize: tamanos.modalPuntosInputLabelSize,
                  color: colores.textSecondary,
                  marginBottom: 6,
                  fontWeight: '500',
                  includeFontPadding: false,
                }}
                allowFontScaling={false}
              >
                Cantidad de puntos
              </Text>
              <View
                style={{
                  borderColor: colores.border,
                  backgroundColor: colores.surfaceHover,
                  borderRadius: tamanos.modalPuntosInputRadius,
                  borderWidth: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <TouchableOpacity
                  style={{
                    paddingHorizontal: tamanos.modalPuntosInputBtnPaddingH,
                    paddingVertical: tamanos.modalPuntosInputBtnPaddingV,
                    backgroundColor: colores.surface,
                    borderRightWidth: 1,
                    borderRightColor: colores.border,
                    borderTopLeftRadius: tamanos.modalPuntosInputRadius,
                    borderBottomLeftRadius: tamanos.modalPuntosInputRadius,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                  onPress={() => {
                    const nuevo = Math.max(0, puntosSeleccionados - 100);
                    setPuntosSeleccionados(nuevo);
                    setInputPuntos(nuevo.toString());
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="remove" size={tamanos.modalPuntosInputBtnIconSize} color={colores.text} />
                </TouchableOpacity>

                <TextInput
                  style={{
                    fontSize: tamanos.modalPuntosInputFieldSize,
                    color: colores.text,
                    paddingHorizontal: tamanos.modalPuntosInputFieldPaddingH,
                    paddingVertical: tamanos.modalPuntosInputFieldPaddingV,
                    flex: 1,
                    textAlign: 'center',
                    minWidth: 60,
                    fontFamily: FUENTES.display,
                    includeFontPadding: false,
                  }}
                  value={inputPuntos}
                  onChangeText={handleInputPuntos}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colores.textTertiary}
                  selectionColor={colores.accent}
                  allowFontScaling={false}
                />

                <TouchableOpacity
                  style={{
                    paddingHorizontal: tamanos.modalPuntosInputBtnPaddingH,
                    paddingVertical: tamanos.modalPuntosInputBtnPaddingV,
                    backgroundColor: colores.surface,
                    borderLeftWidth: 1,
                    borderLeftColor: colores.border,
                    borderTopRightRadius: tamanos.modalPuntosInputRadius,
                    borderBottomRightRadius: tamanos.modalPuntosInputRadius,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                  onPress={() => {
                    const nuevo = Math.min(
                      Math.min(puntosMaximos, puntosMaximosPermitidos),
                      puntosSeleccionados + 100,
                    );
                    setPuntosSeleccionados(nuevo);
                    setInputPuntos(nuevo.toString());
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={tamanos.modalPuntosInputBtnIconSize} color={colores.text} />
                </TouchableOpacity>
              </View>

              <Text
                style={{
                  fontSize: tamanos.modalPuntosHintSize,
                  color: colores.textSecondary,
                  textAlign: 'center',
                  marginTop: 6,
                  includeFontPadding: false,
                }}
                allowFontScaling={false}
              >
                Máximo 25% del total ({puntosMaximosPermitidos} pts ={' '}
                {formatearPrecio(Math.floor(puntosMaximosPermitidos / 100) * 100)})
              </Text>
            </View>

            {puntosSeleccionados > 0 && (
              <View
                style={{
                  backgroundColor: colores.accentSecondary + '12',
                  borderRadius: tamanos.modalPuntosDescuentoRadius,
                  padding: tamanos.modalPuntosDescuentoPadding,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: colores.accentSecondary + '30',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: tamanos.modalPuntosDescuentoLabelSize,
                    color: colores.text,
                    fontWeight: '500',
                    includeFontPadding: false,
                  }}
                  allowFontScaling={false}
                >
                  Descuento:
                </Text>
                <Text
                  style={{
                    fontSize: tamanos.modalPuntosDescuentoValueSize,
                    color: colores.accent,
                    fontFamily: FUENTES.display,
                    includeFontPadding: false,
                  }}
                  allowFontScaling={false}
                >
                  {formatearPrecio(Math.floor(puntosSeleccionados / 100) * 100)}
                </Text>
              </View>
            )}

            {puntosSeleccionados >= MINIMO_PUNTOS_CANJE && (
              <Text
                style={{
                  fontSize: tamanos.modalPuntosHintSize,
                  color:
                    total >= obtenerMinimoCompraParaPuntos(puntosSeleccionados)
                      ? colores.textSecondary
                      : colores.warning,
                  textAlign: 'center',
                  marginBottom: TOKENS.spacing.md,
                  includeFontPadding: false,
                }}
                allowFontScaling={false}
              >
                Pedido mínimo para este canje:{' '}
                {formatearPrecio(obtenerMinimoCompraParaPuntos(puntosSeleccionados))}
              </Text>
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  paddingVertical: tamanos.modalPuntosBotonesPaddingV,
                  borderRadius: tamanos.modalPuntosBotonesRadius,
                  alignItems: 'center',
                  backgroundColor: colores.surfaceHover,
                  borderWidth: 1,
                  borderColor: colores.border,
                }}
                onPress={cancelarCanje}
                activeOpacity={0.7}
              >
                <Text
                  style={{
                    color: colores.textSecondary,
                    fontWeight: '600',
                    fontSize: tamanos.modalPuntosBotonesTextSize,
                    includeFontPadding: false,
                  }}
                  allowFontScaling={false}
                >
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  paddingVertical: tamanos.modalPuntosBotonesPaddingV,
                  borderRadius: tamanos.modalPuntosBotonesRadius,
                  alignItems: 'center',
                  backgroundColor:
                    puntosSeleccionados >= MINIMO_PUNTOS_CANJE
                      ? colores.accentSecondary
                      : colores.surfaceHover,
                  borderWidth: 1,
                  borderColor:
                    puntosSeleccionados >= MINIMO_PUNTOS_CANJE
                      ? colores.accentSecondary
                      : colores.border,
                }}
                onPress={canjearPuntos}
                disabled={canjeandoPuntos || puntosSeleccionados < MINIMO_PUNTOS_CANJE}
                activeOpacity={0.85}
              >
                {canjeandoPuntos ? (
                  <ActivityIndicator size="small" color={colores.text} />
                ) : (
                  <Text
                    style={{
                      color:
                        puntosSeleccionados >= MINIMO_PUNTOS_CANJE
                          ? colores.text
                          : colores.textTertiary,
                      fontWeight: 'bold',
                      fontSize: tamanos.modalPuntosBotonesTextSize,
                      fontFamily: FUENTES.display,
                      includeFontPadding: false,
                    }}
                    allowFontScaling={false}
                  >
                    {puntosSeleccionados < MINIMO_PUNTOS_CANJE
                      ? `Mínimo ${MINIMO_PUNTOS_CANJE} pts`
                      : 'Canjear'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            {puntosSeleccionados < MINIMO_PUNTOS_CANJE && puntosSeleccionados > 0 && (
              <Text
                style={{
                  fontSize: tamanos.modalPuntosMinimoSize,
                  color: colores.accent,
                  textAlign: 'center',
                  marginTop: 8,
                  fontWeight: '500',
                  includeFontPadding: false,
                }}
                allowFontScaling={false}
              >
                Mínimo {MINIMO_PUNTOS_CANJE} puntos ({formatearPrecio(MINIMO_PUNTOS_CANJE)} de descuento)
              </Text>
            )}
          </View>
        </View>
      </Modal>
      <Toast
        visible={toast.visible}
        mensaje={toast.mensaje}
        tipo={toast.tipo}
        ocultar={toast.ocultar}
      />
    </View>
  );
}

// ============================================================
// 🎨 ESTILOS DINÁMICOS
// ============================================================
const crearEstilos = (colores: PaletaTema) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colores.fondo },
    backgroundGradient: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerMini: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    backButtonGlass: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      ...Shadows.light.xs,
    },
    trashAllButton: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
    },
    headerTitleBlock: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    headerTitle: {
      fontFamily: FUENTES.display,
      fontWeight: '800',
      letterSpacing: 0.15,
      includeFontPadding: false,
    },
    headerTitleMini: {
      fontFamily: FUENTES.display,
      fontWeight: '800',
      letterSpacing: 0.15,
      includeFontPadding: false,
    },
    headerSubtitle: {
      fontFamily: FUENTES.regular,
      marginTop: 2,
      includeFontPadding: false,
    },

    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
    },
    emptyIconCircle: {
      width: 110,
      height: 110,
      borderRadius: 55,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 18,
      borderWidth: 2,
    },
    emptyText: {
      fontFamily: FUENTES.display,
      fontWeight: '400',
      textAlign: 'center',
      includeFontPadding: false,
    },
    emptySubtext: {
      fontFamily: FUENTES.regular,
      marginTop: 6,
      textAlign: 'center',
      includeFontPadding: false,
    },
    emptyButton: { marginTop: 20, overflow: 'hidden' },
    emptyButtonGradient: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      ...Shadows.light.md,
    },
    emptyButtonText: {
      fontFamily: FUENTES.display,
      fontWeight: '600',
      includeFontPadding: false,
    },

    cuponVacioCard: {
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      maxWidth: 380,
      marginTop: 16,
      marginBottom: 4,
      gap: 10,
      borderWidth: 1,
      ...Shadows.light.sm,
    },
    cuponVacioIconWrap: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cuponVacioContenido: { flex: 1 },
    cuponVacioTitulo: {
      fontFamily: FUENTES.display,
      fontWeight: '600',
      includeFontPadding: false,
    },
    cuponVacioDetalle: {
      fontFamily: FUENTES.regular,
      marginTop: 2,
      includeFontPadding: false,
    },

    list: { flexGrow: 1 },

    swipeContainer: {
      position: 'relative',
      marginBottom: 8,
      borderRadius: 14,
      overflow: 'hidden',
    },
    trashBackground: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      right: 0,
      left: 0,
      alignItems: 'flex-end',
      justifyContent: 'center',
      paddingRight: 24,
      flexDirection: 'row',
      gap: 8,
      borderRadius: 14,
    },
    trashText: {
      color: '#FFF',
      fontFamily: FUENTES.display,
      fontSize: 13,
      fontWeight: '600',
      includeFontPadding: false,
      alignSelf: 'center',
    },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      ...Shadows.light.sm,
    },
    imagenWrap: {
      marginRight: 10,
      overflow: 'hidden',
      backgroundColor: colores.surfaceHover,
      ...Shadows.light.xs,
    },
    imagen: { width: '100%', height: '100%' },
    imagenPlaceholder: {
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 10,
      borderWidth: 1,
      borderColor: colores.border,
    },
    itemInfo: { flex: 1 },
    itemNombre: {
      fontFamily: FUENTES.display,
      fontWeight: '400',
      includeFontPadding: false,
    },
    itemPrecioUnitario: {
      fontFamily: FUENTES.regular,
      marginTop: 2,
      includeFontPadding: false,
    },
    itemPrecioTotal: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      marginTop: 3,
      includeFontPadding: false,
    },
    controles: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 6 },
    botonControl: {
      justifyContent: 'center',
      alignItems: 'center',
      ...Shadows.light.xs,
    },
    cantidad: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      minWidth: 24,
      textAlign: 'center',
      includeFontPadding: false,
    },

    footerContainer: {
      borderWidth: 1,
      marginBottom: 16,
      ...Shadows.light.lg,
    },

    puntosButton: { overflow: 'hidden', borderWidth: 1 },
    puntosStarWrap: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      ...Shadows.light.sm,
    },
    puntosButtonText: {
      fontFamily: FUENTES.display,
      fontWeight: '600',
      includeFontPadding: false,
    },
    puntosButtonLabel: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      includeFontPadding: false,
    },

    avisoMinimo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderWidth: 1.5,
    },
    avisoMinimoTexto: {
      fontFamily: FUENTES.regular,
      includeFontPadding: false,
      fontWeight: '700',
    },
    avisoMinimoSub: {
      fontFamily: FUENTES.regular,
      includeFontPadding: false,
      marginTop: 2,
    },

    nivelBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderWidth: 1,
      marginBottom: 8,
    },
    nivelBadgeTitulo: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      includeFontPadding: false,
    },
    nivelBadgeDetalle: {
      fontFamily: FUENTES.regular,
      marginTop: 2,
      includeFontPadding: false,
    },

    summary: { marginBottom: 8, borderWidth: 1 },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 2,
    },
    summaryLabel: { fontFamily: FUENTES.regular, includeFontPadding: false },
    summaryValue: {
      fontFamily: FUENTES.regular,
      fontWeight: '500',
      includeFontPadding: false,
    },
    summaryTotal: {
      borderTopWidth: 1,
      paddingTop: 6,
      marginTop: 4,
    },
    totalLabel: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      includeFontPadding: false,
    },
    totalPrice: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      letterSpacing: -0.3,
      includeFontPadding: false,
    },

    cuponAplicado: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
      marginVertical: 4,
      borderWidth: 1,
    },
    cuponAplicadoText: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      flex: 1,
      includeFontPadding: false,
    },
    cuponAplicadoSubtext: {
      fontFamily: FUENTES.regular,
      marginTop: 2,
      includeFontPadding: false,
    },

    ahorroContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      borderWidth: 1,
      overflow: 'hidden',
    },
    ahorroTexto: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      includeFontPadding: false,
    },

    checkoutButton: {
      overflow: 'hidden',
      marginBottom: 4,
      ...Shadows.light.lg,
    },
    checkoutButtonGradient: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      overflow: 'hidden',
    },
    checkoutButtonText: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      letterSpacing: 0.2,
      includeFontPadding: false,
    },
    checkoutPrice: {
      borderWidth: 1,
    },
    checkoutPriceText: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      includeFontPadding: false,
    },
    emptyCartButton: { alignItems: 'center' },
    emptyCartText: {
      fontFamily: FUENTES.regular,
      fontWeight: '500',
      opacity: 0.6,
      includeFontPadding: false,
    },

    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 16,
    },
    modal: {
      width: '90%',
      maxWidth: 400,
      alignItems: 'center',
      ...Shadows.dark.xl,
    },
    modalIconCircle: {
      width: 60,
      height: 60,
      borderRadius: 30,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    modalTitle: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      marginBottom: 6,
      textAlign: 'center',
      includeFontPadding: false,
    },
    modalText: {
      fontFamily: FUENTES.regular,
      textAlign: 'center',
      marginBottom: 20,
      opacity: 0.85,
      includeFontPadding: false,
    },
    modalButtons: { flexDirection: 'row', gap: 10, width: '100%' },
    modalButton: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 6,
      overflow: 'hidden',
    },
    modalCancel: { borderWidth: 1 },
    modalCancelText: {
      fontFamily: FUENTES.display,
      fontWeight: '600',
      includeFontPadding: false,
    },
    modalConfirm: { overflow: 'hidden' },
    modalConfirmText: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      includeFontPadding: false,
    },

    modalPuntos: {
      alignSelf: 'center',
      ...Shadows.dark.xl,
    },
    modalPuntosHandle: { alignItems: 'center', paddingBottom: 10 },
    modalPuntosHandleBar: {
      width: 36,
      height: 4,
      borderRadius: 2,
    },
    modalPuntosTitle: {
      fontFamily: FUENTES.display,
      fontWeight: '700',
      includeFontPadding: false,
    },
    modalPuntosSubtitle: {
      fontFamily: FUENTES.regular,
      fontWeight: '400',
      includeFontPadding: false,
    },
  });
// screens/cliente/PantallaDetalleProducto.tsx - V4 Lujo + Escala Contenida
import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Animated,
  StatusBar,
} from 'react-native';
import { AppAlert as Alert } from '../../components/Toast';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Producto } from '../../lib/tipos';
import {
  DISENO,
  Shadows,
  GLASS,
  useResponsive,
  getTypographyProporcional,
} from '../../lib/colores';
import { FUENTES } from '../../lib/fuentes';
import { formatearPrecio } from '../../lib/formateador';
import { tiendaCarrito } from '../../stores/tiendaCarrito';
import { tiendaFavoritos } from '../../stores/tiendaFavoritos';
import { tiendaAutenticacion } from '../../stores/tiendaAutenticacion';
import { esHamburguesa, type TamanoBurger } from '../../lib/burgers';
import { tiendaConfiguracionBurger } from '../../stores/tiendaConfiguracionBurger';

// ============================================================
// 📋 ETIQUETAS DE CATEGORÍAS (sin emojis → íconos)
// ============================================================
const CATEGORIAS_ETIQUETAS: Record<
  string,
  { label: string; icono: keyof typeof Ionicons.glyphMap; color: string }
> = {
  burgers: { label: 'Hamburguesa', icono: 'fast-food', color: DISENO.colors.accent },
  combos: { label: 'Combo', icono: 'fast-food-outline', color: DISENO.colors.accentSecondary },
  bebidas: { label: 'Bebida', icono: 'cafe', color: DISENO.colors.azul },
  postres: { label: 'Postre', icono: 'ice-cream', color: DISENO.colors.rosa },
  acompanantes: { label: 'Acompañante', icono: 'restaurant', color: DISENO.colors.verde },
};

// ============================================================
// 🏠 COMPONENTE
// ============================================================
export default function PantallaDetalleProducto(props: any) {
  const responsive = useResponsive();
  const insets = useSafeAreaInsets();

  const { agregarProducto, cantidadTotal } = tiendaCarrito();
  const { idsFavoritos, agregarFavoritoManual, eliminarFavoritoManual } = tiendaFavoritos();
  const { perfil } = tiendaAutenticacion();
  const {
    recargoSuper,
    cargando: cargandoRecargo,
    cargado: recargoCargado,
    error: errorRecargo,
    cargarConfiguracion,
  } = tiendaConfiguracionBurger();

  const producto: Producto = props.route?.params?.producto;
  const esBurger = producto ? esHamburguesa(producto) : false;

  const [cantidad, setCantidad] = useState(1);
  const [tamanoBurger, setTamanoBurger] = useState<TamanoBurger>(
    props.route?.params?.tamanoBurger === 'super' ? 'super' : 'regular',
  );
  const [imagenCargando, setImagenCargando] = useState(true);
  const [imagenError, setImagenError] = useState(false);
  const [cantidadAnim] = useState(new Animated.Value(1));

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(40)).current;
  const imageScale = useRef(new Animated.Value(0.9)).current;
  const badgeScale = useRef(new Animated.Value(0)).current;

  const precio = useMemo(
    () => {
      const precioBase = typeof producto?.precio === 'number'
        ? producto.precio
        : Number(producto?.precio || 0);
      return precioBase + (esBurger && tamanoBurger === 'super' ? recargoSuper : 0);
    },
    [producto, esBurger, tamanoBurger, recargoSuper]
  );

  const precioTotal = useMemo(() => precio * cantidad, [precio, cantidad]);

  const categoriaInfo = useMemo(
    () =>
      CATEGORIAS_ETIQUETAS[producto?.categoria || ''] || {
        label: 'Producto',
        icono: 'fast-food' as const,
        color: DISENO.colors.accent,
      },
    [producto]
  );

  const esFavorito = useMemo(() => {
    if (!producto?.id) return false;
    return idsFavoritos?.includes(Number(producto.id));
  }, [idsFavoritos, producto?.id]);

  const disponible = producto?.disponible !== false;

  useEffect(() => {
    if (esBurger) void cargarConfiguracion();
  }, [esBurger, cargarConfiguracion]);

  useEffect(() => {
    setTamanoBurger(props.route?.params?.tamanoBurger === 'super' ? 'super' : 'regular');
  }, [producto?.id, props.route?.params?.tamanoBurger]);

  const tiempoPreparacion = useMemo(() => {
    const tiempos: Record<string, string> = {
      burgers: '15-20 min',
      combos: '15-25 min',
      bebidas: '2-5 min',
      postres: '3-5 min',
      acompanantes: '8-12 min',
    };
    return tiempos[producto?.categoria || ''] || '10-15 min';
  }, [producto]);

  // ============================================================
  // ✅ TAMAÑOS ESCALADOS (escala contenida, más responsive)
  // ============================================================
  const padding = responsive.getValor({ tablet: 32, normal: 18, small: 14 });
  const imagenHeight = responsive.getValor({ tablet: 360, normal: 280, small: 220 });
  const imagenRadius = responsive.getValor({ tablet: 24, normal: 20, small: 16 });
  const nombreSize = responsive.getValor({ tablet: 28, normal: 24, small: 21 });
  const precioSize = responsive.getValor({ tablet: 32, normal: 26, small: 22 });
  const seccionTituloSize = responsive.getValor({ tablet: 17, normal: 15, small: 13 });
  const cuerpoSize = responsive.getValor({ tablet: 16, normal: 14, small: 13 });
  const headerTituloSize = responsive.getValor({ tablet: 19, normal: 17, small: 15 });
  const iconSize = responsive.getValor({ tablet: 21, normal: 19, small: 17 });
  const iconButtonSize = responsive.getValor({ tablet: 40, normal: 36, small: 32 });
  const ratingTextSize = responsive.getValor({ tablet: 13, normal: 12, small: 11 });
  const metaPaddingH = responsive.getValor({ tablet: 10, normal: 9, small: 7 });
  const metaPaddingV = responsive.getValor({ tablet: 5, normal: 4, small: 3 });
  const sectionSpacing = responsive.getValor({ tablet: 22, normal: 18, small: 16 });
  const bottomSpacing = responsive.getValor({ tablet: 150, normal: 130, small: 120 });
  const footerButtonHeight = responsive.getValor({ tablet: 58, normal: 52, small: 48 });

  // Tipografía proporcional (lujo)
  const nombreTypo = getTypographyProporcional(nombreSize, { lineHeightRatio: 1.15 });
  const descripcionTypo = getTypographyProporcional(cuerpoSize, {
    lineHeightRatio: 1.55,
    letterSpacing: 0,
  });
  const headerTypo = getTypographyProporcional(headerTituloSize, {
    lineHeightRatio: 1.2,
    letterSpacing: 0,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideUpAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      Animated.spring(imageScale, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }),
    ]).start();

    Animated.spring(badgeScale, {
      toValue: 1,
      delay: 400,
      friction: 6,
      tension: 60,
      useNativeDriver: true,
    }).start();
  }, []);

  const incrementarCantidad = () => {
    if (cantidad >= 99) return;
    Haptics.selectionAsync().catch(() => { });
    setCantidad((c) => Math.min(c + 1, 99));
    Animated.sequence([
      Animated.timing(cantidadAnim, { toValue: 1.25, duration: 120, useNativeDriver: true }),
      Animated.spring(cantidadAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  };

  const decrementarCantidad = () => {
    if (cantidad <= 1) return;
    Haptics.selectionAsync().catch(() => { });
    setCantidad((c) => Math.max(c - 1, 1));
    Animated.sequence([
      Animated.timing(cantidadAnim, { toValue: 0.85, duration: 120, useNativeDriver: true }),
      Animated.spring(cantidadAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  };

  const handleAgregarAlCarrito = useCallback(() => {
    if (!disponible) return;
    if (esBurger && tamanoBurger === 'super' && !recargoCargado) {
      Alert.alert('Precio no disponible', 'No pudimos verificar el recargo de Súper. Reintentá cargarlo.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
    agregarProducto(producto, cantidad, esBurger ? tamanoBurger : undefined);

    Alert.alert(
      '¡Agregado!',
      `${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'} de ${producto.nombre}${esBurger ? ` (${tamanoBurger === 'super' ? 'Súper' : 'Regular'})` : ''} al carrito`,
      [
        { text: 'Seguir viendo', style: 'cancel' },
        { text: 'Ver carrito', onPress: () => props.navigation.navigate('Carrito') },
      ]
    );
  }, [cantidad, producto, disponible, agregarProducto, props.navigation, esBurger, tamanoBurger, recargoCargado]);

  const handleToggleFavorito = useCallback(async () => {
    if (!producto?.id) return;

    Haptics.selectionAsync().catch(() => { });

    if (!perfil?.id) {
      Alert.alert('Iniciá sesión', 'Necesitás una cuenta para guardar tus favoritos.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Iniciar sesión', onPress: () => props.navigation.navigate('Login') },
        { text: 'Registrarme', onPress: () => props.navigation.navigate('Registro') },
      ]);
      return;
    }

    const usuarioId = String(perfil.id);
    const productoId = Number(producto.id);

    try {
      if (esFavorito) {
        await eliminarFavoritoManual(usuarioId, productoId);
      } else {
        await agregarFavoritoManual(usuarioId, producto);
      }
    } catch (error) {
      console.error('❌ Error toggle favorito:', error);
      Alert.alert('Error', 'No pudimos actualizar tus favoritos');
    }
  }, [producto, perfil?.id, esFavorito, agregarFavoritoManual, eliminarFavoritoManual, props.navigation]);

  if (!producto) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle="dark-content" />
        <LinearGradient
          colors={[DISENO.colors.fondo, DISENO.colors.surface, DISENO.colors.fondo]}
          style={styles.backgroundGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        <View style={styles.errorIconWrap}>
          <Ionicons name="fast-food-outline" size={36} color={DISENO.colors.accent} />
        </View>
        <Text style={[styles.errorText, { fontSize: nombreSize }]}>Producto no encontrado</Text>
        <TouchableOpacity
          style={styles.botonVolverError}
          onPress={() => props.navigation.goBack()}
          activeOpacity={0.85}
        >
          <Text style={styles.botonVolverErrorText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* FONDO */}
      <LinearGradient
        colors={[DISENO.colors.fondo, DISENO.colors.surface, DISENO.colors.fondo]}
        style={styles.backgroundGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* HEADER GRADIENTE */}
      <LinearGradient
        colors={[DISENO.colors.gradientStart, DISENO.colors.gradientEnd]}
        style={styles.headerGradiente}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* HEADER */}
      <Animated.View
        style={[
          styles.header,
          {
            paddingTop: insets.top + responsive.getValor({ tablet: 16, normal: 10, small: 8 }),
            paddingHorizontal: padding,
            paddingBottom: responsive.getValor({ tablet: 12, normal: 10, small: 8 }),
            opacity: fadeAnim,
            transform: [{ translateY: slideUpAnim }],
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => {
            Haptics.selectionAsync().catch(() => { });
            props.navigation.goBack();
          }}
          style={[
            styles.botonHeader,
            { width: iconButtonSize, height: iconButtonSize, borderRadius: iconButtonSize / 2 },
          ]}
          activeOpacity={0.7}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={iconSize} color={DISENO.colors.surface} />
        </TouchableOpacity>

        <Text
          style={[styles.headerTitulo, headerTypo, { color: DISENO.colors.surface }]}
          numberOfLines={1}
        >
          {producto.nombre}
        </Text>

        <View style={styles.headerBotonesDerecha}>
          <TouchableOpacity
            onPress={handleToggleFavorito}
            style={[
              styles.botonHeader,
              { width: iconButtonSize, height: iconButtonSize, borderRadius: iconButtonSize / 2 },
            ]}
            activeOpacity={0.7}
            hitSlop={8}
          >
            <Ionicons
              name={esFavorito ? 'heart' : 'heart-outline'}
              size={iconSize}
              color={esFavorito ? DISENO.colors.accentSecondary : DISENO.colors.surface}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => props.navigation.navigate('Carrito')}
            style={[
              styles.botonHeader,
              { width: iconButtonSize, height: iconButtonSize, borderRadius: iconButtonSize / 2 },
            ]}
            activeOpacity={0.7}
            hitSlop={8}
          >
            <Ionicons name="cart" size={iconSize} color={DISENO.colors.surface} />
            {cantidadTotal() > 0 && (
              <Animated.View style={[styles.badgeCarrito, { transform: [{ scale: badgeScale }] }]}>
                <Text style={styles.badgeCarritoTexto}>
                  {cantidadTotal() > 99 ? '99+' : cantidadTotal()}
                </Text>
              </Animated.View>
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* SCROLL */}
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + bottomSpacing }}
      >
        {/* IMAGEN PRINCIPAL */}
        <Animated.View
          style={[
            styles.imagenContenedor,
            {
              height: imagenHeight,
              marginHorizontal: padding,
              marginTop: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
              borderRadius: imagenRadius,
              transform: [{ scale: imageScale }],
            },
          ]}
        >
          {producto.imagen && !imagenError ? (
            <>
              {imagenCargando && (
                <View style={styles.imagenSkeleton}>
                  <Animated.View style={styles.imagenSkeletonShimmer} />
                </View>
              )}
              <Image
                source={{ uri: producto.imagen }}
                style={[styles.imagen, { opacity: imagenCargando ? 0 : 1 }]}
                resizeMode="cover"
                onLoadStart={() => setImagenCargando(true)}
                onLoad={() => setImagenCargando(false)}
                onError={() => {
                  setImagenCargando(false);
                  setImagenError(true);
                }}
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.55)']}
                locations={[0.55, 1]}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0.55 }}
                end={{ x: 0, y: 1 }}
                pointerEvents="none"
              />
            </>
          ) : (
            <View style={[styles.imagenPlaceholder, { backgroundColor: categoriaInfo.color + '15' }]}>
              <Ionicons
                name={categoriaInfo.icono}
                size={responsive.getValor({ tablet: 80, normal: 64, small: 48 })}
                color={categoriaInfo.color}
              />
            </View>
          )}

          {/* Badge de categoría (glass) */}
          <View
            style={[
              styles.categoriaBadge,
              {
                bottom: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
                right: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
                paddingHorizontal: responsive.getValor({ tablet: 12, normal: 10, small: 8 }),
                paddingVertical: responsive.getValor({ tablet: 6, normal: 5, small: 4 }),
                borderRadius: responsive.getValor({ tablet: 12, normal: 10, small: 8 }),
              },
            ]}
          >
            <Ionicons name={categoriaInfo.icono} size={ratingTextSize} color={DISENO.colors.text} />
            <Text
              style={[
                styles.categoriaTextoImagen,
                { fontSize: responsive.getValor({ tablet: 13, normal: 12, small: 10 }) },
              ]}
            >
              {' '}
              {categoriaInfo.label}
            </Text>
          </View>

          {/* Badge NO disponible */}
          {!disponible && (
            <LinearGradient
              colors={['#E53935', '#B71C1C']}
              style={[
                styles.badgeNoDisponible,
                {
                  top: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
                  left: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
                  paddingHorizontal: responsive.getValor({ tablet: 12, normal: 10, small: 8 }),
                  paddingVertical: responsive.getValor({ tablet: 6, normal: 5, small: 4 }),
                  borderRadius: responsive.getValor({ tablet: 10, normal: 8, small: 6 }),
                },
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="close-circle" size={12} color="#FFF" style={{ marginRight: 4 }} />
              <Text
                style={[
                  styles.badgeNoDisponibleTexto,
                  { fontSize: responsive.getValor({ tablet: 12, normal: 10, small: 9 }) },
                ]}
              >
                No disponible
              </Text>
            </LinearGradient>
          )}
        </Animated.View>

        {/* INFO */}
        <Animated.View
          style={[
            styles.info,
            {
              paddingHorizontal: padding,
              paddingTop: sectionSpacing,
              opacity: fadeAnim,
              transform: [{ translateY: slideUpAnim }],
            },
          ]}
        >
          <Text style={[styles.nombre, nombreTypo, { color: DISENO.colors.text }]}>
            {producto.nombre}
          </Text>

          {/* META */}
          <View style={styles.metaRow}>
            <View
              style={[
                styles.ratingContainer,
                { paddingHorizontal: metaPaddingH, paddingVertical: metaPaddingV },
              ]}
            >
              <Ionicons name="star" size={ratingTextSize} color="#FFB800" />
              <Text style={[styles.ratingTexto, { fontSize: ratingTextSize }]}>4.8</Text>
              <Text style={[styles.ratingOpiniones, { fontSize: ratingTextSize - 2 }]}>(120)</Text>
            </View>

            <View style={styles.dotSeparator} />

            <View
              style={[
                styles.tiempoContainer,
                { paddingHorizontal: metaPaddingH, paddingVertical: metaPaddingV },
              ]}
            >
              <Ionicons
                name="time-outline"
                size={ratingTextSize}
                color={DISENO.colors.textSecondary}
              />
              <Text style={[styles.tiempoTexto, { fontSize: ratingTextSize }]}>
                {tiempoPreparacion}
              </Text>
            </View>
          </View>

          {/* PRECIO destacado */}
          <View style={styles.precioRow}>
            <Text style={[styles.precio, { fontSize: precioSize, color: DISENO.colors.accent }]}>
              {formatearPrecio(precio)}
            </Text>
            <Text style={[styles.precioUnidad, { fontSize: cuerpoSize - 3 }]}> / unidad</Text>
          </View>

          {esBurger && (
            <View style={{ marginTop: sectionSpacing, gap: 10 }}>
              <Text style={[styles.seccionTitulo, { fontSize: seccionTituloSize, color: DISENO.colors.text }]}>
                Elegí el tamaño
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {(['regular', 'super'] as const).map((tamano) => {
                  const seleccionado = tamanoBurger === tamano;
                  const puedeElegir = tamano === 'regular' || (recargoCargado && !cargandoRecargo);
                  const precioTamano = Number(producto.precio) + (tamano === 'super' ? recargoSuper : 0);
                  return (
                    <TouchableOpacity
                      key={tamano}
                      onPress={() => {
                        if (!puedeElegir) return;
                        Haptics.selectionAsync().catch(() => { });
                        setTamanoBurger(tamano);
                      }}
                      disabled={!puedeElegir}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: seleccionado, disabled: !puedeElegir }}
                      style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1.5,
                        borderColor: seleccionado ? DISENO.colors.accent : DISENO.colors.border,
                        backgroundColor: seleccionado ? DISENO.colors.accent + '12' : DISENO.colors.surface,
                        opacity: puedeElegir ? 1 : 0.55,
                      }}
                    >
                      <Text style={{ color: DISENO.colors.text, fontWeight: '700', fontSize: cuerpoSize }}>
                        {tamano === 'super' ? 'Súper' : 'Regular'}
                      </Text>
                      <Text style={{ color: DISENO.colors.textSecondary, fontSize: cuerpoSize - 2, marginTop: 4 }}>
                        {tamano === 'super' ? '125 g · pan artesano' : '85 g · pan de sésamo'}
                      </Text>
                      <Text style={{ color: DISENO.colors.accent, fontWeight: '700', fontSize: cuerpoSize, marginTop: 6 }}>
                        {formatearPrecio(precioTamano)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {errorRecargo && (
                <View>
                  <Text style={{ color: DISENO.colors.accent, fontSize: cuerpoSize - 1 }}>
                    No se pudo cargar el precio de Súper. Podés reintentar.
                  </Text>
                  <TouchableOpacity onPress={() => void cargarConfiguracion()} accessibilityRole="button">
                    <Text style={{ color: DISENO.colors.accent, fontWeight: '700', marginTop: 4 }}>Reintentar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* SECCIÓN "INCLUYE" — una sola señal visual */}
          {producto.incluye_papas && (
            <View
              style={[
                styles.incluyeContainer,
                {
                  marginTop: sectionSpacing - 4,
                  padding: responsive.getValor({ tablet: 12, normal: 11, small: 10 }),
                  borderRadius: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
                },
              ]}
            >
              <LinearGradient
                colors={[DISENO.colors.verde + '18', DISENO.colors.verde + '06']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <View style={styles.incluyeHeader}>
                <View style={styles.incluyeIconWrap}>
                  <Ionicons name="checkmark" size={ratingTextSize} color="#FFF" />
                </View>
                <Text style={[styles.incluyeTitulo, { fontSize: cuerpoSize }]}>
                  Incluye papas fritas
                </Text>
              </View>
            </View>
          )}

          {/* DESCRIPCIÓN */}
          <View style={[styles.seccion, { marginTop: sectionSpacing }]}>
            <View style={styles.seccionHeader}>
              <View style={styles.seccionAccent} />
              <Text
                style={[
                  styles.seccionTitulo,
                  {
                    fontSize: seccionTituloSize,
                    color: DISENO.colors.text,
                    marginBottom: responsive.getValor({ tablet: 8, normal: 6, small: 5 }),
                  },
                ]}
              >
                Descripción
              </Text>
            </View>
            <Text style={[styles.descripcion, descripcionTypo, { color: DISENO.colors.textSecondary }]}>
              {producto.descripcion ||
                'Delicioso producto Krusty preparado con ingredientes frescos y la salsa secreta de la casa que lo hace único. ¡Una experiencia de sabor inolvidable!'}
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* FOOTER */}
      <Animated.View
        style={[
          styles.footer,
          {
            paddingHorizontal: padding,
            paddingBottom: insets.bottom + responsive.getValor({ tablet: 12, normal: 10, small: 8 }),
            paddingTop: responsive.getValor({ tablet: 10, normal: 8, small: 6 }),
            opacity: fadeAnim,
          },
        ]}
      >
        <LinearGradient
          colors={[
            DISENO.colors.surface + '00',
            DISENO.colors.surface + 'F8',
            DISENO.colors.surface,
          ]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
        <View style={styles.footerContenido}>
          {/* SELECTOR DE CANTIDAD */}
          <View
            style={[
              styles.cantidadSelector,
              {
                borderRadius: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
                height: footerButtonHeight,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.cantidadBoton}
              onPress={decrementarCantidad}
              disabled={cantidad <= 1}
              activeOpacity={0.7}
            >
              <Ionicons
                name="remove"
                size={responsive.getValor({ tablet: 18, normal: 16, small: 14 })}
                color={cantidad <= 1 ? DISENO.colors.textTertiary : DISENO.colors.text}
              />
            </TouchableOpacity>

            <Animated.Text
              style={[
                styles.cantidadTexto,
                {
                  fontSize: responsive.getValor({ tablet: 16, normal: 15, small: 13 }),
                  transform: [{ scale: cantidadAnim }],
                },
              ]}
            >
              {cantidad}
            </Animated.Text>

            <TouchableOpacity
              style={styles.cantidadBoton}
              onPress={incrementarCantidad}
              disabled={cantidad >= 99}
              activeOpacity={0.7}
            >
              <Ionicons
                name="add"
                size={responsive.getValor({ tablet: 18, normal: 16, small: 14 })}
                color={DISENO.colors.text}
              />
            </TouchableOpacity>
          </View>

          {/* BOTÓN AGREGAR — sólido, sin gradiente, precio afuera */}
          <TouchableOpacity
            style={[
              styles.addButton,
              {
                borderRadius: responsive.getValor({ tablet: 14, normal: 12, small: 10 }),
                opacity: disponible ? 1 : 0.5,
                height: footerButtonHeight,
              },
            ]}
            onPress={handleAgregarAlCarrito}
            disabled={!disponible}
            activeOpacity={0.9}
          >
            <View
              style={[
                styles.addButtonInner,
                { backgroundColor: disponible ? DISENO.colors.accentSecondary : DISENO.colors.grisClaro },
              ]}
            >
              <Ionicons
                name={disponible ? 'cart' : 'close-circle'}
                size={responsive.getValor({ tablet: 17, normal: 15, small: 13 })}
                color={DISENO.colors.text}
              />
              <Text
                style={[
                  styles.addButtonText,
                  { fontSize: responsive.getValor({ tablet: 14, normal: 13, small: 12 }) },
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {disponible ? 'Agregar al carrito' : 'No disponible'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Precio total fuera del botón, alineado a la derecha */}
        <View style={styles.footerTotalRow}>
          <Text style={[styles.footerTotalLabel, { fontSize: cuerpoSize - 2 }]}>Total</Text>
          <Text
            style={[
              styles.footerTotalValue,
              {
                fontSize: responsive.getValor({ tablet: 20, normal: 18, small: 16 }),
                color: DISENO.colors.text,
              },
            ]}
          >
            {formatearPrecio(precioTotal)}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

// ============================================================
// 🎨 ESTILOS
// ============================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: DISENO.colors.fondo },
  backgroundGradient: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },

  // ---------- HEADER ----------
  headerGradiente: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '16%',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    ...Shadows.light.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  botonHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GLASS.light.background,
    borderWidth: 1,
    borderColor: GLASS.light.border,
    position: 'relative',
  },
  headerBotonesDerecha: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerTitulo: {
    fontFamily: FUENTES.display,
    fontWeight: '400',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  badgeCarrito: {
    position: 'absolute',
    top: -3,
    right: -5,
    backgroundColor: DISENO.colors.accentSecondary,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: DISENO.colors.surface,
  },
  badgeCarritoTexto: {
    color: DISENO.colors.text,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: FUENTES.display,
  },

  // ---------- ERROR ----------
  errorIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: DISENO.colors.accent + '12',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: DISENO.colors.accent + '25',
  },
  errorText: {
    fontFamily: FUENTES.display,
    fontWeight: '400',
    color: DISENO.colors.text,
    textAlign: 'center',
  },
  botonVolverError: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: DISENO.colors.accentSecondary,
    ...Shadows.light.sm,
  },
  botonVolverErrorText: {
    fontFamily: FUENTES.display,
    fontWeight: '400',
    color: DISENO.colors.text,
    fontSize: 15,
  },

  // ---------- SCROLL / IMAGEN ----------
  scroll: { flex: 1 },
  imagenContenedor: {
    width: 'auto',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: DISENO.colors.surfaceHover,
    ...Shadows.light.lg,
  },
  imagen: { width: '100%', height: '100%' },
  imagenSkeleton: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: DISENO.colors.surfaceHover,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  imagenSkeletonShimmer: {
    width: '60%',
    height: 4,
    borderRadius: 2,
    backgroundColor: DISENO.colors.borderLight,
  },
  imagenPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  categoriaBadge: {
    position: 'absolute',
    zIndex: 10,
    backgroundColor: GLASS.medium.background,
    borderWidth: 1,
    borderColor: GLASS.medium.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoriaTextoImagen: {
    fontFamily: FUENTES.display,
    fontWeight: '400',
    color: DISENO.colors.text,
  },
  badgeNoDisponible: {
    position: 'absolute',
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeNoDisponibleTexto: {
    fontFamily: FUENTES.regular,
    color: '#FFF',
    fontWeight: 'bold',
  },

  // ---------- INFO ----------
  info: { flex: 1 },
  nombre: { fontFamily: FUENTES.display, fontWeight: '400' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF6E0',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FFE5A8',
  },
  ratingTexto: { fontFamily: FUENTES.display, fontWeight: '700', color: DISENO.colors.text },
  ratingOpiniones: { fontFamily: FUENTES.regular, color: DISENO.colors.textTertiary },
  dotSeparator: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: DISENO.colors.textTertiary,
  },
  tiempoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: DISENO.colors.surfaceHover,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: DISENO.colors.border,
  },
  tiempoTexto: { fontFamily: FUENTES.regular, color: DISENO.colors.textSecondary },
  precioRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 10 },
  precio: { fontFamily: FUENTES.display, fontWeight: '700', letterSpacing: -0.5 },
  precioUnidad: { fontFamily: FUENTES.regular, color: DISENO.colors.textTertiary },

  // ---------- INCLUYE ----------
  incluyeContainer: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: DISENO.colors.verde + '30',
    overflow: 'hidden',
    ...Shadows.light.xs,
  },
  incluyeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  incluyeIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DISENO.colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incluyeTitulo: {
    fontFamily: FUENTES.display,
    fontWeight: '600',
    color: DISENO.colors.verde,
  },

  // ---------- DESCRIPCIÓN ----------
  seccion: {},
  seccionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  seccionAccent: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: DISENO.colors.accent,
    marginRight: 8,
  },
  seccionTitulo: { fontFamily: FUENTES.display, fontWeight: '700', letterSpacing: -0.2 },
  descripcion: { fontFamily: FUENTES.regular, opacity: 0.9 },

  // ---------- FOOTER ----------
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: DISENO.colors.border,
    overflow: 'hidden',
    ...Shadows.light.lg,
  },
  footerContenido: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cantidadSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DISENO.colors.surfaceHover,
  },
  cantidadBoton: { width: 40, height: '100%', justifyContent: 'center', alignItems: 'center' },
  cantidadTexto: {
    fontFamily: FUENTES.display,
    fontWeight: '700',
    minWidth: 28,
    textAlign: 'center',
    color: DISENO.colors.text,
  },
  addButton: { flex: 1, overflow: 'hidden' },
  addButtonInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  addButtonText: {
    fontFamily: FUENTES.display,
    fontWeight: '600',
    color: DISENO.colors.text,
    flexShrink: 1,
  },
  footerTotalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  footerTotalLabel: { fontFamily: FUENTES.regular, color: DISENO.colors.textSecondary },
  footerTotalValue: { fontFamily: FUENTES.display, fontWeight: '700', letterSpacing: -0.3 },
});
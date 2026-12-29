// screens/admin/PantallaGestionMenu.tsx
import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  ScrollView,
  Animated,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import { AppAlert as Alert } from '../../components/Toast';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../lib/supabase';
import { Producto } from '../../lib/tipos';
import { Colores } from '../../lib/colores';
import { formatearPrecio } from '../../lib/formateador';
import { esHamburguesa } from '../../lib/burgers';
import {
  RECARGO_SUPER_INICIAL,
  tiendaConfiguracionBurger,
} from '../../stores/tiendaConfiguracionBurger';

// 🔧 TIPO DE INSTANCIA PARA REFS (RN 0.88 + React 19)
type ScrollViewInstance = React.ElementRef<typeof ScrollView>;

// ============================================================
// 🎨 SISTEMA DE DISEÑO - BLANCO Y ELEGANTE
// ============================================================
const DESIGN = {
  colors: {
    fondo: '#F5F2ED',
    surface: '#FFFFFF',
    surfaceHover: '#F8F6F2',
    card: '#FFFFFF',
    cardShadow: 'rgba(0,0,0,0.06)',
    cardShadowHeavy: 'rgba(0,0,0,0.08)',
    border: 'rgba(0,0,0,0.06)',
    borderLight: 'rgba(0,0,0,0.04)',
    text: '#1A1A1A',
    textSecondary: 'rgba(0,0,0,0.55)',
    textTertiary: 'rgba(0,0,0,0.30)',
    accent: '#E53935',
    accentLight: '#FF6B6B',
    accentSecondary: '#F5C518',
    accentSecondaryLight: '#FFE135',
    gradientStart: '#E53935',
    gradientEnd: '#F5C518',
    verde: '#43A047',
    verdeClaro: '#66BB6A',
    rosa: '#EC407A',
    azul: '#1A237E',
    azulClaro: '#3949AB',
    platino: '#78909C',
    oro: '#F9A825',
    plata: '#BDBDBD',
    bronce: '#A1887F',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    '2xl': 48,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 999,
  },
};

const ETIQUETAS_CATEGORIA: Record<string, string> = {
  burgers: '🍔 Hamburguesas',
  combos: '🍟 Combos',
  bebidas: '🥤 Bebidas',
  postres: '🍦 Postres',
  acompanantes: '🍿 Acompañantes',
};

const CATEGORIAS_OPCIONES = ['burgers', 'combos', 'bebidas', 'postres', 'acompanantes'];

const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  return useMemo(() => {
    const isTablet = width >= 768;
    const isDesktop = width >= 1024;
    const isSmallPhone = width < 375;
    const paddingHorizontal = isTablet ? 40 : isSmallPhone ? 12 : 16;

    return {
      isTablet,
      isDesktop,
      isSmallPhone,
      width,
      height,
      paddingHorizontal,
      tituloSize: isTablet ? 28 : isSmallPhone ? 20 : 22,
      tarjetaPadding: isTablet ? 16 : isSmallPhone ? 10 : 12,
      imagenSize: isTablet ? 90 : isSmallPhone ? 60 : 75,
      nombreSize: isTablet ? 17 : isSmallPhone ? 13 : 15,
      precioSize: isTablet ? 18 : isSmallPhone ? 14 : 16,
      labelSize: isTablet ? 15 : isSmallPhone ? 12 : 13,
      inputSize: isTablet ? 16 : isSmallPhone ? 13 : 14,
      modalWidth: Math.min(width - paddingHorizontal * 2, 720),
      modalMaxHeight: Math.min(height * 0.85, 820),
    };
  }, [width, height]);
};

export default function PantallaGestionMenu(props: any) {
  const responsive = useResponsive();
  const insets = useSafeAreaInsets();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [refrescando, setRefrescando] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [guardandoProducto, setGuardandoProducto] = useState(false);
  const [productoActualizandoId, setProductoActualizandoId] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroDisponibilidad, setFiltroDisponibilidad] = useState<'todos' | 'disponibles' | 'pausados'>('todos');

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [categoria, setCategoria] = useState('burgers');
  const [imagen, setImagen] = useState('');
  const [incluyePapas, setIncluyePapas] = useState(false);
  const {
    recargoSuper,
    cargando: cargandoRecargo,
    cargado: recargoCargado,
    error: errorRecargo,
    cargarConfiguracion,
    actualizarRecargoSuper,
  } = tiendaConfiguracionBurger();
  const [recargoSuperTexto, setRecargoSuperTexto] = useState(String(RECARGO_SUPER_INICIAL));

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;
  const [modalKey, setModalKey] = useState(0);

  // 🔧 REF CON TIPO CORRECTO PARA RN 0.88
  const scrollViewRef = useRef<ScrollViewInstance>(null);

  const cargarProductos = useCallback(async () => {
    setCargando(true);
    setErrorCarga(false);
    try {
      const { data, error } = await supabase
        .from('productos')
        .select('*')
        .order('nombre');

      if (error) throw error;
      setProductos(data as Producto[] || []);
    } catch (error) {
      console.error('Error cargando productos:', error);
      setErrorCarga(true);
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  const manejarRefresh = useCallback(() => {
    setRefrescando(true);
    void cargarProductos();
  }, [cargarProductos]);

  useEffect(() => {
    // El Photo Picker del sistema no requiere permisos de galería.
    void cargarProductos();
    void cargarConfiguracion();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideUpAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [cargarProductos, cargarConfiguracion, fadeAnim, slideUpAnim]);

  useEffect(() => {
    setRecargoSuperTexto(String(recargoSuper));
  }, [recargoSuper]);

  const guardarRecargo = async () => {
    const recargo = Number(recargoSuperTexto.replace(',', '.'));
    if (!Number.isFinite(recargo) || recargo < 0) {
      Alert.alert('Recargo inválido', 'Ingresá un importe válido mayor o igual a cero.');
      return;
    }

    const resultado = await actualizarRecargoSuper(recargo);
    if (!resultado.success) {
      Alert.alert('No se pudo guardar', resultado.error || 'Intentá de nuevo.');
      return;
    }
    Alert.alert('Configuración guardada', 'El recargo de Súper se actualizó para todas las hamburguesas.');
  };

  // ============================================================
  // 📷 IMAGEN - SIN PERMISOS (Photo Picker del sistema)
  // ============================================================
  const seleccionarImagen = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const uri = asset.uri;
        const imagenAnterior = imagen;

        setImagen(uri);
        setSubiendoImagen(true);

        try {
          const response = await fetch(uri);
          const blob = await response.blob();
          const fileExt = uri.split('?')[0].split('.').pop()?.toLowerCase() || 'jpg';
          const fileName = `${Date.now()}.${fileExt}`;

          const { error: uploadError } = await supabase.storage
            .from('productos_imagenes')
            .upload(fileName, blob, {
              contentType: asset.mimeType || (fileExt === 'png' ? 'image/png' : fileExt === 'webp' ? 'image/webp' : 'image/jpeg'),
              cacheControl: '3600',
              upsert: false,
            });

          if (uploadError) {
            console.error('Error subiendo imagen:', uploadError);
            setImagen(imagenAnterior);
            Alert.alert('Error', 'No se pudo subir la imagen: ' + uploadError.message);
            return;
          }

          const { data: urlData } = supabase.storage
            .from('productos_imagenes')
            .getPublicUrl(fileName);

          const publicUrl = urlData.publicUrl;
          setImagen(publicUrl);
          Alert.alert('✅ Éxito', 'Imagen subida correctamente');
        } catch (error: any) {
          console.error('Error:', error);
          setImagen(imagenAnterior);
          Alert.alert('Error', error.message || 'No se pudo subir la imagen');
        } finally {
          setSubiendoImagen(false);
        }
      }
    } catch (error: any) {
      console.error('Error seleccionando imagen:', error);
      Alert.alert('Error', error.message || 'No se pudo seleccionar la imagen');
    }
  };

  const abrirFormulario = useCallback((producto?: Producto) => {
    setNombre('');
    setDescripcion('');
    setPrecio('');
    setCategoria('burgers');
    setImagen('');

    if (producto) {
      setProductoEditando(producto);
      setTimeout(() => {
        setNombre(producto.nombre);
        setDescripcion(producto.descripcion || '');
        setPrecio(String(producto.precio));
        setCategoria(producto.categoria);
        setImagen(producto.imagen || '');
        setIncluyePapas(producto.incluye_papas === true);
        setModalKey(prev => prev + 1);
        setModalVisible(true);
        setTimeout(() => {
          Keyboard.dismiss();
        }, 100);
      }, 100);
    } else {
      setProductoEditando(null);
      setIncluyePapas(false);
      setModalKey(prev => prev + 1);
      setModalVisible(true);
    }
  }, []);

  const cerrarModal = () => {
    if (guardandoProducto || subiendoImagen) return;
    Keyboard.dismiss();
    setModalVisible(false);
    setTimeout(() => {
      setNombre('');
      setDescripcion('');
      setPrecio('');
      setCategoria('burgers');
      setImagen('');
      setIncluyePapas(false);
      setProductoEditando(null);
    }, 300);
  };

  const guardarProducto = async () => {
    if (guardandoProducto || subiendoImagen) return;
    if (!nombre.trim()) {
      Alert.alert('Error', 'El nombre es obligatorio');
      return;
    }
    if (!precio) {
      Alert.alert('Error', 'El precio es obligatorio');
      return;
    }
    if (!categoria) {
      Alert.alert('Error', 'La categoría es obligatoria');
      return;
    }

    const precioNum = parseFloat(precio);
    if (isNaN(precioNum) || precioNum < 0) {
      Alert.alert('Error', 'El precio debe ser un número válido');
      return;
    }

    const datos = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim() || '',
      precio: precioNum,
      categoria,
      imagen: imagen || null,
      incluye_papas: incluyePapas,
    };

    setGuardandoProducto(true);
    try {
      if (productoEditando) {
        const { error } = await supabase
          .from('productos')
          .update(datos)
          .eq('id', productoEditando.id);
        if (error) throw error;
        Alert.alert('✅ Éxito', 'Producto actualizado correctamente');
      } else {
        const { error } = await supabase
          .from('productos')
          .insert({ ...datos, disponible: true });
        if (error) throw error;
        Alert.alert('✅ Éxito', 'Producto creado correctamente');
      }

      setModalVisible(false);
      void cargarProductos();
    } catch (error: any) {
      Alert.alert('❌ Error', error.message || 'No se pudo guardar el producto');
    } finally {
      setGuardandoProducto(false);
    }
  };

  const eliminarProducto = useCallback((id: number, nombre: string) => {
    Alert.alert(
      '🗑️ Eliminar producto',
      `¿Estás seguro de eliminar "${nombre}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('productos')
                .delete()
                .eq('id', id);
              if (error) throw error;
              Alert.alert('✅ Éxito', 'Producto eliminado correctamente');
              void cargarProductos();
            } catch (error: any) {
              Alert.alert('❌ Error', error.message || 'No se pudo eliminar el producto');
            }
          }
        }
      ]
    );
  }, [cargarProductos]);

  const cambiarDisponibilidad = useCallback(async (producto: Producto) => {
    if (productoActualizandoId !== null) return;
    const nuevaDisponibilidad = producto.disponible === false;
    setProductoActualizandoId(producto.id);

    try {
      const { error } = await supabase
        .from('productos')
        .update({ disponible: nuevaDisponibilidad })
        .eq('id', producto.id);
      if (error) throw error;

      setProductos(actuales => actuales.map(item =>
        item.id === producto.id ? { ...item, disponible: nuevaDisponibilidad } : item
      ));
      Alert.alert(
        nuevaDisponibilidad ? 'Producto disponible' : 'Producto pausado',
        nuevaDisponibilidad
          ? `${producto.nombre} volvió a estar disponible en el menú.`
          : `${producto.nombre} ya no aparecerá en el menú de clientes.`
      );
    } catch (error: any) {
      console.error('Error actualizando disponibilidad:', error);
      Alert.alert('No se pudo actualizar', error.message || 'Intentá de nuevo en unos segundos.');
    } finally {
      setProductoActualizandoId(null);
    }
  }, [productoActualizandoId]);

  const conteosDisponibilidad = useMemo(() => ({
    disponibles: productos.filter(producto => producto.disponible !== false).length,
    pausados: productos.filter(producto => producto.disponible === false).length,
  }), [productos]);

  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase();
    return productos.filter(producto => {
      const disponible = producto.disponible !== false;
      const nombre = String(producto.nombre ?? '');
      const descripcion = String(producto.descripcion ?? '');
      const categoria = String(producto.categoria ?? '');
      const coincideDisponibilidad =
        filtroDisponibilidad === 'todos' ||
        (filtroDisponibilidad === 'disponibles' && disponible) ||
        (filtroDisponibilidad === 'pausados' && !disponible);
      const coincideBusqueda = !texto ||
        nombre.toLocaleLowerCase().includes(texto) ||
        descripcion.toLocaleLowerCase().includes(texto) ||
        categoria.toLocaleLowerCase().includes(texto);
      return coincideDisponibilidad && coincideBusqueda;
    });
  }, [productos, busqueda, filtroDisponibilidad]);

  const renderProducto = useCallback(({ item }: { item: Producto }) => {
    const itemFade = fadeAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.2, 1],
    });
    const itemSlide = slideUpAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [20, 0],
    });

    const imagenSize = responsive.imagenSize;
    const disponible = item.disponible !== false;
    const actualizando = productoActualizandoId === item.id;

    return (
      <Animated.View
        style={{
          opacity: itemFade,
          transform: [{ translateY: itemSlide }],
        }}
      >
        <View style={[
          estilos.tarjeta,
          {
            padding: responsive.tarjetaPadding,
            borderRadius: responsive.isTablet ? 18 : responsive.isSmallPhone ? 12 : 16,
            backgroundColor: DESIGN.colors.surface,
            borderColor: DESIGN.colors.border,
            shadowColor: DESIGN.colors.cardShadow,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 1,
            shadowRadius: 8,
            elevation: 3,
            opacity: disponible ? 1 : 0.78,
          }
        ]}>
          {item.imagen ? (
            <Image
              source={{ uri: item.imagen }}
              style={[estilos.imagen, { width: imagenSize, height: imagenSize, borderRadius: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12 }]}
              resizeMode="cover"
            />
          ) : (
            <View style={[estilos.imagenPlaceholder, {
              width: imagenSize,
              height: imagenSize,
              borderRadius: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12,
              backgroundColor: DESIGN.colors.surfaceHover,
            }]}>
              <Text style={[estilos.emoji, { fontSize: responsive.isTablet ? 36 : responsive.isSmallPhone ? 24 : 30 }]}>🍔</Text>
            </View>
          )}

          <View style={estilos.info}>
            <View style={estilos.productBadges}>
              <View style={[estilos.categoriaBadge, {
                backgroundColor: DESIGN.colors.accentSecondary + '15',
                paddingHorizontal: responsive.isTablet ? 10 : responsive.isSmallPhone ? 6 : 8,
                paddingVertical: responsive.isTablet ? 3 : responsive.isSmallPhone ? 1 : 2,
                borderRadius: responsive.isTablet ? 8 : responsive.isSmallPhone ? 4 : 6,
                borderWidth: 1,
                borderColor: DESIGN.colors.accentSecondary + '20',
              }]}>
                <Text style={[estilos.categoriaTexto, {
                  fontSize: responsive.isTablet ? 11 : responsive.isSmallPhone ? 8 : 9,
                  color: DESIGN.colors.accentSecondary,
                  fontWeight: '600',
                }]}>
                  {ETIQUETAS_CATEGORIA[item.categoria] || item.categoria}
                </Text>
              </View>
              <View style={[
                estilos.estadoBadge,
                {
                  backgroundColor: disponible ? DESIGN.colors.verde + '15' : DESIGN.colors.textTertiary + '15',
                  borderColor: disponible ? DESIGN.colors.verde + '35' : DESIGN.colors.textTertiary + '35',
                },
              ]}>
                <Ionicons
                  name={disponible ? 'checkmark-circle' : 'pause-circle'}
                  size={responsive.isSmallPhone ? 10 : 12}
                  color={disponible ? DESIGN.colors.verde : DESIGN.colors.textTertiary}
                />
                <Text style={[
                  estilos.estadoTexto,
                  {
                    color: disponible ? DESIGN.colors.verde : DESIGN.colors.textTertiary,
                    fontSize: responsive.isSmallPhone ? 8 : 9,
                  },
                ]}>
                  {disponible ? 'Disponible' : 'Pausado'}
                </Text>
              </View>
            </View>
            <Text style={[estilos.nombre, {
              fontSize: responsive.nombreSize,
              color: DESIGN.colors.text,
            }]} numberOfLines={1}>
              {item.nombre}
            </Text>
            <Text style={[estilos.descripcion, {
              fontSize: responsive.isTablet ? 13 : responsive.isSmallPhone ? 10 : 11,
              color: DESIGN.colors.textSecondary,
            }]} numberOfLines={2}>
              {item.descripcion || 'Sin descripción'}
            </Text>
            <Text style={[estilos.precio, {
              fontSize: responsive.precioSize,
              color: DESIGN.colors.accent,
              fontWeight: '700',
            }]}>
              {formatearPrecio(typeof item.precio === 'number' ? item.precio : parseFloat(item.precio) || 0)}
            </Text>
            {esHamburguesa(item) && (
              <Text style={{ color: DESIGN.colors.textSecondary, fontSize: responsive.isSmallPhone ? 10 : 11, marginTop: 2 }}>
                Súper: {formatearPrecio((Number(item.precio) || 0) + recargoSuper)}
              </Text>
            )}
          </View>

          <View style={estilos.acciones}>
            <TouchableOpacity
              style={[estilos.botonAccion, {
                width: responsive.isTablet ? 40 : responsive.isSmallPhone ? 30 : 36,
                height: responsive.isTablet ? 40 : responsive.isSmallPhone ? 30 : 36,
                borderRadius: responsive.isTablet ? 20 : responsive.isSmallPhone ? 15 : 18,
                backgroundColor: disponible ? DESIGN.colors.textTertiary + '15' : DESIGN.colors.verde + '15',
                borderColor: disponible ? DESIGN.colors.textTertiary + '30' : DESIGN.colors.verde + '30',
              }]}
              onPress={() => void cambiarDisponibilidad(item)}
              disabled={actualizando || productoActualizandoId !== null}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={disponible ? `Pausar ${item.nombre}` : `Activar ${item.nombre}`}
              activeOpacity={0.7}
            >
              {actualizando ? (
                <ActivityIndicator size="small" color={DESIGN.colors.accentSecondary} />
              ) : (
                <Ionicons
                  name={disponible ? 'pause-circle-outline' : 'play-circle-outline'}
                  size={responsive.isTablet ? 20 : responsive.isSmallPhone ? 14 : 18}
                  color={disponible ? DESIGN.colors.textTertiary : DESIGN.colors.verde}
                />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[estilos.botonAccion, {
                width: responsive.isTablet ? 40 : responsive.isSmallPhone ? 30 : 36,
                height: responsive.isTablet ? 40 : responsive.isSmallPhone ? 30 : 36,
                borderRadius: responsive.isTablet ? 20 : responsive.isSmallPhone ? 15 : 18,
                backgroundColor: DESIGN.colors.accentSecondary + '15',
                borderColor: DESIGN.colors.accentSecondary + '30',
                borderWidth: 1,
              }]}
              onPress={() => abrirFormulario(item)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Editar ${item.nombre}`}
              activeOpacity={0.7}
            >
              <Ionicons name="create" size={responsive.isTablet ? 20 : responsive.isSmallPhone ? 14 : 18} color={DESIGN.colors.accentSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[estilos.botonAccion, estilos.botonEliminar, {
                width: responsive.isTablet ? 40 : responsive.isSmallPhone ? 30 : 36,
                height: responsive.isTablet ? 40 : responsive.isSmallPhone ? 30 : 36,
                borderRadius: responsive.isTablet ? 20 : responsive.isSmallPhone ? 15 : 18,
                backgroundColor: DESIGN.colors.accent + '15',
                borderColor: DESIGN.colors.accent + '30',
                borderWidth: 1,
              }]}
              onPress={() => eliminarProducto(item.id, item.nombre)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Eliminar ${item.nombre}`}
              activeOpacity={0.7}
            >
              <Ionicons name="trash" size={responsive.isTablet ? 20 : responsive.isSmallPhone ? 14 : 18} color={DESIGN.colors.accent} />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    );
  }, [responsive, fadeAnim, slideUpAnim, abrirFormulario, eliminarProducto, cambiarDisponibilidad, productoActualizandoId, recargoSuper]);

  const paddingHorizontal = responsive.paddingHorizontal;

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.background} />

      <LinearGradient
        colors={[DESIGN.colors.gradientStart, DESIGN.colors.gradientEnd]}
        style={estilos.headerGradiente}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={[
          estilos.header,
          {
            paddingTop: insets.top + (responsive.isTablet ? 20 : 10),
            paddingHorizontal: paddingHorizontal,
            paddingBottom: responsive.isTablet ? 16 : 12,
          }
        ]}>
          <TouchableOpacity
            style={estilos.botonVolver}
            onPress={() => props.navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={responsive.isTablet ? 28 : 24} color={DESIGN.colors.surface} />
          </TouchableOpacity>

          <Text style={[estilos.titulo, {
            fontSize: responsive.tituloSize,
            color: DESIGN.colors.surface,
            fontWeight: '700',
            letterSpacing: 0.5,
          }]}>
            📋 Gestión de Menú
          </Text>

          <TouchableOpacity
            style={[estilos.botonAgregar, {
              paddingHorizontal: responsive.isTablet ? 18 : responsive.isSmallPhone ? 12 : 16,
              paddingVertical: responsive.isTablet ? 12 : responsive.isSmallPhone ? 8 : 10,
              backgroundColor: DESIGN.colors.surface,
              borderRadius: 30,
              shadowColor: DESIGN.colors.cardShadow,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 1,
              shadowRadius: 8,
              elevation: 4,
            }]}
            onPress={() => abrirFormulario()}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={responsive.isTablet ? 26 : responsive.isSmallPhone ? 18 : 22} color={DESIGN.colors.text} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={[estilos.contadorContainer, {
        paddingHorizontal: paddingHorizontal,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: DESIGN.colors.border,
        backgroundColor: DESIGN.colors.surface + '90',
      }]}>
        <Text style={[estilos.contador, {
          fontSize: responsive.isTablet ? 14 : responsive.isSmallPhone ? 11 : 12,
          color: DESIGN.colors.textSecondary,
          fontWeight: '500',
        }]}>
          {productosFiltrados.length === productos.length
            ? `${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}`
            : `${productosFiltrados.length} de ${productos.length} productos`}
        </Text>
      </View>

      <View style={{
        marginHorizontal: paddingHorizontal,
        marginTop: 12,
        marginBottom: 8,
        padding: responsive.isSmallPhone ? 12 : 16,
        borderRadius: 14,
        backgroundColor: DESIGN.colors.surface,
        borderWidth: 1,
        borderColor: DESIGN.colors.border,
      }}>
        <Text style={{ color: DESIGN.colors.text, fontSize: responsive.labelSize, fontWeight: '700' }}>
          Recargo común de Burger Súper
        </Text>
        <Text style={{ color: DESIGN.colors.textSecondary, fontSize: responsive.isSmallPhone ? 10 : 12, marginTop: 3 }}>
          Se suma al precio Regular de todas las hamburguesas.
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <TextInput
            value={recargoSuperTexto}
            onChangeText={setRecargoSuperTexto}
            keyboardType="decimal-pad"
            accessibilityLabel="Recargo de Burger Súper"
            style={{
              flex: 1,
              minHeight: 44,
              paddingHorizontal: 12,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: DESIGN.colors.border,
              backgroundColor: DESIGN.colors.surfaceHover,
              color: DESIGN.colors.text,
              fontSize: responsive.inputSize,
            }}
          />
          <TouchableOpacity
            onPress={() => void guardarRecargo()}
            disabled={!recargoCargado || cargandoRecargo}
            style={{
              minHeight: 44,
              paddingHorizontal: 14,
              borderRadius: 10,
              backgroundColor: DESIGN.colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: !recargoCargado || cargandoRecargo ? 0.55 : 1,
            }}
            accessibilityRole="button"
          >
            {cargandoRecargo ? (
              <ActivityIndicator size="small" color={DESIGN.colors.surface} />
            ) : (
              <Text style={{ color: DESIGN.colors.surface, fontWeight: '700', fontSize: responsive.inputSize }}>
                Guardar
              </Text>
            )}
          </TouchableOpacity>
        </View>
        <Text style={{ color: DESIGN.colors.textSecondary, fontSize: responsive.isSmallPhone ? 10 : 12, marginTop: 8 }}>
          Recargo actual: {formatearPrecio(recargoSuper)}
        </Text>
        {errorRecargo && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
            <Text style={{ flex: 1, color: DESIGN.colors.accent, fontSize: responsive.isSmallPhone ? 10 : 12 }}>
              No se pudo cargar la configuración. Aplicá la migración de Supabase y reintentá.
            </Text>
            <TouchableOpacity onPress={() => void cargarConfiguracion()} accessibilityRole="button">
              <Text style={{ color: DESIGN.colors.accent, fontWeight: '700' }}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={[estilos.herramientas, { paddingHorizontal }]}>
        <View style={[estilos.busqueda, {
          backgroundColor: DESIGN.colors.surface,
          borderColor: DESIGN.colors.border,
        }]}>
          <Ionicons name="search" size={18} color={DESIGN.colors.textTertiary} />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar por nombre o categoría"
            placeholderTextColor={DESIGN.colors.textTertiary}
            style={[estilos.busquedaInput, { color: DESIGN.colors.text, fontSize: responsive.inputSize }]}
            returnKeyType="search"
            accessibilityLabel="Buscar productos"
          />
          {busqueda.length > 0 && (
            <TouchableOpacity onPress={() => setBusqueda('')} accessibilityLabel="Limpiar búsqueda">
              <Ionicons name="close-circle" size={18} color={DESIGN.colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={estilos.filtrosDisponibilidad}
        >
          {([
            { id: 'todos', label: `Todos · ${productos.length}` },
            { id: 'disponibles', label: `Disponibles · ${conteosDisponibilidad.disponibles}` },
            { id: 'pausados', label: `Pausados · ${conteosDisponibilidad.pausados}` },
          ] as const).map(filtro => {
            const seleccionado = filtroDisponibilidad === filtro.id;
            return (
              <TouchableOpacity
                key={filtro.id}
                style={[
                  estilos.filtroDisponibilidad,
                  {
                    backgroundColor: seleccionado ? DESIGN.colors.accentSecondary : DESIGN.colors.surface,
                    borderColor: seleccionado ? DESIGN.colors.accentSecondary : DESIGN.colors.border,
                  },
                ]}
                onPress={() => setFiltroDisponibilidad(filtro.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: seleccionado }}
              >
                <Text style={[
                  estilos.filtroDisponibilidadTexto,
                  { color: seleccionado ? DESIGN.colors.text : DESIGN.colors.textSecondary },
                ]}>
                  {filtro.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {errorCarga && productos.length > 0 && (
        <View style={[estilos.errorBanner, {
          marginHorizontal: paddingHorizontal,
          backgroundColor: DESIGN.colors.accent + '12',
          borderColor: DESIGN.colors.accent + '35',
        }]}>
          <Text style={[estilos.errorBannerTexto, { color: DESIGN.colors.text }]}>
            No se pudo actualizar la lista.
          </Text>
          <TouchableOpacity onPress={() => void cargarProductos()} accessibilityRole="button">
            <Text style={[estilos.errorBannerAccion, { color: DESIGN.colors.accent }]}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={productosFiltrados}
        keyExtractor={item => item.id.toString()}
        renderItem={renderProducto}
        contentContainerStyle={[
          estilos.lista,
          {
            paddingHorizontal: paddingHorizontal,
            paddingBottom: insets.bottom + (responsive.isTablet ? 200 : 160),
            paddingTop: responsive.isTablet ? 8 : 4,
          }
        ]}
        initialNumToRender={responsive.isSmallPhone ? 5 : 8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews={false}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={manejarRefresh}
            tintColor={DESIGN.colors.accent}
            colors={[DESIGN.colors.accent]}
          />
        }
        ListEmptyComponent={
          <View style={estilos.vacioContenedor}>
            {cargando ? (
              <>
                <ActivityIndicator size="large" color={DESIGN.colors.accent} />
                <Text style={[estilos.vacio, { color: DESIGN.colors.text }]}>Cargando productos...</Text>
              </>
            ) : errorCarga ? (
              <>
                <Ionicons name="cloud-offline-outline" size={responsive.isTablet ? 64 : 52} color={DESIGN.colors.textTertiary} />
                <Text style={[estilos.vacio, { color: DESIGN.colors.text }]}>No pudimos cargar el menú</Text>
                <Text style={[estilos.vacioSubtexto, { color: DESIGN.colors.textSecondary }]}>
                  Revisá tu conexión e intentá nuevamente.
                </Text>
                <TouchableOpacity
                  style={[estilos.botonVacio, { backgroundColor: DESIGN.colors.accent }]}
                  onPress={() => void cargarProductos()}
                  accessibilityRole="button"
                >
                  <Text style={[estilos.botonVacioTexto, { color: DESIGN.colors.surface }]}>Reintentar</Text>
                </TouchableOpacity>
              </>
            ) : productos.length === 0 ? (
              <>
                <Ionicons name="restaurant-outline" size={responsive.isTablet ? 80 : 60} color={DESIGN.colors.textTertiary} />
                <Text style={[estilos.vacio, {
                  fontSize: responsive.isTablet ? 18 : responsive.isSmallPhone ? 14 : 16,
                  color: DESIGN.colors.text,
                  fontWeight: '600',
                }]}>
                  No hay productos
                </Text>
                <Text style={[estilos.vacioSubtexto, {
                  fontSize: responsive.isTablet ? 14 : responsive.isSmallPhone ? 11 : 12,
                  color: DESIGN.colors.textSecondary,
                }]}>
                  Agregá el primero con el botón +
                </Text>
              </>
            ) : (
              <>
                <Ionicons name="search-outline" size={responsive.isTablet ? 64 : 52} color={DESIGN.colors.textTertiary} />
                <Text style={[estilos.vacio, { color: DESIGN.colors.text }]}>No encontramos productos</Text>
                <Text style={[estilos.vacioSubtexto, { color: DESIGN.colors.textSecondary }]}>
                  Probá con otro nombre o cambiá el filtro.
                </Text>
                <TouchableOpacity
                  style={[estilos.botonVacio, { backgroundColor: DESIGN.colors.accentSecondary }]}
                  onPress={() => {
                    setBusqueda('');
                    setFiltroDisponibilidad('todos');
                  }}
                  accessibilityRole="button"
                >
                  <Text style={[estilos.botonVacioTexto, { color: DESIGN.colors.text }]}>Limpiar filtros</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        }
      />

      <Modal
        key={modalKey}
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={cerrarModal}
      >
        <TouchableOpacity
          style={estilos.modalBackdrop}
          activeOpacity={1}
          onPress={cerrarModal}
          disabled={guardandoProducto || subiendoImagen}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={estilos.modalKeyboard}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          <View style={[
            estilos.modal,
            {
              padding: responsive.isTablet ? 32 : responsive.isSmallPhone ? 16 : 24,
              borderRadius: responsive.isTablet ? 28 : 24,
              width: responsive.modalWidth,
              maxHeight: responsive.modalMaxHeight,
              borderColor: DESIGN.colors.border,
              backgroundColor: DESIGN.colors.surface,
            }
          ]}>
            <View style={estilos.modalHeader}>
              <LinearGradient
                colors={[DESIGN.colors.gradientStart, DESIGN.colors.gradientEnd]}
                style={estilos.modalHeaderGradiente}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Ionicons
                  name={productoEditando ? 'create' : 'add-circle'}
                  size={responsive.isTablet ? 32 : responsive.isSmallPhone ? 24 : 28}
                  color={DESIGN.colors.surface}
                />
                <Text style={[estilos.modalTitulo, {
                  fontSize: responsive.isTablet ? 26 : responsive.isSmallPhone ? 20 : 22,
                  color: DESIGN.colors.surface,
                  fontWeight: '700',
                }]}>
                  {productoEditando ? '✏️ Editar Producto' : '➕ Nuevo Producto'}
                </Text>
              </LinearGradient>
            </View>

            <ScrollView
              ref={scrollViewRef}
              style={estilos.modalScroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: responsive.isTablet ? 40 : 80,
                paddingTop: 4,
              }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              scrollEnabled={true}
              automaticallyAdjustKeyboardInsets={true}
            >
              <Text style={[estilos.label, { fontSize: responsive.labelSize, color: DESIGN.colors.text }]}>
                <Ionicons name="restaurant-outline" size={responsive.isTablet ? 18 : responsive.isSmallPhone ? 14 : 16} color={DESIGN.colors.accent} /> Nombre *
              </Text>
              <TextInput
                style={[estilos.input, {
                  fontSize: responsive.inputSize,
                  color: DESIGN.colors.text,
                  backgroundColor: DESIGN.colors.surfaceHover,
                  borderColor: DESIGN.colors.border,
                }]}
                value={nombre}
                onChangeText={setNombre}
                placeholder="Ej: Krusty Burger"
                placeholderTextColor={DESIGN.colors.textTertiary}
                selectionColor={DESIGN.colors.accent}
              />

              <Text style={[estilos.label, { fontSize: responsive.labelSize, marginTop: 14, color: DESIGN.colors.text }]}>
                <Ionicons name="document-text-outline" size={responsive.isTablet ? 18 : responsive.isSmallPhone ? 14 : 16} color={DESIGN.colors.accent} /> Descripción
              </Text>
              <TextInput
                style={[estilos.input, estilos.textArea, {
                  fontSize: responsive.inputSize,
                  color: DESIGN.colors.text,
                  backgroundColor: DESIGN.colors.surfaceHover,
                  borderColor: DESIGN.colors.border,
                  minHeight: 80,
                }]}
                value={descripcion}
                onChangeText={setDescripcion}
                placeholder="Descripción del producto"
                placeholderTextColor={DESIGN.colors.textTertiary}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                selectionColor={DESIGN.colors.accent}
              />

              <Text style={[estilos.label, { fontSize: responsive.labelSize, marginTop: 14, color: DESIGN.colors.text }]}>
                <Ionicons name="cash-outline" size={responsive.isTablet ? 18 : responsive.isSmallPhone ? 14 : 16} color={DESIGN.colors.accent} /> Precio *
              </Text>
              <TextInput
                style={[estilos.input, {
                  fontSize: responsive.inputSize,
                  color: DESIGN.colors.text,
                  backgroundColor: DESIGN.colors.surfaceHover,
                  borderColor: DESIGN.colors.border,
                }]}
                value={precio}
                onChangeText={setPrecio}
                placeholder="Ej: 9500"
                placeholderTextColor={DESIGN.colors.textTertiary}
                keyboardType="numeric"
                selectionColor={DESIGN.colors.accent}
              />

              <Text style={[estilos.label, { fontSize: responsive.labelSize, marginTop: 14, color: DESIGN.colors.text }]}>
                <Ionicons name="grid-outline" size={responsive.isTablet ? 18 : responsive.isSmallPhone ? 14 : 16} color={DESIGN.colors.accent} /> Categoría *
              </Text>
              <View style={[estilos.categoriasGrid, { gap: responsive.isTablet ? 10 : responsive.isSmallPhone ? 6 : 8 }]}>
                {CATEGORIAS_OPCIONES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      estilos.categoriaOpcion,
                      {
                        paddingHorizontal: responsive.isTablet ? 18 : responsive.isSmallPhone ? 10 : 14,
                        paddingVertical: responsive.isTablet ? 10 : responsive.isSmallPhone ? 6 : 8,
                        borderRadius: responsive.isTablet ? 22 : responsive.isSmallPhone ? 14 : 18,
                        backgroundColor: categoria === cat ? DESIGN.colors.accentSecondary : DESIGN.colors.surfaceHover,
                        borderColor: categoria === cat ? DESIGN.colors.accentSecondary : DESIGN.colors.border,
                        borderWidth: 1,
                        shadowColor: DESIGN.colors.cardShadow,
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: categoria === cat ? 1 : 0,
                        shadowRadius: 4,
                        elevation: categoria === cat ? 3 : 0,
                      }
                    ]}
                    onPress={() => setCategoria(cat)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      estilos.categoriaOpcionTexto,
                      {
                        fontSize: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12,
                        color: categoria === cat ? DESIGN.colors.text : DESIGN.colors.textSecondary,
                        fontWeight: categoria === cat ? '700' : '500',
                      }
                    ]}>
                      {ETIQUETAS_CATEGORIA[cat] || cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[estilos.label, { fontSize: responsive.labelSize, marginTop: 14, color: DESIGN.colors.text }]}>
                <Ionicons name="fast-food-outline" size={responsive.isTablet ? 18 : responsive.isSmallPhone ? 14 : 16} color={DESIGN.colors.accent} /> ¿Incluye papas?
              </Text>

              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingVertical: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12,
                  paddingHorizontal: responsive.isTablet ? 16 : responsive.isSmallPhone ? 12 : 14,
                  borderRadius: responsive.isTablet ? 12 : responsive.isSmallPhone ? 8 : 10,
                  backgroundColor: incluyePapas ? DESIGN.colors.verde + '15' : DESIGN.colors.surfaceHover,
                  borderWidth: 1.5,
                  borderColor: incluyePapas ? DESIGN.colors.verde + '40' : DESIGN.colors.border,
                }}
                onPress={() => setIncluyePapas(!incluyePapas)}
                activeOpacity={0.7}
              >
                <View style={{
                  width: responsive.isTablet ? 26 : responsive.isSmallPhone ? 20 : 24,
                  height: responsive.isTablet ? 26 : responsive.isSmallPhone ? 20 : 24,
                  borderRadius: responsive.isTablet ? 13 : responsive.isSmallPhone ? 10 : 12,
                  backgroundColor: incluyePapas ? DESIGN.colors.verde : 'transparent',
                  borderWidth: 2,
                  borderColor: incluyePapas ? DESIGN.colors.verde : DESIGN.colors.textTertiary,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                  {incluyePapas && (
                    <Ionicons name="checkmark" size={responsive.isTablet ? 18 : responsive.isSmallPhone ? 12 : 16} color={DESIGN.colors.surface} />
                  )}
                </View>
                <Text style={{
                  fontSize: responsive.isTablet ? 15 : responsive.isSmallPhone ? 12 : 13,
                  color: incluyePapas ? DESIGN.colors.verde : DESIGN.colors.textSecondary,
                  fontWeight: '600',
                  flex: 1,
                }}>
                  🍟 Este producto incluye papas fritas
                </Text>
              </TouchableOpacity>

              <Text style={[estilos.label, { fontSize: responsive.labelSize, marginTop: 14, color: DESIGN.colors.text }]}>
                <Ionicons name="image-outline" size={responsive.isTablet ? 18 : responsive.isSmallPhone ? 14 : 16} color={DESIGN.colors.accent} /> Imagen
              </Text>

              <TouchableOpacity
                style={[estilos.botonImagen, {
                  padding: responsive.isTablet ? 18 : responsive.isSmallPhone ? 12 : 16,
                  borderRadius: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12,
                  backgroundColor: DESIGN.colors.surfaceHover,
                  borderColor: DESIGN.colors.border,
                  borderWidth: 2,
                  borderStyle: 'dashed',
                }]}
                onPress={seleccionarImagen}
                activeOpacity={0.7}
                disabled={subiendoImagen}
              >
                {subiendoImagen ? (
                  <ActivityIndicator size="small" color={DESIGN.colors.accent} />
                ) : (
                  <Ionicons name="cloud-upload" size={responsive.isTablet ? 28 : responsive.isSmallPhone ? 20 : 24} color={DESIGN.colors.accent} />
                )}
                <Text style={[estilos.botonImagenTexto, {
                  fontSize: responsive.isTablet ? 15 : responsive.isSmallPhone ? 12 : 13,
                  color: subiendoImagen ? DESIGN.colors.textTertiary : DESIGN.colors.accent,
                  fontWeight: '600',
                }]}>
                  {subiendoImagen ? '⏳ Subiendo...' : imagen ? '✅ Imagen seleccionada' : '📷 Seleccionar imagen'}
                </Text>
              </TouchableOpacity>

              {imagen ? (
                <View style={estilos.previaImagen}>
                  <Image
                    source={{ uri: imagen }}
                    style={[estilos.previaFoto, {
                      height: responsive.isTablet ? 200 : responsive.isSmallPhone ? 140 : 180,
                      borderRadius: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12,
                    }]}
                    resizeMode="contain"
                  />
                  <TouchableOpacity
                    style={[estilos.botonQuitarImagen, {
                      width: responsive.isTablet ? 34 : responsive.isSmallPhone ? 24 : 30,
                      height: responsive.isTablet ? 34 : responsive.isSmallPhone ? 24 : 30,
                      borderRadius: responsive.isTablet ? 17 : responsive.isSmallPhone ? 12 : 15,
                      backgroundColor: DESIGN.colors.accent + '90',
                    }]}
                    onPress={() => setImagen('')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={responsive.isTablet ? 20 : responsive.isSmallPhone ? 14 : 18} color={DESIGN.colors.surface} />
                  </TouchableOpacity>
                </View>
              ) : null}

              <TextInput
                style={[estilos.input, {
                  fontSize: responsive.inputSize,
                  marginTop: 10,
                  color: DESIGN.colors.text,
                  backgroundColor: DESIGN.colors.surfaceHover,
                  borderColor: DESIGN.colors.border,
                }]}
                value={imagen}
                onChangeText={setImagen}
                placeholder="🔗 O pega la URL manualmente"
                placeholderTextColor={DESIGN.colors.textTertiary}
                autoCapitalize="none"
                selectionColor={DESIGN.colors.accent}
              />
            </ScrollView>

            <View style={[estilos.modalBotones, { gap: responsive.isTablet ? 14 : responsive.isSmallPhone ? 8 : 12, marginTop: 16 }]}>
              <TouchableOpacity
                style={[estilos.modalBoton, estilos.modalCancelar, {
                  paddingVertical: responsive.isTablet ? 16 : responsive.isSmallPhone ? 10 : 14,
                  borderRadius: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12,
                  backgroundColor: DESIGN.colors.surfaceHover,
                  borderColor: DESIGN.colors.border,
                  borderWidth: 1,
                  opacity: guardandoProducto || subiendoImagen ? 0.6 : 1,
                }]}
                onPress={cerrarModal}
                disabled={guardandoProducto || subiendoImagen}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={responsive.isTablet ? 22 : responsive.isSmallPhone ? 16 : 20} color={DESIGN.colors.textSecondary} />
                <Text style={[estilos.modalCancelarTexto, {
                  fontSize: responsive.isTablet ? 16 : responsive.isSmallPhone ? 13 : 14,
                  color: DESIGN.colors.textSecondary,
                  fontWeight: '600',
                }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[estilos.modalBoton, estilos.modalGuardar, {
                  paddingVertical: responsive.isTablet ? 16 : responsive.isSmallPhone ? 10 : 14,
                  borderRadius: responsive.isTablet ? 14 : responsive.isSmallPhone ? 10 : 12,
                  overflow: 'hidden',
                  opacity: guardandoProducto || subiendoImagen ? 0.7 : 1,
                }]}
                onPress={guardarProducto}
                disabled={guardandoProducto || subiendoImagen}
                activeOpacity={0.7}
              >
                <LinearGradient
                  colors={[DESIGN.colors.gradientStart, DESIGN.colors.gradientEnd]}
                  style={estilos.modalGuardarGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {guardandoProducto || subiendoImagen ? (
                    <ActivityIndicator size="small" color={DESIGN.colors.surface} />
                  ) : (
                    <Ionicons name="save" size={responsive.isTablet ? 22 : responsive.isSmallPhone ? 16 : 20} color={DESIGN.colors.surface} />
                  )}
                  <Text style={[estilos.modalGuardarTexto, {
                    fontSize: responsive.isTablet ? 16 : responsive.isSmallPhone ? 13 : 14,
                    color: DESIGN.colors.surface,
                    fontWeight: '700',
                  }]}>
                    {subiendoImagen ? 'Subiendo imagen...' : guardandoProducto ? 'Guardando...' : productoEditando ? 'Actualizar' : 'Crear'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// ============================================================
// 🎨 ESTILOS
// ============================================================
const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: DESIGN.colors.fondo },
  background: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: DESIGN.colors.fondo },
  headerGradiente: {
    borderBottomWidth: 1,
    borderBottomColor: DESIGN.colors.border,
    shadowColor: DESIGN.colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 4,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  botonVolver: { padding: 4 },
  titulo: { fontWeight: '700', color: DESIGN.colors.surface, letterSpacing: 0.5, flex: 1, textAlign: 'center' },
  botonAgregar: { justifyContent: 'center', alignItems: 'center' },
  contadorContainer: { borderBottomWidth: 1 },
  contador: { fontWeight: '500' },
  herramientas: { paddingTop: 10, paddingBottom: 8, gap: 8 },
  busqueda: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 12,
  },
  busquedaInput: { flex: 1, paddingVertical: 8 },
  filtrosDisponibilidad: { flexDirection: 'row', gap: 8, paddingRight: 8 },
  filtroDisponibilidad: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderRadius: 20 },
  filtroDisponibilidadTexto: { fontSize: 12, fontWeight: '600' },
  errorBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderWidth: 1, borderRadius: 10, marginBottom: 8 },
  errorBannerTexto: { fontSize: 12, flex: 1 },
  errorBannerAccion: { fontSize: 12, fontWeight: '700', marginLeft: 8 },
  lista: { flexGrow: 1 },
  tarjeta: { flexDirection: 'row', marginBottom: 10, borderWidth: 1, alignItems: 'center' },
  imagen: { marginRight: 12 },
  imagenPlaceholder: { justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  emoji: {},
  info: { flex: 1, minWidth: 0 },
  productBadges: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginBottom: 4 },
  categoriaBadge: { alignSelf: 'flex-start' },
  categoriaTexto: { textTransform: 'capitalize' },
  estadoBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderRadius: 8 },
  estadoTexto: { fontWeight: '600' },
  nombre: { fontWeight: '600', marginBottom: 1 },
  descripcion: { lineHeight: 16, opacity: 0.7, marginBottom: 2 },
  precio: { fontWeight: '700' },
  acciones: { gap: 8, marginLeft: 8 },
  botonAccion: { justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  botonEliminar: { borderWidth: 1 },
  vacioContenedor: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  vacio: { fontWeight: '600', marginTop: 16, textAlign: 'center' },
  vacioSubtexto: { textAlign: 'center', marginTop: 4, opacity: 0.6 },
  botonVacio: { marginTop: 16, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
  botonVacioTexto: { fontSize: 13, fontWeight: '700' },
  modalFondo: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', padding: 16 },
  modalBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalKeyboard: { width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  modal: {
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: DESIGN.colors.cardShadowHeavy,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 1,
    shadowRadius: 40,
    elevation: 20,
    width: '100%',
  },
  modalHeader: { marginBottom: 16 },
  modalHeaderGradiente: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  modalTitulo: { fontWeight: '700', color: DESIGN.colors.surface },
  modalScroll: { maxHeight: '70%', paddingHorizontal: 4 },
  label: { fontWeight: '600', marginBottom: 6, marginTop: 14 },
  input: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  categoriasGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  categoriaOpcion: { borderWidth: 1 },
  categoriaOpcionTexto: { fontWeight: '600' },
  botonImagen: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center' },
  botonImagenTexto: { fontWeight: '600' },
  previaImagen: { marginTop: 10, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  previaFoto: { width: '100%' },
  botonQuitarImagen: { position: 'absolute', top: 8, right: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: DESIGN.colors.surface },
  modalBotones: { flexDirection: 'row', marginTop: 8 },
  modalBoton: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, overflow: 'hidden' },
  modalCancelar: { borderWidth: 1 },
  modalCancelarTexto: { fontWeight: '600' },
  modalGuardar: { overflow: 'hidden' },
  modalGuardarGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 20,
    width: '100%',
    height: '100%',
  },
  modalGuardarTexto: { fontWeight: '700' },
});
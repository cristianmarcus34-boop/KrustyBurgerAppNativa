// screens/auth/PantallaRegistro.tsx - V4.1 (header fijo oscuro + form con useColores)
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Image,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { tiendaAutenticacion } from '../../stores/tiendaAutenticacion';
import { useResponsive } from '../../lib/colores';
import { useColores } from '../../lib/theme';
import { FUENTES } from '../../lib/fuentes';
import { useToast, Toast } from '../../components/Toast';
import { supabase } from '../../lib/supabase';
import { referidosService } from '../../services/referidosService';

// 🔧 TIPOS DE INSTANCIA PARA REFS (RN 0.88 + React 19)
type TextInputInstance = React.ElementRef<typeof TextInput>;
type ScrollViewInstance = React.ElementRef<typeof ScrollView>;

const logoImage = require('../../assets/logo-krusty.png');

// 🎨 COLORES FIJOS PARA ZONA CLARA (header + banner)
// El fondo cálido es claro siempre → el texto debe ser oscuro fijo.
const TEXTO_HEADER = '#1A1A1A';
const TEXTO_HEADER_SECUNDARIO = '#5F6368';
const TEXTO_PUNTOS = '#705300';
const BANNER_PUNTOS_BG = '#FFF8DB';
const BANNER_PUNTOS_BORDER = '#F0D675';
const BANNER_PUNTOS_ICONO_BG = '#FCEAA5';

type CampoRegistro = 'nombre' | 'correo' | 'telefono' | 'contrasena' | 'codigoReferido' | 'terminos';
type ErroresRegistro = Partial<Record<CampoRegistro, string>>;

// ============================================================
// 🛡️ HELPERS
// ============================================================
const stringSeguro = (valor: unknown): string => {
  if (valor === null || valor === undefined) return '';
  if (typeof valor === 'string') return valor;
  if (valor instanceof Error) return valor.message || '';
  if (typeof valor === 'object') {
    try {
      const obj = valor as Record<string, unknown>;
      if (typeof obj.message === 'string') return obj.message;
      if (typeof obj.error === 'string') return obj.error;
      if (typeof obj.detalle === 'string') return obj.detalle;
      if (typeof obj.detail === 'string') return obj.detail;
      return JSON.stringify(valor);
    } catch {
      return 'Error desconocido';
    }
  }
  return String(valor);
};

const MENSAJES_ERROR: Array<{ match: string; mensaje: string }> = [
  { match: 'already registered', mensaje: '📧 Este correo ya está registrado. Probá iniciar sesión o usá otro correo.' },
  { match: 'already exists', mensaje: '📧 Este correo ya está registrado. Probá iniciar sesión o usá otro correo.' },
  { match: 'already in use', mensaje: '📧 Este correo ya está registrado. Probá iniciar sesión o usá otro correo.' },
  { match: 'duplicate key', mensaje: '📧 Este correo ya está registrado. Probá iniciar sesión o usá otro correo.' },
  { match: 'user already', mensaje: '📧 Este correo ya está registrado. Probá iniciar sesión o usá otro correo.' },
  { match: 'email not confirmed', mensaje: '✉️ Tenés que confirmar tu correo antes de continuar. Revisá tu bandeja de entrada.' },
  { match: 'password should be at least 6', mensaje: '🔒 La contraseña debe tener al menos 6 caracteres.' },
  { match: 'password is too short', mensaje: '🔒 La contraseña es muy corta. Usá al menos 6 caracteres.' },
  { match: 'invalid email', mensaje: '📧 El correo no es válido. Revisá que esté bien escrito.' },
  { match: 'unable to validate email', mensaje: '📧 El correo no es válido. Revisá que esté bien escrito.' },
  { match: 'signup is disabled', mensaje: '⚠️ El registro está deshabilitado temporalmente. Probá más tarde.' },
  { match: 'signups not allowed', mensaje: '⚠️ El registro está deshabilitado temporalmente. Probá más tarde.' },
  { match: 'database error saving new user', mensaje: '⚠️ Hubo un problema al crear tu cuenta. Intentá de nuevo en unos minutos.' },
  { match: 'database error', mensaje: '⚠️ Hubo un problema al crear tu cuenta. Intentá de nuevo en unos minutos.' },
  { match: 'rate limit', mensaje: '⏳ Demasiados intentos. Esperá unos minutos antes de volver a intentar.' },
  { match: 'too many requests', mensaje: '⏳ Demasiados intentos. Esperá unos minutos antes de volver a intentar.' },
  { match: 'network', mensaje: '📶 Parece que no tenés conexión. Verificá tu internet e intentá de nuevo.' },
  { match: 'fetch', mensaje: '📶 Parece que no tenés conexión. Verificá tu internet e intentá de nuevo.' },
  { match: 'timeout', mensaje: '⏱️ La conexión tardó demasiado. Intentá de nuevo.' },
];

const obtenerMensajeError = (error: unknown): string => {
  const mensaje = stringSeguro(error).toLowerCase().trim();
  if (!mensaje) return '❌ No pudimos crear tu cuenta. Intentá de nuevo en unos segundos.';
  for (const item of MENSAJES_ERROR) {
    if (mensaje.includes(item.match)) return item.mensaje;
  }
  return '❌ No pudimos crear tu cuenta. Intentá de nuevo en unos segundos.';
};

const esErrorEmailDuplicado = (error: unknown): boolean => {
  const mensaje = stringSeguro(error).toLowerCase();
  return (
    mensaje.includes('already') ||
    mensaje.includes('duplicate') ||
    mensaje.includes('exists') ||
    mensaje.includes('unique constraint')
  );
};

const esEmailValido = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

const validarCodigoReferido = (valor: string): string | undefined => {
  const codigo = valor.trim().toUpperCase();
  if (!codigo) return undefined;
  return /^KB[A-F0-9]{16}$/.test(codigo)
    ? undefined
    : 'El código de referido no tiene un formato válido.';
};

const validarCampoRegistro = (
  campo: Exclude<CampoRegistro, 'terminos'>,
  valor: string,
) => {
  switch (campo) {
    case 'nombre':
      return valor.trim() ? undefined : 'Ingresá tu nombre completo.';
    case 'correo':
      if (!valor.trim()) return 'Ingresá tu correo electrónico.';
      return esEmailValido(valor) ? undefined : 'Revisá el formato del correo electrónico.';
    case 'telefono':
      if (!valor.trim()) return 'Ingresá tu teléfono con código de área.';
      return valor.replace(/\D/g, '').length >= 8
        ? undefined
        : 'Ingresá un teléfono válido con código de área.';
    case 'contrasena':
      if (!valor) return 'Creá una contraseña.';
      return valor.length >= 6 ? undefined : 'Usá al menos 6 caracteres.';
    case 'codigoReferido':
      return validarCodigoReferido(valor);
  }
};

// ============================================================
// 🧮 SISTEMA DE TAMAÑOS RESPONSIVE
// ============================================================
interface TamanosRegistro {
  paddingHorizontal: number;
  maxContentWidth: number;
  cardPadding: number;
  logoSize: number;
  logoMarginBottom: number;
  taglineSize: number;
  ubicacionSize: number;
  tituloSize: number;
  subtituloSize: number;
  inputHeight: number;
  inputPaddingH: number;
  inputRadius: number;
  inputSize: number;
  iconSize: number;
  eyeButtonSize: number;
  labelSize: number;
  errorSize: number;
  hintSize: number;
  bannerTextSize: number;
  bannerDescSize: number;
  legalSize: number;
  enlaceSize: number;
  buttonTextSize: number;
  buttonPaddingV: number;
  buttonRadius: number;
  fieldSpacing: number;
  labelMarginBottom: number;
  bannerPadding: number;
  bannerIconSize: number;
  bannerIconContainerSize: number;
  checkboxSize: number;
}

const calcularTamanosRegistro = (
  width: number,
  height: number,
  isTablet: boolean,
  isDesktop: boolean,
  isSmallPhone: boolean,
): TamanosRegistro => {
  const isCompactHeight = height < 820;

  const paddingHorizontal = isDesktop ? 40 : isTablet ? 32 : isSmallPhone ? 16 : 20;
  const maxContentWidth = isDesktop
    ? Math.min(width - paddingHorizontal * 2, 520)
    : isTablet
      ? Math.min(width - paddingHorizontal * 2, 520)
      : 500;
  const cardPadding = isDesktop
    ? 28
    : isTablet
      ? 24
      : isCompactHeight
        ? 14
        : isSmallPhone
          ? 16
          : 20;

  const anchoUtil = Math.min(width - paddingHorizontal * 2, maxContentWidth);
  // Sello más chico (igual que Login) para que el header no empuje tanto
  const logoBase = anchoUtil * 0.32;
  const logoSize = isDesktop ? 110 : isTablet ? 100 : isSmallPhone ? Math.min(logoBase, 72) : Math.min(logoBase, 90);
  const logoMarginBottom = isCompactHeight ? 6 : 10;

  const taglineSize = isDesktop ? 14 : isTablet ? 13 : isSmallPhone ? 11 : 12;
  const ubicacionSize = isDesktop ? 12 : isTablet ? 11.5 : isSmallPhone ? 10 : 10.5;

  const tituloSize = isDesktop ? 30 : isTablet ? 28 : isSmallPhone ? 22 : 26;
  const subtituloSize = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 12 : 13.5;
  const inputHeight = isDesktop ? 58 : isTablet ? 56 : isCompactHeight || isSmallPhone ? 50 : 54;
  const inputPaddingH = isDesktop ? 16 : isTablet ? 15 : isSmallPhone ? 12 : 14;
  const inputRadius = isDesktop ? 16 : isSmallPhone ? 12 : 14;
  const inputSize = isDesktop ? 16 : isTablet ? 15 : isSmallPhone ? 13.5 : 14.5;
  const iconSize = isDesktop ? 22 : isTablet ? 22 : isSmallPhone ? 18 : 20;
  const eyeButtonSize = isSmallPhone ? 40 : 44;
  const labelSize = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 12.5 : 13.5;
  const errorSize = isDesktop ? 14 : isTablet ? 13.5 : isSmallPhone ? 12 : 13;
  const hintSize = isDesktop ? 13 : isTablet ? 13 : isSmallPhone ? 11.5 : 12.5;
  const bannerTextSize = isDesktop ? 15 : isTablet ? 14 : isSmallPhone ? 13 : 14;
  const bannerDescSize = isDesktop ? 13 : isTablet ? 13 : isSmallPhone ? 11.5 : 12.5;
  const legalSize = isDesktop ? 14 : isTablet ? 13.5 : isSmallPhone ? 12 : 13;
  const enlaceSize = isDesktop ? 15 : isTablet ? 14.5 : isSmallPhone ? 13 : 14;
  const buttonTextSize = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 15 : 16;
  const buttonPaddingV = isDesktop ? 18 : isTablet ? 17 : isSmallPhone ? 14 : 16;
  const buttonRadius = isSmallPhone ? 12 : 14;
  const fieldSpacing = isCompactHeight ? 8 : isSmallPhone ? 12 : 14;
  const labelMarginBottom = isCompactHeight ? 4 : 6;
  const bannerPadding = isCompactHeight || isSmallPhone ? 8 : 12;
  const bannerIconSize = isCompactHeight ? 18 : 22;
  const bannerIconContainerSize = isCompactHeight ? 34 : 42;
  const checkboxSize = isDesktop ? 24 : isSmallPhone ? 20 : 22;

  return {
    paddingHorizontal, maxContentWidth, cardPadding, logoSize, logoMarginBottom,
    taglineSize, ubicacionSize, tituloSize, subtituloSize, inputHeight, inputPaddingH,
    inputRadius, inputSize, iconSize, eyeButtonSize, labelSize, errorSize, hintSize,
    bannerTextSize, bannerDescSize, legalSize, enlaceSize, buttonTextSize,
    buttonPaddingV, buttonRadius, fieldSpacing, labelMarginBottom, bannerPadding,
    bannerIconSize, bannerIconContainerSize, checkboxSize,
  };
};

// ============================================================
// 🧩 COMPONENTE
// ============================================================
export default function PantallaRegistro(props: any) {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [codigoReferido, setCodigoReferido] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [terminosAceptados, setTerminosAceptados] = useState(false);
  const [erroresCampos, setErroresCampos] = useState<ErroresRegistro>({});
  const [correoPendienteConfirmacion, setCorreoPendienteConfirmacion] = useState<string | null>(null);
  const [reenviandoConfirmacion, setReenviandoConfirmacion] = useState(false);
  const [esperaReenvio, setEsperaReenvio] = useState(0);

  const { registrarCliente } = tiendaAutenticacion();
  const insets = useSafeAreaInsets();
  const responsive = useResponsive();
  const toast = useToast();

  // 🎨 Colores del tema activo (SOLO para el formulario y botones)
  const C = useColores();

  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const tamanos = useMemo(
    () =>
      calcularTamanosRegistro(
        screenWidth,
        screenHeight,
        responsive.isTablet,
        responsive.isDesktop,
        responsive.isSmallPhone,
      ),
    [screenWidth, screenHeight, responsive.isTablet, responsive.isDesktop, responsive.isSmallPhone],
  );

  const isCompactHeight = screenHeight < 820;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const enviandoRef = useRef(false);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const nombreInputRef = useRef<TextInputInstance>(null);
  const correoInputRef = useRef<TextInputInstance>(null);
  const telefonoInputRef = useRef<TextInputInstance>(null);
  const contrasenaInputRef = useRef<TextInputInstance>(null);
  const codigoReferidoInputRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(slideUpAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (esperaReenvio <= 0) return;
    const temporizador = setTimeout(() => {
      setEsperaReenvio((actual) => Math.max(0, actual - 1));
    }, 1000);
    return () => clearTimeout(temporizador);
  }, [esperaReenvio]);

  const verificarEmailExistente = useCallback(async (email: string): Promise<boolean | null> => {
    try {
      const { data, error } = await supabase
        .from('perfiles')
        .select('id')
        .eq('email', email.toLowerCase().trim())
        .maybeSingle();

      if (error) {
        console.warn('⚠️ No se pudo verificar email:', error.message);
        return null;
      }
      return !!data;
    } catch (error) {
      console.warn('⚠️ Excepción verificando email:', error);
      return null;
    }
  }, []);

  const manejarRegistro = useCallback(async () => {
    if (enviandoRef.current || cargando) return;
    enviandoRef.current = true;

    try {
      const nombreTrim = nombre.trim();
      const correoTrim = correo.trim().toLowerCase();
      const telefonoTrim = telefono.trim();
      const codigoReferidoNormalizado = codigoReferido.trim().toUpperCase();
      const errores: ErroresRegistro = {};

      if (!nombreTrim) errores.nombre = 'Ingresá tu nombre completo.';
      if (!correoTrim) {
        errores.correo = 'Ingresá tu correo electrónico.';
      } else if (!esEmailValido(correoTrim)) {
        errores.correo = 'Revisá el formato del correo electrónico.';
      }
      if (!telefonoTrim) {
        errores.telefono = 'Ingresá tu teléfono con código de área.';
      } else if (telefonoTrim.replace(/\D/g, '').length < 8) {
        errores.telefono = 'Ingresá un teléfono válido con código de área.';
      }
      if (!contrasena) {
        errores.contrasena = 'Creá una contraseña.';
      } else if (contrasena.length < 6) {
        errores.contrasena = 'Usá al menos 6 caracteres.';
      }
      if (!terminosAceptados) {
        errores.terminos = 'Necesitamos tu aceptación para crear la cuenta.';
      }
      errores.codigoReferido = validarCampoRegistro('codigoReferido', codigoReferido);

      setErroresCampos(errores);
      const camposEnOrden: Array<Exclude<CampoRegistro, 'terminos'>> = [
        'nombre', 'correo', 'telefono', 'contrasena',
      ];
      const primerCampoConError = camposEnOrden.find((campo) => errores[campo]);
      if (primerCampoConError) {
        const refs: Record<Exclude<CampoRegistro, 'terminos'>, React.RefObject<TextInputInstance | null>> = {
          nombre: nombreInputRef,
          correo: correoInputRef,
          telefono: telefonoInputRef,
          contrasena: contrasenaInputRef,
          codigoReferido: codigoReferidoInputRef,
        };
        refs[primerCampoConError].current?.focus();
        return;
      }
      if (errores.terminos) return;

      setCargando(true);

      const emailExiste = await verificarEmailExistente(correoTrim);

      if (emailExiste === true) {
        setErroresCampos((prev) => ({
          ...prev,
          correo: 'Este correo ya está registrado. Probá iniciar sesión.',
        }));
        toast.error('📧 Este correo ya está registrado. Probá iniciar sesión o usá otro correo.');
        return;
      }

      let resultado: Awaited<ReturnType<typeof registrarCliente>>;
      try {
        resultado = await registrarCliente({
          correo: correoTrim,
          contrasena,
          nombre: nombreTrim,
          telefono: telefonoTrim,
        });
      } catch (excepcion) {
        console.error('❌ [Registro] Excepción:', excepcion);
        const mensaje = obtenerMensajeError(excepcion);

        if (esErrorEmailDuplicado(excepcion)) {
          setErroresCampos((prev) => ({
            ...prev,
            correo: 'Este correo ya está registrado. Probá iniciar sesión.',
          }));
        }
        toast.error(mensaje);
        return;
      }

      if (!resultado.success) {
        const mensajeAmigable = obtenerMensajeError(resultado.error);
        if (esErrorEmailDuplicado(resultado.error)) {
          setErroresCampos((prev) => ({
            ...prev,
            correo: 'Este correo ya está registrado. Probá iniciar sesión.',
          }));
        }
        toast.error(mensajeAmigable);
        return;
      }

      let errorVinculoReferido: string | null = null;

      if (codigoReferidoNormalizado && !errores.codigoReferido) {
        try {
          const { data: usuarioAutenticado, error: errorAutenticacion } =
            await supabase.auth.getUser();

          if (errorAutenticacion || !usuarioAutenticado.user) {
            errorVinculoReferido =
              'La cuenta se creó, pero no se pudo vincular el código ahora. Podés hacerlo desde Perfil antes de crear un pedido.';
          } else {
            const resultadoVinculo = await referidosService.vincularCodigo(
              usuarioAutenticado.user.id,
              codigoReferidoNormalizado,
            );

            if (!resultadoVinculo.success) {
              errorVinculoReferido = resultadoVinculo.error
                || 'La cuenta se creó, pero no se pudo vincular el código.';
            }
          }
        } catch (error) {
          console.error('❌ [Registro] No se pudo vincular el referido:', error);
          errorVinculoReferido =
            'La cuenta se creó, pero no se pudo vincular el código ahora. Podés hacerlo desde Perfil antes de crear un pedido.';
        }
      }

      if (resultado.requiereConfirmacionCorreo) {
        Keyboard.dismiss();
        setCorreoPendienteConfirmacion(correoTrim);
        setEsperaReenvio(60);
        if (errorVinculoReferido) {
          toast.error(errorVinculoReferido);
        }
        requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: true }));
        return;
      }

      // ✅ Registro exitoso con sesión activa → redirigir a Bienvenida
      toast.exito('¡Cuenta creada con éxito! 🎉');
      if (errorVinculoReferido) {
        toast.error(errorVinculoReferido);
      }
      setTimeout(() => {
        try {
          props.navigation.reset({
            index: 0,
            routes: [{ name: 'Bienvenida' }],
          });
        } catch {
          // Silencioso
        }
      }, 1500);
    } catch (error) {
      console.error('❌ [Registro] Error inesperado:', error);
      toast.error('❌ Algo salió mal. Intentá de nuevo en unos segundos.');
    } finally {
      setCargando(false);
      enviandoRef.current = false;
    }
  }, [
    cargando, nombre, correo, telefono, contrasena, codigoReferido, terminosAceptados,
    toast, registrarCliente, verificarEmailExistente, props.navigation,
  ]);

  const reenviarCorreoConfirmacion = async () => {
    if (!correoPendienteConfirmacion || reenviandoConfirmacion || esperaReenvio > 0) return;
    setReenviandoConfirmacion(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: correoPendienteConfirmacion,
      });
      if (error) {
        toast.error(obtenerMensajeError(error));
        return;
      }
      setEsperaReenvio(60);
      toast.exito('Listo, enviamos otro correo de confirmación.');
    } catch (error) {
      toast.error('No pudimos reenviar el correo. Revisá tu conexión e intentá de nuevo.');
    } finally {
      setReenviandoConfirmacion(false);
    }
  };

  return (
    <>
      <LinearGradient
        colors={['#FFF9EF', '#FFF2E5']}
        style={estilos.contenedor}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View pointerEvents="none" style={estilos.fondoDecorativo}>
          <View style={[estilos.manchaFondo, estilos.manchaAmarilla]} />
          <View style={[estilos.manchaFondo, estilos.manchaCoral]} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
          style={estilos.keyboardView}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={[
              estilos.scroll,
              {
                paddingHorizontal: tamanos.paddingHorizontal,
                paddingTop: insets.top + (isCompactHeight ? 4 : 12),
                paddingBottom: insets.bottom + (isCompactHeight ? 8 : 20),
                flexGrow: 1,
                justifyContent: isCompactHeight ? 'flex-start' : 'center',
              },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollsChildToFocus={Platform.OS === 'android'}
            bounces={false}
          >
            <View style={[estilos.contenidoCentral, { maxWidth: tamanos.maxContentWidth }]}>
              {/* ============ HEADER FRANQUICIA (colores fijos oscuros) ============ */}
              <Animated.View
                style={[
                  estilos.headerFranquicia,
                  {
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }],
                    marginBottom: tamanos.logoMarginBottom,
                  },
                ]}
              >
                {/* Sello con logo + badge "Desde 2024" */}
                <View style={estilos.logoSelloWrap}>
                  <LinearGradient
                    colors={['#E53935', '#C62828']}
                    style={estilos.logoSelloBorde}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={estilos.logoSelloInterior}>
                      <Image
                        source={logoImage}
                        style={{ width: tamanos.logoSize, height: tamanos.logoSize, borderRadius: 999 }}
                        resizeMode="contain"
                      />
                    </View>
                  </LinearGradient>
                  <View style={estilos.badgeDesde}>
                    <Text style={estilos.badgeDesdeTexto}>Desde 2024</Text>
                  </View>
                </View>

                {/* Tagline */}
                <Text
                  style={[estilos.tagline, { fontSize: tamanos.taglineSize, color: TEXTO_HEADER }]}
                  allowFontScaling={false}
                >
                  Carne de verdad, sabor honesto
                </Text>

                {/* Ubicación */}
                <View style={estilos.ubicacionRow}>
                  <Ionicons name="location" size={tamanos.ubicacionSize} color={TEXTO_HEADER_SECUNDARIO} />
                  <Text
                    style={[estilos.ubicacionTexto, { fontSize: tamanos.ubicacionSize, color: TEXTO_HEADER_SECUNDARIO }]}
                    allowFontScaling={false}
                  >
                    San Francisco Solano, Quilmes
                  </Text>
                </View>

                {/* Título de la pantalla */}
                <Text
                  style={[estilos.titulo, { fontSize: tamanos.tituloSize, color: TEXTO_HEADER, marginTop: 14 }]}
                  accessibilityRole="header"
                  allowFontScaling={false}
                  numberOfLines={2}
                >
                  {correoPendienteConfirmacion ? 'Revisá tu correo' : 'Creá tu cuenta'}
                </Text>
                {!isCompactHeight && !correoPendienteConfirmacion && (
                  <Text
                    style={[estilos.subtitulo, { fontSize: tamanos.subtituloSize, color: TEXTO_HEADER_SECUNDARIO }]}
                    allowFontScaling={false}
                  >
                    Sumate a Krusty Burger y empezá a disfrutar.
                  </Text>
                )}
              </Animated.View>

              {correoPendienteConfirmacion ? (
                /* ============ CONFIRMACIÓN DE CORREO (card: useColores) ============ */
                <View
                  style={[
                    estilos.confirmacionCard,
                    { padding: tamanos.cardPadding, backgroundColor: C.surface, borderColor: C.border },
                  ]}
                >
                  <View style={[estilos.confirmacionIcono, { backgroundColor: C.accent + '10' }]}>
                    <Ionicons name="mail-open-outline" size={30} color={C.accent} />
                  </View>
                  <Text
                    style={[estilos.confirmacionTitulo, { fontSize: tamanos.tituloSize - 4, color: C.text }]}
                    allowFontScaling={false}
                  >
                    Un último paso
                  </Text>
                  <Text
                    style={[estilos.confirmacionTexto, { fontSize: tamanos.legalSize, color: C.textSecondary }]}
                    allowFontScaling={false}
                  >
                    Enviamos un enlace de confirmación a:
                  </Text>
                  <Text
                    style={[estilos.confirmacionCorreo, { fontSize: tamanos.legalSize + 2, color: C.accentSecondary }]}
                    selectable
                    allowFontScaling={false}
                    numberOfLines={2}
                  >
                    {correoPendienteConfirmacion}
                  </Text>
                  <Text
                    style={[estilos.confirmacionTexto, { fontSize: tamanos.legalSize, color: C.textSecondary }]}
                    allowFontScaling={false}
                  >
                    Abrí el correo para confirmar tu dirección. Si no lo encontrás, revisá Spam o Correo no deseado.
                  </Text>

                  <TouchableOpacity
                    style={[
                      estilos.confirmacionReenviar,
                      { backgroundColor: C.surfaceHover, borderColor: C.border },
                      (esperaReenvio > 0 || reenviandoConfirmacion) && estilos.confirmacionReenviarDeshabilitado,
                    ]}
                    onPress={reenviarCorreoConfirmacion}
                    disabled={esperaReenvio > 0 || reenviandoConfirmacion}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityState={{
                      disabled: esperaReenvio > 0 || reenviandoConfirmacion,
                      busy: reenviandoConfirmacion,
                    }}
                  >
                    {reenviandoConfirmacion ? (
                      <ActivityIndicator color={C.accent} size="small" />
                    ) : (
                      <>
                        <Ionicons name="refresh-outline" size={18} color={C.accent} />
                        <Text
                          style={[estilos.confirmacionReenviarTexto, { fontSize: tamanos.legalSize, color: C.accent }]}
                          allowFontScaling={false}
                        >
                          {esperaReenvio > 0 ? `Podés reenviar en ${esperaReenvio}s` : 'Reenviar correo'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={estilos.confirmacionVolver}
                    onPress={() => props.navigation.goBack()}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[estilos.confirmacionVolverTexto, { fontSize: tamanos.enlaceSize, color: C.textSecondary }]}
                      allowFontScaling={false}
                    >
                      Volver al inicio de sesión
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  {/* ============ BANNER PUNTOS (colores fijos claros) ============ */}
                  <View
                    style={[
                      estilos.bannerPuntosContainer,
                      {
                        padding: tamanos.bannerPadding,
                        marginBottom: isCompactHeight ? 6 : 12,
                        backgroundColor: BANNER_PUNTOS_BG,
                        borderColor: BANNER_PUNTOS_BORDER,
                      },
                    ]}
                    accessibilityLabel="Beneficio de bienvenida: 500 puntos"
                  >
                    <View
                      style={[
                        estilos.bannerPuntosIcono,
                        {
                          width: tamanos.bannerIconContainerSize,
                          height: tamanos.bannerIconContainerSize,
                          borderRadius: tamanos.bannerIconContainerSize / 2,
                          backgroundColor: BANNER_PUNTOS_ICONO_BG,
                        },
                      ]}
                    >
                      <Ionicons name="gift-outline" size={tamanos.bannerIconSize} color={TEXTO_PUNTOS} />
                    </View>
                    <View style={estilos.bannerPuntosTextos}>
                      <Text
                        style={[estilos.bannerPuntosTitulo, { fontSize: tamanos.bannerTextSize, color: TEXTO_PUNTOS }]}
                        allowFontScaling={false}
                        numberOfLines={1}
                      >
                        500 puntos de bienvenida
                      </Text>
                      {!isCompactHeight && (
                        <Text
                          style={[estilos.bannerPuntosDesc, { fontSize: tamanos.bannerDescSize, color: TEXTO_HEADER_SECUNDARIO }]}
                          allowFontScaling={false}
                          numberOfLines={1}
                        >
                          Canjealos por descuentos y envíos gratis
                        </Text>
                      )}
                    </View>
                  </View>

                  {/* ============ FORMULARIO (card: useColores) ============ */}
                  <Animated.View
                    style={[
                      estilos.formulario,
                      {
                        opacity: fadeAnim,
                        transform: [{ translateY: slideUpAnim }],
                        padding: tamanos.cardPadding,
                        maxWidth: tamanos.maxContentWidth,
                        backgroundColor: C.surface,
                        borderColor: C.border,
                      },
                    ]}
                  >
                    {/* Nombre */}
                    <Text
                      style={[estilos.label, { fontSize: tamanos.labelSize, marginBottom: tamanos.labelMarginBottom, color: C.text }]}
                      allowFontScaling={false}
                    >
                      Nombre completo
                    </Text>
                    <View
                      style={[
                        estilos.inputContainer,
                        {
                          height: tamanos.inputHeight,
                          paddingHorizontal: tamanos.inputPaddingH,
                          borderRadius: tamanos.inputRadius,
                          backgroundColor: C.surfaceHover,
                          borderColor: C.border,
                        },
                        erroresCampos.nombre && { borderColor: C.danger, backgroundColor: C.danger + '10' },
                      ]}
                    >
                      <Ionicons name="person-outline" size={tamanos.iconSize} color={C.textSecondary} style={estilos.inputIcon} />
                      <TextInput
                        ref={nombreInputRef}
                        style={[estilos.input, { fontSize: tamanos.inputSize, color: C.text }]}
                        value={nombre}
                        onChangeText={(valor) => {
                          setNombre(valor);
                          setErroresCampos((prev) => ({ ...prev, nombre: undefined }));
                        }}
                        placeholder="Tu nombre completo"
                        placeholderTextColor={C.textTertiary}
                        autoCapitalize="words"
                        autoCorrect={false}
                        autoComplete="name"
                        importantForAutofill="yes"
                        accessibilityLabel="Nombre completo"
                        selectionColor={C.accent}
                        editable={!cargando}
                        returnKeyType="next"
                        allowFontScaling={false}
                        onBlur={() =>
                          setErroresCampos((prev) => ({
                            ...prev,
                            nombre: validarCampoRegistro('nombre', nombre),
                          }))
                        }
                        onSubmitEditing={() => correoInputRef.current?.focus()}
                      />
                    </View>
                    {erroresCampos.nombre && (
                      <Text
                        style={[estilos.errorCampo, { fontSize: tamanos.errorSize, color: C.danger }]}
                        accessibilityLiveRegion="polite"
                        allowFontScaling={false}
                      >
                        {erroresCampos.nombre}
                      </Text>
                    )}

                    {/* Correo */}
                    <Text
                      style={[estilos.label, { fontSize: tamanos.labelSize, marginTop: tamanos.fieldSpacing, marginBottom: tamanos.labelMarginBottom, color: C.text }]}
                      allowFontScaling={false}
                    >
                      Correo electrónico
                    </Text>
                    <View
                      style={[
                        estilos.inputContainer,
                        {
                          height: tamanos.inputHeight,
                          paddingHorizontal: tamanos.inputPaddingH,
                          borderRadius: tamanos.inputRadius,
                          backgroundColor: C.surfaceHover,
                          borderColor: C.border,
                        },
                        erroresCampos.correo && { borderColor: C.danger, backgroundColor: C.danger + '10' },
                      ]}
                    >
                      <Ionicons
                        name="mail-outline"
                        size={tamanos.iconSize}
                        color={erroresCampos.correo ? C.danger : C.textSecondary}
                        style={estilos.inputIcon}
                      />
                      <TextInput
                        ref={correoInputRef}
                        style={[estilos.input, { fontSize: tamanos.inputSize, color: C.text }]}
                        value={correo}
                        onChangeText={(valor) => {
                          setCorreo(valor);
                          setErroresCampos((prev) => ({ ...prev, correo: undefined }));
                        }}
                        placeholder="tu@email.com"
                        placeholderTextColor={C.textTertiary}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="email"
                        importantForAutofill="yes"
                        accessibilityLabel="Correo electrónico"
                        selectionColor={C.accent}
                        editable={!cargando}
                        returnKeyType="next"
                        allowFontScaling={false}
                        onBlur={() =>
                          setErroresCampos((prev) => ({
                            ...prev,
                            correo: validarCampoRegistro('correo', correo),
                          }))
                        }
                        onSubmitEditing={() => telefonoInputRef.current?.focus()}
                      />
                      {erroresCampos.correo && (
                        <Ionicons name="alert-circle" size={tamanos.iconSize} color={C.danger} />
                      )}
                    </View>
                    {erroresCampos.correo && (
                      <View style={estilos.errorCorreoContainer}>
                        <Ionicons name="alert-circle-outline" size={tamanos.errorSize + 2} color={C.danger} />
                        <Text
                          style={[estilos.errorCorreoTexto, { fontSize: tamanos.errorSize, color: C.danger }]}
                          accessibilityLiveRegion="polite"
                          allowFontScaling={false}
                        >
                          {erroresCampos.correo}
                        </Text>
                      </View>
                    )}

                    {/* Teléfono */}
                    <Text
                      style={[estilos.label, { fontSize: tamanos.labelSize, marginTop: tamanos.fieldSpacing, marginBottom: tamanos.labelMarginBottom, color: C.text }]}
                      allowFontScaling={false}
                    >
                      Teléfono con código de área (obligatorio)
                    </Text>
                    <View
                      style={[
                        estilos.inputContainer,
                        {
                          height: tamanos.inputHeight,
                          paddingHorizontal: tamanos.inputPaddingH,
                          borderRadius: tamanos.inputRadius,
                          backgroundColor: C.surfaceHover,
                          borderColor: C.border,
                        },
                        erroresCampos.telefono && { borderColor: C.danger, backgroundColor: C.danger + '10' },
                      ]}
                    >
                      <Ionicons name="call-outline" size={tamanos.iconSize} color={C.textSecondary} style={estilos.inputIcon} />
                      <TextInput
                        ref={telefonoInputRef}
                        style={[estilos.input, { fontSize: tamanos.inputSize, color: C.text }]}
                        value={telefono}
                        onChangeText={(valor) => {
                          setTelefono(valor);
                          setErroresCampos((prev) => ({ ...prev, telefono: undefined }));
                        }}
                        placeholder="Ej. 11 1234 5678"
                        placeholderTextColor={C.textTertiary}
                        keyboardType="phone-pad"
                        autoComplete="tel"
                        importantForAutofill="yes"
                        accessibilityLabel="Teléfono obligatorio, incluí el código de área"
                        accessibilityHint="Ingresá código de área y número, por ejemplo 11 1234 5678."
                        selectionColor={C.accent}
                        editable={!cargando}
                        returnKeyType="next"
                        allowFontScaling={false}
                        onBlur={() =>
                          setErroresCampos((prev) => ({
                            ...prev,
                            telefono: validarCampoRegistro('telefono', telefono),
                          }))
                        }
                        onSubmitEditing={() => contrasenaInputRef.current?.focus()}
                      />
                    </View>
                    {erroresCampos.telefono && (
                      <Text
                        style={[estilos.errorCampo, { fontSize: tamanos.errorSize, color: C.danger }]}
                        accessibilityLiveRegion="polite"
                        allowFontScaling={false}
                      >
                        {erroresCampos.telefono}
                      </Text>
                    )}

                    {/* Contraseña */}
                    <Text
                      style={[estilos.label, { fontSize: tamanos.labelSize, marginTop: tamanos.fieldSpacing, marginBottom: tamanos.labelMarginBottom, color: C.text }]}
                      allowFontScaling={false}
                    >
                      Contraseña
                    </Text>
                    <View
                      style={[
                        estilos.inputContainer,
                        {
                          height: tamanos.inputHeight,
                          paddingHorizontal: tamanos.inputPaddingH,
                          borderRadius: tamanos.inputRadius,
                          backgroundColor: C.surfaceHover,
                          borderColor: C.border,
                        },
                        erroresCampos.contrasena && { borderColor: C.danger, backgroundColor: C.danger + '10' },
                      ]}
                    >
                      <Ionicons name="lock-closed-outline" size={tamanos.iconSize} color={C.textSecondary} style={estilos.inputIcon} />
                      <TextInput
                        ref={contrasenaInputRef}
                        style={[estilos.input, { fontSize: tamanos.inputSize, color: C.text }]}
                        value={contrasena}
                        onChangeText={(valor) => {
                          setContrasena(valor);
                          setErroresCampos((prev) => ({ ...prev, contrasena: undefined }));
                        }}
                        placeholder="Mín. 6 caracteres"
                        placeholderTextColor={C.textTertiary}
                        secureTextEntry={!mostrarContrasena}
                        autoComplete="new-password"
                        importantForAutofill="yes"
                        accessibilityLabel="Contraseña"
                        selectionColor={C.accent}
                        editable={!cargando}
                        returnKeyType="next"
                        allowFontScaling={false}
                        onBlur={() =>
                          setErroresCampos((prev) => ({
                            ...prev,
                            contrasena: validarCampoRegistro('contrasena', contrasena),
                          }))
                        }
                        onSubmitEditing={() => codigoReferidoInputRef.current?.focus()}
                      />
                      <TouchableOpacity
                        onPress={() => setMostrarContrasena(!mostrarContrasena)}
                        style={[estilos.eyeButton, { width: tamanos.eyeButtonSize, height: tamanos.eyeButtonSize }]}
                        accessibilityRole="button"
                        accessibilityLabel={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        hitSlop={8}
                      >
                        <Ionicons
                          name={mostrarContrasena ? 'eye-outline' : 'eye-off-outline'}
                          size={tamanos.iconSize}
                          color={C.textSecondary}
                        />
                      </TouchableOpacity>
                    </View>
                    <View style={estilos.passwordHintContainer} accessibilityLiveRegion="polite">
                      <Ionicons
                        name={contrasena.length >= 6 ? 'checkmark-circle' : 'information-circle-outline'}
                        size={tamanos.hintSize + 3}
                        color={contrasena.length >= 6 ? C.success : C.textSecondary}
                      />
                      <Text
                        style={[
                          estilos.passwordHint,
                          { fontSize: tamanos.hintSize, color: C.textSecondary },
                          contrasena.length >= 6 && { color: C.success, fontWeight: '600' },
                        ]}
                        allowFontScaling={false}
                      >
                        {contrasena.length >= 6
                          ? 'Requisito cumplido'
                          : contrasena.length > 0
                            ? `Te faltan ${6 - contrasena.length} caracteres`
                            : 'Mínimo 6 caracteres'}
                      </Text>
                    </View>
                    {erroresCampos.contrasena && (
                      <Text
                        style={[estilos.errorCampo, { fontSize: tamanos.errorSize, color: C.danger }]}
                        accessibilityLiveRegion="polite"
                        allowFontScaling={false}
                      >
                        {erroresCampos.contrasena}
                      </Text>
                    )}

                    {/* Código de referido (opcional) */}
                    <Text
                      style={[
                        estilos.label,
                        {
                          fontSize: tamanos.labelSize,
                          marginTop: tamanos.fieldSpacing,
                          marginBottom: tamanos.labelMarginBottom,
                          color: C.text,
                        },
                      ]}
                      allowFontScaling={false}
                    >
                      Código de referido (opcional)
                    </Text>
                    <View
                      style={[
                        estilos.inputContainer,
                        {
                          height: tamanos.inputHeight,
                          paddingHorizontal: tamanos.inputPaddingH,
                          borderRadius: tamanos.inputRadius,
                          backgroundColor: C.surfaceHover,
                          borderColor: C.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name="ticket-outline"
                        size={tamanos.iconSize}
                        color={C.textSecondary}
                        style={estilos.inputIcon}
                      />
                      <TextInput
                        ref={codigoReferidoInputRef}
                        style={[estilos.input, { fontSize: tamanos.inputSize, color: C.text }]}
                        value={codigoReferido}
                        onChangeText={(valor) => {
                          setCodigoReferido(valor);
                          setErroresCampos((prev) => ({ ...prev, codigoReferido: undefined }));
                        }}
                        placeholder="Código de referido (opcional)"
                        placeholderTextColor={C.textTertiary}
                        autoCapitalize="characters"
                        autoCorrect={false}
                        maxLength={18}
                        accessibilityLabel="Código de referido opcional"
                        selectionColor={C.accent}
                        editable={!cargando}
                        returnKeyType="done"
                        allowFontScaling={false}
                        onBlur={() =>
                          setErroresCampos((prev) => ({
                            ...prev,
                            codigoReferido: validarCampoRegistro('codigoReferido', codigoReferido),
                          }))
                        }
                        onSubmitEditing={manejarRegistro}
                      />
                    </View>
                    {erroresCampos.codigoReferido && (
                      <Text
                        style={[estilos.errorCampo, { fontSize: tamanos.errorSize, color: C.danger }]}
                        accessibilityLiveRegion="polite"
                        allowFontScaling={false}
                      >
                        {erroresCampos.codigoReferido}
                      </Text>
                    )}

                    {/* Términos y privacidad */}
                    <View
                      style={[
                        estilos.legalContainer,
                        isCompactHeight && { marginTop: 8, padding: 8 },
                        { borderRadius: tamanos.inputRadius, backgroundColor: C.surfaceHover, borderColor: C.border },
                      ]}
                    >
                      <View style={estilos.terminosCheckboxContainer}>
                        <TouchableOpacity
                          style={estilos.checkboxAction}
                          onPress={() => {
                            setTerminosAceptados(!terminosAceptados);
                            setErroresCampos((prev) => ({ ...prev, terminos: undefined }));
                          }}
                          activeOpacity={0.7}
                          disabled={cargando}
                          accessibilityRole="checkbox"
                          accessibilityLabel="Acepto los Términos y Condiciones"
                          accessibilityState={{ checked: terminosAceptados, disabled: cargando }}
                        >
                          <View
                            style={[
                              estilos.checkbox,
                              {
                                width: tamanos.checkboxSize,
                                height: tamanos.checkboxSize,
                                borderColor: terminosAceptados ? C.accent : C.textSecondary,
                                backgroundColor: terminosAceptados ? C.accent : 'transparent',
                              },
                            ]}
                          >
                            {terminosAceptados && (
                              <Ionicons name="checkmark" size={tamanos.checkboxSize * 0.65} color={C.blanco} />
                            )}
                          </View>
                        </TouchableOpacity>
                        <View style={estilos.terminosTextos}>
                          <Text
                            style={[estilos.terminosCheckboxTexto, { fontSize: tamanos.legalSize, color: C.textSecondary }]}
                            allowFontScaling={false}
                          >
                            Acepto los términos y condiciones.
                          </Text>
                          <TouchableOpacity
                            style={estilos.legalLinkItem}
                            onPress={() => props.navigation.navigate('Terminos')}
                            activeOpacity={0.7}
                            accessibilityRole="link"
                          >
                            <Text
                              style={[estilos.terminosLink, { fontSize: tamanos.legalSize, color: C.accent }]}
                              allowFontScaling={false}
                            >
                              Leer Términos y Condiciones
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      {erroresCampos.terminos && (
                        <Text
                          style={[estilos.errorCampo, { fontSize: tamanos.errorSize, color: C.danger }]}
                          accessibilityLiveRegion="polite"
                          allowFontScaling={false}
                        >
                          {erroresCampos.terminos}
                        </Text>
                      )}

                      <View style={[estilos.legalDivisor, { backgroundColor: C.border }, isCompactHeight && { marginVertical: 4 }]} />

                      <View style={estilos.legalLinksContainer}>
                        <TouchableOpacity
                          style={estilos.legalLinkItem}
                          onPress={() => props.navigation.navigate('Privacidad')}
                          activeOpacity={0.7}
                          accessibilityRole="link"
                        >
                          <Ionicons name="shield-checkmark-outline" size={tamanos.hintSize + 3} color={C.accent} />
                          <Text
                            style={[estilos.legalLinkTexto, { fontSize: tamanos.legalSize, color: C.accent }]}
                            allowFontScaling={false}
                          >
                            Leer Política de Privacidad
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Botón principal */}
                    <TouchableOpacity
                      style={[
                        estilos.boton,
                        { marginTop: isCompactHeight ? 10 : tamanos.fieldSpacing + 4, borderRadius: tamanos.buttonRadius },
                        cargando && { opacity: 0.7 },
                      ]}
                      onPress={manejarRegistro}
                      disabled={cargando}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={cargando ? 'Creando cuenta' : 'Crear cuenta'}
                      accessibilityState={{ disabled: cargando, busy: cargando }}
                    >
                      <LinearGradient
                        colors={[C.accent, C.accentLight]}
                        style={[estilos.botonGradient, { paddingVertical: tamanos.buttonPaddingV }]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                      >
                        {cargando ? (
                          <ActivityIndicator color={C.blanco} size="small" />
                        ) : (
                          <>
                            <Ionicons name="person-add" size={tamanos.buttonTextSize + 4} color={C.blanco} />
                            <Text style={[estilos.textoBoton, { fontSize: tamanos.buttonTextSize }]} allowFontScaling={false}>
                              Crear cuenta
                            </Text>
                          </>
                        )}
                      </LinearGradient>
                    </TouchableOpacity>

                    {/* Enlace a login */}
                    <View style={[estilos.enlacesContainer, isCompactHeight && { marginTop: 4 }]}>
                      <TouchableOpacity
                        onPress={() => props.navigation.goBack()}
                        activeOpacity={0.6}
                        style={estilos.enlaceAccion}
                        accessibilityRole="button"
                        accessibilityLabel="Volver e iniciar sesión"
                      >
                        <Text style={[estilos.enlace, { fontSize: tamanos.enlaceSize, color: C.textSecondary }]} allowFontScaling={false}>
                          ¿Ya tenés cuenta?{' '}
                          <Text style={[estilos.enlaceDestacado, { color: C.accent }]}>Iniciá sesión</Text>
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={estilos.separadorContainer}>
                      <View style={[estilos.separador, { backgroundColor: C.border }]} />
                      <Text style={[estilos.separadorTexto, { fontSize: tamanos.hintSize, color: C.textSecondary }]} allowFontScaling={false}>
                        o
                      </Text>
                      <View style={[estilos.separador, { backgroundColor: C.border }]} />
                    </View>

                    {/* Ver el menú (reemplaza "Continuar como invitado") */}
                    <TouchableOpacity
                      style={[
                        estilos.botonMenu,
                        {
                          minHeight: tamanos.inputHeight,
                          borderRadius: tamanos.inputRadius,
                          borderColor: C.border,
                          backgroundColor: C.surfaceHover,
                        },
                      ]}
                      onPress={() => props.navigation.navigate('Principal', { screen: 'Menu' })}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel="Ver el menú sin registrarme"
                    >
                      <Ionicons name="restaurant-outline" size={20} color={C.textSecondary} />
                      <Text
                        style={[estilos.botonMenuTexto, { fontSize: tamanos.enlaceSize, color: C.textSecondary }]}
                        allowFontScaling={false}
                      >
                        Ver el menú
                      </Text>
                    </TouchableOpacity>
                  </Animated.View>
                </>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>

      <Toast visible={toast.visible} mensaje={toast.mensaje} tipo={toast.tipo} ocultar={toast.ocultar} />
    </>
  );
}

// ============================================================
// 🎨 ESTILOS
// ============================================================
const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#FFF6EA' },
  fondoDecorativo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  manchaFondo: { position: 'absolute', borderRadius: 999 },
  manchaAmarilla: {
    width: 250, height: 250, top: -125, right: -95,
    backgroundColor: '#F5C518', opacity: 0.13,
  },
  manchaCoral: {
    width: 210, height: 210, bottom: -115, left: -100,
    backgroundColor: '#E53935', opacity: 0.08,
  },
  keyboardView: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  contenidoCentral: { width: '100%', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },

  // HEADER FRANQUICIA (colores fijos en el JSX)
  headerFranquicia: { alignItems: 'center', width: '100%' },
  logoSelloWrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  logoSelloBorde: {
    padding: 3, borderRadius: 999,
    shadowColor: '#E53935', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 6,
  },
  logoSelloInterior: { backgroundColor: '#FFFFFF', borderRadius: 999, padding: 6 },
  badgeDesde: {
    position: 'absolute', bottom: -4, right: -6,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 2, borderColor: '#FFFFFF',
    backgroundColor: '#E53935',
    shadowColor: '#1A1A1A', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 3,
  },
  badgeDesdeTexto: { color: '#FFFFFF', fontSize: 8, fontWeight: '700', letterSpacing: 0.5, fontFamily: FUENTES.regular },
  tagline: { fontFamily: FUENTES.display, fontWeight: '400', marginTop: 12, fontStyle: 'italic', textAlign: 'center', letterSpacing: 0.3 },
  ubicacionRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  ubicacionTexto: { fontFamily: FUENTES.regular, letterSpacing: 0.2 },
  titulo: { fontFamily: FUENTES.regular, fontWeight: '700', textAlign: 'center', lineHeight: 34, includeFontPadding: false },
  subtitulo: { fontFamily: FUENTES.regular, textAlign: 'center', marginTop: 4, lineHeight: 20, includeFontPadding: false },

  // Banner puntos (colores fijos en el JSX)
  bannerPuntosContainer: { width: '100%', flexDirection: 'row', alignItems: 'center', alignSelf: 'center', borderRadius: 16, gap: 12, borderWidth: 1 },
  bannerPuntosIcono: { alignItems: 'center', justifyContent: 'center' },
  bannerPuntosTextos: { flex: 1, minWidth: 0 },
  bannerPuntosTitulo: { fontFamily: FUENTES.regular, fontWeight: '700', includeFontPadding: false },
  bannerPuntosDesc: { fontFamily: FUENTES.regular, marginTop: 3, includeFontPadding: false },

  // Confirmación correo (card: useColores en el JSX)
  confirmacionCard: { width: '100%', borderRadius: 22, alignItems: 'center', borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  confirmacionIcono: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  confirmacionTitulo: { fontFamily: FUENTES.regular, fontWeight: '700', textAlign: 'center', marginBottom: 8, includeFontPadding: false },
  confirmacionTexto: { fontFamily: FUENTES.regular, lineHeight: 20, textAlign: 'center', includeFontPadding: false },
  confirmacionCorreo: { maxWidth: '100%', fontFamily: FUENTES.regular, fontWeight: '700', textAlign: 'center', marginVertical: 10, includeFontPadding: false },
  confirmacionReenviar: { minHeight: 48, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  confirmacionReenviarDeshabilitado: { opacity: 0.65 },
  confirmacionReenviarTexto: { fontFamily: FUENTES.regular, fontWeight: '700', textAlign: 'center', includeFontPadding: false },
  confirmacionVolver: { minHeight: 44, justifyContent: 'center', marginTop: 8, paddingHorizontal: 8 },
  confirmacionVolverTexto: { fontFamily: FUENTES.regular, fontWeight: '600', textDecorationLine: 'underline', includeFontPadding: false },

  // Formulario (card: useColores en el JSX)
  formulario: { width: '100%', alignSelf: 'center', borderRadius: 24, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  label: { fontFamily: FUENTES.regular, fontWeight: '600', includeFontPadding: false, lineHeight: 20 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  inputIcon: { marginRight: 10, flexShrink: 0 },
  input: { fontFamily: FUENTES.regular, paddingVertical: 0, flex: 1, minWidth: 0, includeFontPadding: false, textAlignVertical: 'center' },
  eyeButton: { alignItems: 'center', justifyContent: 'center' },
  passwordHintContainer: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, marginLeft: 4 },
  passwordHint: { fontFamily: FUENTES.regular, includeFontPadding: false },
  errorCampo: { fontFamily: FUENTES.regular, marginTop: 5, marginLeft: 4, includeFontPadding: false, lineHeight: 18 },
  errorCorreoContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, paddingHorizontal: 4 },
  errorCorreoTexto: { fontFamily: FUENTES.regular, flex: 1, includeFontPadding: false, lineHeight: 18 },

  // Legal (card: useColores en el JSX)
  legalContainer: { marginTop: 16, width: '100%', padding: 12, borderWidth: 1 },
  terminosCheckboxContainer: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, width: '100%' },
  checkboxAction: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center', flexShrink: 0, transform: [{ translateY: -10 }] },
  terminosTextos: { flex: 1, minWidth: 0, flexShrink: 1, gap: 2 },
  checkbox: { borderRadius: 6, borderWidth: 2, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  terminosCheckboxTexto: { fontFamily: FUENTES.regular, fontWeight: '500', lineHeight: 20, includeFontPadding: false },
  terminosLink: { fontFamily: FUENTES.regular, fontWeight: '600', textDecorationLine: 'underline', includeFontPadding: false },
  legalDivisor: { height: 1, marginVertical: 12, width: '100%' },
  legalLinksContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', gap: 8 },
  legalLinkItem: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  legalLinkTexto: { fontFamily: FUENTES.regular, fontWeight: '600', includeFontPadding: false },

  // Botón
  boton: { overflow: 'hidden', shadowColor: '#E53935', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  botonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24 },
  textoBoton: { fontFamily: FUENTES.display, fontWeight: '400', color: '#FFFFFF', letterSpacing: 1.5, includeFontPadding: false, lineHeight: 24 },

  // Enlaces
  enlacesContainer: { marginTop: 12, alignItems: 'center' },
  enlaceAccion: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  enlace: { fontFamily: FUENTES.regular, fontWeight: '500', includeFontPadding: false },
  enlaceDestacado: { fontFamily: FUENTES.regular, fontWeight: '700' },

  // Separador
  separadorContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 14 },
  separador: { flex: 1, height: 1 },
  separadorTexto: { fontFamily: FUENTES.regular, fontWeight: '600', paddingHorizontal: 16, includeFontPadding: false },

  // Ver el menú (reemplaza botonInvitado)
  botonMenu: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderWidth: 1 },
  botonMenuTexto: { fontFamily: FUENTES.regular, fontWeight: '500', letterSpacing: 0.2, includeFontPadding: false },
});
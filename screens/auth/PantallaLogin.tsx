// screens/auth/PantallaLogin.tsx - V4 FRANQUICIA + header completo visible
import React, { useState, useRef, useEffect, useMemo } from 'react';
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
  Switch,
  useWindowDimensions,
} from 'react-native';
import { AppAlert as Alert } from '../../components/Toast';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { tiendaAutenticacion } from '../../stores/tiendaAutenticacion';
import { notificacionService } from '../../services/notificacionService';
import { supabase } from '../../lib/supabase';
import { useResponsive, TOKENS } from '../../lib/colores';
import { useColores } from '../../lib/theme';
import { FUENTES } from '../../lib/fuentes';
import { RootStackParamList } from '../../lib/tipos';
import { useEstadoApertura } from '../../utils/horarioAtencion';

// 🚀 Estrategia de permisos amigables
import {
  yaVioModalPermisos,
  marcarModalPermisosVisto,
  solicitarPermisosCompletosApp,
} from '../../utils/permisosHelper';
import ModalPermisosEntrada from '../../components/ModalPermisosEntrada';

WebBrowser.maybeCompleteAuthSession();

type TextInputInstance = React.ElementRef<typeof TextInput>;

const logoImage = require('../../assets/logo-krusty.png');
const googleLogoImage = require('../../assets/google-g-logo.png');

type Navigation = {
  navigate: <T extends keyof RootStackParamList>(
    screen: T,
    params?: RootStackParamList[T],
  ) => void;
  goBack: () => void;
};

const STORAGE_KEYS = {
  REMEMBER_EMAIL: 'krusty_remember_email',
  REMEMBER_PASSWORD: 'krusty_remember_password',
  REMEMBER_ME: 'krusty_remember_me',
  LOGIN_ATTEMPTS: 'krusty_login_attempts',
  LOGIN_BLOCKED_UNTIL: 'krusty_login_blocked_until',
};

const MAX_INTENTOS = 5;
const TIEMPO_BLOQUEO_SEGUNDOS = 60;

interface TamanosLogin {
  paddingHorizontal: number;
  paddingTop: number;
  paddingBottom: number;
  maxFormWidth: number;
  formPadding: number;
  formRadius: number;
  logoSize: number;
  logoMarginBottom: number;
  taglineSize: number;
  ubicacionSize: number;
  estadoTextoSize: number;
  formTitleSize: number;
  formSubtitleSize: number;
  labelSize: number;
  inputTextSize: number;
  buttonTextSize: number;
  smallTextSize: number;
  legalTextSize: number;
  versionTextSize: number;
  inputHeight: number;
  inputPaddingH: number;
  inputRadius: number;
  iconSize: number;
  iconActionSize: number;
  buttonPaddingV: number;
  buttonRadius: number;
  sectionGap: number;
  errorIconSize: number;
}

const calcularTamanosLogin = (
  width: number,
  height: number,
  isTablet: boolean,
  isDesktop: boolean,
  isSmall: boolean,
): TamanosLogin => {
  const ancho = width;
  const paddingHorizontal = isDesktop ? 60 : isTablet ? 40 : isSmall ? 16 : 20;
  const maxFormWidth = isDesktop ? 480 : isTablet ? 460 : ancho;
  const formPadding = isDesktop ? 32 : isTablet ? 28 : isSmall ? 18 : 22;
  const formRadius = isDesktop ? 28 : 24;

  const anchoUtil = Math.min(ancho - paddingHorizontal * 2, maxFormWidth);
  const logoBase = anchoUtil * 0.32;
  const logoSize = isDesktop ? 104 : isTablet ? 96 : isSmall ? Math.min(logoBase, 68) : Math.min(logoBase, 84);
  const logoMarginBottom = isSmall ? 12 : 16;

  const taglineSize = isDesktop ? 15 : isTablet ? 14 : isSmall ? 12.5 : 13.5;
  const ubicacionSize = isDesktop ? 13 : isTablet ? 12 : isSmall ? 11 : 11.5;
  const estadoTextoSize = isDesktop ? 12.5 : isTablet ? 12 : isSmall ? 10.5 : 11;

  const formTitleSize = isDesktop ? 26 : isTablet ? 24 : isSmall ? 19 : 22;
  const formSubtitleSize = isDesktop ? 15 : isTablet ? 15 : isSmall ? 12.5 : 14;
  const labelSize = isDesktop ? 15 : isTablet ? 14 : isSmall ? 12.5 : 13.5;
  const inputTextSize = isDesktop ? 15 : isTablet ? 14 : isSmall ? 13 : 14;
  const buttonTextSize = isDesktop ? 20 : isTablet ? 19 : isSmall ? 16 : 18;
  const smallTextSize = isDesktop ? 13 : isTablet ? 13 : isSmall ? 11.5 : 12.5;
  const legalTextSize = isSmall ? 11 : 12;
  const versionTextSize = isSmall ? 10 : 11;

  const inputHeight = isDesktop ? 60 : isTablet ? 58 : isSmall ? 50 : 54;
  const inputPaddingH = isDesktop ? 16 : isTablet ? 15 : isSmall ? 12 : 14;
  const inputRadius = isDesktop ? 16 : isSmall ? 12 : 14;
  const iconSize = isDesktop ? 22 : isTablet ? 22 : isSmall ? 20 : 21;
  const iconActionSize = isDesktop ? 48 : isSmall ? 40 : 44;

  const buttonPaddingV = isDesktop ? 18 : isTablet ? 17 : isSmall ? 14 : 16;
  const buttonRadius = isSmall ? 12 : 14;
  const sectionGap = isSmall ? 10 : 14;
  const errorIconSize = isSmall ? 18 : 20;

  return {
    paddingHorizontal,
    paddingTop: isSmall ? 12 : 16,
    paddingBottom: isSmall ? 20 : 30,
    maxFormWidth,
    formPadding,
    formRadius,
    logoSize,
    logoMarginBottom,
    taglineSize,
    ubicacionSize,
    estadoTextoSize,
    formTitleSize,
    formSubtitleSize,
    labelSize,
    inputTextSize,
    buttonTextSize,
    smallTextSize,
    legalTextSize,
    versionTextSize,
    inputHeight,
    inputPaddingH,
    inputRadius,
    iconSize,
    iconActionSize,
    buttonPaddingV,
    buttonRadius,
    sectionGap,
    errorIconSize,
  };
};

export default function PantallaLogin(props: any) {
  const responsive = useResponsive();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const navigation = useNavigation<Navigation>();

  const C = useColores();
  const { motion, authBackground } = TOKENS;
  const estadoApertura = useEstadoApertura();

  const tamanos = useMemo(
    () =>
      calcularTamanosLogin(
        screenWidth,
        screenHeight,
        responsive.isTablet,
        responsive.isDesktop,
        responsive.isSmallPhone,
      ),
    [screenWidth, screenHeight, responsive.isTablet, responsive.isDesktop, responsive.isSmallPhone],
  );

  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [cargandoGoogle, setCargandoGoogle] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [recordarUsuario, setRecordarUsuario] = useState(false);
  const [cargandoRecordatorio, setCargandoRecordatorio] = useState(true);
  const [errores, setErrores] = useState<{ correo?: string; contrasena?: string }>({});
  const [intentosFallidos, setIntentosFallidos] = useState(0);
  const [bloqueado, setBloqueado] = useState(false);
  const [tiempoRestante, setTiempoRestante] = useState(0);
  const [mensajeErrorGeneral, setMensajeErrorGeneral] = useState<string | null>(null);

  const [mostrarModalPermisos, setMostrarModalPermisos] = useState(false);
  const [userIdLogueado, setUserIdLogueado] = useState<string | null>(null);

  const { iniciarSesion } = tiendaAutenticacion();

  const correoInputRef = useRef<TextInputInstance>(null);
  const contrasenaInputRef = useRef<TextInputInstance>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    cargarCredencialesGuardadas();
    cargarEstadoBloqueo();

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: motion.duration.slowest, useNativeDriver: true }),
      Animated.timing(slideUpAnim, { toValue: 0, duration: motion.duration.slower, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const cargarEstadoBloqueo = async () => {
    try {
      const [attemptsStr, blockedUntilStr] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.LOGIN_ATTEMPTS),
        AsyncStorage.getItem(STORAGE_KEYS.LOGIN_BLOCKED_UNTIL),
      ]);

      if (blockedUntilStr) {
        const blockedUntil = parseInt(blockedUntilStr, 10);
        const now = Date.now();

        if (blockedUntil > now) {
          const segundosRestantes = Math.ceil((blockedUntil - now) / 1000);
          setBloqueado(true);
          setTiempoRestante(segundosRestantes);
          setIntentosFallidos(MAX_INTENTOS);
          iniciarContadorBloqueo(segundosRestantes);
        } else {
          await AsyncStorage.removeItem(STORAGE_KEYS.LOGIN_ATTEMPTS);
          await AsyncStorage.removeItem(STORAGE_KEYS.LOGIN_BLOCKED_UNTIL);
          setIntentosFallidos(0);
          setBloqueado(false);
        }
      }

      if (attemptsStr) {
        const attempts = parseInt(attemptsStr, 10);
        if (!bloqueado && attempts < MAX_INTENTOS) {
          setIntentosFallidos(attempts);
        }
      }
    } catch (error) {
      console.error('Error cargando estado de bloqueo:', error);
    }
  };

  const guardarEstadoBloqueo = async (intentos: number, bloqueadoHasta?: number) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LOGIN_ATTEMPTS, String(intentos));
      if (bloqueadoHasta) {
        await AsyncStorage.setItem(STORAGE_KEYS.LOGIN_BLOCKED_UNTIL, String(bloqueadoHasta));
      } else {
        await AsyncStorage.removeItem(STORAGE_KEYS.LOGIN_BLOCKED_UNTIL);
      }
    } catch (error) {
      console.error('Error guardando estado de bloqueo:', error);
    }
  };

  const iniciarContadorBloqueo = (segundos: number) => {
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setTiempoRestante((prev) => {
        if (prev <= 1) {
          setBloqueado(false);
          setIntentosFallidos(0);
          AsyncStorage.removeItem(STORAGE_KEYS.LOGIN_ATTEMPTS);
          AsyncStorage.removeItem(STORAGE_KEYS.LOGIN_BLOCKED_UNTIL);
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const iniciarBloqueo = (segundos: number = TIEMPO_BLOQUEO_SEGUNDOS) => {
    const bloqueadoHasta = Date.now() + segundos * 1000;
    setBloqueado(true);
    setTiempoRestante(segundos);
    guardarEstadoBloqueo(MAX_INTENTOS, bloqueadoHasta);
    iniciarContadorBloqueo(segundos);
  };

  const cargarCredencialesGuardadas = async () => {
    try {
      const [rememberMe, email, password] = await Promise.all([
        SecureStore.getItemAsync(STORAGE_KEYS.REMEMBER_ME),
        SecureStore.getItemAsync(STORAGE_KEYS.REMEMBER_EMAIL),
        SecureStore.getItemAsync(STORAGE_KEYS.REMEMBER_PASSWORD),
      ]);

      if (rememberMe === 'true') {
        setRecordarUsuario(true);
        if (email) setCorreo(email);
        if (password) setContrasena(password);
      }
    } catch (error) {
      console.error('Error cargando credenciales:', error);
    } finally {
      setCargandoRecordatorio(false);
    }
  };

  const guardarCredenciales = async (email: string, password: string, remember: boolean) => {
    try {
      if (remember) {
        await Promise.all([
          SecureStore.setItemAsync(STORAGE_KEYS.REMEMBER_EMAIL, email),
          SecureStore.setItemAsync(STORAGE_KEYS.REMEMBER_PASSWORD, password),
          SecureStore.setItemAsync(STORAGE_KEYS.REMEMBER_ME, 'true'),
        ]);
      } else {
        await Promise.all([
          SecureStore.deleteItemAsync(STORAGE_KEYS.REMEMBER_EMAIL),
          SecureStore.deleteItemAsync(STORAGE_KEYS.REMEMBER_PASSWORD),
          SecureStore.deleteItemAsync(STORAGE_KEYS.REMEMBER_ME),
        ]);
      }
    } catch (error) {
      console.error('Error guardando credenciales:', error);
    }
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 80, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  const validarCampos = (): boolean => {
    const nuevosErrores: { correo?: string; contrasena?: string } = {};
    let isValid = true;

    if (!correo || correo.trim() === '') {
      nuevosErrores.correo = 'El correo electrónico es requerido';
      isValid = false;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(correo.trim())) {
        nuevosErrores.correo = 'Ingresa un correo electrónico válido';
        isValid = false;
      }
    }

    if (!contrasena || contrasena.trim() === '') {
      nuevosErrores.contrasena = 'La contraseña es requerida';
      isValid = false;
    } else if (contrasena.length < 6) {
      nuevosErrores.contrasena = 'La contraseña debe tener al menos 6 caracteres';
      isValid = false;
    }

    setErrores(nuevosErrores);
    setMensajeErrorGeneral(null);

    if (!isValid) {
      shake();
      if (nuevosErrores.correo) correoInputRef.current?.focus();
      else if (nuevosErrores.contrasena) contrasenaInputRef.current?.focus();
    }

    return isValid;
  };

  const verificarConexion = async (): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      await fetch('https://www.google.com', { method: 'HEAD', signal: controller.signal });
      clearTimeout(timeoutId);
      return true;
    } catch {
      return false;
    }
  };

  const obtenerMensajeErrorAmigable = (error: string): { titulo: string; mensaje: string } => {
    const errorLower = error.toLowerCase();

    if (errorLower.includes('invalid login credentials')) {
      return {
        titulo: '❌ Credenciales inválidas',
        mensaje:
          'El correo o la contraseña son incorrectos.\n\n📌 Verifica que:\n• El correo esté escrito correctamente\n• La contraseña sea la correcta\n• No tengas mayúsculas accidentales',
      };
    }
    if (errorLower.includes('user not found')) {
      return {
        titulo: '👤 Usuario no encontrado',
        mensaje: 'No encontramos una cuenta con este correo.\n\n📌 ¿Quieres crear una cuenta nueva?',
      };
    }
    if (errorLower.includes('email not confirmed')) {
      return {
        titulo: '📧 Correo no confirmado',
        mensaje:
          'Tu correo aún no ha sido confirmado.\n\n📌 Revisa tu bandeja de entrada y haz clic en el enlace de confirmación.',
      };
    }
    if (errorLower.includes('invalid email')) {
      return {
        titulo: '📧 Correo inválido',
        mensaje: 'El formato del correo electrónico no es válido.\n\n📌 Ejemplo: usuario@dominio.com',
      };
    }
    if (errorLower.includes('too many requests') || errorLower.includes('rate limit')) {
      return {
        titulo: '⏳ Demasiados intentos',
        mensaje: 'Has superado el límite de intentos.\n\n⏱️ Espera 1 minuto y vuelve a intentarlo.',
      };
    }
    if (errorLower.includes('network') || errorLower.includes('connection')) {
      return {
        titulo: '📡 Sin conexión',
        mensaje: 'No pudimos conectar con el servidor.\n\n📌 Verifica tu conexión a internet.',
      };
    }
    return {
      titulo: '⚠️ Error al iniciar sesión',
      mensaje: error || 'Ocurrió un error inesperado. Intenta nuevamente.',
    };
  };

  const manejarLogin = async () => {
    Keyboard.dismiss();

    if (bloqueado) {
      Alert.alert('⏳ Demasiados intentos', `Espera ${tiempoRestante} segundos.`);
      return;
    }

    if (!validarCampos()) return;

    const tieneConexion = await verificarConexion();
    if (!tieneConexion) {
      Alert.alert('📡 Sin conexión', 'Verifica tu red y vuelve a intentar.');
      return;
    }

    setCargando(true);
    setMensajeErrorGeneral(null);

    try {
      const resultado = await iniciarSesion(correo.trim(), contrasena);

      if (!resultado || !resultado.success) {
        const nuevosIntentos = intentosFallidos + 1;
        setIntentosFallidos(nuevosIntentos);
        await guardarEstadoBloqueo(nuevosIntentos);

        if (nuevosIntentos >= MAX_INTENTOS) {
          iniciarBloqueo(TIEMPO_BLOQUEO_SEGUNDOS);
          setCargando(false);
          Alert.alert('🔒 Demasiados intentos', `Espera ${TIEMPO_BLOQUEO_SEGUNDOS} segundos.`);
          return;
        }

        const errorOriginal = resultado?.error || 'Error al iniciar sesión';
        const errorAmigable = obtenerMensajeErrorAmigable(errorOriginal);

        shake();
        setMensajeErrorGeneral(errorAmigable.mensaje);
        Alert.alert(errorAmigable.titulo, errorAmigable.mensaje);
        setCargando(false);
        return;
      }

      await guardarEstadoBloqueo(0);
      await guardarCredenciales(correo.trim(), contrasena, recordarUsuario);

      setIntentosFallidos(0);
      setMensajeErrorGeneral(null);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user?.id) {
        setUserIdLogueado(session.user.id);
        const yaVisto = await yaVioModalPermisos(session.user.id);
        if (!yaVisto) {
          setMostrarModalPermisos(true);
        } else {
          try {
            await notificacionService.registrarToken(session.user.id);
          } catch (error) {
            console.log('⚠️ Error registrando notificaciones:', error);
          }
          navigation.navigate('Principal');
        }
      } else {
        navigation.navigate('Principal');
      }
    } catch (error: any) {
      console.error('❌ Error en login:', error);
      shake();

      let mensajeError = 'Ocurrió un error inesperado.';
      let tituloError = '⚠️ Error';

      if (error?.message && typeof error.message === 'string') {
        const errorAmigable = obtenerMensajeErrorAmigable(error.message);
        tituloError = errorAmigable.titulo;
        mensajeError = errorAmigable.mensaje;
      }

      setMensajeErrorGeneral(mensajeError);
      Alert.alert(tituloError, mensajeError);
    } finally {
      setCargando(false);
    }
  };

  const handleAceptarModalPermisos = async () => {
    setMostrarModalPermisos(false);
    if (userIdLogueado) await marcarModalPermisosVisto(userIdLogueado);
    if (userIdLogueado) await solicitarPermisosCompletosApp(userIdLogueado);
    navigation.navigate('Principal');
  };

  const handleOmitirModalPermisos = async () => {
    setMostrarModalPermisos(false);
    if (userIdLogueado) await marcarModalPermisosVisto(userIdLogueado);
    navigation.navigate('Principal');
  };

  const manejarGoogleLogin = async () => {
    try {
      setCargandoGoogle(true);
      setMensajeErrorGeneral(null);

      const redirectTo = makeRedirectUri({
        scheme: 'krustyburger',
        path: 'auth/callback',
      });

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });

      if (error) throw error;
      if (!data?.url) throw new Error('No OAuth URL');

      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

      if (res.type !== 'success' || !res.url) return;

      const url = res.url;
      const queryParams = new URLSearchParams(url.split('?')[1] || '');
      const code = queryParams.get('code');

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) throw exchangeError;
      } else {
        const fragmentParams = new URLSearchParams(url.split('#')[1] || '');
        const access_token = fragmentParams.get('access_token');
        const refresh_token = fragmentParams.get('refresh_token');

        if (access_token && refresh_token) {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (sessionError) throw sessionError;
        } else {
          throw new Error('No se recibieron credenciales de Google');
        }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user?.id) {
        setUserIdLogueado(session.user.id);
        const yaVisto = await yaVioModalPermisos(session.user.id);
        if (!yaVisto) {
          setMostrarModalPermisos(true);
        } else {
          await notificacionService.registrarToken(session.user.id);
          navigation.navigate('Principal');
        }
      }
    } catch (error: any) {
      console.error('❌ Error en Google Login:', error);
      Alert.alert('⚠️ Error con Google', error?.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setCargandoGoogle(false);
    }
  };

  const manejarVerMenu = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user?.id) {
        await notificacionService.registrarToken(session.user.id);
      }
    } catch (error) {
      console.log('⚠️ Error en Ver el menú:', error);
    }
    navigation.navigate('Principal', { screen: 'Menu' });
  };

  const handleCorreoChange = (text: string) => {
    setCorreo(text);
    if (errores.correo) setErrores((prev) => ({ ...prev, correo: undefined }));
    if (mensajeErrorGeneral) setMensajeErrorGeneral(null);
  };

  const handleContrasenaChange = (text: string) => {
    setContrasena(text);
    if (errores.contrasena) setErrores((prev) => ({ ...prev, contrasena: undefined }));
    if (mensajeErrorGeneral) setMensajeErrorGeneral(null);
  };

  if (cargandoRecordatorio) {
    return (
      <View style={[estilos.contenedor, { justifyContent: 'center', alignItems: 'center', backgroundColor: C.fondo }]}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  return (
    <View style={[estilos.contenedor, { backgroundColor: C.fondo }]}>
      {/* 🎨 FONDO CÁLIDO CON MANCHAS */}
      <LinearGradient
        colors={authBackground.gradient as unknown as [string, string]}
        style={estilos.fondoGradiente}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <View pointerEvents="none" style={estilos.fondoDecorativo}>
        <View
          style={[
            estilos.manchaFondo,
            {
              width: authBackground.manchaAmarilla.size,
              height: authBackground.manchaAmarilla.size,
              top: authBackground.manchaAmarilla.top,
              right: authBackground.manchaAmarilla.right,
              backgroundColor: authBackground.manchaAmarilla.color,
              opacity: authBackground.manchaAmarilla.opacity,
            },
          ]}
        />
        <View
          style={[
            estilos.manchaFondo,
            {
              width: authBackground.manchaCoral.size,
              height: authBackground.manchaCoral.size,
              bottom: authBackground.manchaCoral.bottom,
              left: authBackground.manchaCoral.left,
              backgroundColor: authBackground.manchaCoral.color,
              opacity: authBackground.manchaCoral.opacity,
            },
          ]}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={estilos.keyboardView}
      >
        <ScrollView
          contentContainerStyle={[
            estilos.scroll,
            {
              paddingHorizontal: tamanos.paddingHorizontal,
              paddingTop: insets.top + tamanos.paddingTop,
              paddingBottom: insets.bottom + tamanos.paddingBottom,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 🏷️ HEADER DE FRANQUICIA */}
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
            <View style={estilos.logoSelloWrap}>
              <LinearGradient
                colors={[C.accent, C.accentLight]}
                style={estilos.logoSelloBorde}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={[estilos.logoSelloInterior, { backgroundColor: C.surface }]}>
                  <Image
                    source={logoImage}
                    style={{ width: tamanos.logoSize, height: tamanos.logoSize, borderRadius: 999 }}
                    resizeMode="contain"
                  />
                </View>
              </LinearGradient>

              <View style={[estilos.badgeDesde, { backgroundColor: C.accent, borderColor: C.surface }]}>
                <Text style={estilos.badgeDesdeTexto} allowFontScaling={false}>
                  Desde 2025
                </Text>
              </View>
            </View>

            {/* Texto 1: Tagline */}
            <Text
              style={[
                estilos.tagline,
                { fontSize: tamanos.taglineSize, color: C.text },
              ]}
              numberOfLines={2}
              allowFontScaling={false}
            >
              Carne de verdad, sabor honesto
            </Text>

            {/* Texto 2: Ubicación */}
            <View style={estilos.ubicacionRow}>
              <Ionicons name="location" size={tamanos.ubicacionSize + 1} color={C.textSecondary} />
              <Text
                style={[estilos.ubicacionTexto, { fontSize: tamanos.ubicacionSize, color: C.textSecondary }]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                Villa La Florida, Quilmes
              </Text>
            </View>

            {/* Estado de apertura (ej: Abre 19:30 / Abierto) */}
            <View
              style={[
                estilos.estadoBadge,
                {
                  backgroundColor: estadoApertura.abierto ? C.success + '15' : C.danger + '15',
                  borderColor: estadoApertura.abierto ? C.success + '40' : C.danger + '40',
                },
              ]}
            >
              <View
                style={[
                  estilos.estadoDot,
                  { backgroundColor: estadoApertura.abierto ? C.success : C.danger },
                ]}
              />
              <Text
                style={[
                  estilos.estadoTexto,
                  {
                    fontSize: tamanos.estadoTextoSize,
                    color: estadoApertura.abierto ? C.success : C.danger,
                  },
                ]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                {estadoApertura.textoBadge}
              </Text>
            </View>
          </Animated.View>

          {/* 📝 FORMULARIO */}
          <Animated.View
            style={[
              estilos.formulario,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideUpAnim }, { translateX: shakeAnim }],
                width: '100%',
                maxWidth: tamanos.maxFormWidth,
                alignSelf: 'center',
                padding: tamanos.formPadding,
                borderRadius: tamanos.formRadius,
                backgroundColor: C.surface,
                borderColor: C.border,
              },
            ]}
          >
            <View style={[estilos.formHeader, { marginBottom: tamanos.sectionGap + 4 }]}>
              <Text
                style={[estilos.formTitle, { fontSize: tamanos.formTitleSize, color: C.text }]}
                accessibilityRole="header"
                allowFontScaling={false}
              >
                ¡Bienvenidos!
              </Text>
              <Text
                style={[estilos.formSubtitle, { fontSize: tamanos.formSubtitleSize, color: C.textSecondary }]}
                allowFontScaling={false}
              >
                Iniciá sesión para continuar
              </Text>
            </View>

            {mensajeErrorGeneral && (
              <View
                style={[
                  estilos.errorGeneralContainer,
                  { backgroundColor: C.danger + '10', borderColor: C.danger + '30' },
                ]}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <Ionicons name="alert-circle" size={tamanos.errorIconSize} color={C.danger} />
                <Text style={[estilos.errorGeneralTexto, { color: C.danger }]} allowFontScaling={false}>
                  {mensajeErrorGeneral}
                </Text>
              </View>
            )}

            <Text style={[estilos.label, { fontSize: tamanos.labelSize, color: C.text }]} allowFontScaling={false}>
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
                errores.correo && { borderColor: C.danger, backgroundColor: C.danger + '10' },
              ]}
            >
              <Ionicons
                name={errores.correo ? 'alert-circle' : 'mail-outline'}
                size={tamanos.iconSize}
                color={errores.correo ? C.danger : C.textSecondary}
                style={estilos.inputIcon}
              />
              <TextInput
                ref={correoInputRef}
                style={[estilos.input, { fontSize: tamanos.inputTextSize, color: C.text }]}
                value={correo}
                onChangeText={handleCorreoChange}
                placeholder="tucorreo@ejemplo.com"
                placeholderTextColor={C.textTertiary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                importantForAutofill="yes"
                accessibilityLabel="Correo electrónico"
                selectionColor={C.accent}
                editable={!cargando && !bloqueado}
                returnKeyType="next"
                onSubmitEditing={() => contrasenaInputRef.current?.focus()}
                allowFontScaling={false}
              />
              {correo.length > 0 && !errores.correo && (
                <TouchableOpacity
                  onPress={() => setCorreo('')}
                  style={[
                    estilos.iconActionButton,
                    { width: tamanos.iconActionSize, height: tamanos.iconActionSize },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Borrar correo electrónico"
                  hitSlop={TOKENS.hitSlop.sm}
                >
                  <Ionicons name="close-circle" size={tamanos.iconSize - 2} color={C.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
            {errores.correo && (
              <Text
                style={[estilos.textoError, { fontSize: tamanos.smallTextSize, color: C.danger }]}
                accessibilityLiveRegion="polite"
                allowFontScaling={false}
              >
                {errores.correo}
              </Text>
            )}

            <Text
              style={[
                estilos.label,
                { fontSize: tamanos.labelSize, marginTop: tamanos.sectionGap, color: C.text },
              ]}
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
                errores.contrasena && { borderColor: C.danger, backgroundColor: C.danger + '10' },
              ]}
            >
              <Ionicons
                name={errores.contrasena ? 'alert-circle' : 'lock-closed-outline'}
                size={tamanos.iconSize}
                color={errores.contrasena ? C.danger : C.textSecondary}
                style={estilos.inputIcon}
              />
              <TextInput
                ref={contrasenaInputRef}
                style={[estilos.input, { fontSize: tamanos.inputTextSize, color: C.text }]}
                value={contrasena}
                onChangeText={handleContrasenaChange}
                placeholder="Tu contraseña"
                placeholderTextColor={C.textTertiary}
                secureTextEntry={!mostrarContrasena}
                autoComplete="current-password"
                importantForAutofill="yes"
                accessibilityLabel="Contraseña"
                selectionColor={C.accent}
                editable={!cargando && !bloqueado}
                returnKeyType="done"
                onSubmitEditing={manejarLogin}
                allowFontScaling={false}
              />
              <TouchableOpacity
                onPress={() => setMostrarContrasena(!mostrarContrasena)}
                style={[
                  estilos.iconActionButton,
                  { width: tamanos.iconActionSize, height: tamanos.iconActionSize },
                ]}
                accessibilityRole="button"
                accessibilityLabel={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                hitSlop={TOKENS.hitSlop.sm}
              >
                <Ionicons
                  name={mostrarContrasena ? 'eye-outline' : 'eye-off-outline'}
                  size={tamanos.iconSize}
                  color={C.textSecondary}
                />
              </TouchableOpacity>
            </View>
            {errores.contrasena && (
              <Text
                style={[estilos.textoError, { fontSize: tamanos.smallTextSize, color: C.danger }]}
                accessibilityLiveRegion="polite"
                allowFontScaling={false}
              >
                {errores.contrasena}
              </Text>
            )}

            <View style={[estilos.recordarContainer, { marginTop: tamanos.sectionGap }]}>
              <View style={estilos.recordarLeft}>
                <Switch
                  value={recordarUsuario}
                  onValueChange={setRecordarUsuario}
                  accessibilityLabel="Recordar usuario"
                  trackColor={{ false: C.border, true: C.accent }}
                  thumbColor={C.surface}
                  style={{ transform: [{ scaleX: 0.9 }, { scaleY: 0.9 }] }}
                />
                <Text
                  style={[estilos.recordarTexto, { fontSize: tamanos.smallTextSize, color: C.textSecondary }]}
                  numberOfLines={1}
                  allowFontScaling={false}
                >
                  Recordarme
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('ResetPassword')}
                activeOpacity={0.6}
                style={estilos.olvidoContainer}
                accessibilityRole="button"
                accessibilityLabel="¿Olvidaste tu contraseña?"
              >
                <Text
                  style={[estilos.olvidoTexto, { fontSize: tamanos.smallTextSize, color: C.textSecondary }]}
                  numberOfLines={1}
                  allowFontScaling={false}
                >
                  ¿Olvidaste tu contraseña?
                </Text>
              </TouchableOpacity>
            </View>

            {intentosFallidos > 0 && intentosFallidos < MAX_INTENTOS && (
              <View style={estilos.intentosContainer}>
                <Ionicons name="warning-outline" size={14} color={C.danger + '80'} />
                <Text
                  style={[estilos.intentosTexto, { fontSize: tamanos.smallTextSize - 1, color: C.danger + '80' }]}
                  allowFontScaling={false}
                >
                  {intentosFallidos} de {MAX_INTENTOS} intentos disponibles
                </Text>
              </View>
            )}

            {bloqueado && (
              <View style={[estilos.bloqueoContainer, { backgroundColor: C.accent + '10' }]}>
                <Ionicons name="time-outline" size={18} color={C.accent} />
                <Text
                  style={[estilos.bloqueoTexto, { fontSize: tamanos.smallTextSize + 1, color: C.accent }]}
                  allowFontScaling={false}
                >
                  ⏳ Bloqueado por {tiempoRestante} segundos
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                estilos.boton,
                { marginTop: tamanos.sectionGap + 6, borderRadius: tamanos.buttonRadius },
                (cargando || bloqueado) && { opacity: 0.6 },
              ]}
              onPress={manejarLogin}
              disabled={cargando || bloqueado}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={cargando ? 'Iniciando sesión' : 'Iniciar sesión'}
              accessibilityState={{ disabled: cargando || bloqueado, busy: cargando }}
            >
              <LinearGradient
                colors={[C.accent, C.accentLight]}
                style={[estilos.botonGradient, { paddingVertical: tamanos.buttonPaddingV }]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {cargando ? (
                  <ActivityIndicator color={C.blanco} size="small" />
                ) : bloqueado ? (
                  <>
                    <Ionicons name="time" size={tamanos.buttonTextSize + 4} color={C.blanco} />
                    <Text style={[estilos.textoBoton, { fontSize: tamanos.buttonTextSize }]} allowFontScaling={false}>
                      Espera {tiempoRestante}s
                    </Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="log-in" size={tamanos.buttonTextSize + 4} color={C.blanco} />
                    <Text style={[estilos.textoBoton, { fontSize: tamanos.buttonTextSize }]} allowFontScaling={false}>
                      Iniciar Sesión
                    </Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={[estilos.separadorContainer, { marginTop: tamanos.sectionGap + 2 }]}>
              <View style={[estilos.separador, { backgroundColor: C.border }]} />
              <Text
                style={[estilos.separadorTexto, { fontSize: tamanos.smallTextSize, color: C.textSecondary }]}
                allowFontScaling={false}
              >
                o
              </Text>
              <View style={[estilos.separador, { backgroundColor: C.border }]} />
            </View>

            <TouchableOpacity
              style={[
                estilos.botonGoogle,
                { minHeight: tamanos.inputHeight, borderRadius: tamanos.inputRadius },
                cargandoGoogle && { opacity: 0.6 },
              ]}
              onPress={manejarGoogleLogin}
              disabled={cargandoGoogle || cargando}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={cargandoGoogle ? 'Conectando con Google' : 'Continuar con Google'}
              accessibilityState={{ disabled: cargandoGoogle || cargando, busy: cargandoGoogle }}
            >
              {cargandoGoogle ? (
                <ActivityIndicator color="#1F1F1F" size="small" />
              ) : (
                <View style={estilos.googleButtonContent}>
                  <Image source={googleLogoImage} style={{ width: 20, height: 20 }} resizeMode="contain" accessible={false} />
                  <Text
                    style={[estilos.botonGoogleTexto, { fontSize: tamanos.inputTextSize }]}
                    allowFontScaling={false}
                  >
                    Continuar con Google
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                estilos.registroCard,
                {
                  minHeight: tamanos.inputHeight,
                  borderRadius: tamanos.inputRadius,
                  backgroundColor: C.accentSecondary + '20',
                  borderColor: C.accentSecondary,
                },
              ]}
              onPress={() => navigation.navigate('Registro')}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Crear cuenta y recibir 500 puntos de bienvenida"
            >
              <Ionicons name="gift-outline" size={18} color={C.amarilloOscuro} />
              <Text
                style={[estilos.registroCardTexto, { fontSize: tamanos.smallTextSize, color: C.textSecondary }]}
                numberOfLines={2}
                allowFontScaling={false}
              >
                ¿Nuevo por aquí? Creá tu cuenta y recibí{' '}
                <Text style={[estilos.registroCardDestacado, { color: C.amarilloOscuro }]}>500 puntos</Text>
              </Text>
              <Ionicons name="chevron-forward" size={16} color={C.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                estilos.botonMenu,
                {
                  minHeight: tamanos.inputHeight - 6,
                  borderRadius: tamanos.inputRadius,
                  borderColor: C.border,
                  backgroundColor: C.surfaceHover,
                },
              ]}
              onPress={manejarVerMenu}
              activeOpacity={0.7}
              disabled={cargando}
              accessibilityRole="button"
              accessibilityLabel="Ver el menú sin registrarme"
              accessibilityState={{ disabled: cargando }}
            >
              <Ionicons name="restaurant-outline" size={18} color={C.textSecondary} />
              <Text
                style={[estilos.botonMenuTexto, { fontSize: tamanos.inputTextSize, color: C.textSecondary }]}
                allowFontScaling={false}
              >
                Ver el menú
              </Text>
            </TouchableOpacity>

            <View style={estilos.legalContainer}>
              <TouchableOpacity onPress={() => navigation.navigate('Terminos')} activeOpacity={0.6}>
                <Text
                  style={[estilos.legalTexto, { fontSize: tamanos.legalTextSize, color: C.textSecondary }]}
                  allowFontScaling={false}
                >
                  📋 Términos
                </Text>
              </TouchableOpacity>
              <Text style={[estilos.legalSeparador, { color: C.textSecondary }]}>•</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Privacidad')} activeOpacity={0.6}>
                <Text
                  style={[estilos.legalTexto, { fontSize: tamanos.legalTextSize, color: C.textSecondary }]}
                  allowFontScaling={false}
                >
                  🔒 Privacidad
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={[estilos.versionTexto, { fontSize: tamanos.versionTextSize, color: C.textTertiary }]}
              allowFontScaling={false}
            >
              v1.0.5
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ModalPermisosEntrada
        visible={mostrarModalPermisos}
        onAceptar={handleAceptarModalPermisos}
        onOmitir={handleOmitirModalPermisos}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1 },
  fondoGradiente: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  fondoDecorativo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  manchaFondo: { position: 'absolute', borderRadius: 999 },
  keyboardView: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },

  // 🏷️ HEADER FRANQUICIA
  headerFranquicia: { alignItems: 'center', width: '100%', zIndex: 2 },
  logoSelloWrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  logoSelloBorde: {
    padding: 3,
    borderRadius: 999,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  logoSelloInterior: { borderRadius: 999, padding: 6 },
  badgeDesde: {
    position: 'absolute',
    bottom: -4,
    right: -8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  badgeDesdeTexto: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    fontFamily: FUENTES.regular,
  },
  tagline: {
    fontFamily: FUENTES.display,
    fontWeight: '600',
    marginTop: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    letterSpacing: 0.2,
    paddingHorizontal: 8,
  },
  ubicacionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 4,
    paddingHorizontal: 8,
  },
  ubicacionTexto: {
    fontFamily: FUENTES.regular,
    letterSpacing: 0.2,
    textAlign: 'center',
    flexShrink: 1,
  },
  estadoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 8,
  },
  estadoDot: { width: 6, height: 6, borderRadius: 3 },
  estadoTexto: { fontFamily: FUENTES.regular, fontWeight: '600', letterSpacing: 0.2 },

  // 📝 FORMULARIO
  formulario: { width: '100%', alignSelf: 'center', borderWidth: 1, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 6 },
  formHeader: { alignItems: 'center' },
  formTitle: { fontFamily: FUENTES.regular, fontWeight: '700', textAlign: 'center', lineHeight: 32, includeFontPadding: false },
  formSubtitle: { fontFamily: FUENTES.regular, marginTop: 4, textAlign: 'center', lineHeight: 20, includeFontPadding: false },
  label: { fontFamily: FUENTES.regular, fontWeight: '600', marginBottom: 4, letterSpacing: 0.2, lineHeight: 18, includeFontPadding: false },
  inputContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  inputIcon: { marginRight: 10, flexShrink: 0 },
  input: { fontFamily: FUENTES.regular, paddingVertical: 0, flex: 1, includeFontPadding: false, textAlignVertical: 'center' },
  iconActionButton: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  textoError: { fontFamily: FUENTES.regular, marginTop: 4, marginLeft: 4, lineHeight: 18, includeFontPadding: false },
  errorGeneralContainer: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 12, marginBottom: 16, gap: 8, borderWidth: 1 },
  errorGeneralTexto: { fontFamily: FUENTES.regular, fontSize: 13, flex: 1, fontWeight: '500', lineHeight: 19, includeFontPadding: false },
  recordarContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2, gap: 6 },
  recordarLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  recordarTexto: { fontFamily: FUENTES.regular, fontWeight: '500', includeFontPadding: false },
  olvidoContainer: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 2, flexShrink: 0 },
  olvidoTexto: { fontFamily: FUENTES.regular, textDecorationLine: 'underline', fontWeight: '400', includeFontPadding: false },
  intentosContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8, gap: 4 },
  intentosTexto: { fontFamily: FUENTES.regular, fontWeight: '500', includeFontPadding: false },
  bloqueoContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8, gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  bloqueoTexto: { fontFamily: FUENTES.regular, fontWeight: '600', includeFontPadding: false },
  boton: { overflow: 'hidden', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  botonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24 },
  textoBoton: { fontFamily: FUENTES.display, fontWeight: '400', color: '#FFFFFF', letterSpacing: 1, lineHeight: 24, includeFontPadding: false },
  botonGoogle: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#747775', paddingVertical: 10, paddingHorizontal: 12, marginTop: 10, marginBottom: 10 },
  googleButtonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  botonGoogleTexto: { color: '#1F1F1F', fontWeight: '500', lineHeight: 20, includeFontPadding: false },
  separadorContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  separador: { flex: 1, height: 1 },
  separadorTexto: { fontFamily: FUENTES.regular, paddingHorizontal: 16, fontWeight: '600', includeFontPadding: false },
  registroCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 10, marginTop: 8, marginBottom: 8, borderWidth: 1 },
  registroCardTexto: { fontFamily: FUENTES.regular, fontWeight: '400', flex: 1, lineHeight: 18, includeFontPadding: false },
  registroCardDestacado: { fontFamily: FUENTES.regular, fontWeight: '700' },
  botonMenu: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderWidth: 1, marginTop: 4 },
  botonMenuTexto: { fontFamily: FUENTES.regular, fontWeight: '500', letterSpacing: 0.2, includeFontPadding: false },
  legalContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, gap: 8, flexWrap: 'wrap' },
  legalTexto: { fontFamily: FUENTES.regular, fontWeight: '400', textDecorationLine: 'underline', includeFontPadding: false },
  legalSeparador: { fontSize: 10, opacity: 0.8 },
  versionTexto: { fontFamily: FUENTES.regular, textAlign: 'center', marginTop: 10, includeFontPadding: false },
});

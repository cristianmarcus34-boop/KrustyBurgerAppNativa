// components/Toast.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    TouchableOpacity,
    Alert as NativeAlert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColores } from '../lib/theme';

export type TipoToast = 'exito' | 'error' | 'advertencia' | 'info';

interface ToastMessage {
    mensaje: string;
    tipo: TipoToast;
}

type NativeAlertButton = NonNullable<Parameters<typeof NativeAlert.alert>[2]>[number];

let controladorToastGlobal: ((toast: ToastMessage) => void) | null = null;
let toastPendiente: ToastMessage | null = null;

const mostrarToastGlobal = (mensaje: string, tipo: TipoToast) => {
    const toast = { mensaje, tipo };
    if (controladorToastGlobal) {
        controladorToastGlobal(toast);
    } else {
        toastPendiente = toast;
    }
};

const inferirTipoToast = (titulo: string, mensaje: string): TipoToast => {
    const texto = `${titulo} ${mensaje}`.toLowerCase();
    if (/requerid|necesit|m[ií]nim|m[aá]xim|obligatori|incomplet|inv[aá]lid|incorrect|insuficient|demasiados intentos|permiso|l[ií]mite|atenci[oó]n|pendiente|sin conexi[oó]n|sin tel[eé]fono/i.test(texto)) {
        return 'advertencia';
    }
    if (/error|no se pudo|no pudimos|fall[oó]|no se encontr[oó]/i.test(texto)) {
        return 'error';
    }
    if (/éxito|exito|listo|guardad|actualizad|copiad|enviad|cancelad|eliminad|restaurad|completad|agregad|cread|resuelt/i.test(texto)) {
        return 'exito';
    }
    return 'info';
};

export const AppAlert = {
    alert(
        titulo: string,
        mensaje?: string,
        botones?: NativeAlertButton[],
        opciones?: Parameters<typeof NativeAlert.alert>[3],
    ) {
        const contenido = `${titulo} ${mensaje || ''}`;
        const requiereDecision =
          (botones?.length ?? 0) > 1 ||
          botones?.some((boton) => typeof boton.onPress === 'function' || boton.style === 'destructive') ||
          opciones?.cancelable === false ||
          (mensaje?.trim().length ?? 0) > 120 ||
          /documento|protecci[oó]n de datos|ley 25\.326|t[eé]rminos y condiciones/i.test(contenido);

        if (requiereDecision) {
          NativeAlert.alert(titulo, mensaje, botones, opciones);
          return;
        }

        const tituloLimpio = titulo.trim();
        const mensajeLimpio = mensaje?.trim();
        const textoToast = mensajeLimpio
          ? `${tituloLimpio}: ${mensajeLimpio}`
          : tituloLimpio;

        mostrarToastGlobal(textoToast, inferirTipoToast(tituloLimpio, mensajeLimpio || ''));
    },
};

export const useToast = () => {
    const [visible, setVisible] = useState(false);
    const [mensaje, setMensaje] = useState('');
    const [tipo, setTipo] = useState<TipoToast>('info');
    const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const ocultar = useCallback(() => {
        if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
        temporizadorRef.current = null;
        setVisible(false);
    }, []);

    const mostrar = useCallback((texto: string, tipoToast: TipoToast = 'info') => {
        if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
        setMensaje(texto);
        setTipo(tipoToast);
        setVisible(true);
        temporizadorRef.current = setTimeout(
          () => setVisible(false),
          tipoToast === 'error' || tipoToast === 'advertencia' ? 5000 : 3500,
        );
    }, []);

    useEffect(
        () => () => {
          if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
        },
        [],
    );

    return {
        visible,
        mensaje,
        tipo,
        mostrar,
        ocultar,
        // Atajos
        exito: (texto: string) => mostrar(texto, 'exito'),
        error: (texto: string) => mostrar(texto, 'error'),
        advertencia: (texto: string) => mostrar(texto, 'advertencia'),
        info: (texto: string) => mostrar(texto, 'info'),
    };
};

interface ToastProps {
    visible: boolean;
    mensaje: string;
    tipo: TipoToast;
    ocultar: () => void;
}

export const Toast = ({ visible, mensaje, tipo, ocultar }: ToastProps) => {
    const translateY = useRef(new Animated.Value(-80)).current;
    const colores = useColores();
    const insets = useSafeAreaInsets();

    useEffect(() => {
        Animated.spring(translateY, {
            toValue: visible ? 0 : -80,
            friction: 8,
            useNativeDriver: true,
        }).start();
    }, [visible]);

    if (!visible) return null;

    const iconos: Record<TipoToast, keyof typeof Ionicons.glyphMap> = {
        exito: 'checkmark-circle',
        error: 'close-circle',
        advertencia: 'warning',
        info: 'information-circle',
    };

    const coloresToast: Record<TipoToast, string> = {
        exito: colores.success,
        error: colores.danger,
        advertencia: colores.warning,
        info: colores.info,
    };

    const icono = iconos[tipo];
    const color = coloresToast[tipo];

    return (
        <Animated.View
            pointerEvents="box-none"
            style={[
                styles.overlay,
                { top: Math.max(insets.top + 8, 50), transform: [{ translateY }] },
            ]}
        >
            <View
                style={[
                    styles.toast,
                    {
                        backgroundColor: colores.surface,
                        borderLeftColor: color,
                        shadowColor: colores.negro,
                    },
                ]}
            >
                <Ionicons name={icono} size={22} color={color} />
                <Text
                    style={[styles.texto, { color: colores.text }]}
                    accessibilityRole="alert"
                    accessibilityLiveRegion={tipo === 'error' ? 'assertive' : 'polite'}
                >
                    {mensaje}
                </Text>
                <TouchableOpacity onPress={ocultar} accessibilityRole="button" accessibilityLabel="Cerrar aviso">
                    <Ionicons name="close" size={18} color={colores.textTertiary} />
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
};

export const ToastHost = () => {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [visible, setVisible] = useState(false);
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback((nuevoToast: ToastMessage) => {
    if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
    setToast(nuevoToast);
    setVisible(true);
    temporizadorRef.current = setTimeout(
      () => setVisible(false),
      nuevoToast.tipo === 'error' || nuevoToast.tipo === 'advertencia' ? 5000 : 3500,
    );
  }, []);

  const ocultar = useCallback(() => {
    if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
    temporizadorRef.current = null;
    setVisible(false);
  }, []);

  useEffect(() => {
    controladorToastGlobal = mostrar;
    if (toastPendiente) {
      mostrar(toastPendiente);
      toastPendiente = null;
    }

    return () => {
      if (controladorToastGlobal === mostrar) controladorToastGlobal = null;
      if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
    };
  }, [mostrar]);

  if (!toast) return null;

  return (
    <Toast
      visible={visible}
      mensaje={toast.mensaje}
      tipo={toast.tipo}
      ocultar={ocultar}
    />
  );
};

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0,
        left: 20,
        right: 20,
        zIndex: 9999,
    },
    toast: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        borderLeftWidth: 5,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 6,
        gap: 12,
    },
    texto: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
    },
});
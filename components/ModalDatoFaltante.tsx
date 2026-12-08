// components/ModalDatoFaltante.tsx
import React, { useEffect, useState } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { DISENO } from '../lib/colores';
import { FUENTES } from '../lib/fuentes';
import {
    parsearCumpleanosDDMMAAAA,
    type TipoDatoFaltante,
} from '../utils/perfilOnboardingHelper';

// ============================================================
// 📋 TIPOS
// ============================================================

interface Props {
    visible: boolean;
    tipo: TipoDatoFaltante;
    nombreUsuario?: string;
    valorInicial?: string;
    obligatorio?: boolean;
    pasoActual?: number;
    totalPasos?: number;
    onGuardar: (valor: string) => Promise<void> | void;
    onSaltar?: () => void;
}

// ============================================================
// 🧠 CONFIG POR TIPO DE DATO
// ============================================================

const CONFIG: Record<TipoDatoFaltante, {
    icono: keyof typeof Ionicons.glyphMap;
    emoji: string;
    titulo: string | ((nombre: string) => string);
    subtitulo: string;
    placeholder: string;
    keyboardType: 'default' | 'phone-pad' | 'number-pad' | 'numeric' | 'numbers-and-punctuation';
    textoGuardar: string;
    textoSaltar?: string;
    formatoEspecial?: 'cumpleanos';
}> = {
    bienvenida: {
        icono: 'sparkles',
        emoji: '🎉',
        titulo: (nombre) => `¡Hola, ${nombre}!`,
        subtitulo: 'Solo te vamos a pedir 2 datos para que puedas pedir sin problemas: tu WhatsApp y tu dirección.',
        placeholder: '',
        keyboardType: 'default',
        textoGuardar: 'Empezar',
        textoSaltar: 'Más tarde',
    },
    telefono: {
        icono: 'logo-whatsapp',
        emoji: '📱',
        titulo: 'Tu WhatsApp',
        subtitulo: 'Lo usamos para avisarte cuando tu pedido salga del local y cuando el repartidor esté cerca. Sin spam.',
        placeholder: '11 1234 5678',
        keyboardType: 'phone-pad',
        textoGuardar: 'Guardar WhatsApp',
        textoSaltar: 'Ahora no',
    },
    direccion: {
        icono: 'location',
        emoji: '📍',
        titulo: '¿Dónde te lo llevamos?',
        subtitulo: 'Guardamos tu dirección para la próxima. Podés cambiarla cuando quieras desde tu perfil.',
        placeholder: 'Calle y número',
        keyboardType: 'default',
        textoGuardar: 'Guardar dirección',
        textoSaltar: 'Más tarde',
    },
    cumpleanos: {
        icono: 'gift',
        emoji: '🎂',
        titulo: '¿Cuándo es tu cumple?',
        subtitulo: 'Ese día te mandamos un saludo especial y un regalito sorpresa. Palabra de Krusty.',
        placeholder: 'DD/MM/AAAA (ej: 14/05/1990)',
        keyboardType: 'numbers-and-punctuation',
        textoGuardar: 'Guardar cumpleaños',
        textoSaltar: 'Saltar',
        formatoEspecial: 'cumpleanos',
    },
};

// ============================================================
// 🛠️ HELPERS
// ============================================================

const formatearInputCumpleanos = (texto: string): string => {
    const digitos = texto.replace(/\D/g, '').slice(0, 8);
    if (digitos.length <= 2) return digitos;
    if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
    return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
};

const esCumpleanosValido = (valor: string): boolean => {
    return parsearCumpleanosDDMMAAAA(valor) !== null;
};

// ============================================================
// 🏠 COMPONENTE
// ============================================================

export default function ModalDatoFaltante({
    visible,
    tipo,
    nombreUsuario = '',
    valorInicial = '',
    obligatorio = false,
    pasoActual,
    totalPasos,
    onGuardar,
    onSaltar,
}: Props) {
    const [valor, setValor] = useState(valorInicial);
    const [guardando, setGuardando] = useState(false);

    const config = CONFIG[tipo];
    const esBienvenida = tipo === 'bienvenida';
    const esCumpleanos = config.formatoEspecial === 'cumpleanos';
    const mostrarProgreso = typeof pasoActual === 'number' && typeof totalPasos === 'number' && totalPasos > 1;

    useEffect(() => {
        if (visible) {
            setValor(valorInicial);
            setGuardando(false);
        }
    }, [visible, valorInicial]);

    const handleChangeText = (texto: string) => {
        if (esCumpleanos) {
            setValor(formatearInputCumpleanos(texto));
        } else {
            setValor(texto);
        }
    };

    const handleGuardar = async () => {
        if (guardando) return;

        if (!esBienvenida) {
            const limpio = valor.trim();
            if (tipo === 'telefono' && limpio.length < 6) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => { });
                return;
            }
            if (tipo === 'direccion' && limpio.length < 5) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => { });
                return;
            }
            if (tipo === 'cumpleanos' && !esCumpleanosValido(limpio)) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => { });
                return;
            }
        }

        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        setGuardando(true);

        try {
            await onGuardar(valor.trim());
        } catch (error) {
            console.error('❌ [ModalDatoFaltante] Error guardando:', error);
        } finally {
            setGuardando(false);
        }
    };

    const handleSaltar = () => {
        Haptics.selectionAsync().catch(() => { });
        onSaltar?.();
    };

    const puedeGuardar = esBienvenida || valor.trim().length > 0;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={obligatorio ? undefined : handleSaltar}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.overlay}
            >
                <View style={styles.content}>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scroll}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* ─── INDICADOR DE PROGRESO ─── */}
                        {mostrarProgreso && (
                            <View style={styles.progresoContainer}>
                                <View style={styles.progresoBarraFondo}>
                                    <View
                                        style={[
                                            styles.progresoBarraRelleno,
                                            { width: `${(pasoActual / totalPasos) * 100}%` },
                                        ]}
                                    />
                                </View>
                                <Text style={styles.progresoTexto} allowFontScaling={false}>
                                    Paso {pasoActual} de {totalPasos}
                                </Text>
                            </View>
                        )}

                        {/* ─── ÍCONO ─── */}
                        <View style={styles.iconContainer}>
                            <LinearGradient
                                colors={[DISENO.colors.accent + '20', DISENO.colors.accent + '05']}
                                style={styles.iconBackground}
                            >
                                <Ionicons name={config.icono} size={40} color={DISENO.colors.accent} />
                                <View style={styles.emojiBadge}>
                                    <Text style={styles.emojiBadgeText} allowFontScaling={false}>
                                        {config.emoji}
                                    </Text>
                                </View>
                            </LinearGradient>
                        </View>

                        {/* ─── TÍTULO ─── */}
                        <Text style={styles.titulo} allowFontScaling={false}>
                            {typeof config.titulo === 'function'
                                ? config.titulo(nombreUsuario || 'che')
                                : config.titulo}
                        </Text>

                        {/* ─── SUBTÍTULO ─── */}
                        <Text style={styles.subtitulo} allowFontScaling={false}>
                            {config.subtitulo}
                        </Text>

                        {/* ─── INPUT ─── */}
                        {!esBienvenida && (
                            <View style={styles.inputContainer}>
                                <TextInput
                                    style={styles.input}
                                    value={valor}
                                    onChangeText={handleChangeText}
                                    placeholder={config.placeholder}
                                    placeholderTextColor={DISENO.colors.textTertiary}
                                    keyboardType={config.keyboardType}
                                    selectionColor={DISENO.colors.accent}
                                    maxLength={esCumpleanos ? 10 : undefined}
                                    autoFocus
                                    allowFontScaling={false}
                                />
                            </View>
                        )}

                        {/* ─── BOTÓN PRINCIPAL ─── */}
                        <TouchableOpacity
                            style={[
                                styles.botonPrincipal,
                                !puedeGuardar && styles.botonDeshabilitado,
                            ]}
                            onPress={handleGuardar}
                            disabled={guardando || !puedeGuardar}
                            activeOpacity={0.85}
                        >
                            <LinearGradient
                                colors={[
                                    DISENO.colors.accent,
                                    DISENO.colors.accentSecondary || DISENO.colors.accent,
                                ]}
                                style={styles.botonGradient}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                            >
                                {guardando ? (
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Ionicons
                                            name={esBienvenida ? 'arrow-forward' : 'checkmark-circle'}
                                            size={20}
                                            color="#FFFFFF"
                                        />
                                        <Text style={styles.botonTexto} allowFontScaling={false}>
                                            {config.textoGuardar}
                                        </Text>
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* ─── BOTÓN SALTAR (discreto) ─── */}
                        {!obligatorio && config.textoSaltar && (
                            <TouchableOpacity
                                style={styles.botonSaltar}
                                onPress={handleSaltar}
                                activeOpacity={0.6}
                            >
                                <Text style={styles.botonSaltarTexto} allowFontScaling={false}>
                                    {config.textoSaltar}
                                </Text>
                            </TouchableOpacity>
                        )}

                        {/* ─── FOOTER INFO ─── */}
                        {!esBienvenida && (
                            <View style={styles.footerContainer}>
                                <Ionicons name="lock-closed" size={11} color={DISENO.colors.textTertiary} />
                                <Text style={styles.footerInfo} allowFontScaling={false}>
                                    Tus datos se guardan encriptados y no los compartimos con nadie.
                                </Text>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

// ============================================================
// 🎨 ESTILOS
// ============================================================

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    content: {
        backgroundColor: DISENO.colors.surface,
        borderRadius: 24,
        width: '100%',
        maxWidth: 400,
        maxHeight: '85%',
        ...DISENO.shadow.lg,
        borderWidth: 1,
        borderColor: DISENO.colors.accent + '15',
        overflow: 'hidden',
    },
    scroll: {
        padding: 24,
        alignItems: 'center',
    },
    progresoContainer: {
        width: '100%',
        marginBottom: 18,
        alignItems: 'center',
        gap: 6,
    },
    progresoBarraFondo: {
        width: '100%',
        height: 4,
        borderRadius: 2,
        backgroundColor: DISENO.colors.border,
        overflow: 'hidden',
    },
    progresoBarraRelleno: {
        height: '100%',
        borderRadius: 2,
        backgroundColor: DISENO.colors.accent,
    },
    progresoTexto: {
        fontFamily: FUENTES.regular,
        fontSize: 10,
        color: DISENO.colors.textTertiary,
        includeFontPadding: false,
    },
    iconContainer: {
        marginBottom: 16,
    },
    iconBackground: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        borderWidth: 1,
        borderColor: DISENO.colors.accent + '30',
    },
    emojiBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: DISENO.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: DISENO.colors.accent + '30',
    },
    emojiBadgeText: {
        fontSize: 15,
        includeFontPadding: false,
    },
    titulo: {
        fontFamily: FUENTES.display,
        fontSize: 21,
        color: DISENO.colors.text,
        textAlign: 'center',
        marginBottom: 8,
        includeFontPadding: false,
    },
    subtitulo: {
        fontFamily: FUENTES.regular,
        fontSize: 13.5,
        color: DISENO.colors.textSecondary,
        textAlign: 'center',
        lineHeight: 19,
        marginBottom: 20,
        includeFontPadding: false,
    },
    inputContainer: {
        width: '100%',
        marginBottom: 16,
    },
    input: {
        fontFamily: FUENTES.regular,
        fontSize: 16,
        color: DISENO.colors.text,
        backgroundColor: DISENO.colors.surfaceHover,
        borderWidth: 1,
        borderColor: DISENO.colors.border,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 14,
        textAlign: 'center',
        includeFontPadding: false,
    },
    botonPrincipal: {
        width: '100%',
        borderRadius: 14,
        overflow: 'hidden',
        marginBottom: 8,
        ...DISENO.shadow.sm,
    },
    botonDeshabilitado: {
        opacity: 0.5,
    },
    botonGradient: {
        flexDirection: 'row',
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    botonTexto: {
        fontFamily: FUENTES.display,
        fontSize: 15,
        color: '#FFFFFF',
        includeFontPadding: false,
    },
    botonSaltar: {
        paddingVertical: 10,
        alignItems: 'center',
        width: '100%',
    },
    botonSaltarTexto: {
        fontFamily: FUENTES.regular,
        fontSize: 13,
        color: DISENO.colors.textSecondary,
        includeFontPadding: false,
        textDecorationLine: 'underline',
    },
    footerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        marginTop: 12,
        paddingHorizontal: 12,
    },
    footerInfo: {
        fontFamily: FUENTES.regular,
        fontSize: 10.5,
        color: DISENO.colors.textTertiary,
        textAlign: 'center',
        lineHeight: 15,
        includeFontPadding: false,
        flexShrink: 1,
    },
});
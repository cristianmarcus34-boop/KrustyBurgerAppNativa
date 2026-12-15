import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';

import { Toast, AppAlert as Alert, useToast } from '../../components/Toast';
import { useColores } from '../../lib/theme';
import { TOKENS } from '../../lib/colores';
import { FUENTES, TAMANOS_DISPLAY } from '../../lib/fuentes';
import { cuponService } from '../../lib/cupones/cuponService';
import { CuponUsuario } from '../../lib/cupones/cuponTypes';
import { tiendaAutenticacion } from '../../stores/tiendaAutenticacion';

const useStyles = () => {
    const colores = useColores();
    return useMemo(() => StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colores.fondo,
        },
        gradient: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
        },
        scroll: {
            flexGrow: 1,
        },
        centered: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            padding: TOKENS.spacing.xl,
            backgroundColor: colores.fondo,
        },
        loadingIcon: {
            width: TOKENS.spacing['2xl'],
            height: TOKENS.spacing['2xl'],
            borderRadius: TOKENS.radius.full,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colores.surface,
            borderWidth: 1,
            borderColor: colores.border,
            marginBottom: TOKENS.spacing.md,
        },
        loadingTitle: {
            color: colores.text,
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TAMANOS_DISPLAY.subtitulo,
            marginBottom: TOKENS.spacing.xs,
            textAlign: 'center',
        },
        loadingText: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.sm,
            marginTop: TOKENS.spacing.sm,
            textAlign: 'center',
        },
        headerActions: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: TOKENS.spacing.lg,
        },
        iconButton: {
            width: TOKENS.spacing['2xl'],
            height: TOKENS.spacing['2xl'],
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.surface,
            borderWidth: 1,
            borderColor: colores.border,
            justifyContent: 'center',
            alignItems: 'center',
            ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
        },
        hero: {
            marginBottom: TOKENS.spacing.lg,
        },
        eyebrow: {
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            gap: TOKENS.spacing.xs,
            paddingHorizontal: TOKENS.spacing.sm,
            paddingVertical: TOKENS.spacing.xs,
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.surfaceHover,
            borderWidth: 1,
            borderColor: colores.border,
            marginBottom: TOKENS.spacing.sm,
        },
        eyebrowText: {
            color: colores.accent,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            fontWeight: '600',
            letterSpacing: 0.6,
        },
        title: {
            color: colores.text,
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TAMANOS_DISPLAY.titulo,
            lineHeight: TAMANOS_DISPLAY.titulo + TOKENS.spacing.xs,
            marginBottom: TOKENS.spacing.xs,
        },
        subtitle: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.md,
            lineHeight: TOKENS.typography.lineHeight.md,
        },
        summaryWrap: {
            marginBottom: TOKENS.spacing.lg,
        },
        summaryCard: {
            flexDirection: 'row',
            backgroundColor: colores.surface,
            borderRadius: TOKENS.radius.xl,
            padding: TOKENS.spacing.md,
            borderWidth: 1,
            borderColor: colores.border,
            ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
        },
        summaryItem: {
            flex: 1,
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
        },
        summaryIcon: {
            width: TOKENS.spacing.lg,
            height: TOKENS.spacing.lg,
            borderRadius: TOKENS.radius.full,
            justifyContent: 'center',
            alignItems: 'center',
        },
        summaryNumber: {
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TOKENS.typography.fontSize['2xl'],
            lineHeight: TOKENS.typography.lineHeight['2xl'],
            includeFontPadding: false,
        },
        summaryLabel: {
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            color: colores.textSecondary,
            includeFontPadding: false,
        },
        summaryDivider: {
            width: 1,
            backgroundColor: colores.border,
            marginVertical: TOKENS.spacing.xs,
        },
        howTo: {
            backgroundColor: colores.surface,
            borderRadius: TOKENS.radius.lg,
            padding: TOKENS.spacing.md,
            marginBottom: TOKENS.spacing.lg,
            borderWidth: 1,
            borderColor: colores.border,
            gap: TOKENS.spacing.sm,
        },
        howToHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.sm,
        },
        howToTitle: {
            color: colores.text,
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TOKENS.typography.fontSize.md,
        },
        steps: {
            gap: TOKENS.spacing.sm,
        },
        stepRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.sm,
        },
        stepNumber: {
            width: TOKENS.spacing.md,
            height: TOKENS.spacing.md,
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.surfaceHover,
            borderWidth: 1,
            borderColor: colores.border,
            justifyContent: 'center',
            alignItems: 'center',
        },
        stepNumberText: {
            color: colores.accent,
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TOKENS.typography.fontSize.xs,
        },
        stepText: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.sm,
            flex: 1,
        },
        filters: {
            gap: TOKENS.spacing.sm,
            paddingBottom: TOKENS.spacing.md,
            paddingRight: TOKENS.spacing.sm,
        },
        filterChip: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
            paddingVertical: TOKENS.spacing.sm,
            paddingHorizontal: TOKENS.spacing.md,
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.surface,
            borderWidth: 1,
            borderColor: colores.border,
        },
        filterLabel: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.sm,
            fontWeight: '500',
        },
        filterCount: {
            minWidth: TOKENS.spacing.md,
            height: TOKENS.spacing.md,
            borderRadius: TOKENS.radius.full,
            paddingHorizontal: TOKENS.spacing.xs,
            backgroundColor: colores.surfaceHover,
            justifyContent: 'center',
            alignItems: 'center',
        },
        filterCountText: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            fontWeight: '600',
        },
        couponList: {
            gap: TOKENS.spacing.md,
            paddingBottom: TOKENS.spacing.lg,
        },
        couponCard: {
            borderRadius: TOKENS.radius.xl,
            overflow: 'hidden',
            backgroundColor: colores.surface,
            borderWidth: 1,
            borderColor: colores.border,
            ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
            position: 'relative',
        },
        couponCardUrgent: {
            borderWidth: 2,
            borderColor: colores.warning,
        },
        couponHero: {
            padding: TOKENS.spacing.md,
            gap: TOKENS.spacing.sm,
            overflow: 'hidden',
            position: 'relative',
        },
        couponWatermark: {
            position: 'absolute',
            right: TOKENS.spacing.sm,
            top: TOKENS.spacing.lg,
            opacity: 0.12,
        },
        couponBrandRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: TOKENS.spacing.sm,
        },
        couponBrand: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
        },
        couponBrandIcon: {
            width: TOKENS.spacing.lg,
            height: TOKENS.spacing.lg,
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.accentSecondary,
            alignItems: 'center',
            justifyContent: 'center',
        },
        couponBrandName: {
            color: colores.blanco,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            fontWeight: '700',
            letterSpacing: 0.8,
        },
        couponBrandCaption: {
            color: colores.blanco,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            opacity: 0.82,
        },
        ticketNotch: {
            position: 'absolute',
            left: -TOKENS.spacing.sm,
            top: '50%',
            marginTop: -TOKENS.spacing.sm,
            width: TOKENS.spacing.md,
            height: TOKENS.spacing.md,
            borderRadius: TOKENS.radius.full,
            zIndex: 2,
        },
        ticketNotchRight: {
            position: 'absolute',
            right: -TOKENS.spacing.sm,
            top: '50%',
            marginTop: -TOKENS.spacing.sm,
            width: TOKENS.spacing.md,
            height: TOKENS.spacing.md,
            borderRadius: TOKENS.radius.full,
            zIndex: 2,
        },
        couponContent: {
            padding: TOKENS.spacing.md,
            gap: TOKENS.spacing.sm,
        },
        couponHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: TOKENS.spacing.sm,
        },
        typeBadge: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
            paddingHorizontal: TOKENS.spacing.sm,
            paddingVertical: TOKENS.spacing.xs,
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.accentSecondary,
            borderWidth: 1,
            borderColor: colores.accentSecondary,
        },
        badgeText: {
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            fontWeight: '600',
        },
        statusBadge: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
            paddingHorizontal: TOKENS.spacing.sm,
            paddingVertical: TOKENS.spacing.xs,
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.surface,
            borderWidth: 1,
            borderColor: colores.border,
        },
        couponTitle: {
            color: colores.blanco,
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TAMANOS_DISPLAY.subtitulo,
            lineHeight: TAMANOS_DISPLAY.subtitulo + TOKENS.spacing.xs,
            maxWidth: '88%',
        },
        couponDescription: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.sm,
            lineHeight: TOKENS.typography.lineHeight.md,
        },
        couponValueRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.sm,
            marginTop: TOKENS.spacing.xs,
        },
        couponValue: {
            color: colores.accentSecondary,
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TAMANOS_DISPLAY.subtitulo,
            lineHeight: TAMANOS_DISPLAY.subtitulo + TOKENS.spacing.xs,
        },
        validBadge: {
            paddingHorizontal: TOKENS.spacing.sm,
            paddingVertical: TOKENS.spacing.xs,
            borderRadius: TOKENS.radius.sm,
            backgroundColor: colores.surfaceHover,
        },
        validBadgeText: {
            color: colores.success,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            fontWeight: '700',
            letterSpacing: 0.5,
        },
        couponSeparator: {
            borderBottomWidth: 2,
            borderStyle: 'dashed',
            borderColor: colores.border,
            marginVertical: TOKENS.spacing.xs,
        },
        codeBox: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colores.fondo,
            borderRadius: TOKENS.radius.md,
            paddingHorizontal: TOKENS.spacing.md,
            paddingVertical: TOKENS.spacing.sm,
            borderWidth: 1,
            borderColor: colores.border,
            borderStyle: 'dashed',
            gap: TOKENS.spacing.sm,
        },
        codeInfo: {
            flex: 1,
            gap: TOKENS.spacing.xs,
        },
        codeLabel: {
            color: colores.textTertiary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            letterSpacing: 1,
        },
        code: {
            color: colores.text,
            fontFamily: FUENTES.mono,
            fontSize: TOKENS.typography.fontSize.lg,
            fontWeight: '700',
            letterSpacing: 1,
        },
        copyButton: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
            paddingHorizontal: TOKENS.spacing.md,
            paddingVertical: TOKENS.spacing.sm,
            borderRadius: TOKENS.radius.md,
            backgroundColor: colores.surfaceHover,
        },
        infoRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
            marginTop: TOKENS.spacing.xs,
        },
        infoText: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            flexShrink: 1,
        },
        useButton: {
            marginTop: TOKENS.spacing.sm,
            borderRadius: TOKENS.radius.md,
            overflow: 'hidden',
            ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
        },
        useButtonGradient: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: TOKENS.spacing.sm,
            paddingVertical: TOKENS.spacing.md,
        },
        buttonText: {
            color: colores.negro,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.md,
            fontWeight: '700',
        },
        emptyContainer: {
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: TOKENS.spacing['3xl'],
            paddingHorizontal: TOKENS.spacing.lg,
            backgroundColor: colores.surface,
            borderRadius: TOKENS.radius.xl,
            borderWidth: 1,
            borderColor: colores.border,
            marginTop: TOKENS.spacing.sm,
        },
        emptyIcon: {
            width: TOKENS.spacing['2xl'],
            height: TOKENS.spacing['2xl'],
            borderRadius: TOKENS.radius.full,
            backgroundColor: colores.surfaceHover,
            borderWidth: 1,
            borderColor: colores.border,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: TOKENS.spacing.md,
        },
        emptyTitle: {
            color: colores.text,
            fontFamily: FUENTES.display,
            fontWeight: '400',
            fontSize: TOKENS.typography.fontSize.xl,
            marginBottom: TOKENS.spacing.sm,
            textAlign: 'center',
        },
        emptyText: {
            color: colores.textSecondary,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.sm,
            lineHeight: TOKENS.typography.lineHeight.md,
            textAlign: 'center',
            marginBottom: TOKENS.spacing.lg,
            maxWidth: TOKENS.spacing['3xl'] * 5,
        },
        primaryButton: {
            borderRadius: TOKENS.radius.md,
            overflow: 'hidden',
            ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
        },
        primaryButtonContent: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: TOKENS.spacing.sm,
            paddingHorizontal: TOKENS.spacing.lg,
            paddingVertical: TOKENS.spacing.md,
        },
        errorContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.md,
            padding: TOKENS.spacing.md,
            marginBottom: TOKENS.spacing.md,
            borderRadius: TOKENS.radius.lg,
            backgroundColor: colores.surface,
            borderWidth: 1,
            borderColor: colores.danger,
        },
        errorMessage: {
            flex: 1,
            color: colores.text,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.sm,
            lineHeight: TOKENS.typography.lineHeight.sm,
        },
        retryButton: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: TOKENS.spacing.xs,
            paddingHorizontal: TOKENS.spacing.sm,
            paddingVertical: TOKENS.spacing.sm,
            borderRadius: TOKENS.radius.md,
            backgroundColor: colores.surfaceHover,
        },
        retryText: {
            color: colores.accent,
            fontFamily: FUENTES.regular,
            fontSize: TOKENS.typography.fontSize.xs,
            fontWeight: '700',
        },
    }), [colores]);
};

const getEstiloPorTipo = (tipo: string, colores: ReturnType<typeof useColores>) => {
    switch (tipo) {
        case 'descuento':
            return { icon: 'pricetag-outline' as const, label: 'Descuento', color: colores.success };
        case 'producto_gratis':
            return { icon: 'gift-outline' as const, label: 'Producto gratis', color: colores.warning };
        case 'envio_gratis':
            return { icon: 'car-outline' as const, label: 'Envío gratis', color: colores.info };
        case '2x1':
            return { icon: 'repeat-outline' as const, label: '2x1', color: colores.accent };
        default:
            return { icon: 'ticket-outline' as const, label: 'Cupón', color: colores.textSecondary };
    }
};

const LoadingScreen = ({ texto }: { texto: string }) => {
    const styles = useStyles();
    const colores = useColores();

    return (
        <View style={styles.centered}>
            <View style={styles.loadingIcon}>
                <Ionicons name="ticket-outline" size={TOKENS.spacing.lg} color={colores.accent} />
            </View>
            <Text style={styles.loadingTitle}>Un segundo...</Text>
            <ActivityIndicator size="small" color={colores.accent} />
            <Text style={styles.loadingText}>{texto}</Text>
        </View>
    );
};

const CuponCard = ({
    cuponUsuario,
    onCopiarCodigo,
    navigation,
}: {
    cuponUsuario: CuponUsuario;
    onCopiarCodigo: (codigo: string) => void;
    navigation: any;
}) => {
    const styles = useStyles();
    const colores = useColores();
    const entrada = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animacion = Animated.timing(entrada, {
            toValue: 1,
            duration: TOKENS.motion.duration.base,
            useNativeDriver: true,
        });
        animacion.start();
        return () => animacion.stop();
    }, [entrada]);

    const cupon = cuponUsuario.cupon;
    if (!cupon) return null;

    const ahora = new Date();
    const expiracion = new Date(cupon.fecha_expiracion);
    const expirado = expiracion < ahora;
    const usado = cuponUsuario.usado_en_pedido;
    const diasRestantes = Math.ceil((expiracion.getTime() - ahora.getTime()) / (1000 * 60 * 60 * 24));
    const estilo = getEstiloPorTipo(cupon.tipo, colores);

    let estadoLabel = 'Disponible';
    let estadoColor = colores.success;
    let estadoIcono: keyof typeof Ionicons.glyphMap = 'checkmark-circle';

    if (usado) {
        estadoLabel = 'Usado';
        estadoColor = colores.textSecondary;
        estadoIcono = 'checkmark-done-circle';
    } else if (expirado) {
        estadoLabel = 'Expirado';
        estadoColor = colores.danger;
        estadoIcono = 'alert-circle';
    } else if (diasRestantes <= 3) {
        estadoLabel = 'Por vencer';
        estadoColor = colores.warning;
        estadoIcono = 'time';
    }

    const inactivo = usado || expirado;
    const fechaCompleta = expiracion.toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
    const textoVencimiento = diasRestantes <= 0
        ? 'Vence hoy'
        : diasRestantes <= 3
            ? `Vence en ${diasRestantes} ${diasRestantes === 1 ? 'día' : 'días'}`
            : `Vence el ${fechaCompleta}`;

    return (
        <Animated.View
            style={[
                styles.couponCard,
                !usado && !expirado && diasRestantes <= 3 && styles.couponCardUrgent,
                {
                    opacity: entrada.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, inactivo ? 0.68 : 1],
                    }),
                    transform: [{
                        translateY: entrada.interpolate({
                            inputRange: [0, 1],
                            outputRange: [TOKENS.spacing.sm, 0],
                        }),
                    }],
                },
            ]}
        >
            <View style={[styles.ticketNotch, { backgroundColor: colores.fondo }]} />
            <View style={[styles.ticketNotchRight, { backgroundColor: colores.fondo }]} />

            <LinearGradient
                colors={[colores.gradientStart, colores.accent]}
                style={styles.couponHero}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                <Ionicons
                    name="fast-food-outline"
                    size={TOKENS.spacing['3xl']}
                    color={colores.blanco}
                    style={styles.couponWatermark}
                />
                <View style={styles.couponBrandRow}>
                    <View style={styles.couponBrand}>
                        <View style={styles.couponBrandIcon}>
                            <Ionicons name="fast-food-outline" size={TOKENS.typography.fontSize.md} color={colores.negro} />
                        </View>
                        <View>
                            <Text style={styles.couponBrandName}>KRUSTY BURGER</Text>
                            <Text style={styles.couponBrandCaption}>UN PREMIO PARA VOS</Text>
                        </View>
                    </View>
                    <Ionicons name="sparkles" size={TOKENS.typography.fontSize.xl} color={colores.accentSecondary} />
                </View>

                <View style={styles.couponHeader}>
                    <View style={styles.typeBadge}>
                        <Ionicons name={estilo.icon} size={TOKENS.typography.fontSize.sm} color={colores.negro} />
                        <Text style={[styles.badgeText, { color: colores.negro }]}>{estilo.label}</Text>
                    </View>
                    <View style={styles.statusBadge}>
                        <Ionicons name={estadoIcono} size={TOKENS.typography.fontSize.xs} color={estadoColor} />
                        <Text style={[styles.badgeText, { color: estadoColor }]}>{estadoLabel}</Text>
                    </View>
                </View>

                <Text style={styles.couponTitle} numberOfLines={2}>
                    {cupon.titulo}
                </Text>

                <View style={styles.couponValueRow}>
                    <Text style={styles.couponValue}>
                        {cuponService.formatearDescuento(cupon)}
                    </Text>
                    {!inactivo && (
                        <View style={styles.validBadge}>
                            <Text style={styles.validBadgeText}>A TU DISPOSICIÓN</Text>
                        </View>
                    )}
                </View>
            </LinearGradient>

            <View style={styles.couponContent}>
                {cupon.descripcion && (
                    <Text style={styles.couponDescription} numberOfLines={2}>
                        {cupon.descripcion}
                    </Text>
                )}
                <View style={styles.couponSeparator} />

                <View style={styles.codeBox}>
                    <View style={styles.codeInfo}>
                        <Text style={styles.codeLabel}>CÓDIGO</Text>
                        <Text style={styles.code}>{cupon.codigo}</Text>
                    </View>
                    <Ionicons
                        name="barcode-outline"
                        size={TOKENS.spacing.xl}
                        color={colores.textTertiary}
                    />
                    <TouchableOpacity
                        style={styles.copyButton}
                        onPress={() => onCopiarCodigo(cupon.codigo)}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="copy-outline" size={TOKENS.typography.fontSize.md} color={estilo.color} />
                        <Text style={[styles.badgeText, { color: estilo.color }]}>Copiar</Text>
                    </TouchableOpacity>
                </View>

                {!usado && !expirado && (
                    <View style={styles.infoRow}>
                        <Ionicons
                            name="calendar-outline"
                            size={TOKENS.typography.fontSize.sm}
                            color={diasRestantes <= 3 ? colores.warning : colores.textTertiary}
                        />
                        <Text style={[
                            styles.infoText,
                            diasRestantes <= 3 && { color: colores.warning, fontWeight: '600' },
                        ]}>
                            {textoVencimiento}
                        </Text>
                    </View>
                )}

                {usado && cuponUsuario.fecha_canje && (
                    <View style={styles.infoRow}>
                        <Ionicons name="checkmark-done-outline" size={TOKENS.typography.fontSize.sm} color={colores.textTertiary} />
                        <Text style={styles.infoText}>
                            Usado el {new Date(cuponUsuario.fecha_canje).toLocaleDateString('es-AR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                            })}
                        </Text>
                    </View>
                )}

                {expirado && (
                    <View style={styles.infoRow}>
                        <Ionicons name="time-outline" size={TOKENS.typography.fontSize.sm} color={colores.danger} />
                        <Text style={[styles.infoText, { color: colores.danger }]}>
                            Expirado el {fechaCompleta}
                        </Text>
                    </View>
                )}

                {cuponUsuario.pedido_id && (
                    <View style={styles.infoRow}>
                        <Ionicons name="receipt-outline" size={TOKENS.typography.fontSize.sm} color={colores.textTertiary} />
                        <Text style={styles.infoText}>Pedido #{cuponUsuario.pedido_id}</Text>
                    </View>
                )}

                {!inactivo && (
                    <TouchableOpacity
                        style={styles.useButton}
                        onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
                            navigation.navigate('Carrito', { cuponAplicado: cupon });
                        }}
                        activeOpacity={0.85}
                    >
                        <LinearGradient
                            colors={[colores.accent, colores.accentSecondary]}
                            style={styles.useButtonGradient}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                        >
                            <Ionicons name="cart-outline" size={TOKENS.typography.fontSize.lg} color={colores.negro} />
                            <Text style={styles.buttonText}>Usar en mi pedido</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                )}
            </View>
        </Animated.View>
    );
};

export default function PantallaMisCupones({ navigation }: any) {
    const styles = useStyles();
    const colores = useColores();
    const { perfil, sesion, cargando: cargandoAuth } = tiendaAutenticacion();
    const insets = useSafeAreaInsets();
    const toast = useToast();

    const [cupones, setCupones] = useState<CuponUsuario[]>([]);
    const [cargando, setCargando] = useState(true);
    const [refrescando, setRefrescando] = useState(false);
    const [errorCarga, setErrorCarga] = useState(false);
    const [filtro, setFiltro] = useState<'todos' | 'activos' | 'usados' | 'expirados'>('todos');

    useEffect(() => {
        if (!cargandoAuth && !sesion) {
            Alert.alert(
                'Iniciá sesión',
                'Necesitás una cuenta para ver tus cupones.',
                [
                    { text: 'Volver', style: 'cancel', onPress: () => navigation.goBack() },
                    { text: 'Iniciar sesión', onPress: () => navigation.replace('Login') },
                ]
            );
        }
    }, [sesion, cargandoAuth, navigation]);

    const copiarCodigo = async (codigo: string) => {
        try {
            await Clipboard.setStringAsync(codigo);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
            toast.exito(`✅ Código ${codigo} copiado`);
        } catch (error) {
            console.error('Error copiando:', error);
            toast.error('No se pudo copiar el código');
        }
    };

    const cargarCupones = useCallback(async () => {
        if (!perfil?.id) {
            setCupones([]);
            setCargando(false);
            setRefrescando(false);
            return;
        }

        try {
            const data = await cuponService.obtenerCuponesUsuario(perfil.id);
            setCupones(data);
            setErrorCarga(false);
        } catch (error) {
            console.error('Error cargando cupones:', error);
            setErrorCarga(true);
            toast.error('No se pudieron cargar tus cupones');
        } finally {
            setCargando(false);
            setRefrescando(false);
        }
    }, [perfil?.id]);

    useEffect(() => {
        cargarCupones();
    }, [cargarCupones]);

    const onRefresh = () => {
        setRefrescando(true);
        cargarCupones();
    };

    const cuponesFiltrados = cupones.filter((cu) => {
        const cupon = cu.cupon;
        if (!cupon) return false;
        const expirado = new Date(cupon.fecha_expiracion) < new Date();

        if (filtro === 'activos') return !cu.usado_en_pedido && !expirado && cupon.activo;
        if (filtro === 'usados') return cu.usado_en_pedido;
        if (filtro === 'expirados') return expirado;
        return true;
    });

    const activos = cupones.filter(c =>
        !c.usado_en_pedido &&
        new Date(c.cupon!.fecha_expiracion) > new Date() &&
        c.cupon!.activo
    ).length;

    const usados = cupones.filter(c => c.usado_en_pedido).length;
    const expirados = cupones.filter(c =>
        !c.usado_en_pedido &&
        new Date(c.cupon!.fecha_expiracion) < new Date()
    ).length;

    if (cargandoAuth || !sesion) {
        return <LoadingScreen texto={cargandoAuth ? 'Verificando tu cuenta...' : 'Volviendo a la pantalla anterior...'} />;
    }

    if (cargando) {
        return <LoadingScreen texto="Estamos buscando tus cupones..." />;
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={[colores.fondo, colores.surface, colores.fondo]}
                style={styles.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            />

            <ScrollView
                contentContainerStyle={[
                    styles.scroll,
                    {
                        paddingTop: insets.top + TOKENS.spacing.md,
                        paddingBottom: insets.bottom + TOKENS.spacing['3xl'] * 2,
                        paddingHorizontal: TOKENS.spacing.lg,
                    },
                ]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refrescando}
                        onRefresh={onRefresh}
                        tintColor={colores.accent}
                        colors={[colores.accent]}
                    />
                }
            >
                <View style={styles.headerActions}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.iconButton}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Volver"
                    >
                        <Ionicons name="arrow-back" size={TOKENS.typography.fontSize.xl} color={colores.text} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('CanjearCupon')}
                        style={styles.iconButton}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityLabel="Canjear un cupón"
                    >
                        <Ionicons name="scan-outline" size={TOKENS.typography.fontSize.xl} color={colores.text} />
                    </TouchableOpacity>
                </View>

                <View style={styles.hero}>
                    <View style={styles.eyebrow}>
                        <Ionicons name="sparkles-outline" size={TOKENS.typography.fontSize.sm} color={colores.accentSecondary} />
                        <Text style={styles.eyebrowText}>TU LADO MÁS PREMIADO</Text>
                    </View>
                    <Text style={styles.title}>Mis Cupones</Text>
                    <Text style={styles.subtitle}>Un gustito Krusty siempre viene bien. Acá tenés tus premios.</Text>
                </View>

                <View style={styles.summaryWrap}>
                    <View style={styles.summaryCard}>
                        <ResumenItem numero={activos} label="Activos" color={colores.success} icono="checkmark-circle" />
                        <View style={styles.summaryDivider} />
                        <ResumenItem numero={usados} label="Usados" color={colores.textSecondary} icono="checkmark-done-circle" />
                        <View style={styles.summaryDivider} />
                        <ResumenItem numero={expirados} label="Expirados" color={colores.danger} icono="alert-circle" />
                    </View>
                </View>

                {activos > 0 && cupones.length <= 3 && (
                    <View style={styles.howTo}>
                        <View style={styles.howToHeader}>
                            <Ionicons name="bulb-outline" size={TOKENS.typography.fontSize.md} color={colores.accent} />
                            <Text style={styles.howToTitle}>Cómo usar tus cupones</Text>
                        </View>
                        <View style={styles.steps}>
                            <Paso numero={1} texto="Copiá el código del cupón" />
                            <Paso numero={2} texto="Andá al carrito y agregá productos" />
                            <Paso numero={3} texto="Pegá el código al confirmar el pedido" />
                        </View>
                    </View>
                )}

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filters}
                >
                    <FiltroChip label="Todos" emoji="📋" count={cupones.length} activo={filtro === 'todos'} color={colores.accent} onPress={() => setFiltro('todos')} />
                    <FiltroChip label="Activos" emoji="✅" count={activos} activo={filtro === 'activos'} color={colores.success} onPress={() => setFiltro('activos')} />
                    <FiltroChip label="Usados" emoji="📌" count={usados} activo={filtro === 'usados'} color={colores.textSecondary} onPress={() => setFiltro('usados')} />
                    <FiltroChip label="Expirados" emoji="⏰" count={expirados} activo={filtro === 'expirados'} color={colores.danger} onPress={() => setFiltro('expirados')} />
                </ScrollView>

                {errorCarga && (
                    <ErrorCarga
                        onRetry={onRefresh}
                        compact={cupones.length > 0}
                    />
                )}

                {cuponesFiltrados.length === 0 && !(errorCarga && cupones.length === 0) ? (
                    <EmptyState filtro={filtro} onRedeem={() => navigation.navigate('CanjearCupon')} />
                ) : cuponesFiltrados.length > 0 ? (
                    <View style={styles.couponList}>
                        {cuponesFiltrados.map((cu) => (
                            <CuponCard
                                key={cu.id}
                                cuponUsuario={cu}
                                onCopiarCodigo={copiarCodigo}
                                navigation={navigation}
                            />
                        ))}
                    </View>
                ) : null}
            </ScrollView>

            <Toast
                visible={toast.visible}
                mensaje={toast.mensaje}
                tipo={toast.tipo}
                ocultar={toast.ocultar}
            />
        </View>
    );
}

const ResumenItem: React.FC<{
    numero: number;
    label: string;
    color: string;
    icono: keyof typeof Ionicons.glyphMap;
}> = ({ numero, label, color, icono }) => {
    const styles = useStyles();
    const colores = useColores();
    return (
        <View style={styles.summaryItem}>
            <View style={[styles.summaryIcon, { backgroundColor: colores.surfaceHover }]}>
                <Ionicons name={icono} size={TOKENS.typography.fontSize.sm} color={color} />
            </View>
            <Text style={[styles.summaryNumber, { color }]}>{numero}</Text>
            <Text style={styles.summaryLabel}>{label}</Text>
        </View>
    );
};

const FiltroChip: React.FC<{
    label: string;
    emoji: string;
    count: number;
    activo: boolean;
    color: string;
    onPress: () => void;
}> = ({ label, emoji, count, activo, color, onPress }) => {
    const styles = useStyles();
    const colores = useColores();
    return (
        <TouchableOpacity
            style={[
                styles.filterChip,
                activo && { backgroundColor: colores.surfaceHover, borderColor: color },
            ]}
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
        >
            <Text>{emoji}</Text>
            <Text style={[styles.filterLabel, activo && { color }]}>{label}</Text>
            {count > 0 && (
                <View style={[styles.filterCount, activo && { backgroundColor: colores.surface }]}>
                    <Text style={[styles.filterCountText, activo && { color }]}>{count}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
};

const Paso: React.FC<{ numero: number; texto: string }> = ({ numero, texto }) => {
    const styles = useStyles();
    return (
        <View style={styles.stepRow}>
            <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{numero}</Text>
            </View>
            <Text style={styles.stepText}>{texto}</Text>
        </View>
    );
};

const ErrorCarga = ({ onRetry, compact }: { onRetry: () => void; compact: boolean }) => {
    const styles = useStyles();
    const colores = useColores();
    return (
        <View style={styles.errorContainer}>
            <Ionicons name="cloud-offline-outline" size={TOKENS.typography.fontSize.xl} color={colores.danger} />
            <Text style={styles.errorMessage}>
                {compact ? 'No pudimos actualizar tus cupones.' : 'No pudimos cargar tus cupones.'}
            </Text>
            <TouchableOpacity
                style={styles.retryButton}
                onPress={onRetry}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Reintentar carga de cupones"
            >
                <Ionicons name="refresh-outline" size={TOKENS.typography.fontSize.sm} color={colores.accent} />
                <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
        </View>
    );
};

const EmptyState = ({
    filtro,
    onRedeem,
}: {
    filtro: 'todos' | 'activos' | 'usados' | 'expirados';
    onRedeem: () => void;
}) => {
    const styles = useStyles();
    const colores = useColores();

    const titulos = {
        todos: 'Todavía no hay premios por acá',
        activos: 'No tenés cupones activos',
        usados: 'Todavía no usaste ningún cupón',
        expirados: 'No tenés cupones vencidos',
    };
    const mensajes = {
        todos: 'Canjeá un código y guardá un gustito Krusty para tu próximo pedido.',
        activos: 'Canjeá un cupón nuevo para tenerlo listo en tu próximo pedido.',
        usados: 'Cuando disfrutes uno de tus cupones, lo vas a encontrar acá.',
        expirados: '¡Buenas noticias! No se te venció ningún cupón.',
    };

    return (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
                <Ionicons name="ticket-outline" size={TOKENS.spacing.xl} color={colores.accent} />
            </View>
            <Text style={styles.emptyTitle}>{titulos[filtro]}</Text>
            <Text style={styles.emptyText}>{mensajes[filtro]}</Text>
            {(filtro === 'todos' || filtro === 'activos') && (
                <TouchableOpacity style={styles.primaryButton} onPress={onRedeem} activeOpacity={0.85}>
                    <LinearGradient
                        colors={[colores.accent, colores.accentSecondary]}
                        style={styles.primaryButtonContent}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    >
                        <Ionicons name="scan-outline" size={TOKENS.typography.fontSize.lg} color={colores.negro} />
                        <Text style={styles.buttonText}>Canjear un cupón</Text>
                    </LinearGradient>
                </TouchableOpacity>
            )}
        </View>
    );
};

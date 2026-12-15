// components/ModalPermisosEntrada.tsx
import React, { useMemo } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { TOKENS } from '../lib/colores';
import { useColores, type PaletaTema } from '../lib/theme';
import { FUENTES } from '../lib/fuentes';

interface Props {
    visible: boolean;
    onAceptar: () => void;
    onOmitir: () => void;
}

export default function ModalPermisosEntrada({ visible, onAceptar, onOmitir }: Props) {
    const colores = useColores();
    const styles = useMemo(() => crearEstilos(colores), [colores]);

    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContainer}
                    >
                        {/* ÍCONO CON BADGE DE CONFIANZA */}
                        <View style={styles.iconContainer}>
                            <LinearGradient
                                colors={[colores.accent + '25', colores.accentSecondary + '10']}
                                style={styles.iconBackground}
                            >
                                <Text style={styles.iconEmoji} allowFontScaling={false}>
                                    🔔
                                </Text>
                            </LinearGradient>
                            <View style={styles.iconBadge}>
                                <Ionicons name="checkmark-circle" size={20} color={colores.success} />
                            </View>
                        </View>

                        {/* TÍTULO EMOCIONAL */}
                        <Text style={styles.titulo} allowFontScaling={false}>
                            No te pierdas nada de tu pedido 🍔
                        </Text>

                        {/* SUBTÍTULO QUE EXPLICA EL BENEFICIO */}
                        <Text style={styles.subtitulo} allowFontScaling={false}>
                            Activá las notificaciones y te avisamos al instante cuando tu pedido esté en camino,
                            listo o con una promo exclusiva para vos.
                        </Text>

                        {/* BENEFICIOS CON LENGUAJE DE CLIENTE */}
                        <View style={styles.beneficiosContainer}>
                            <View style={styles.beneficioItem}>
                                <View style={styles.bulletIcon}>
                                    <Ionicons name="bicycle" size={18} color={colores.accent} />
                                </View>
                                <View style={styles.beneficioTextos}>
                                    <Text style={styles.beneficioTitulo} allowFontScaling={false}>
                                        Seguí tu pedido en tiempo real
                                    </Text>
                                    <Text style={styles.beneficioDetalle} allowFontScaling={false}>
                                        Sabé exactamente cuándo sale y cuándo llega.
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.beneficioItem}>
                                <View style={styles.bulletIcon}>
                                    <Ionicons name="pricetags" size={18} color={colores.accent} />
                                </View>
                                <View style={styles.beneficioTextos}>
                                    <Text style={styles.beneficioTitulo} allowFontScaling={false}>
                                        Ofertas exclusivas para vos
                                    </Text>
                                    <Text style={styles.beneficioDetalle} allowFontScaling={false}>
                                        Descuentos y novedades que no vas a ver en otro lado.
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.beneficioItem}>
                                <View style={styles.bulletIcon}>
                                    <Ionicons name="people" size={18} color={colores.accent} />
                                </View>
                                <View style={styles.beneficioTextos}>
                                    <Text style={styles.beneficioTitulo} allowFontScaling={false}>
                                        Puntos por invitar amigos
                                    </Text>
                                    <Text style={styles.beneficioDetalle} allowFontScaling={false}>
                                        Te avisamos cuando tu invitado compre y ganés 500 puntos.
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.beneficioItem}>
                                <View style={styles.bulletIcon}>
                                    <Ionicons name="shield-checkmark" size={18} color={colores.success} />
                                </View>
                                <View style={styles.beneficioTextos}>
                                    <Text style={styles.beneficioTitulo} allowFontScaling={false}>
                                        Sin spam, solo lo importante
                                    </Text>
                                    <Text style={styles.beneficioDetalle} allowFontScaling={false}>
                                        Podés desactivarlas cuando quieras desde tu perfil.
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* BOTÓN PRINCIPAL CON VERBO DE ACCIÓN */}
                        <TouchableOpacity
                            style={styles.botonAceptar}
                            onPress={onAceptar}
                            activeOpacity={0.85}
                        >
                            <LinearGradient
                                colors={[colores.gradientButtonStart, colores.gradientButtonEnd]}
                                style={styles.gradientBoton}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                            >
                                <Ionicons name="notifications" size={18} color={colores.blanco} style={{ marginRight: TOKENS.spacing.sm }} />
                                <Text style={styles.textoBotonAceptar} allowFontScaling={false}>
                                    Sí, quiero recibir avisos
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        {/* BOTÓN SECUNDARIO DISCRETO */}
                        <TouchableOpacity
                            style={styles.botonOmitir}
                            onPress={onOmitir}
                            activeOpacity={0.6}
                        >
                            <Text style={styles.textoBotonOmitir} allowFontScaling={false}>
                                Ahora no
                            </Text>
                        </TouchableOpacity>

                        {/* NOTA DE PRIVACIDAD */}
                        <View style={styles.privacidadContainer}>
                            <Ionicons name="lock-closed" size={12} color={colores.textTertiary} />
                            <Text style={styles.privacidadText} allowFontScaling={false}>
                                Tus datos están seguros. No compartimos tu información con nadie.
                            </Text>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const crearEstilos = (colores: PaletaTema) => StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: `${colores.negro}A6`,
        justifyContent: 'center',
        alignItems: 'center',
        padding: TOKENS.spacing.md,
    },
    content: {
        backgroundColor: colores.surface,
        borderRadius: TOKENS.radius.xl,
        width: '100%',
        maxWidth: 380,
        maxHeight: '88%',
        ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].lg,
        borderWidth: 1,
        borderColor: colores.accent + '15',
        overflow: 'hidden',
    },
    scrollContainer: {
        padding: TOKENS.spacing.lg,
        alignItems: 'center',
    },
    iconContainer: {
        marginBottom: TOKENS.spacing.md,
        position: 'relative',
    },
    iconBackground: {
        width: TOKENS.spacing['2xl'] + TOKENS.spacing.xl,
        height: TOKENS.spacing['2xl'] + TOKENS.spacing.xl,
        borderRadius: TOKENS.radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colores.accent + '30',
    },
    iconEmoji: {
        fontSize: TOKENS.typography.fontSize['5xl'],
        includeFontPadding: false,
    },
    iconBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: colores.surface,
        borderRadius: TOKENS.radius.md,
        width: TOKENS.spacing.lg,
        height: TOKENS.spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: colores.surface,
        ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
    },
    titulo: {
        fontFamily: FUENTES.display,
        fontSize: TOKENS.typography.fontSize['2xl'],
        color: colores.text,
        textAlign: 'center',
        marginBottom: TOKENS.spacing.sm,
        includeFontPadding: false,
        lineHeight: TOKENS.typography.lineHeight['2xl'],
    },
    subtitulo: {
        fontFamily: FUENTES.regular,
        fontSize: TOKENS.typography.fontSize.md,
        color: colores.textSecondary,
        textAlign: 'center',
        lineHeight: TOKENS.typography.lineHeight.md,
        marginBottom: TOKENS.spacing.md,
        includeFontPadding: false,
        paddingHorizontal: TOKENS.spacing.xs,
    },
    beneficiosContainer: {
        width: '100%',
        backgroundColor: colores.surfaceHover,
        borderRadius: TOKENS.radius.lg,
        padding: TOKENS.spacing.md,
        marginBottom: TOKENS.spacing.lg,
        gap: TOKENS.spacing.md,
    },
    beneficioItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: TOKENS.spacing.md,
    },
    bulletIcon: {
        width: TOKENS.spacing.xl,
        height: TOKENS.spacing.xl,
        borderRadius: TOKENS.radius.full,
        backgroundColor: colores.accent + '15',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    beneficioTextos: {
        flex: 1,
    },
    beneficioTitulo: {
        fontFamily: FUENTES.display,
        fontWeight: '600',
        fontSize: TOKENS.typography.fontSize.md,
        color: colores.text,
        includeFontPadding: false,
        marginBottom: TOKENS.spacing.xs,
        lineHeight: TOKENS.typography.lineHeight.md,
    },
    beneficioDetalle: {
        fontFamily: FUENTES.regular,
        fontSize: TOKENS.typography.fontSize.sm,
        color: colores.textSecondary,
        includeFontPadding: false,
        lineHeight: TOKENS.typography.lineHeight.md,
    },
    botonAceptar: {
        width: '100%',
        borderRadius: TOKENS.radius.lg,
        overflow: 'hidden',
        marginBottom: TOKENS.spacing.sm,
        ...TOKENS.shadows[colores.isDark ? 'dark' : 'light'].sm,
    },
    gradientBoton: {
        paddingVertical: TOKENS.spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    textoBotonAceptar: {
        fontFamily: FUENTES.display,
        fontSize: TOKENS.typography.fontSize.md,
        color: colores.blanco,
        includeFontPadding: false,
    },
    botonOmitir: {
        paddingVertical: TOKENS.spacing.sm,
        paddingHorizontal: TOKENS.spacing.md,
        alignItems: 'center',
    },
    textoBotonOmitir: {
        fontFamily: FUENTES.regular,
        fontSize: TOKENS.typography.fontSize.md,
        color: colores.textTertiary,
        includeFontPadding: false,
        textDecorationLine: 'underline',
    },
    privacidadContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: TOKENS.spacing.xs,
        marginTop: TOKENS.spacing.md,
        paddingHorizontal: TOKENS.spacing.md,
    },
    privacidadText: {
        fontFamily: FUENTES.regular,
        fontSize: TOKENS.typography.fontSize.xs,
        color: colores.textTertiary,
        textAlign: 'center',
        includeFontPadding: false,
        lineHeight: TOKENS.typography.lineHeight.xs,
        flexShrink: 1,
    },
});
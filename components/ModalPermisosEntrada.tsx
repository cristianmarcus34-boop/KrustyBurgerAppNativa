// components/ModalPermisosEntrada.tsx
import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { DISENO } from '../lib/colores';
import { FUENTES } from '../lib/fuentes';

interface Props {
    visible: boolean;
    onAceptar: () => void;
    onOmitir: () => void;
}

export default function ModalPermisosEntrada({ visible, onAceptar, onOmitir }: Props) {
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
                                colors={[DISENO.colors.accent + '25', DISENO.colors.accentSecondary + '10']}
                                style={styles.iconBackground}
                            >
                                <Text style={styles.iconEmoji} allowFontScaling={false}>
                                    🔔
                                </Text>
                            </LinearGradient>
                            <View style={styles.iconBadge}>
                                <Ionicons name="checkmark-circle" size={20} color="#43A047" />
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
                                    <Ionicons name="bicycle" size={18} color={DISENO.colors.accent} />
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
                                    <Ionicons name="pricetags" size={18} color={DISENO.colors.accent} />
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
                                    <Ionicons name="shield-checkmark" size={18} color="#43A047" />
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
                                colors={[DISENO.colors.accent, DISENO.colors.accentSecondary || DISENO.colors.accent]}
                                style={styles.gradientBoton}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                            >
                                <Ionicons name="notifications" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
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
                            <Ionicons name="lock-closed" size={12} color={DISENO.colors.textTertiary} />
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
        maxWidth: 380,
        maxHeight: '88%',
        ...DISENO.shadow.lg,
        borderWidth: 1,
        borderColor: DISENO.colors.accent + '15',
        overflow: 'hidden',
    },
    scrollContainer: {
        padding: 24,
        alignItems: 'center',
    },
    iconContainer: {
        marginBottom: 18,
        position: 'relative',
    },
    iconBackground: {
        width: 88,
        height: 88,
        borderRadius: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: DISENO.colors.accent + '30',
    },
    iconEmoji: {
        fontSize: 42,
        includeFontPadding: false,
    },
    iconBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: DISENO.colors.surface,
        borderRadius: 12,
        width: 26,
        height: 26,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: DISENO.colors.surface,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
    },
    titulo: {
        fontFamily: FUENTES.display,
        fontSize: 21,
        color: DISENO.colors.text,
        textAlign: 'center',
        marginBottom: 10,
        includeFontPadding: false,
        lineHeight: 27,
    },
    subtitulo: {
        fontFamily: FUENTES.regular,
        fontSize: 13,
        color: DISENO.colors.textSecondary,
        textAlign: 'center',
        lineHeight: 19,
        marginBottom: 20,
        includeFontPadding: false,
        paddingHorizontal: 4,
    },
    beneficiosContainer: {
        width: '100%',
        backgroundColor: DISENO.colors.surfaceHover,
        borderRadius: 16,
        padding: 14,
        marginBottom: 22,
        gap: 14,
    },
    beneficioItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    bulletIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: DISENO.colors.accent + '15',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginTop: 1,
    },
    beneficioTextos: {
        flex: 1,
    },
    beneficioTitulo: {
        fontFamily: FUENTES.display,
        fontWeight: '600',
        fontSize: 13,
        color: DISENO.colors.text,
        includeFontPadding: false,
        marginBottom: 2,
        lineHeight: 17,
    },
    beneficioDetalle: {
        fontFamily: FUENTES.regular,
        fontSize: 12,
        color: DISENO.colors.textSecondary,
        includeFontPadding: false,
        lineHeight: 16,
    },
    botonAceptar: {
        width: '100%',
        borderRadius: 14,
        overflow: 'hidden',
        marginBottom: 10,
        ...DISENO.shadow.sm,
    },
    gradientBoton: {
        paddingVertical: 15,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    textoBotonAceptar: {
        fontFamily: FUENTES.display,
        fontSize: 15,
        color: '#FFFFFF',
        includeFontPadding: false,
    },
    botonOmitir: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        alignItems: 'center',
    },
    textoBotonOmitir: {
        fontFamily: FUENTES.regular,
        fontSize: 13,
        color: DISENO.colors.textTertiary,
        includeFontPadding: false,
        textDecorationLine: 'underline',
    },
    privacidadContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        marginTop: 12,
        paddingHorizontal: 12,
    },
    privacidadText: {
        fontFamily: FUENTES.regular,
        fontSize: 10,
        color: DISENO.colors.textTertiary,
        textAlign: 'center',
        includeFontPadding: false,
        lineHeight: 14,
        flexShrink: 1,
    },
});
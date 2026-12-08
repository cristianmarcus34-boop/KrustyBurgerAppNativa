// components/ModalPermisosCheckout.tsx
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

export default function ModalPermisosCheckout({ visible, onAceptar, onOmitir }: Props) {
    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scroll}
                    >
                        <View style={styles.iconContainer}>
                            <LinearGradient
                                colors={[DISENO.colors.accent + '25', DISENO.colors.accentSecondary + '10']}
                                style={styles.iconBackground}
                            >
                                <Ionicons name="shield-checkmark" size={42} color={DISENO.colors.accent} />
                            </LinearGradient>
                        </View>

                        <Text style={styles.titulo} allowFontScaling={false}>
                            Para que todo salga perfecto 🍔
                        </Text>

                        <Text style={styles.subtitulo} allowFontScaling={false}>
                            Necesitamos 2 permisos para que tu pedido llegue sin problemas.
                            Podés cambiarlos cuando quieras.
                        </Text>

                        <View style={styles.beneficiosContainer}>
                            <View style={styles.beneficioItem}>
                                <View style={styles.bulletIcon}>
                                    <Ionicons name="notifications" size={20} color={DISENO.colors.accent} />
                                </View>
                                <View style={styles.beneficioTextos}>
                                    <Text style={styles.beneficioTitulo} allowFontScaling={false}>
                                        Avisos de tu pedido
                                    </Text>
                                    <Text style={styles.beneficioDetalle} allowFontScaling={false}>
                                        Te avisamos cuando salga, cuando esté cerca y cuando llegue.
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.beneficioItem}>
                                <View style={styles.bulletIcon}>
                                    <Ionicons name="location" size={20} color={DISENO.colors.accent} />
                                </View>
                                <View style={styles.beneficioTextos}>
                                    <Text style={styles.beneficioTitulo} allowFontScaling={false}>
                                        Tu ubicación exacta
                                    </Text>
                                    <Text style={styles.beneficioDetalle} allowFontScaling={false}>
                                        Para que el repartidor llegue sin vueltas y puedas ver el recorrido en el mapa.
                                    </Text>
                                </View>
                            </View>
                        </View>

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
                                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                                <Text style={styles.textoBotonAceptar} allowFontScaling={false}>
                                    Activar y continuar
                                </Text>
                            </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.botonOmitir}
                            onPress={onOmitir}
                            activeOpacity={0.6}
                        >
                            <Text style={styles.textoBotonOmitir} allowFontScaling={false}>
                                Continuar sin permisos
                            </Text>
                        </TouchableOpacity>

                        <View style={styles.privacidadContainer}>
                            <Ionicons name="lock-closed" size={11} color={DISENO.colors.textTertiary} />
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
    scroll: {
        padding: 24,
        alignItems: 'center',
    },
    iconContainer: {
        marginBottom: 18,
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
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TOKENS } from '../lib/colores';
import { useColores } from '../lib/theme';

const beneficios = [
  'Tu amigo gana 500 puntos por registrarse + 500 puntos cuando hace su primera compra',
  'Vos ganás 500 puntos cuando tu amigo hace su primera compra',
  'Los puntos se acreditan cuando el pedido se entrega',
  'Podés invitar hasta 10 amigos por mes',
];

export default function BeneficiosReferidos() {
  const colores = useColores();

  return (
    <View
      style={[
        estilos.contenedor,
        {
          backgroundColor: colores.surface,
          borderColor: colores.border,
        },
      ]}
      accessibilityRole="summary"
    >
      <View style={estilos.encabezado}>
        <Ionicons
          name="gift-outline"
          size={TOKENS.typography.fontSize['2xl']}
          color={colores.accentSecondary}
        />
        <Text
          style={[
            estilos.titulo,
            {
              color: colores.text,
              fontSize: TOKENS.typography.fontSize.lg,
            },
          ]}
        >
          🎁 Invitá a un amigo y ganá 500 puntos
        </Text>
      </View>

      <View style={estilos.lista}>
        {beneficios.map((beneficio) => (
          <View key={beneficio} style={estilos.item}>
            <Ionicons
              name="checkmark-circle"
              size={TOKENS.typography.fontSize.lg}
              color={colores.success}
              style={estilos.icono}
            />
            <Text
              style={[
                estilos.texto,
                {
                  color: colores.textSecondary,
                  fontSize: TOKENS.typography.fontSize.md,
                },
              ]}
            >
              {beneficio}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    borderWidth: 1,
    borderRadius: TOKENS.radius.md,
    padding: TOKENS.spacing.md,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
  },
  titulo: {
    flex: 1,
    fontWeight: TOKENS.typography.fontWeight.bold,
  },
  lista: {
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icono: {
    marginRight: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.xs,
  },
  texto: {
    flex: 1,
    lineHeight: TOKENS.typography.lineHeight.md,
  },
});

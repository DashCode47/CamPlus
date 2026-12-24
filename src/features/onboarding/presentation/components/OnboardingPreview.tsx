import React from 'react';
import { StyleSheet, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { Text } from '../../../../components/ui/Text';
import { OnboardingStep } from '../../domain/entities/onboarding_step.entity';

const Row: React.FC<{ color: string; title: string; meta: string; tag?: string; emoji?: string }> = ({
  color, title, meta, tag, emoji,
}) => (
  <View style={styles.row}>
    {emoji ? (
      <View style={[styles.emojiBox, { backgroundColor: color }]}><Text style={styles.emoji}>{emoji}</Text></View>
    ) : (
      <View style={[styles.bar, { backgroundColor: color }]} />
    )}
    <View style={styles.flex}>
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
    </View>
    {tag ? <Text style={styles.tag}>{tag}</Text> : null}
  </View>
);

/** Small samples of what the app looks like inside, with made-up content. Hidden from screen readers. */
export const OnboardingPreview: React.FC<{ kind: OnboardingStep['preview'] }> = ({ kind }) => (
  <View style={styles.stack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {kind === 'schedule' ? (
      <>
        <Row color={colors.accent} title="Cálculo Diferencial" meta="07:00 – 09:00 · Aula B-203" tag="en 20 min" />
        <Row color="#2F6FDE" title="Física I" meta="09:15 – 11:15 · Laboratorio 2" />
        <Row color="#8E44AD" title="Programación" meta="13:30 – 15:30 · Aula A-104" />
      </>
    ) : kind === 'plans' ? (
      <>
        <Row color="#D1FAE5" emoji="⚽" title="Partido de fútbol" meta="Hoy 17:00 · faltan 3" tag="Unirme" />
        <Row color="#DBEAFE" emoji="📚" title="Repaso de Física" meta="Mañana 10:00 · Biblioteca" tag="Unirme" />
        <Row color="#FEF3C7" emoji="☕" title="Café entre clases" meta="Jueves 11:30 · Cafetería" tag="Unirme" />
      </>
    ) : (
      <View style={styles.confession}>
        <View style={styles.confessionTop}>
          <MaterialCommunityIcons name="incognito" size={24} color={colors.primary} />
          <Text style={styles.title}>Anónimo</Text>
        </View>
        <Text style={styles.confessionText}>
          Llevo todo el semestre sentándome al lado de alguien y todavía no me animo a saludar 🙈
        </Text>
        <Text style={styles.meta}>😂 24   ❤️ 18   💬 9</Text>
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  stack: { gap: 10 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.white },
  bar: { width: 5, height: 40, borderRadius: 3 },
  emojiBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 17 },
  title: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  meta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  tag: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    backgroundColor: colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    overflow: 'hidden',
  },
  confession: { padding: 18, borderRadius: 18, backgroundColor: colors.white, gap: 12 },
  confessionTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confessionText: { fontSize: 17, lineHeight: 24, color: colors.text },
});

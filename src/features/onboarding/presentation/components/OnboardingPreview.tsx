import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { PlanRow } from '../../../events/presentation/components/PlanRow';
import { Plan, PlanCategory } from '../../../events/domain/entities/plan.entity';
import { OnboardingStep } from '../../domain/entities/onboarding_step.entity';

const samplePlan = (plan: Partial<Plan>) => ({ participants: [], ...plan }) as Plan;
const PLANS = [
  samplePlan({ id: 'a', title: 'Partido de fútbol', category: PlanCategory.DEPORTE, startTime: '17:00', locationName: 'Canchas de la ESPE', maxParticipants: 10, participantsCount: 7 }),
  samplePlan({ id: 'b', title: 'Repaso de Física', category: PlanCategory.ESTUDIO, startTime: '18:30', locationName: 'Biblioteca', maxParticipants: 5, participantsCount: 2 }),
];
const nothing = () => {};

/** What the app looks like inside, with made-up content. Hidden from screen readers and not touchable. */
export const OnboardingPreview: React.FC<{ kind: OnboardingStep['preview']; compact?: boolean }> = ({ kind, compact }) => (
  <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {kind === 'schedule' ? (
      <View style={styles.next}>
        <Text style={styles.nextTitle}>Cálculo Diferencial</Text>
        <Text style={styles.nextText}>En 1 h 15 min, aula B-203</Text>
      </View>
    ) : kind === 'plans' ? (
      (compact ? PLANS.slice(0, 1) : PLANS).map(plan => <PlanRow key={plan.id} plan={plan} onPress={nothing} onJoin={nothing} />)
    ) : (
      <View style={styles.window}>
        <Text style={styles.confession}>
          Llevo todo el semestre sentándome al lado de alguien y todavía no me animo a saludar
        </Text>
        <Text style={styles.likes}>A 24 personas les gusta</Text>
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  next: { padding: 18, borderRadius: 6, borderTopRightRadius: 34, backgroundColor: '#FFFFFF' },
  nextTitle: { fontSize: 22, lineHeight: 24, fontWeight: '800', color: valley.tinta },
  nextText: { fontSize: 15, fontWeight: '600', color: valley.selva, marginTop: 4 },
  window: {
    padding: 20,
    gap: 16,
    borderRadius: 4,
    backgroundColor: valley.maiz,
    shadowColor: valley.maiz,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
  },
  confession: { fontSize: 25, lineHeight: 27, fontWeight: '700', color: valley.noche, letterSpacing: -0.2 },
  likes: { fontSize: 15, fontWeight: '700', color: valley.noche },
});

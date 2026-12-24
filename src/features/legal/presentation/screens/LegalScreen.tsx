import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { LegalParams } from '../../../../navigation/types';
import { LEGAL_UPDATED, PRIVACY, TERMS } from '../../legal-texts';
import { Text } from '../../../../components/ui/Text';

/** Términos or Privacidad; reachable before signing up and from the profile. */
export const LegalScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { document } = useRoute<RouteProp<{ Legal: LegalParams }, 'Legal'>>().params;
  const isTerms = document === 'terms';

  return (
    <View style={styles.container}>
      <ScreenHeader title={isTerms ? 'Términos y condiciones' : 'Privacidad'} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 60 }]}>
        <Text style={styles.updated}>Última actualización: {LEGAL_UPDATED}</Text>
        {(isTerms ? TERMS : PRIVACY).map(section => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.title} accessibilityRole="header">{section.title}</Text>
            <Text style={styles.body}>{section.body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  content: { padding: 24 },
  updated: { fontSize: 13, color: '#5F6461' },
  section: { marginTop: 22 },
  title: { fontSize: 17, fontWeight: '700', color: colors.primaryDark, marginBottom: 6 },
  body: { fontSize: 15, lineHeight: 22, color: '#3F4441' },
});

import React, { useRef } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { LegalParams } from '../../../../navigation/types';
import { LEGAL_UPDATED, PRIVACY, TERMS } from '../../legal-texts';

/** Términos or Privacidad, with an index to jump to a section; reachable before signing up and from the profile. */
export const LegalScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { document } = useRoute<RouteProp<{ Legal: LegalParams }, 'Legal'>>().params;
  const isTerms = document === 'terms';
  const sections = isTerms ? TERMS : PRIVACY;
  const scroll = useRef<ScrollView>(null);
  const tops = useRef<Record<string, number>>({});

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={isTerms ? 'Términos y condiciones' : 'Privacidad'}
        caption={`Actualizado el ${LEGAL_UPDATED}`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 24 }]}>
        <View style={styles.index}>
          {sections.map((section, i) => (
            <TouchableOpacity
              key={section.title}
              style={[styles.entry, i > 0 && styles.divider]}
              onPress={() => scroll.current?.scrollTo({ y: (tops.current[section.title] ?? 0) - 12, animated: true })}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Ir a ${section.title}`}>
              <Text style={styles.entryText}>{section.title}</Text>
              <MaterialCommunityIcons name="arrow-down" size={20} color={valley.maiz} />
            </TouchableOpacity>
          ))}
        </View>
        {sections.map(section => (
          <View key={section.title} style={styles.section} onLayout={e => { tops.current[section.title] = e.nativeEvent.layout.y; }}>
            <Text style={styles.title} accessibilityRole="header">{section.title}</Text>
            <Text style={styles.body}>{section.body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  content: { paddingHorizontal: 20 },
  index: { backgroundColor: valley.selva, borderRadius: 4, borderTopRightRadius: 48, paddingHorizontal: 18, paddingVertical: 8, marginBottom: 28 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingVertical: 8, paddingRight: 10 },
  divider: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.18)' },
  entryText: { flex: 1, fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  section: { marginBottom: 26 },
  title: { fontSize: 22, lineHeight: 25, fontWeight: '800', color: valley.tinta, letterSpacing: -0.2, marginBottom: 6 },
  body: { fontSize: 16, lineHeight: 24, color: '#33413A' },
});

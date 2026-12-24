import React, { useEffect, useMemo } from 'react';
import { ActivityIndicator, Linking, RefreshControl, SectionList, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showDialog } from '../../../../components/Dialog';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { byMonth, dayKey } from '../../utils/academic-dates';
import { AcademicDateRow } from '../components/AcademicDateRow';
import { useAcademicDatesStore } from '../store/academic-dates.store';

const OFFICIAL = 'https://www.espe.edu.ec/calendarios-academicos/';

/** Holidays, enrollment and terms still to come, month by month. */
export const AcademicCalendarScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { dates, isLoading, hasLoaded, failed, fetchDates } = useAcademicDatesStore();
  const sections = useMemo(() => byMonth(dates), [dates]);
  const today = dayKey(new Date());

  useEffect(() => { fetchDates(); }, [fetchDates]);

  const openOfficial = () =>
    Linking.openURL(OFFICIAL).catch(() => showDialog('No se pudo abrir el enlace', OFFICIAL));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Fechas de la U" onBack={() => navigation.goBack()} />
      <SectionList
        sections={sections}
        keyExtractor={date => date.id}
        renderItem={({ item }) => <AcademicDateRow date={item} today={today} />}
        renderSectionHeader={({ section }) => (
          <Text style={styles.month} accessibilityRole="header">{section.title}</Text>
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[styles.list, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }]}
        refreshControl={<RefreshControl refreshing={isLoading && hasLoaded} onRefresh={fetchDates} tintColor={valley.selva} colors={[valley.selva]} />}
        ListEmptyComponent={
          !hasLoaded ? (
            <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
          ) : failed ? (
            <LoadError what="el calendario" onRetry={fetchDates} retrying={isLoading} />
          ) : (
            <EmptyState icon="calendar-blank" title="Sin fechas próximas" text="Aparecerán cuando la universidad publique el próximo período." />
          )
        }
        ListFooterComponent={
          dates.length > 0 ? (
            <View style={styles.footer}>
              <Text style={styles.note}>
                Para carreras presenciales del campus Sangolquí. CamPlus no es una app oficial y la universidad puede cambiar estas fechas.
              </Text>
              <TouchableOpacity style={styles.link} onPress={openOfficial} accessibilityRole="link">
                <Text style={styles.linkText}>Ver el calendario oficial</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  list: { paddingHorizontal: 20 },
  loading: { paddingVertical: 60 },
  month: { fontSize: 24, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginTop: 20, marginBottom: 10 },
  footer: { marginTop: 18 },
  note: { fontSize: 14, lineHeight: 20, color: '#4C5A53' },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 15, fontWeight: '600', color: valley.selva, textDecorationLine: 'underline' },
});

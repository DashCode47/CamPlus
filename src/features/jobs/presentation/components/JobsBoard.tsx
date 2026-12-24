import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { JobType, JOB_TYPE_LABELS } from '../../domain/entities/job.entity';
import { useJobStore } from '../store/job.store';
import { SUPPORT_EMAIL } from '../../../legal/legal-texts';
import { showDialog } from '../../../../components/Dialog';
import { JOB_LOOKS } from '../../domain/job-look';
import { JobCard } from './JobCard';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { LoadError } from '../../../../components/LoadError';
import { Text, TextInput } from '../../../../components/ui/Text';
import { Chip } from '../../../../components/ui/Chip';

const FILTERS: Array<{ label: string; value?: JobType }> = [
  { label: 'Todas' },
  { label: JOB_TYPE_LABELS.INTERNSHIP, value: 'INTERNSHIP' },
  { label: JOB_TYPE_LABELS.PART_TIME, value: 'PART_TIME' },
  { label: JOB_TYPE_LABELS.FULL_TIME, value: 'FULL_TIME' },
  { label: JOB_TYPE_LABELS.FREELANCE, value: 'FREELANCE' },
];

/**
 * Job and internship offers, shown as the Empleos view of the Mercado tab
 * (the tab's header and section switcher sit above it).
 */
export const JobsBoard: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { jobs, counts, isLoading, error, fetchJobs, fetchCounts } = useJobStore();
  const [jobType, setJobType] = useState<JobType | undefined>(undefined);
  const [search, setSearch] = useState('');

  const load = useCallback(
    () => fetchJobs({ jobType, search: search.trim() || undefined }),
    [fetchJobs, jobType, search],
  );

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const loadCounts = useCallback(() => fetchCounts(search.trim() || undefined), [fetchCounts, search]);

  useEffect(() => {
    const timer = setTimeout(loadCounts, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [loadCounts, search]);

  const refresh = () => {
    load();
    loadCounts();
  };

  const handlePublish = () => {
    const subject = encodeURIComponent('Oferta para publicar en CamPlus');
    const body = encodeURIComponent('Puesto:\nEmpresa:\nEnlace o correo para postular:\nHasta cuándo:\n');
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`)
      .catch(() => showDialog('No se pudo abrir el correo', `Escríbenos a ${SUPPORT_EMAIL}.`));
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    if (error) {return <LoadError what="las ofertas" onRetry={refresh} />;}
    return search.trim() || jobType ? (
      <EmptyState icon="briefcase-search-outline" title="Ninguna oferta coincide" text="Prueba con otra palabra o mira todas las ofertas." />
    ) : (
      <EmptyState
        icon="briefcase-search-outline"
        title="Aún no hay ofertas publicadas"
        text="Vuelve pronto: aquí aparecerán pasantías y empleos para estudiantes."
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar empleos o prácticas..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}>
          {FILTERS.map(f => (
            <Chip key={f.label} label={counts ? `${f.label} (${counts[f.value ?? 'total']})` : f.label} selected={f.value === jobType} onPress={() => setJobType(f.value)} {...(f.value ? JOB_LOOKS[f.value] : null)} />
          ))}
        </ScrollView>
      </View>

      {isLoading && jobs.length === 0 ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <JobCard job={item} />}
          contentContainerStyle={[styles.list, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 20 }]}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListFooterComponent={
            <TouchableOpacity style={styles.publishCard} onPress={handlePublish} activeOpacity={0.85} accessibilityRole="button">
              <View style={styles.flex}>
                <Text style={styles.publishTitle}>¿Sabes de una vacante?</Text>
                <Text style={styles.publishText}>Envíanosla y la publicamos gratis.</Text>
              </View>
              <MaterialCommunityIcons name="arrow-right" size={24} color={colors.white} />
            </TouchableOpacity>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  // Same search box and filter chips as the Productos view of Mercado.
  flex: { flex: 1 },
  container: {
    flex: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 6,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    alignSelf: 'stretch',
    color: valley.tinta,
    paddingVertical: 0,
  },
  filters: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  loader: {
    marginTop: 40,
  },
  list: { paddingHorizontal: 20, paddingTop: 4, flexGrow: 1, gap: 20 },
  publishCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 20,
    borderRadius: 4,
    borderBottomRightRadius: 34,
    backgroundColor: valley.noche,
  },
  publishTitle: { fontSize: 20, lineHeight: 22, fontWeight: '800', color: colors.white },
  publishText: { fontSize: 14, lineHeight: 19, color: '#D9D6F5', marginTop: 4 },
});

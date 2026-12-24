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
import { colors } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { JobType, JOB_TYPE_LABELS } from '../../domain/entities/job.entity';
import { useJobStore } from '../store/job.store';
import { JobCard } from './JobCard';
import { Text, TextInput } from '../../../../components/ui/Text';
import { Chip } from '../../../../components/ui/Chip';

// Contact for companies that want to publish an offer (paid listing).
const PUBLISH_CONTACT_EMAIL = 'empresas@camplus.app';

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
  const { jobs, isLoading, error, fetchJobs } = useJobStore();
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

  const handlePublish = () => {
    const subject = encodeURIComponent('Quiero publicar una oferta en CamPlus');
    Linking.openURL(`mailto:${PUBLISH_CONTACT_EMAIL}?subject=${subject}`).catch(() => {});
  };

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.empty}>
        <MaterialCommunityIcons name="briefcase-search-outline" size={56} color="#ccc" />
        <Text style={styles.emptyTitle}>
          {error ? 'No se pudieron cargar las ofertas' : 'Aún no hay ofertas publicadas'}
        </Text>
        <Text style={styles.emptyText}>
          {error ? 'Desliza hacia abajo para reintentar.' : 'Vuelve pronto: aquí aparecerán pasantías y empleos para estudiantes.'}
        </Text>
      </View>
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
            <Chip key={f.label} label={f.label} selected={f.value === jobType} onPress={() => setJobType(f.value)} />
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
              onRefresh={load}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListFooterComponent={
            <TouchableOpacity style={styles.publishCard} onPress={handlePublish} activeOpacity={0.85}>
              <MaterialCommunityIcons name="bullhorn-outline" size={22} color={colors.primary} />
              <View style={styles.flex}>
                <Text style={styles.publishTitle}>¿Tu empresa busca talento?</Text>
                <Text style={styles.publishText}>Publica tu oferta y llega a estudiantes de la zona.</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color="#bbb" />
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
    borderRadius: 12,
    marginHorizontal: 20,
    paddingHorizontal: 16,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#131413',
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
  list: {
    paddingHorizontal: 20,
    flexGrow: 1,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  publishCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: '#F0F7F4',
  },
  publishTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  publishText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
});

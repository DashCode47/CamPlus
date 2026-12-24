import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Linking, Alert } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { analytics } from '../../../../services/analytics.service';
import { JobPosting, JOB_MODALITY_LABELS, JOB_TYPE_LABELS } from '../../domain/entities/job.entity';
import { Text } from '../../../../components/ui/Text';
import { cardSummary } from '../../../../core/utils/a11y';

interface JobCardProps {
  job: JobPosting;
}

const daysLeft = (expiresAt?: string | null): number | null => {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

export const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const [expanded, setExpanded] = useState(false);
  const remaining = daysLeft(job.expiresAt);

  useEffect(() => {
    analytics.trackImpression('JOB', job.id);
  }, [job.id]);

  const toggle = () => {
    if (!expanded) analytics.trackClick('JOB', job.id);
    setExpanded(prev => !prev);
  };

  const handleApply = () => {
    analytics.trackContact('JOB', job.id);
    if (job.applyUrl) {
      Linking.openURL(job.applyUrl).catch(() => Alert.alert('Postular', job.applyUrl ?? ''));
    } else if (job.contactEmail) {
      const subject = encodeURIComponent(`Postulación: ${job.title} (vía CamPlus)`);
      Linking.openURL(`mailto:${job.contactEmail}?subject=${subject}`).catch(() =>
        Alert.alert('Postular', job.contactEmail ?? ''),
      );
    } else {
      Alert.alert('Postular', 'Esta oferta no tiene un enlace de postulación.');
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, job.isFeatured && styles.cardFeatured]}
      onPress={toggle}
      accessible={false}
      activeOpacity={0.9}>
      <View
        style={styles.header}
        {...cardSummary(`${job.title}, ${job.company}${job.isFeatured ? ', destacado' : ''}. ${expanded ? 'Toca para cerrar' : 'Toca para ver más'}`, toggle)}>
        {job.companyLogo ? (
          <Image source={{ uri: job.companyLogo }} style={styles.logo} />
        ) : (
          <View style={[styles.logo, styles.logoPlaceholder]}>
            <MaterialCommunityIcons name="domain" size={22} color={colors.primary} />
          </View>
        )}
        <View style={styles.headerText}>
          <Text style={styles.title} numberOfLines={2}>
            {job.title}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {job.company}
          </Text>
        </View>
        {job.isFeatured && (
          <View style={styles.featuredBadge}>
            <MaterialCommunityIcons name="star" size={11} color={colors.primaryDark} />
            <Text style={styles.featuredText}>Destacado</Text>
          </View>
        )}
      </View>

      <View style={styles.tags}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{JOB_TYPE_LABELS[job.jobType]}</Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{JOB_MODALITY_LABELS[job.modality]}</Text>
        </View>
        {job.location ? (
          <View style={styles.tagPlain}>
            <MaterialCommunityIcons name="map-marker-outline" size={12} color={colors.textMuted} />
            <Text style={styles.tagPlainText}>{job.location}</Text>
          </View>
        ) : null}
        {job.salary ? (
          <View style={styles.tagPlain}>
            <MaterialCommunityIcons name="cash" size={12} color={colors.textMuted} />
            <Text style={styles.tagPlainText}>{job.salary}</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.description} numberOfLines={expanded ? undefined : 2}>
        {job.description}
      </Text>

      {expanded && (
        <View style={styles.expanded}>
          {job.careers.length > 0 && (
            <Text style={styles.careers}>Carreras: {job.careers.join(', ')}</Text>
          )}
          {remaining !== null && (
            <Text style={styles.expires}>
              {remaining === 0 ? 'Cierra hoy' : `Cierra en ${remaining} día${remaining === 1 ? '' : 's'}`}
            </Text>
          )}
          <TouchableOpacity style={styles.applyButton} onPress={handleApply} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Enviar">
            <MaterialCommunityIcons name="send" size={16} color={colors.white} />
            <Text style={styles.applyText}>Postular</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  cardFeatured: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  logoPlaceholder: {
    backgroundColor: '#F0F7F4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  company: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  featuredText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  tag: {
    backgroundColor: '#E8F2ED',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  tagPlain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 3,
  },
  tagPlainText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  description: {
    fontSize: 13,
    color: '#555',
    lineHeight: 19,
    marginTop: 10,
  },
  expanded: {
    marginTop: 10,
    gap: 6,
  },
  careers: {
    fontSize: 12,
    color: '#666',
  },
  expires: {
    fontSize: 12,
    color: colors.error,
    fontWeight: '600',
  },
  applyButton: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
  },
  applyText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
});

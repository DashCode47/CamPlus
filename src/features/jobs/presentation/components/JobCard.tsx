import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Linking } from 'react-native';
import { analytics } from '../../../../services/analytics.service';
import { JobPosting, JOB_MODALITY_LABELS, JOB_TYPE_LABELS } from '../../domain/entities/job.entity';
import { Text } from '../../../../components/ui/Text';
import { cardSummary } from '../../../../core/utils/a11y';
import { seedFrom } from '../../../events/presentation/posters/poster-art';
import { JOB_LOOKS } from '../../domain/job-look';
import { TearStrips } from './TearStrips';
import { showDialog } from '../../../../components/Dialog';


interface JobCardProps {
  job: JobPosting;
}

const daysLeft = (expiresAt?: string | null): number | null => {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

/** An offer as a flyer on the board, with strips to tear off. */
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
      Linking.openURL(job.applyUrl).catch(() => showDialog('Postular', job.applyUrl ?? ''));
    } else if (job.contactEmail) {
      const subject = encodeURIComponent(`Postulación: ${job.title} (vía CamPlus)`);
      Linking.openURL(`mailto:${job.contactEmail}?subject=${subject}`).catch(() =>
        showDialog('Postular', job.contactEmail ?? ''),
      );
    } else {
      showDialog('Postular', 'Esta oferta no tiene un enlace de postulación.');
    }
  };

  const look = JOB_LOOKS[job.jobType] ?? JOB_LOOKS.FREELANCE;
  const facts = [
    JOB_TYPE_LABELS[job.jobType],
    job.sourceName ? null : JOB_MODALITY_LABELS[job.modality].toLowerCase(),
    job.location,
    job.sourceName ? `vía ${job.sourceName}` : null,
  ].filter(Boolean).join(', ');
  const closing = remaining === null ? null : remaining === 0 ? 'Cierra hoy' : `Cierra en ${remaining} día${remaining === 1 ? '' : 's'}`;

  return (
    <View>
      <TouchableOpacity
        style={[styles.flyer, { backgroundColor: look.color }]}
        onPress={toggle}
        accessible={false}
        activeOpacity={0.92}>
        <View
          style={styles.header}
          {...cardSummary(
            `${job.title}, ${job.company}, ${facts}${job.salary ? `, ${job.salary}` : ''}${job.isFeatured ? ', destacado' : ''}. ${expanded ? 'Toca para cerrar' : 'Toca para ver más'}`,
            toggle,
          )}>
          <View style={styles.headerText}>
            <Text style={[styles.company, { color: look.ink }]} numberOfLines={1}>
              {job.company}{job.isFeatured ? ' · Destacado' : ''}
            </Text>
            <Text style={[styles.title, { color: look.ink }]} numberOfLines={expanded ? undefined : 3}>{job.title}</Text>
          </View>
          {job.companyLogo ? <Image source={{ uri: job.companyLogo }} style={styles.logo} /> : null}
        </View>
        {job.salary ? <Text style={[styles.salary, { color: look.ink }]}>{job.salary}</Text> : null}
        <Text style={[styles.facts, { color: look.ink }]}>{facts}</Text>
        <Text style={[styles.description, { color: look.ink }]} numberOfLines={expanded ? undefined : 2}>
          {job.description}
        </Text>
        {expanded && job.careers.length > 0 ? (
          <Text style={[styles.facts, { color: look.ink }]}>Carreras: {job.careers.join(', ')}</Text>
        ) : null}
        {closing && (expanded || (remaining ?? 99) <= 7) ? (
          <Text style={[styles.facts, { color: look.ink }]}>{closing}</Text>
        ) : null}
      </TouchableOpacity>
      <TearStrips
        color={look.color}
        ink={look.ink}
        taken={seedFrom(job.id)}
        accessibilityLabel={`Postular a ${job.title}`}
        onTear={handleApply}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flyer: { borderTopLeftRadius: 4, borderTopRightRadius: 34, padding: 20, paddingBottom: 18 },
  header: { flexDirection: 'row', gap: 12 },
  headerText: { flex: 1, gap: 6 },
  company: { fontSize: 14, fontWeight: '700' },
  title: { fontSize: 28, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  logo: { width: 52, height: 52, borderRadius: 4, borderTopRightRadius: 20, backgroundColor: '#FFFFFF' },
  salary: { fontSize: 20, fontWeight: '800', marginTop: 12 },
  facts: { fontSize: 14, fontWeight: '700', marginTop: 8 },
  description: { fontSize: 15, lineHeight: 21, marginTop: 8 },
});

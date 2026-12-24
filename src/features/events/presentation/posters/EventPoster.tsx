import React, { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { Event } from '../../domain/entities/event.entity';
import { ART_SIZE, paletteFor, posterPaths } from './poster-art';

/** The poster's picture: the event's photo or, without one, art generated from its id. Fills its parent. */
export const PosterArt: React.FC<{ id: string; imageUrl: string | null }> = ({ id, imageUrl }) => {
  const paths = useMemo(() => (imageUrl ? [] : posterPaths(id)), [id, imageUrl]);
  if (imageUrl) {
    return <Image source={{ uri: imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />;
  }
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: paletteFor(id).background }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ART_SIZE} ${ART_SIZE}`} preserveAspectRatio="xMidYMid slice">
        {paths.map(p => <Path key={p.color} d={p.d} fill={p.color} />)}
      </Svg>
    </View>
  );
};

interface Props {
  event: Event;
  /** "Social, 18:00, Auditorio" */
  details: string;
  width: number;
}

/** An event as a street poster: picture, date and a band with the title. */
export const EventPoster: React.FC<Props> = ({ event, details, width }) => {
  const { background, ink } = paletteFor(event.id);
  const date = new Date(event.startTime);
  // A poster being made may have no date yet.
  const dated = !Number.isNaN(date.getTime());
  const tag = !event.isAccepted ? 'En revisión' : event.isFeatured ? 'Destacado' : null;
  return (
    <View style={[styles.poster, { width, backgroundColor: background }]}>
      <View style={{ height: width }}>
        <PosterArt id={event.id} imageUrl={event.imageUrl} />
        {/* The generated art already leaves this corner free. */}
        <View style={[styles.date, event.imageUrl ? { backgroundColor: background } : null]}>
          <Text style={[styles.day, { color: ink }]} allowFontScaling={false}>{dated ? date.getDate() : '?'}</Text>
          <Text style={[styles.month, { color: ink }]} allowFontScaling={false}>
            {dated ? date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '') : ''}
          </Text>
        </View>
        {tag ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{tag}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.band}>
        <Text style={[styles.title, { color: ink }]} numberOfLines={3}>{event.title}</Text>
        <Text style={[styles.details, { color: ink }]} numberOfLines={1}>{details}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  poster: { borderRadius: 4, overflow: 'hidden' },
  date: {
    position: 'absolute',
    left: 0,
    top: 0,
    minWidth: 96,
    paddingLeft: 18,
    paddingRight: 16,
    paddingTop: 8,
    paddingBottom: 8,
    borderBottomRightRadius: 48,
  },
  day: { fontSize: 50, lineHeight: 48, fontWeight: '800', letterSpacing: -2 },
  month: { fontSize: 19, lineHeight: 20, fontWeight: '700', marginTop: -4 },
  tag: { position: 'absolute', right: 0, bottom: 14, backgroundColor: valley.papel, paddingHorizontal: 12, paddingVertical: 6 },
  tagText: { fontSize: 13, fontWeight: '700', color: valley.tinta },
  band: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18, minHeight: 112, justifyContent: 'space-between' },
  title: { fontSize: 28, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  details: { fontSize: 14, fontWeight: '600', marginTop: 8 },
});

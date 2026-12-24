import React from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { Banner } from '../../../marketing/domain/entities/banner.entity';

const WIDTH = 224;
const GAP = 22;
/** Taped up by hand, so no two hang the same. */
const TILTS = ['-1.6deg', '1.2deg', '-0.7deg', '1.8deg'];
const TAPES = [valley.maiz, valley.cielo, valley.buganvilla];

interface Props {
  banners: Banner[];
  onPress: (banner: Banner) => void;
}

/** Sponsored banners as posters taped to a campus wall. The artwork is never covered. */
export const SponsorWall: React.FC<Props> = ({ banners, onPress }) => (
  <View style={styles.wall}>
    <Text style={styles.heading} accessibilityRole="header">Destacados</Text>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      snapToInterval={WIDTH + GAP}
      decelerationRate="fast">
      {banners.map((banner, i) => {
        const linked = !!banner.linkUrl;
        return (
          // Without a link it does not react to the touch, but the tap still counts for its sponsor.
          <TouchableOpacity
            key={banner.id}
            style={[styles.poster, { transform: [{ rotate: TILTS[i % TILTS.length] }] }]}
            activeOpacity={linked ? 0.88 : 1}
            onPress={() => onPress(banner)}
            accessibilityRole={linked ? 'link' : 'image'}
            accessibilityLabel={banner.sponsorName ? `Patrocinado por ${banner.sponsorName}` : 'Destacado'}>
            <View style={styles.art}>
              {banner.imageUrl ? (
                <Image source={{ uri: banner.imageUrl }} style={styles.image} resizeMode="cover" />
              ) : (
                <MaterialCommunityIcons name="bullhorn" size={150} color={valley.maiz} style={styles.noImage} />
              )}
            </View>
            {banner.sponsorName || linked ? (
              <View style={styles.strip}>
                <View style={styles.sponsor}>
                  {banner.sponsorName ? (
                    <>
                      <Text style={styles.label}>Patrocinado por</Text>
                      <Text style={styles.name} numberOfLines={2}>{banner.sponsorName}</Text>
                    </>
                  ) : null}
                </View>
                {linked ? (
                  <View style={styles.more}>
                    <Text style={styles.moreText}>Ver más</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
            <View style={[styles.tape, { backgroundColor: TAPES[i % TAPES.length] }]} />
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  // Starts right where the night of the confessions ends.
  wall: { backgroundColor: '#D8E4DE', paddingTop: 24, marginTop: -32, marginBottom: 28 },
  heading: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, paddingHorizontal: 22 },
  // Room for the tape and the tilt, which a horizontal list would cut.
  row: { alignItems: 'flex-start', gap: GAP, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 30 },
  poster: {
    width: WIDTH,
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
    shadowColor: valley.tinta,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  art: { height: 270, overflow: 'hidden', backgroundColor: valley.selva },
  image: { width: '100%', height: '100%' },
  noImage: { position: 'absolute', right: -20, bottom: -14 },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingTop: 8, paddingHorizontal: 4 },
  sponsor: { flex: 1 },
  label: { fontSize: 13, lineHeight: 16, color: '#4C5A53' },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '700', color: valley.tinta },
  more: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 4, borderTopRightRadius: 16, backgroundColor: valley.selva },
  moreText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  tape: { position: 'absolute', top: -11, alignSelf: 'center', width: 74, height: 22, opacity: 0.9, transform: [{ rotate: '-3deg' }] },
});

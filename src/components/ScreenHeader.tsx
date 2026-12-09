import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../config/colors';

/**
 * The one header for every screen:
 *
 *   [ ← ]        CAMPLUS        [ action ]
 *              Screen title
 *
 * - Handles the top safe area itself: the screen's root must be a plain View,
 *   not a SafeAreaView (that would add the notch space twice).
 * - Tab screens pass no `onBack`; pushed screens pass `onBack`.
 * - Both side slots always take the same width, so the title stays centered.
 */

export const HEADER_SIDE = 40;

interface ScreenHeaderProps {
  title: string;
  /** Optional short line under the title (e.g. "Nadie sabe quién eres"). */
  caption?: string;
  onBack?: () => void;
  /** Usually one <HeaderButton />. */
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, caption, onBack, right, style }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }, style]}>
      <View style={styles.side}>
        {onBack ? <HeaderButton icon="arrow-left" onPress={onBack} accessibilityLabel="Volver" /> : null}
      </View>
      <View style={styles.center}>
        <Text style={styles.brand}>CAMPLUS</Text>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {caption ? (
          <Text style={styles.caption} numberOfLines={1}>
            {caption}
          </Text>
        ) : null}
      </View>
      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
};

interface HeaderButtonProps {
  icon: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Small dot or number on the button (e.g. pending reports). */
  badge?: number;
}

export const HeaderButton: React.FC<HeaderButtonProps> = ({ icon, onPress, accessibilityLabel, badge }) => (
  <TouchableOpacity
    style={styles.button}
    onPress={onPress}
    hitSlop={6}
    activeOpacity={0.8}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}>
    <MaterialCommunityIcons name={icon} size={22} color={colors.primary} />
    {badge ? (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
      </View>
    ) : null}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  side: { width: HEADER_SIDE, alignItems: 'flex-start' },
  sideRight: { alignItems: 'flex-end' },
  center: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  brand: {
    fontSize: 10,
    fontFamily: 'LeagueSpartan-Black',
    color: `${colors.primary}99`,
    letterSpacing: 2,
  },
  title: {
    fontSize: 22,
    fontFamily: 'LeagueSpartan-Bold',
    color: colors.primaryDark,
    marginTop: 1,
  },
  caption: {
    fontSize: 12,
    fontFamily: 'LeagueSpartan-Medium',
    color: '#7C8A84',
    marginTop: 2,
  },
  button: {
    width: HEADER_SIDE,
    height: HEADER_SIDE,
    borderRadius: HEADER_SIDE / 2,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#E74C3C',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '800' },
});

import React from 'react';
import { View, StyleSheet, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../config/colors';
import { MAX_SCALE_CONTROL, Text } from './ui/Text';

/**
 * The one header for every screen:
 *
 *   Tab screens:     Big title              [ left ] [ right ]
 *   Pushed screens:  [ ← ]  Screen title           [ right ]
 *
 * - Handles the top safe area itself: the screen's root must be a plain View,
 *   not a SafeAreaView (that would add the notch space twice).
 * - Tab screens pass no `onBack`; pushed screens pass `onBack`.
 */

export const HEADER_SIDE = 44;

interface ScreenHeaderProps {
  title: string;
  /** Optional short line under the title (e.g. "Nadie sabe quién eres"). */
  caption?: string;
  onBack?: () => void;
  /** Second action, for tab screens that need two. */
  left?: React.ReactNode;
  /** Usually one <HeaderButton />. */
  right?: React.ReactNode;
  /** On a night background. */
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, caption, onBack, left, right, dark, style }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }, style]}>
      {onBack ? <HeaderButton icon="arrow-left" onPress={onBack} accessibilityLabel="Volver" /> : null}
      <View style={styles.titles}>
        <Text
          style={[onBack ? styles.title : styles.tabTitle, dark && styles.textDark]}
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_SCALE_CONTROL}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          accessibilityRole="header">
          {title}
        </Text>
        {caption ? (
          <Text style={[styles.caption, dark && styles.textDark]} numberOfLines={1}>
            {caption}
          </Text>
        ) : null}
      </View>
      {left}
      {right}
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
    <MaterialCommunityIcons name={icon} size={22} color={valley.selva} />
    {badge ? (
      <View style={styles.badge}>
        <Text style={styles.badgeText} maxFontSizeMultiplier={1}>{badge > 9 ? '9+' : badge}</Text>
      </View>
    ) : null}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  // Same height with or without a button, so what is below never moves.
  titles: { flex: 1, minHeight: HEADER_SIDE, justifyContent: 'center' },
  tabTitle: { fontSize: 34, fontWeight: '800', color: valley.tinta, letterSpacing: -0.6 },
  title: { fontSize: 23, fontWeight: '800', color: valley.tinta, letterSpacing: -0.2 },
  caption: { fontSize: 13, fontWeight: '500', color: '#4C5A53' },
  textDark: { color: colors.white },
  button: {
    width: HEADER_SIDE,
    height: HEADER_SIDE,
    borderRadius: 6,
    borderTopRightRadius: HEADER_SIDE / 2,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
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

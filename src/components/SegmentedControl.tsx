import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, StyleSheet, TouchableOpacity, View, StyleProp, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../config/colors';
import { MAX_SCALE_CONTROL, Text } from './ui/Text';

export interface Segment<K extends string> {
  key: K;
  label: string;
  icon?: string;
  /** Small number shown after the label (e.g. how many benefits there are). */
  count?: number;
}

interface SegmentedControlProps<K extends string> {
  segments: Segment<K>[];
  value: K;
  onChange: (key: K) => void;
  /** On a night background. */
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Two to four options with a pill that slides to the selected one.
 * Built on the core Animated API (native driver), no extra dependencies.
 */
export function SegmentedControl<K extends string>({ segments, value, onChange, dark, style }: SegmentedControlProps<K>) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, segments.findIndex(s => s.key === value));
  const position = useRef(new Animated.Value(index)).current;
  const segmentWidth = width ? (width - PADDING * 2) / segments.length : 0;
  // Three or more options: no icons and smaller text, so labels fit on narrow phones.
  const compact = segments.length >= 3;

  useEffect(() => {
    Animated.spring(position, {
      toValue: index,
      useNativeDriver: true,
      tension: 180,
      friction: 20,
    }).start();
  }, [index, position]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View style={[styles.track, dark && styles.trackDark, style]} onLayout={onLayout} accessibilityRole="tablist">
      {segmentWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
            dark && styles.pillDark,
            {
              width: segmentWidth,
              transform: [{ translateX: Animated.multiply(position, segmentWidth) }],
            },
          ]}
        />
      )}
      {segments.map(segment => {
        const active = segment.key === value;
        return (
          <TouchableOpacity
            key={segment.key}
            style={[styles.segment, compact && styles.segmentCompact]}
            onPress={() => onChange(segment.key)}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={segment.label}>
            {segment.icon && !compact ? (
              <MaterialCommunityIcons
                name={segment.icon}
                size={18}
                color={active ? colors.white : valley.selva}
              />
            ) : null}
            <Text
              style={[styles.label, compact && styles.labelCompact, active && styles.labelActive, dark && (active ? styles.labelActiveDark : styles.labelDark)]}
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_SCALE_CONTROL}
              adjustsFontSizeToFit
              minimumFontScale={0.85}>
              {segment.label}
            </Text>
            {segment.count !== undefined ? (
              <View style={[styles.count, (active || dark) && styles.countActive]}>
                <Text style={[styles.countText, (active || dark) && styles.countTextActive]} maxFontSizeMultiplier={1}>{segment.count}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const PADDING = 4;
const HEIGHT = 48;

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    height: HEIGHT,
    padding: PADDING,
    borderRadius: 6,
    borderTopRightRadius: HEIGHT / 2,
    backgroundColor: '#E1E9E6',
  },
  trackDark: { backgroundColor: '#2A2660' },
  pill: {
    position: 'absolute',
    top: PADDING,
    left: PADDING,
    bottom: PADDING,
    borderRadius: 4,
    borderTopRightRadius: (HEIGHT - PADDING * 2) / 2,
    backgroundColor: valley.selva,
  },
  pillDark: { backgroundColor: valley.maiz },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentCompact: {
    gap: 4,
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  labelCompact: {
    fontSize: 14,
  },
  labelActive: {
    color: colors.white,
  },
  labelDark: { color: '#E4E2F7' },
  labelActiveDark: { color: valley.noche },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.primary}1F`,
  },
  countActive: {
    backgroundColor: colors.accent,
  },
  countText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  countTextActive: {
    color: colors.primaryDark,
  },
});

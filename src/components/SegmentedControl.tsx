import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, StyleSheet, Text, TouchableOpacity, View, StyleProp, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../config/colors';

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
  style?: StyleProp<ViewStyle>;
}

/**
 * Two to four options with a pill that slides to the selected one.
 * Built on the core Animated API (native driver), no extra dependencies.
 */
export function SegmentedControl<K extends string>({ segments, value, onChange, style }: SegmentedControlProps<K>) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, segments.findIndex(s => s.key === value));
  const position = useRef(new Animated.Value(index)).current;
  const segmentWidth = width ? (width - PADDING * 2) / segments.length : 0;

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
    <View style={[styles.track, style]} onLayout={onLayout} accessibilityRole="tablist">
      {segmentWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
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
            style={styles.segment}
            onPress={() => onChange(segment.key)}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={segment.label}>
            {segment.icon ? (
              <MaterialCommunityIcons
                name={segment.icon}
                size={18}
                color={active ? colors.white : colors.primary}
              />
            ) : null}
            <Text style={[styles.label, active && styles.labelActive]}>{segment.label}</Text>
            {segment.count !== undefined ? (
              <View style={[styles.count, active && styles.countActive]}>
                <Text style={[styles.countText, active && styles.countTextActive]}>{segment.count}</Text>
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
    borderRadius: HEIGHT / 2,
    backgroundColor: `${colors.primary}12`,
  },
  pill: {
    position: 'absolute',
    top: PADDING,
    left: PADDING,
    bottom: PADDING,
    borderRadius: (HEIGHT - PADDING * 2) / 2,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  labelActive: {
    color: colors.white,
  },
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

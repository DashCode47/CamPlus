import React, { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

export const AWNING_HEIGHT = 40;
const STRIPES = 11;

interface Props {
  /** The stall's color; changing it drops a new awning. */
  color: string;
}

/** The striped awning of the stall. The products slide under it. */
export const Awning: React.FC<Props> = ({ color }) => {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const open = useSharedValue(1);

  useEffect(() => {
    if (reduced) {return;}
    open.value = 0.35;
    open.value = withSpring(1, { damping: 9, stiffness: 170 });
  }, [color, open, reduced]);

  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: open.value }] }));
  const w = width / STRIPES;
  const drop = AWNING_HEIGHT - w / 2;
  const stripes = (from: number) => {
    let d = '';
    for (let i = from; i < STRIPES; i += 2) {
      d += `M${i * w} 0h${w}v${drop}a${w / 2} ${w / 2} 0 0 1 ${-w} 0z`;
    }
    return d;
  };

  return (
    <Animated.View style={[styles.awning, style]} pointerEvents="none">
      <Svg width={width} height={AWNING_HEIGHT}>
        <Path d={stripes(0)} fill={color} />
        <Path d={stripes(1)} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  awning: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: AWNING_HEIGHT,
    transformOrigin: 'top',
    shadowColor: '#04130C',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
  },
});

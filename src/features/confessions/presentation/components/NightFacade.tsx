import React from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { valley } from '../../../../config/colors';

const COLUMNS = 11;
const ORDER = [7, 2, 15, 10, 20, 4, 13, 18, 0, 9, 16, 5, 21, 12];

/** Two rows of small windows; as many are lit as there are confessions (up to 14). */
export const NightFacade: React.FC<{ lit: number }> = ({ lit }) => {
  const { width } = useWindowDimensions();
  const cell = width / COLUMNS;
  const on = new Set(ORDER.slice(0, lit));
  return (
    <Svg width={width} height={cell * 2.3} style={styles.facade}>
      {Array.from({ length: COLUMNS * 2 }, (_, i) => (
        <Rect
          key={i}
          x={(i % COLUMNS) * cell + cell * 0.2}
          y={Math.floor(i / COLUMNS) * cell * 1.1 + cell * 0.35}
          width={cell * 0.6}
          height={cell * 0.75}
          rx={1.5}
          fill={on.has(i) ? valley.maiz : '#2A2660'}
        />
      ))}
    </Svg>
  );
};

const SHAPES = [
  'M0 64V58A20 20 0 0 1 14 39V34A12 13 0 1 1 30 34V39A20 20 0 0 1 44 58V64Z', // someone up late
  'M4 64Q4 40 22 40L25 28 32 35 39 28V46Q41 64 36 64Z', // a cat
  'M10 64V48H34V64ZM21 48Q4 34 9 18 20 28 21 48 34 28 41 24 38 42 21 48Z', // a plant
];

/** What can be seen behind the window. Decorative. */
export const Silhouette: React.FC<{ kind: number }> = ({ kind }) => (
  <Svg width={44} height={64} viewBox="0 0 44 64" accessible={false}>
    <Path d={SHAPES[kind % SHAPES.length]} fill={valley.noche} />
  </Svg>
);

const styles = StyleSheet.create({ facade: { alignSelf: 'stretch' } });

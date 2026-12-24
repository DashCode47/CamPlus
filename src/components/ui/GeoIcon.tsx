import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** Icons of the identity: quarter circles, triangles and circles in two colors. 30x30. */
const ICONS = {
  home: ['M2 26 12 8 18 18 22 12 28 26Z', 'M23 2A4 4 0 1 1 23 10 4 4 0 0 1 23 2Z'],
  events: [
    'M3 27V15A12 12 0 0 1 15 27ZM8 3.5A4.5 4.5 0 1 1 8 12.5 4.5 4.5 0 0 1 8 3.5Z',
    'M27 27V15A12 12 0 0 0 15 27ZM22 3.5A4.5 4.5 0 1 1 22 12.5 4.5 4.5 0 0 1 22 3.5Z',
  ],
  marketplace: ['M3 4H15V10A6 6 0 0 1 3 10ZM5 18H25V27H5Z', 'M15 4H27V10A6 6 0 0 1 15 10Z'],
  posts: ['M2 7H18V11A2 2 0 0 0 18 15V23H2V17.500A2.500 2.500 0 0 0 2 12.500Z', 'M20 7H28V12.500A2.500 2.500 0 0 0 28 17.500V23H20Z'],
  rides: ['M2 21V14H7A8 8 0 0 1 23 14H28V21Z', 'M9 18A4 4 0 1 1 9 26 4 4 0 0 1 9 18ZM21 18A4 4 0 1 1 21 26 4 4 0 0 1 21 18Z'],
} as const;

export type GeoIconName = keyof typeof ICONS;

export const GeoIcon: React.FC<{ name: GeoIconName; size?: number; color: string; accent: string }> = ({
  name, size = 28, color, accent,
}) => (
  <Svg width={size} height={size} viewBox="0 0 30 30" accessible={false}>
    <Path d={ICONS[name][0]} fill={color} />
    <Path d={ICONS[name][1]} fill={accent} />
  </Svg>
);

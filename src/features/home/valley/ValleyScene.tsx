import React, { useMemo } from 'react';
import {
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  LinearGradient,
  Path,
  Rect,
  interpolateColors,
  vec,
} from '@shopify/react-native-skia';
import { Extrapolation, SharedValue, interpolate, useDerivedValue } from 'react-native-reanimated';
import { valley } from '../../../config/colors';
import { ClassStop, HOURS, PALETTE, SCENE_HEIGHT, SCENE_WIDTH, SKY_BLEND, SUNSET, pathFor, pointAt } from './valley-scene';

const TILE = 42.5;
const FIELD_TOP = 440;

/** The crop fields: quarter circles and triangles on a grid, the shapes the whole identity uses. */
const fields = (() => {
  const paths = { baseMiddle: '', baseNear: '', shapeField: '', shapeMiddle: '' };
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * TILE;
      const y = FIELD_TOP + row * TILE;
      const odd = (col + row) % 2 === 1;
      const t = TILE;
      const shape = [
        `M${x} ${y}h${t}a${t} ${t} 0 0 1 ${-t} ${t}z`,
        `M${x} ${y + t}v${-t}a${t} ${t} 0 0 1 ${t} ${t}z`,
        `M${x} ${y + t}h${t}v${-t}z`,
        `M${x + t} ${y}v${t}a${t} ${t} 0 0 1 ${-t} ${-t}z`,
      ][(col * 3 + row * 5) % 4];
      // Half a point of overlap hides the seams between tiles.
      const base = `M${x} ${y}h${t + 0.5}v${t + 0.5}h${-(t + 0.5)}z`;
      paths[odd ? 'baseMiddle' : 'baseNear'] += base;
      paths[odd ? 'shapeField' : 'shapeMiddle'] += shape;
    }
  }
  return paths;
})();

// None behind the text, where they would look like accents and dots.
const STARS = Array.from({ length: 64 }, (_, i) => ({ x: (i * 83) % 340, y: (i * 47) % 290, r: i % 5 ? 0.9 : 1.7 }))
  .filter(s => s.y > 188 || (s.x > 330 && s.y > 40));
const LIGHTS = Array.from({ length: 7 }, (_, i) => ({ x: 20 + i * 44, y: 424 - (i % 3) * 5 }));

// The corn plant where the hummingbird rests.
const STALK = 'M262 446C264 428 261 408 262 390';
const LEAVES = 'M262 430C250 428 243 418 240 404 254 408 261 418 262 430ZM262 422C274 419 281 408 284 394 270 399 263 410 262 422Z';
const COB = 'M256 408C254 394 257 384 262 380 267 384 270 394 268 408Z';

interface Props {
  width: number;
  /** Space added above the scene when the text needs more room. */
  offsetTop: number;
  /** Hour of the day (0–24). Every color and position follows it. */
  hour: SharedValue<number>;
  scrollY: SharedValue<number>;
  stops: ClassStop[];
  range: { start: number; end: number };
  /** Hour shown, for the stops that are already past. */
  shownHour: number;
  target: number | null;
  ink: string;
  /** Fades the path and its stops (e.g. while another slide comes in). */
  stopsOpacity?: SharedValue<number>;
}

const useHourColor = (hour: SharedValue<number>, colors: string[]) =>
  useDerivedValue(() => interpolateColors(Math.min(23, Math.max(5, hour.value)), HOURS, colors));

export const ValleyScene: React.FC<Props> = React.memo(
  ({ width, offsetTop, hour, scrollY, stops, range, shownHour, target, ink, stopsOpacity }) => {
    const scale = width / SCENE_WIDTH;
    const height = SCENE_HEIGHT * scale + offsetTop;
    const { start, end } = range;

    const skyTop = useHourColor(hour, PALETTE.skyTop);
    const skyLow = useHourColor(hour, PALETTE.skyLow);
    const snow = useHourColor(hour, PALETTE.snow);
    const far = useHourColor(hour, PALETTE.far);
    const middle = useHourColor(hour, PALETTE.middle);
    const hill = useHourColor(hour, PALETTE.hill);
    const near = useHourColor(hour, PALETTE.near);
    const field = useHourColor(hour, PALETTE.field);
    const sky = useDerivedValue(() => [skyTop.value, skyLow.value]);

    const night = useDerivedValue(() =>
      interpolate(hour.value, [5, 6, 18.4, 19.2], [1, 0, 0, 1], Extrapolation.CLAMP));
    const sun = useDerivedValue(() => {
      const p = pointAt(hour.value, start, end);
      return vec(p.x, p.y);
    });
    const sunOpacity = useDerivedValue(() =>
      interpolate(hour.value, [5.4, 6, SUNSET, 18.9], [0, 1, 1, 0], Extrapolation.CLAMP));
    const haloOpacity = useDerivedValue(() => sunOpacity.value * 0.42);
    // During evening classes the moon walks the path; afterwards it rests in the sky.
    const moon = useDerivedValue(() => {
      const onPath = hour.value > SUNSET && hour.value < end;
      const p = onPath ? pointAt(hour.value, start, end) : { x: 268, y: 236 };
      return [{ translateX: p.x }, { translateY: p.y }];
    });
    const pathOpacity = useDerivedValue(() =>
      interpolate(hour.value, [4.5, 5.2, end + 0.1, end + 0.6], [0, 1, 1, 0], Extrapolation.CLAMP) * (stopsOpacity ? stopsOpacity.value : 1));

    // Distant layers move less than the page, which gives the valley depth.
    const farShift = useDerivedValue(() => [{ translateY: Math.max(0, scrollY.value) * 0.3 }]);
    const middleShift = useDerivedValue(() => [{ translateY: Math.max(0, scrollY.value) * 0.16 }]);
    const skyShift = useDerivedValue(() => [{ translateY: Math.max(0, scrollY.value) * 0.42 }]);

    const path = useMemo(() => pathFor(start, end), [start, end]);

    return (
      <Canvas style={{ width, height }} pointerEvents="none">
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient
            start={vec(0, height * SKY_BLEND.from)}
            end={vec(0, height * SKY_BLEND.to)}
            colors={sky}
          />
        </Rect>
        <Group transform={[{ translateY: offsetTop }, { scale }]}>
          <Group opacity={night} transform={skyShift}>
            {STARS.map((s, i) => (
              <Circle key={i} cx={s.x} cy={s.y} r={s.r} color="#FFFFFF" />
            ))}
            <Group transform={moon}>
              <Path path="M10 -21A24 24 0 1 0 22 14 20 20 0 0 1 10 -21Z" color="#F3EFD2" />
            </Group>
          </Group>

          <Group transform={skyShift}>
            <Circle c={sun} r={46} color="#FFF3C4" opacity={haloOpacity} />
            <Circle c={sun} r={25} color={valley.maiz} opacity={sunOpacity} />
          </Group>

          <Group transform={farShift}>
            <Path path="M116 470 218 306 240 318 344 470Z" color={far} />
            <Path path="M218 306 240 318 262 345 247 341 236 354 222 340 208 350 193 346Z" color={snow} />
          </Group>
          <Group transform={middleShift}>
            <Path path="M-10 480V392L30 352 52 330 66 344 82 338 96 362 124 372 172 408 236 480Z" color={middle} />
            <Path path="M66 344 82 338 96 362 124 372 108 392Z" color={far} />
          </Group>
          <Path path="M150 442C200 370 268 356 340 384V442Z" color={hill} />

          <Group opacity={night}>
            {LIGHTS.map((l, i) => (
              <Rect key={i} x={l.x} y={l.y} width={5} height={7} color={valley.maiz} />
            ))}
          </Group>

          <Path path={fields.baseMiddle} color={middle} />
          <Path path={fields.baseNear} color={near} />
          <Path path={fields.shapeMiddle} color={middle} />
          <Path path={fields.shapeField} color={field} />

          <Path path={STALK} color={near} style="stroke" strokeWidth={4} strokeCap="round" />
          <Path path={COB} color={valley.maiz} />
          <Path path={LEAVES} color={near} />

          {stops.length > 0 && (
            <Group opacity={pathOpacity}>
              <Path path={path} color={ink} style="stroke" strokeWidth={2.5} strokeCap="round">
                <DashPathEffect intervals={[0.1, 8]} />
              </Path>
              {stops.map(s => (
                <Group key={s.id}>
                  <Circle cx={s.x} cy={s.y} r={s.hour === target ? 10 : 7} color={ink} />
                  {s.hour > shownHour || s.hour === target ? (
                    <Circle
                      cx={s.x}
                      cy={s.y}
                      r={s.hour === target ? 6.5 : 4}
                      color={s.hour === target ? valley.buganvilla : ink === '#FFFFFF' ? valley.noche : '#FFFFFF'}
                    />
                  ) : null}
                </Group>
              ))}
            </Group>
          )}
        </Group>
      </Canvas>
    );
  },
);
ValleyScene.displayName = 'ValleyScene';

import React, { createContext, useContext } from 'react';
import {
  Platform,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps as RNTextProps,
  TextStyle,
} from 'react-native';
import { colors } from '../../config/colors';
import { FONT_FAMILY } from '../../config/globalStyles';

/**
 * The app's Text and TextInput. Use these instead of the react-native ones.
 *
 * - Titles (18 pt and up) use League Spartan; everything smaller uses the
 *   system font. League Spartan's lowercase is about 22% shorter, so small text is
 *   harder to read in it. Screens only set fontSize and fontWeight.
 * - Text follows the phone's text size up to a limit the layouts can hold.
 */
export const TITLE_SIZE = 18;
const MAX_SCALE_BODY = 1.5;
const MAX_SCALE_TITLE = 1.3;
/** For menus and selectors, whose width is fixed. */
export const MAX_SCALE_CONTROL = 1.15;

const WEIGHT_TO_FAMILY: Record<string, string> = {
  '100': FONT_FAMILY.EXTRA_LIGHT,
  '200': FONT_FAMILY.EXTRA_LIGHT,
  '300': FONT_FAMILY.LIGHT,
  '400': FONT_FAMILY.REGULAR,
  '500': FONT_FAMILY.MEDIUM,
  '600': FONT_FAMILY.SEMI_BOLD,
  '700': FONT_FAMILY.BOLD,
  '800': FONT_FAMILY.EXTRA_BOLD,
  '900': FONT_FAMILY.BLACK,
};

const FAMILY_TO_WEIGHT: Record<string, TextStyle['fontWeight']> = {
  [FONT_FAMILY.EXTRA_LIGHT]: '200',
  [FONT_FAMILY.LIGHT]: '300',
  [FONT_FAMILY.REGULAR]: '400',
  [FONT_FAMILY.MEDIUM]: '500',
  [FONT_FAMILY.SEMI_BOLD]: '600',
  [FONT_FAMILY.BOLD]: '700',
  [FONT_FAMILY.EXTRA_BOLD]: '800',
  [FONT_FAMILY.BLACK]: '900',
};

const normalizeWeight = (style: TextStyle): string | undefined => {
  const weight = style.fontWeight ?? (style.fontFamily ? FAMILY_TO_WEIGHT[style.fontFamily] : undefined);
  if (weight === undefined) {return undefined;}
  if (weight === 'bold') {return '700';}
  if (weight === 'normal') {return '400';}
  return String(weight);
};

/** Picks the typeface from the size. `parentSize` is set for text inside text. */
export const resolveTypeface = (style: TextStyle, parentSize?: number, brand = false): TextStyle => {
  const weight = normalizeWeight(style);
  if (parentSize !== undefined && weight === undefined && style.fontSize === undefined) {
    return style; // inherits everything from its parent
  }
  const size = style.fontSize ?? parentSize ?? 14;
  const isTitle = brand || (size >= TITLE_SIZE && style.fontStyle !== 'italic');
  return {
    ...style,
    // Each League Spartan file is already one weight. Android, told a weight too, looks for
    // "<name>_bold.ttf" and falls back to the system font.
    fontWeight: isTitle && Platform.OS === 'android' ? 'normal' : (weight as TextStyle['fontWeight']),
    fontFamily: isTitle ? WEIGHT_TO_FAMILY[weight ?? '400'] ?? FONT_FAMILY.REGULAR : undefined,
  };
};

const ParentSize = createContext<number | undefined>(undefined);

export interface TextProps extends RNTextProps {
  /** League Spartan at any size: only for the CAMPLUS wordmark. */
  brand?: boolean;
}

export const Text: React.FC<TextProps> = ({ style, brand, maxFontSizeMultiplier, children, ...rest }) => {
  const parentSize = useContext(ParentSize);
  const flat = StyleSheet.flatten(style) ?? {};
  const size = flat.fontSize ?? parentSize ?? 14;
  return (
    <RNText
      {...rest}
      style={resolveTypeface(flat, parentSize, brand)}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (size >= TITLE_SIZE ? MAX_SCALE_TITLE : MAX_SCALE_BODY)}>
      {typeof children === 'string' || typeof children === 'number' ? (
        children
      ) : (
        <ParentSize.Provider value={size}>{children}</ParentSize.Provider>
      )}
    </RNText>
  );
};

export type TextInput = RNTextInput;

export const TextInput = React.forwardRef<RNTextInput, TextInputProps>(({ style, ...props }, ref) => {
  const flat = StyleSheet.flatten(style) ?? {};
  return (
    <RNTextInput
      ref={ref}
      placeholderTextColor={colors.textMuted}
      maxFontSizeMultiplier={MAX_SCALE_BODY}
      {...props}
      style={{ ...flat, fontFamily: undefined, fontWeight: normalizeWeight(flat) as TextStyle['fontWeight'] }}
    />
  );
});
TextInput.displayName = 'TextInput';

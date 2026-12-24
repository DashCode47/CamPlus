import React, { useMemo } from 'react';
import { StyleProp, StyleSheet, TextProps, TextStyle } from 'react-native';
import { parseChatFormatting } from '../core/utils/chat-format';
import { Text } from './ui/Text';

interface FormattedTextProps extends TextProps {
  children: string;
  style?: StyleProp<TextStyle>;
}

/** Text that shows WhatsApp-style *bold*, _italic_ and ~strikethrough~. */
export const FormattedText = ({ children, style, ...rest }: FormattedTextProps) => {
  const segments = useMemo(() => parseChatFormatting(children), [children]);
  return (
    <Text style={style} {...rest}>
      {segments.map((seg, i) =>
        seg.bold || seg.italic || seg.strike ? (
          <Text
            key={i}
            style={[seg.bold && styles.bold, seg.italic && styles.italic, seg.strike && styles.strike]}>
            {seg.text}
          </Text>
        ) : (
          seg.text
        ),
      )}
    </Text>
  );
};

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  strike: { textDecorationLine: 'line-through' },
});

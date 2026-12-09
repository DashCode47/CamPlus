/**
 * WhatsApp-style formatting: *bold*, _italic_, ~strikethrough~.
 *
 * Sellers often paste listings straight from WhatsApp, so descriptions arrive
 * with these marks. This turns them into styled pieces (or plain text) the
 * same way WhatsApp reads them:
 * - a mark opens only at the start of a word and closes only at the end of one,
 *   so "2*3" or "snake_case" stay as they are;
 * - a pair never spans a line break;
 * - marks can nest ("_*both*_");
 * - a mark without its partner is left as typed.
 */

export interface TextStyleFlags {
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
}

export interface FormattedSegment extends TextStyleFlags {
  text: string;
}

const MARKS: Record<string, keyof TextStyleFlags> = {
  '*': 'bold',
  _: 'italic',
  '~': 'strike',
};

// Letters and digits (incl. accented Latin) count as "inside a word".
const WORD_CHAR = /[A-Za-z0-9À-ɏ]/;
const isWordChar = (c: string | undefined) => !!c && WORD_CHAR.test(c);
const isSpace = (c: string | undefined) => !c || /\s/.test(c);

/** Index of the mark that closes the one at `open`, or -1. */
const findClose = (text: string, open: number): number => {
  const mark = text[open];
  for (let j = open + 2; j < text.length; j++) {
    const c = text[j];
    if (c === '\n') return -1;
    if (c === mark && !isSpace(text[j - 1]) && !isWordChar(text[j + 1])) return j;
  }
  return -1;
};

const parse = (text: string, flags: TextStyleFlags, out: FormattedSegment[]) => {
  let plain = '';
  const flush = () => {
    if (plain) out.push({ text: plain, ...flags });
    plain = '';
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const style = MARKS[c];
    const canOpen = style && !flags[style] && !isWordChar(text[i - 1]) && !isSpace(text[i + 1]);
    const close = canOpen ? findClose(text, i) : -1;
    if (close === -1) {
      plain += c;
      continue;
    }
    flush();
    parse(text.slice(i + 1, close), { ...flags, [style]: true }, out);
    i = close;
  }
  flush();
};

export const parseChatFormatting = (text: string): FormattedSegment[] => {
  const out: FormattedSegment[] = [];
  parse(text ?? '', {}, out);
  return out;
};

/** The text without its formatting marks, e.g. for sharing. */
export const stripChatFormatting = (text: string): string =>
  parseChatFormatting(text).map(s => s.text).join('');

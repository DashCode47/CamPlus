import { Platform } from 'react-native';
import { resolveTypeface } from '../src/components/ui/Text';

describe('resolveTypeface', () => {
  it('uses League Spartan for titles and the system font below 18 pt', () => {
    expect(resolveTypeface({ fontSize: 22, fontWeight: '700' }).fontFamily).toBe('LeagueSpartan-Bold');
    expect(resolveTypeface({ fontSize: 14, fontFamily: 'LeagueSpartan-Bold' })).toEqual({
      fontSize: 14, fontFamily: undefined, fontWeight: '700',
    });
  });
  it('lets nested text inherit from its parent', () => {
    expect(resolveTypeface({ color: 'red' }, 22)).toEqual({ color: 'red' });
    expect(resolveTypeface({ fontWeight: 'bold' }, 22).fontFamily).toBe('LeagueSpartan-Bold');
  });
  it('keeps italics in the system font, which has them', () => {
    expect(resolveTypeface({ fontSize: 22, fontStyle: 'italic' }).fontFamily).toBeUndefined();
  });
  it('leaves the weight to the font file on Android', () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    expect(resolveTypeface({ fontSize: 22, fontWeight: '800' })).toEqual({
      fontSize: 22, fontFamily: 'LeagueSpartan-ExtraBold', fontWeight: 'normal',
    });
    expect(resolveTypeface({ fontSize: 14, fontWeight: '700' }).fontWeight).toBe('700');
    Platform.OS = os;
  });
});

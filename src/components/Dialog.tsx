import React, { useEffect, useRef } from 'react';
import { BackHandler, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { create } from 'zustand';
import { valley } from '../config/colors';
import { Button } from './ui/Button';
import { Text } from './ui/Text';

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface Dialog {
  title: string;
  message?: string;
  buttons: DialogButton[];
}

interface DialogState {
  /** One shows at a time; the rest wait. */
  queue: Dialog[];
  /** Mounted hosts. The last one is on top of everything, so it draws. */
  hosts: number[];
}

export const useDialogStore = create<DialogState>(() => ({ queue: [], hosts: [] }));

/** Same call as Alert.alert, drawn with the app's look. Without buttons it just has "Entendido". */
export const showDialog = (title: string, message?: string, buttons: DialogButton[] = [{ text: 'Entendido' }]) => {
  Keyboard.dismiss();
  useDialogStore.setState(s => ({ queue: [...s.queue, { title, message, buttons }] }));
};

/** What tapping outside does: the way out that changes nothing, or the only one there is. */
export const outsideButton = (buttons: DialogButton[]): DialogButton | undefined =>
  buttons.find(b => b.style === 'cancel') ?? (buttons.length === 1 ? buttons[0] : undefined);

const VARIANTS = { default: 'primary', cancel: 'secondary', destructive: 'danger' } as const;
/** Longer labels do not fit side by side. */
const SIDE_BY_SIDE = 11;
let nextHost = 0;

/**
 * Draws the dialogs. One at the root, plus one inside every <Modal> that can
 * call showDialog: nothing at the root is seen over an open Modal. It is a plain
 * view because iOS will not present a Modal while another opens or closes.
 * Pass the Modal's `visible` as `active`, so one that is closing lets go at once.
 */
export const DialogHost: React.FC<{ active?: boolean }> = ({ active = true }) => {
  const id = useRef(0);
  if (!id.current) {id.current = ++nextHost;}
  const dialog = useDialogStore(s => (s.hosts[s.hosts.length - 1] === id.current ? s.queue[0] : undefined));

  useEffect(() => {
    if (!active) {return;}
    const own = id.current;
    useDialogStore.setState(s => ({ hosts: [...s.hosts, own] }));
    return () => useDialogStore.setState(s => ({ hosts: s.hosts.filter(h => h !== own) }));
  }, [active]);

  const choose = (button?: DialogButton) => {
    if (!button) {return;}
    useDialogStore.setState(s => ({ queue: s.queue.slice(1) }));
    button.onPress?.();
  };

  useEffect(() => {
    if (!dialog) {return;}
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      choose(outsideButton(dialog.buttons));
      return true;
    });
    return () => sub.remove();
  }, [dialog]);

  if (!dialog) {return null;}
  const { title, message, buttons } = dialog;
  const row = buttons.length === 2 && buttons.every(b => b.text.length <= SIDE_BY_SIDE);
  // Stacked, the way out goes last.
  const ordered = row ? buttons : [...buttons].sort((a, b) => Number(a.style === 'cancel') - Number(b.style === 'cancel'));
  return (
    <Animated.View entering={FadeIn.duration(150)} style={styles.overlay} accessibilityViewIsModal>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => choose(outsideButton(buttons))} accessible={false} />
      <View style={styles.card} accessibilityRole="alert">
        <Text style={styles.title}>{title}</Text>
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <View style={[styles.buttons, row && styles.row]}>
          {ordered.map(button => (
            <Button
              key={button.text}
              label={button.text}
              variant={VARIANTS[button.style ?? 'default']}
              onPress={() => choose(button)}
              style={row ? styles.half : undefined}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    elevation: 100,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(4,19,12,0.5)',
  },
  card: { width: '100%', maxWidth: 360, padding: 24, backgroundColor: '#FFFFFF', borderRadius: 6, borderTopRightRadius: 48 },
  title: { fontSize: 23, lineHeight: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, paddingRight: 20 },
  message: { fontSize: 16, lineHeight: 22, color: '#33413A', marginTop: 8 },
  buttons: { gap: 10, marginTop: 22 },
  row: { flexDirection: 'row' },
  half: { flex: 1, paddingHorizontal: 10 },
});

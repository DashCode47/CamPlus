import React, { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView as RNKeyboardAvoidingView, KeyboardAvoidingViewProps, Platform } from 'react-native';

/**
 * The app's KeyboardAvoidingView. Use it instead of the react-native one: since
 * Android 15 the system no longer shrinks the screen for the keyboard, and the
 * original leaves a gap as tall as the navigation bar once the keyboard hides.
 */
export const KeyboardAvoidingView: React.FC<KeyboardAvoidingViewProps> = props => {
  const [enabled, setEnabled] = useState(Platform.OS === 'ios');

  useEffect(() => {
    if (Platform.OS === 'ios') {return;}
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setEnabled(true)),
      Keyboard.addListener('keyboardDidHide', () => setEnabled(false)),
    ];
    return () => subs.forEach(sub => sub.remove());
  }, []);

  return <RNKeyboardAvoidingView behavior="padding" enabled={enabled} {...props} />;
};

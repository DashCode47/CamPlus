import React from 'react';
import { Modal as RNModal, ModalProps } from 'react-native';

/**
 * The app's Modal. Use it instead of the react-native one: on Android it covers
 * the whole screen, also behind the system bars (otherwise the tab bar shows
 * under the sheets). Its content must leave room for the bottom safe area.
 */
export const Modal: React.FC<ModalProps> = props => <RNModal statusBarTranslucent navigationBarTranslucent {...props} />;

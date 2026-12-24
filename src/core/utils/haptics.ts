import { trigger } from 'react-native-haptic-feedback';

const options = { enableVibrateFallback: false, ignoreAndroidSystemSettings: false };

/** Barely there: moving through steps. */
export const tick = () => trigger('selection', options);
/** Something opened or came apart. */
export const thud = () => trigger('impactMedium', options);

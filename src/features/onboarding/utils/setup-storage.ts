import AsyncStorage from '@react-native-async-storage/async-storage';

/** First-login setup ("Configura tu CamPlus"), tracked per user on this device. */
const key = (userId: string) => `camplus:setup_done:${userId}`;

export const isSetupDone = async (userId: string): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(key(userId))) === 'true';
  } catch {
    return true; // never block the app on a storage error
  }
};

export const markSetupDone = async (userId: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(key(userId), 'true');
  } catch {
    // ignore
  }
};

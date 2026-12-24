import { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';

/**
 * For a screen opened from another tab (Mis publicaciones → an event): when it
 * closes, by button, swipe or saving, go back to the tab the student came from.
 */
export function useReturnToTab(tab?: string) {
  const navigation = useNavigation();
  useEffect(() => {
    if (!tab) {return;}
    return navigation.addListener('beforeRemove', () => {
      const parent = navigation.getParent();
      // After the close itself has been handled.
      requestAnimationFrame(() => parent?.navigate(tab as never));
    });
  }, [navigation, tab]);
}

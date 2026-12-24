import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeStackParamList } from './types';
import { HomeScreen } from '../features/home/presentation/screens/HomeScreen';
import { CreatePostScreen } from '../features/posts/presentation/screens/CreatePostScreen';
import { MyListingsScreen } from '../features/marketplace/presentation/screens/MyListingsScreen';
import { PostDetailsScreen } from '../features/posts/presentation/screens/PostDetailsScreen';
import { BenefitsNavigator } from './BenefitsNavigator';
import { BENEFIT_STACK } from '../config/constants';
import { ProfileScreen } from '../features/auth/presentation/screens/ProfileScreen';
import { DeleteAccountScreen } from '../features/auth/presentation/screens/DeleteAccountScreen';
import { BlockedPeopleScreen } from '../features/blocks/presentation/screens/BlockedPeopleScreen';
import { LegalScreen } from '../features/legal/presentation/screens/LegalScreen';
import { ScheduleScreen } from '../features/schedule/presentation/screens/ScheduleScreen';
import { AcademicCalendarScreen } from '../features/schedule/presentation/screens/AcademicCalendarScreen';
import { NotificationSettingsScreen } from '../features/notifications/presentation/screens/NotificationSettingsScreen';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export const HomeStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}>
      <Stack.Screen name="Feed" component={HomeScreen} />
      <Stack.Screen name="CreatePost" component={CreatePostScreen} />
      <Stack.Screen name="PostDetails" component={PostDetailsScreen} />
      <Stack.Screen name="MyListings" component={MyListingsScreen} />
      <Stack.Screen name={BENEFIT_STACK} component={BenefitsNavigator} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Schedule" component={ScheduleScreen} />
      <Stack.Screen name="AcademicCalendar" component={AcademicCalendarScreen} />
      <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
      <Stack.Screen name="BlockedPeople" component={BlockedPeopleScreen} />
      <Stack.Screen name="Legal" component={LegalScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
    </Stack.Navigator>
  );
};

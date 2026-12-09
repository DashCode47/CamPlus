import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeStackParamList } from './types';
import { HomeScreen } from '../features/home/presentation/screens/HomeScreen';
import { CreatePostScreen } from '../features/posts/presentation/screens/CreatePostScreen';
import { PostDetailsScreen } from '../features/posts/presentation/screens/PostDetailsScreen';
import { BenefitsNavigator } from './BenefitsNavigator';
import { BENEFIT_STACK } from '../config/constants';
import { ProfileScreen } from '../features/auth/presentation/screens/ProfileScreen';
import { JobsScreen } from '../features/jobs/presentation/screens/JobsScreen';
import { ScheduleScreen } from '../features/schedule/presentation/screens/ScheduleScreen';
import { ConfessionsScreen } from '../features/confessions/presentation/screens/ConfessionsScreen';
import { ModerationScreen } from '../features/confessions/presentation/screens/ModerationScreen';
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
      <Stack.Screen name={BENEFIT_STACK} component={BenefitsNavigator} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Jobs" component={JobsScreen} />
      <Stack.Screen name="Schedule" component={ScheduleScreen} />
      <Stack.Screen name="Confessions" component={ConfessionsScreen} />
      <Stack.Screen name="Moderation" component={ModerationScreen} />
      <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
    </Stack.Navigator>
  );
};

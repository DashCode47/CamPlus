import React, { useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from './types';
import { HomeStack } from './HomeStack';
import { AnimatedNavigator } from '../components/AnimatedNavigator';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MarketplaceStack } from './MarketplaceStack';
import { RideStack } from './RideStack';
import { EventStack } from './EventStack';
import { BenefitsNavigator } from './BenefitsNavigator';
import { useNavbar } from '../contexts/NavbarContext';
import { EstablishmentsScreen } from '../features/establishments/presentation/screens/EstablishmentsScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

/** Gap between the tab bar and the bottom edge: safe area minus this, never below the minimum. */
const NAVBAR_LIFT = 16;
const NAVBAR_MIN_BOTTOM = 12;

export const MainTabNavigator = () => {
    const insets = useSafeAreaInsets();
    const [currentRoute, setCurrentRoute] = useState('home');
    const { hideNavbar } = useNavbar();

    return (
        <View style={{ flex: 1 }}>
            <Tab.Navigator
                screenOptions={{
                    headerShown: false,
                    tabBarStyle: { display: 'none' }
                }}
                screenListeners={{
                    focus: (e) => {
                        const routeName = e.target?.split('-')[0];
                        if (routeName) {
                            setCurrentRoute(routeName);
                        }
                    },
                }}
                tabBar={(props) => {
                    // Hide navbar when hideNavbar is true
                    if (hideNavbar) {
                        return null;
                    }

                    return (
                        <View style={{
                            position: 'absolute',
                            // Close to the edge, just clear of the home indicator.
                            bottom: Math.max(insets.bottom - NAVBAR_LIFT, NAVBAR_MIN_BOTTOM),
                            left: 0,
                            right: 0,
                            zIndex: 1000,
                            pointerEvents: 'box-none',
                        }}>
                            <AnimatedNavigator
                                currentRoute={currentRoute}
                                onNavigate={(route) => {
                                    props.navigation.navigate(route);
                                }}
                            />
                        </View>
                    );
                }}
            >
                <Tab.Screen
                    name="home"
                    component={HomeStack}
                />
                <Tab.Screen
                    name="establishments"
                    component={EstablishmentsScreen}
                />
                <Tab.Screen
                    name="posts"
                    component={BenefitsNavigator}
                />
                <Tab.Screen
                    name="marketplace"
                    component={MarketplaceStack}
                />
                <Tab.Screen
                    name="events"
                    component={EventStack}
                />
                <Tab.Screen
                    name="rides"
                    component={RideStack}
                />
            </Tab.Navigator>
        </View>
    );
}; 

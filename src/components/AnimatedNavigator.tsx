import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../config/colors';
import { MAX_SCALE_CONTROL, Text } from './ui/Text';

interface NavigationItem {
    key: string;
    label: string;
    icon: string;
    iconActive: string;
}

interface AnimatedNavigatorProps {
    currentRoute: string;
    onNavigate: (route: string) => void;
}

// Each feature lives in exactly one tab; the labels match each tab's screen title.
// Route keys are kept from before (e.g. 'posts' is Beneficios) so links and pushes keep working.
const navigationItems: NavigationItem[] = [
    { key: 'home', label: 'Inicio', icon: 'home-outline', iconActive: 'home' },
    // Eventos · Planes · Confesiones
    { key: 'events', label: 'Comunidad', icon: 'account-group-outline', iconActive: 'account-group' },
    // Productos · Arriendos · Empleos
    { key: 'marketplace', label: 'Mercado', icon: 'store-outline', iconActive: 'store' },
    // Descuentos · Lugares
    { key: 'posts', label: 'Beneficios', icon: 'ticket-percent-outline', iconActive: 'ticket-percent' },
    { key: 'rides', label: 'Viajes', icon: 'car-outline', iconActive: 'car' },
]

export const AnimatedNavigator = ({ currentRoute, onNavigate }: AnimatedNavigatorProps) => {
    // Animation refs for each item
    const scaleAnims = useRef(
        navigationItems.map(() => new Animated.Value(1))
    ).current;

    useEffect(() => {
        // Animate scale for active item
        navigationItems.forEach((item, index) => {
            const isActive = item.key === currentRoute;
            Animated.spring(scaleAnims[index], {
                toValue: isActive ? 1 : 1,
                useNativeDriver: true,
                tension: 100,
                friction: 8,
            }).start();
        });
    }, [currentRoute]);

    const handlePress = (route: string, index: number) => {
        // Quick scale animation on press
        Animated.sequence([
            Animated.timing(scaleAnims[index], {
                toValue: 0.9,
                duration: 50,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnims[index], {
                toValue: 1,
                useNativeDriver: true,
                tension: 200,
                friction: 10,
            }),
        ]).start();

        onNavigate(route);
    };

    return (
        <View style={styles.wrapper}>
            <View style={styles.navContainer}>
                {navigationItems.map((item, index) => {
                    const isActive = currentRoute === item.key;

                    return (
                        <Animated.View
                            key={item.key}
                            style={[
                                { transform: [{ scale: scaleAnims[index] }] },
                            ]}>
                            <TouchableOpacity
                                style={[
                                    styles.navItem,
                                    isActive && styles.navItemActive,
                                ]}
                                onPress={() => handlePress(item.key, index)}
                                activeOpacity={0.7}
                                accessibilityRole="tab"
                                accessibilityState={{ selected: isActive }}
                                accessibilityLabel={item.label}>
                                <MaterialCommunityIcons
                                    name={isActive ? item.iconActive : item.icon}
                                    size={22}
                                    color={isActive ? colors.white : '#C5CEC9'}
                                />
                                <Text
                                    style={[styles.navLabel, isActive && styles.navLabelActive]}
                                    numberOfLines={1}
                                    maxFontSizeMultiplier={MAX_SCALE_CONTROL}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.85}>
                                    {item.label}
                                </Text>
                            </TouchableOpacity>
                        </Animated.View>
                    );
                })}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'box-none',
    },
    navContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        backgroundColor: '#1E2A25',
        borderRadius: 32,
        paddingVertical: 6,
        paddingHorizontal: 6,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 24,
        elevation: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    navItem: {
        width: 64,
        height: 52,
        borderRadius: 26,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 2,
    },
    navLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: '#C5CEC9',
    },
    navLabelActive: {
        color: colors.white,
        fontWeight: '700',
    },
    navItemActive: {
        backgroundColor: colors.primary,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
});

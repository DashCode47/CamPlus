import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, StatusBar, TouchableOpacity, Keyboard } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { RouteProp, useRoute } from '@react-navigation/native';
import { colors, valley } from '../../../../config/colors';
import { ScreenHeader, HeaderButton } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { BenefitsStackParamList, BusinessesSegment } from '../../../../navigation/types';
import { BENEFITS_BACKGROUND, BenefitsList } from './BenefitsList';
import { PlacesList } from './PlacesList';
import { TextInput } from '../../../../components/ui/Text';

/**
 * "Beneficios" tab: one place for everything about the businesses around campus.
 *   - Descuentos: running promotions (what brings students in), the default.
 *   - Lugares: every business.
 * Replaces the separate Establecimientos and Beneficios tabs. Both views stay mounted
 * so switching keeps each one's scroll position and does not refetch.
 */
export const BusinessesScreen: React.FC = () => {
    const route = useRoute<RouteProp<BenefitsStackParamList, 'BenefitsList'>>();
    const [segment, setSegment] = useState<BusinessesSegment>(route.params?.segment ?? 'benefits');
    const [query, setQuery] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [counts, setCounts] = useState<{ benefits?: number; places?: number }>({});

    // Links from Home or a notification can ask for a given view while the tab is already open.
    useEffect(() => {
        if (route.params?.segment) {setSegment(route.params.segment);}
    }, [route.params?.segment]);

    const onBenefitsCount = useCallback((n: number) => setCounts(c => ({ ...c, benefits: n })), []);
    const onPlacesCount = useCallback((n: number) => setCounts(c => ({ ...c, places: n })), []);

    // Header button: opens the search, or clears it and closes it (the X).
    const toggleSearch = () => {
        if (searchOpen) {
            setQuery('');
            Keyboard.dismiss();
        }
        setSearchOpen(!searchOpen);
    };

    const background = segment === 'benefits' ? BENEFITS_BACKGROUND : valley.papel;

    return (
        <View style={[styles.container, { backgroundColor: background }]}>
            <StatusBar barStyle="dark-content" backgroundColor={background} />

            <ScreenHeader
                title="Beneficios"
                right={
                    <HeaderButton
                        icon={searchOpen ? 'close' : 'magnify'}
                        accessibilityLabel={searchOpen ? 'Cerrar búsqueda' : 'Buscar'}
                        onPress={toggleSearch}
                    />
                }
            />

            <SegmentedControl
                style={styles.segments}
                value={segment}
                onChange={setSegment}
                segments={[
                    { key: 'benefits', label: 'Descuentos', icon: 'ticket-percent-outline', count: counts.benefits },
                    { key: 'places', label: 'Lugares', icon: 'storefront-outline', count: counts.places },
                ]}
            />

            {searchOpen && (
                <View style={styles.searchBox}>
                    <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder={segment === 'benefits' ? 'Buscar negocio o beneficio' : 'Buscar lugar'}
                        placeholderTextColor={colors.textMuted}
                        value={query}
                        onChangeText={setQuery}
                        autoFocus
                        autoCorrect={false}
                        autoCapitalize="none"
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        // Clears the text but keeps the search open, like iOS search fields.
                        <TouchableOpacity
                            onPress={() => setQuery('')}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            accessibilityRole="button"
                            accessibilityLabel="Borrar búsqueda">
                            <MaterialCommunityIcons name="close-circle" size={20} color={colors.textMuted} />
                        </TouchableOpacity>
                    )}
                </View>
            )}

            <View style={[styles.view, segment !== 'benefits' && styles.hidden]}>
                <BenefitsList query={query} onCount={onBenefitsCount} />
            </View>
            <View style={[styles.view, segment !== 'places' && styles.hidden]}>
                <PlacesList query={query} onCount={onPlacesCount} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    segments: { marginHorizontal: 20, marginTop: 4, marginBottom: 4 },
    view: { flex: 1 },
    hidden: { display: 'none' },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginHorizontal: 20,
        marginTop: 8,
        paddingHorizontal: 14,
        height: 46,
        borderRadius: 6,
        backgroundColor: colors.white,
    },
    searchInput: { flex: 1, fontSize: 16, alignSelf: 'stretch', color: valley.tinta, paddingVertical: 0 },
});

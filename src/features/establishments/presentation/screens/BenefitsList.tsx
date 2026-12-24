import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BenefitsStackParamList } from '../../../../navigation/types';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { LoadError } from '../../../../components/LoadError';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Promotion, Establishment, isPromotionAvailable } from '../../domain/entities/establishment.entity';
import { BENEFIT_DETAILS } from '../../../../config/constants';
import { useEstablishmentStore } from '../store/establishment.store';
import { Chip } from '../../../../components/ui/Chip';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { DiscountTicket } from '../components/DiscountTicket';
import { BENEFIT_FILTERS } from '../../utils/benefit-look';

type BenefitsScreenNavigationProp = NativeStackNavigationProp<BenefitsStackParamList>;

/** The section's color: the tickets show it through their notches. */
export const BENEFITS_BACKGROUND = valley.achiote;

interface BenefitsListProps {
    /** Text from the screen's search box: matches the business name or the promotion title. */
    query?: string;
    /** Reports how many benefits are running, for the counter in the segment. */
    onCount?: (count: number) => void;
}

/** The "Descuentos" view of the Beneficios tab (see BusinessesScreen): a ticket per promotion. */
export const BenefitsList: React.FC<BenefitsListProps> = ({ query = '', onCount }) => {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<BenefitsScreenNavigationProp>();
    const [selectedCategory, setSelectedCategory] = useState(BENEFIT_FILTERS[0]);

    const getEstablishmentsWithPromotions = useEstablishmentStore(state => state.getEstablishmentsWithPromotions);
    // Own list, not the store's shared page of the 10 newest businesses: businesses with
    // promotions can be older and would never show up there.
    const [establishments, setEstablishments] = useState<Establishment[]>([]);
    const [loading, setLoading] = useState(true);

    const [failed, setFailed] = useState(false);
    const mounted = useRef(true);

    const load = useCallback(async () => {
        setLoading(true);
        const list = await getEstablishmentsWithPromotions();
        if (!mounted.current) {return;}
        if (list) {setEstablishments(list);}
        setFailed(!list);
        setLoading(false);
    }, [getEstablishmentsWithPromotions]);

    useEffect(() => {
        mounted.current = true;
        load();
        return () => { mounted.current = false; };
    }, [load]);

    const promotionsWithEstablishments = useMemo(() => {
        const allPromotionsData: Array<{ promotion: Promotion; establishment: Establishment }> = [];

        establishments.forEach(establishment => {
            const activePromotions = (establishment.promotions || []).filter(promo => isPromotionAvailable(promo));

            activePromotions.forEach(promotion => {
                allPromotionsData.push({ promotion, establishment });
            });
        });

        const { categories } = selectedCategory;
        const q = query.trim().toLowerCase();

        return allPromotionsData.filter(item =>
            (!categories || categories.includes(item.promotion.category)) &&
            (!q ||
                item.establishment.name.toLowerCase().includes(q) ||
                (item.promotion.title || '').toLowerCase().includes(q)),
        );
    }, [establishments, selectedCategory, query]);

    const totalBenefits = useMemo(
        () => establishments.reduce((n, e) => n + (e.promotions || []).filter(p => isPromotionAvailable(p)).length, 0),
        [establishments],
    );
    useEffect(() => {
        if (!loading && !failed) {onCount?.(totalBenefits);}
    }, [loading, failed, totalBenefits, onCount]);

    const filtering = !!query.trim() || selectedCategory !== BENEFIT_FILTERS[0];

    return (
        <ScrollView
            contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 20 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filters}>
                {BENEFIT_FILTERS.map(filter => (
                    <Chip
                        key={filter.label}
                        label={filter.label}
                        selected={selectedCategory === filter}
                        onPress={() => setSelectedCategory(filter)}
                        color={filter.color}
                        ink={filter.ink}
                    />
                ))}
            </ScrollView>

            {loading ? (
                <ActivityIndicator style={styles.loading} size="large" color={valley.tinta} />
            ) : promotionsWithEstablishments.length > 0 ? (
                <View style={styles.tickets}>
                    {promotionsWithEstablishments.map(({ promotion, establishment }) => (
                        <DiscountTicket
                            key={`${establishment.id}-${promotion.id}`}
                            promotion={promotion}
                            establishment={establishment}
                            background={BENEFITS_BACKGROUND}
                            onPress={() => navigation.navigate(BENEFIT_DETAILS, { data: { promotion, establishment } })}
                        />
                    ))}
                </View>
            ) : (
                // On paper: the grays of these messages can't be read on the section's color.
                <View style={styles.blank}>
                    {failed ? <LoadError what="los descuentos" onRetry={load} /> : (
                        <EmptyState
                            icon="ticket-percent-outline"
                            title={filtering ? 'Ningún descuento coincide' : 'No hay descuentos por ahora'}
                            text={filtering ? 'Prueba con otra palabra o mira todos.' : 'Mira en Lugares los negocios cerca del campus.'}
                        />
                    )}
                </View>
            )}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    filters: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
    tickets: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
    loading: { paddingVertical: 60 },
    blank: { marginHorizontal: 20, marginTop: 4, borderRadius: 6, borderTopRightRadius: 48, backgroundColor: '#FFFFFF' },
});

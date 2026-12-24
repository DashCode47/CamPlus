import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { LoadError } from '../../../../components/LoadError';
import { StoreFront } from '../components/StoreFront';
import { toBlocks } from '../../utils/benefit-look';
import useHome from '../../../home/presentation/hooks/useHome';
import { useEstablishmentStore } from '../store/establishment.store';
import { Establishment } from '../../domain/entities/establishment.entity';
import EstablishmentModal from '../components/EstablishmentModal';
import { EmptyState } from '../../../../components/ui/EmptyState';

const PAGE = 20;
const GAP = 12;

interface PlacesListProps {
    /** Text from the screen's search box: matches the business name. */
    query?: string;
    /** Reports how many businesses there are, for the counter in the segment. */
    onCount?: (count: number) => void;
}

/**
 * The "Lugares" view of the Beneficios tab (see BusinessesScreen): the street of shops, featured first.
 * The old category chips (Cafeterías, Bibliotecas…) were dropped: businesses have no category
 * in the database yet, so they filtered nothing.
 */
export const PlacesList: React.FC<PlacesListProps> = ({ query = '', onCount }) => {
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const { establishments, fetchEstablishments, establishmentsLoading } = useHome();
    const loadError = useEstablishmentStore(state => state.error);
    const [selected, setSelected] = useState<Establishment | null>(null);
    // Kept apart from `selected` so the modal can animate out before its content goes away.
    const [modalOpen, setModalOpen] = useState(false);

    useEffect(() => {
        fetchEstablishments({ limit: 100 });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!establishmentsLoading && !loadError) {onCount?.(establishments.length);}
    }, [establishmentsLoading, loadError, establishments.length, onCount]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q ? establishments.filter(e => e.name.toLowerCase().includes(q)) : establishments;
    }, [establishments, query]);

    const blocks = useMemo(() => toBlocks(filtered), [filtered]);
    const full = width - PAGE * 2;

    const empty = establishmentsLoading && establishments.length === 0 ? (
        <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
    ) : loadError && establishments.length === 0 ? (
        <LoadError what="los lugares" onRetry={() => fetchEstablishments({ limit: 100 })} />
    ) : (
        <EmptyState
            icon="store-search-outline"
            title={query.trim() ? 'Ningún lugar coincide' : 'No hay lugares todavía'}
        />
    );

    return (
        <View style={styles.container}>
            <FlatList
                data={blocks}
                keyExtractor={block => block[0].id}
                renderItem={({ item: block }) => (
                    <View style={styles.block}>
                        {block.map(place => (
                            <StoreFront
                                key={place.id}
                                place={place}
                                width={place.isFeatured ? full : (full - GAP) / 2}
                                onPress={() => {
                                    setSelected(place);
                                    setModalOpen(true);
                                }}
                            />
                        ))}
                    </View>
                )}
                ListEmptyComponent={empty}
                contentContainerStyle={[styles.street, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 20 }]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            />

            {selected && (
                <EstablishmentModal
                    visible={modalOpen}
                    onClose={() => setModalOpen(false)}
                    establishment={selected}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    street: { paddingHorizontal: PAGE, paddingTop: 12, gap: GAP },
    block: { flexDirection: 'row', gap: GAP },
    loading: { paddingVertical: 60 },
});

import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { EstablishmentListItem } from '../components/EstablishmentListItem';
import useHome from '../../../home/presentation/hooks/useHome';
import { useEstablishmentStore } from '../store/establishment.store';
import { Establishment } from '../../domain/entities/establishment.entity';
import EstablishmentModal from '../components/EstablishmentModal';
import { Text } from '../../../../components/ui/Text';

interface PlacesListProps {
    /** Text from the screen's search box: matches the business name. */
    query?: string;
    /** Reports how many businesses there are, for the counter in the segment. */
    onCount?: (count: number) => void;
}

/**
 * The "Lugares" view of the Negocios tab (see BusinessesScreen): every business, featured first.
 * The old category chips (Cafeterías, Bibliotecas…) were dropped: businesses have no category
 * in the database yet, so they filtered nothing.
 */
export const PlacesList: React.FC<PlacesListProps> = ({ query = '', onCount }) => {
    const insets = useSafeAreaInsets();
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

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled">
                {establishmentsLoading && establishments.length === 0 ? (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color={colors.primary} />
                    </View>
                ) : loadError && establishments.length === 0 ? (
                    <LoadError what="los lugares" onRetry={() => fetchEstablishments({ limit: 100 })} />
                ) : filtered.length === 0 ? (
                    <View style={styles.center}>
                        <MaterialCommunityIcons name="store-search-outline" size={48} color="#ccc" />
                        <Text style={styles.emptyText}>
                            {query.trim() ? 'Ningún lugar coincide' : 'No hay lugares todavía'}
                        </Text>
                    </View>
                ) : (
                    filtered.map(establishment => (
                        <EstablishmentListItem
                            key={establishment.id}
                            establishment={establishment}
                            onPress={() => {
                                setSelected(establishment);
                                setModalOpen(true);
                            }}
                        />
                    ))
                )}
            </ScrollView>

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
    scrollContent: { padding: 20, gap: 24 },
    center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyText: { marginTop: 16, fontSize: 16, color: colors.textMuted },
});

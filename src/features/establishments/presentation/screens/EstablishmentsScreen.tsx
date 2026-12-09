import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Image,
    TextInput,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader, HeaderButton } from '../../../../components/ScreenHeader';
import { EstablishmentListItem } from '../components/EstablishmentListItem';
import { CategoryFilter } from '../components/CategoryFilter';
import useHome from '../../../home/presentation/hooks/useHome'; // Using existing hook to fetch establishments
import { Establishment } from '../../domain/entities/establishment.entity';
import EstablishmentModal from '../components/EstablishmentModal';

export const EstablishmentsScreen: React.FC = () => {
    const insets = useSafeAreaInsets();
    const { establishments, fetchEstablishments, establishmentsLoading } = useHome();
    const [selectedCategory, setSelectedCategory] = useState('Todos');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [selectedEstablishment, setSelectedEstablishment] = useState<Establishment | null>(null);

    useEffect(() => {
        fetchEstablishments({ limit: 100 });
    }, []);

    const categories = [
        { id: 'Todos', name: 'Todos', icon: 'apps' },
        { id: 'Cafeterías', name: 'Cafeterías', icon: 'coffee' },
        { id: 'Bibliotecas', name: 'Bibliotecas', icon: 'book-open-variant' },
        { id: 'Gimnasios', name: 'Gimnasios', icon: 'dumbbell' },
        { id: 'Librerías', name: 'Librerías', icon: 'library' },
    ];

    const filteredEstablishments = establishments.filter(est => {
        // Since establishment doesn't have category directly, we check if any promotion matches or just use the name for now
        // For the mock purpose, we can use a hardcoded category if needed or just skip the category filter check
        const matchesCategory = selectedCategory === 'Todos'; // Simplified for now
        const matchesSearch = est.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const handleEstablishmentPress = (establishment: Establishment) => {
        setSelectedEstablishment(establishment);
        setShowModal(true);
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

            <ScreenHeader
                title="Establecimientos"
                right={
                    <HeaderButton
                        icon={searchOpen ? 'close' : 'magnify'}
                        accessibilityLabel="Buscar"
                        onPress={() => {
                            if (searchOpen) {setSearchQuery('');}
                            setSearchOpen(!searchOpen);
                        }}
                    />
                }
            />

            {searchOpen && (
                <View style={styles.searchBox}>
                    <MaterialCommunityIcons name="magnify" size={20} color="#94A3B8" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Buscar establecimiento"
                        placeholderTextColor="#94A3B8"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        autoFocus
                        returnKeyType="search"
                    />
                </View>
            )}

            {/* Categories */}
            <CategoryFilter
                categories={categories}
                selectedId={selectedCategory}
                onSelect={setSelectedCategory}
            />

            {/* List */}
            <ScrollView
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: insets.bottom + 100 } // Space for the navbar
                ]}
                showsVerticalScrollIndicator={false}
            >
                {filteredEstablishments.map((establishment) => (
                    <EstablishmentListItem
                        key={establishment.id}
                        establishment={establishment}
                        onPress={() => handleEstablishmentPress(establishment)}
                    />
                ))}
            </ScrollView>

            {/* Decorative Background Elements */}
            <View style={styles.blobBottom} pointerEvents="none" />
            <View style={styles.blobTop} pointerEvents="none" />

            {selectedEstablishment && (
                <EstablishmentModal
                    visible={showModal}
                    onClose={() => setShowModal(false)}
                    establishment={selectedEstablishment}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f6f8f7',
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginHorizontal: 20,
        marginBottom: 12,
        paddingHorizontal: 14,
        height: 44,
        borderRadius: 14,
        backgroundColor: colors.white,
    },
    searchInput: { flex: 1, fontSize: 15, color: colors.primaryDark },
    scrollContent: {
        padding: 20,
        gap: 24,
    },
    blobBottom: {
        position: 'absolute',
        bottom: -40,
        right: -40,
        width: 250,
        height: 250,
        borderRadius: 125,
        backgroundColor: `${colors.accent}1A`,
        zIndex: -1,
    },
    blobTop: {
        position: 'absolute',
        top: 80,
        left: -40,
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: `${colors.primary}0D`,
        zIndex: -1,
    }
});

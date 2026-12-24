import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { Establishment, isPromotionAvailable } from '../../domain/entities/establishment.entity';
import { Text } from '../../../../components/ui/Text';

interface EstablishmentListItemProps {
    establishment: Establishment;
    onPress: () => void;
}

/**
 * A business card in the Lugares list. Shows only what the database has: no invented
 * rating, category, opening hours or distance (those were hardcoded before).
 */
export const EstablishmentListItem: React.FC<EstablishmentListItemProps> = ({ establishment, onPress }) => {
    const description = establishment.description?.trim();
    const address = establishment.address?.trim();
    const hasBenefit = (establishment.promotions || []).some(p => isPromotionAvailable(p));

    return (
        <TouchableOpacity
            style={[styles.card, establishment.isFeatured && styles.cardFeatured]}
            onPress={onPress}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel={establishment.name}
        >
            <View style={styles.imageContainer}>
                {establishment.imageUrl ? (
                    <Image
                        source={{ uri: establishment.imageUrl }}
                        style={styles.image}
                        resizeMode="cover"
                    />
                ) : (
                    <View style={styles.imagePlaceholder}>
                        <MaterialCommunityIcons name="store" size={48} color={`${colors.primary}33`} />
                    </View>
                )}

                {establishment.isFeatured && (
                    <View style={styles.badgeRecommended}>
                        <Text style={styles.badgeText}>★ DESTACADO</Text>
                    </View>
                )}
            </View>

            <View style={styles.content}>
                <Text style={styles.name} numberOfLines={1}>{establishment.name}</Text>

                {description ? (
                    <Text style={styles.description} numberOfLines={2}>{description}</Text>
                ) : null}

                {(address || hasBenefit) && (
                    <View style={styles.footerRow}>
                        {address ? (
                            <View style={styles.addressContainer}>
                                <MaterialCommunityIcons name="map-marker-outline" size={16} color={colors.textMuted} />
                                <Text style={styles.addressText} numberOfLines={1}>{address}</Text>
                            </View>
                        ) : <View style={styles.addressContainer} />}

                        {hasBenefit && (
                            <View style={styles.benefitChip}>
                                <MaterialCommunityIcons name="ticket-percent" size={14} color={colors.primaryDark} />
                                <Text style={styles.benefitText}>Beneficio</Text>
                            </View>
                        )}
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.white,
        borderRadius: 24,
        overflow: 'hidden',
        shadowColor: '#105B39',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 4,
        borderWidth: 1,
        borderColor: `${colors.primary}08`,
    },
    cardFeatured: {
        borderWidth: 2,
        borderColor: colors.accent,
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 16 / 9,
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    imagePlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeRecommended: {
        position: 'absolute',
        top: 12,
        left: 12,
        backgroundColor: colors.accent,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    badgeText: {
        fontSize: 10,
        fontWeight: '900',
        color: colors.primaryDark,
        letterSpacing: -0.2,
    },
    content: {
        padding: 20,
        gap: 8,
    },
    name: {
        fontSize: 20,
        fontFamily: 'LeagueSpartan-Bold',
        color: colors.primaryDark,
    },
    description: {
        fontSize: 14,
        lineHeight: 20,
        color: '#64748B',
    },
    addressContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    addressText: {
        flexShrink: 1,
        fontSize: 14,
        fontFamily: 'LeagueSpartan-Medium',
        color: '#64748B',
    },
    benefitChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        backgroundColor: colors.accent,
    },
    benefitText: {
        fontSize: 12,
        fontWeight: '800',
        color: colors.primaryDark,
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 4,
    },
});

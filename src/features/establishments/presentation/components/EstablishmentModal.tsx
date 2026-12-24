import React from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Modal } from '../../../../components/ui/Modal';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Svg, Path } from 'react-native-svg';
import { Establishment } from '../../domain/entities/establishment.entity';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { toEcuadorInternational } from '../../../../core/utils/monetization';
import { promotionLook, signFor } from '../../utils/benefit-look';
import { DialogHost, showDialog } from '../../../../components/Dialog';

interface EstablishmentModalProps {
    visible: boolean;
    onClose: () => void;
    establishment: Establishment;
}

const TikTokIcon = ({ size, color }: { size: number; color: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M19.589 6.686a4.793 4.793 0 0 1-3.288-1.442 4.832 4.832 0 0 1-1.301-3.244h-3.049v13.791a2.894 2.894 0 1 1-3.111-2.873c.129-.001.258.006.386.021v-3.16a5.952 5.952 0 1 0 4.167 4.195l.001-8.156A7.835 7.835 0 0 0 19.589 9.3V6.686z"
            fill={color}
        />
    </Svg>
);

/** "@name", with the spaces and line breaks some rows carry, as it goes in a link. */
const handle = (value: string) => value.trim().replace(/^@/, '');

const open = (url: string) =>
    Linking.openURL(url).catch(() => showDialog('No se pudo abrir', url));

/** A business up close: its sign, its window and how to reach it. */
const EstablishmentModal: React.FC<EstablishmentModalProps> = ({ visible, onClose, establishment }) => {
    const insets = useSafeAreaInsets();

    if (!establishment) {return null;}

    const sign = signFor(establishment.id);
    const category = establishment.promotions?.[0]?.category;
    const { phone, instagram, website, tiktok } = establishment;
    const links = [
        phone?.trim() && { label: 'WhatsApp', icon: 'whatsapp', url: `https://wa.me/${toEcuadorInternational(phone)}` },
        instagram?.trim() && { label: 'Instagram', icon: 'instagram', url: `https://instagram.com/${handle(instagram)}` },
        website?.trim() && { label: 'Web', icon: 'web', url: website.trim() },
        tiktok?.trim() && { label: 'TikTok', icon: 'tiktok', url: `https://www.tiktok.com/@${handle(tiktok)}` },
    ].filter((l): l is { label: string; icon: string; url: string } => !!l);

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" />
                <View style={styles.sheet}>
                    <View style={[styles.sign, { backgroundColor: sign.color }]}>
                        <View style={styles.signText}>
                            {category || establishment.isFeatured ? (
                                <Text style={[styles.category, { color: sign.ink }]}>
                                    {[establishment.isFeatured && 'Destacado', category && promotionLook(category).label].filter(Boolean).join(', ')}
                                </Text>
                            ) : null}
                            <Text style={[styles.name, { color: sign.ink }]} numberOfLines={3} accessibilityRole="header">
                                {establishment.name}
                            </Text>
                        </View>
                        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar">
                            <MaterialCommunityIcons name="close" size={22} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>
                    <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
                        {establishment.imageUrl ? (
                            <Image source={{ uri: establishment.imageUrl }} style={styles.window} resizeMode="cover" />
                        ) : null}
                        <View style={styles.content}>
                            {establishment.address?.trim() ? (
                                <Text style={styles.address}>{establishment.address.trim()}</Text>
                            ) : null}
                            {establishment.description?.trim() ? (
                                <Text style={styles.description}>{establishment.description.trim()}</Text>
                            ) : null}
                            {links.length > 0 ? (
                                <View style={styles.links}>
                                    {links.map(link => (
                                        <TouchableOpacity
                                            key={link.label}
                                            style={styles.link}
                                            onPress={() => open(link.url)}
                                            activeOpacity={0.8}
                                            accessibilityRole="button"
                                            accessibilityLabel={link.label}>
                                            {link.icon === 'tiktok' ? (
                                                <TikTokIcon size={24} color="#FFFFFF" />
                                            ) : (
                                                <MaterialCommunityIcons name={link.icon} size={26} color="#FFFFFF" />
                                            )}
                                            <Text style={styles.linkText} numberOfLines={1}>{link.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ) : null}
                        </View>
                    </ScrollView>
                </View>
            </View>
          <DialogHost active={visible} />
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(4, 19, 12, 0.6)' },
    backdrop: { ...StyleSheet.absoluteFillObject },
    sheet: {
        maxHeight: '85%',
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 6,
        borderTopRightRadius: 56,
        overflow: 'hidden',
    },
    sign: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 24, paddingBottom: 20, paddingLeft: 22, paddingRight: 24 },
    signText: { flex: 1, gap: 4 },
    category: { fontSize: 14, fontWeight: '700' },
    name: { fontSize: 32, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5 },
    close: {
        width: 44,
        height: 44,
        borderRadius: 6,
        borderTopRightRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: valley.tinta,
    },
    window: { width: '100%', height: 200 },
    content: { padding: 22, gap: 12 },
    address: { fontSize: 16, fontWeight: '700', color: valley.selva },
    description: { fontSize: 16, lineHeight: 24, color: '#33413A' },
    links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
    link: {
        flexGrow: 1,
        flexBasis: '45%',
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 12,
        borderRadius: 6,
        borderTopRightRadius: 24,
        backgroundColor: valley.selva,
    },
    linkText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});

export default EstablishmentModal;

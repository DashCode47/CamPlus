import React, { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { Chip } from '../../../../components/ui/Chip';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { valley } from '../../../../config/colors';
import { formatListingPrice } from '../../../../core/utils/monetization';
import { cleanPriceInput, priceToInput } from '../../../../core/utils/price';
import { uuid } from '../../../../core/utils/uuid';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { PostStackParamList } from '../../../../navigation/types';
import { useAuthStore, useMarketplaceStore } from '../../../../store';
import { ProductCategory } from '../../../marketplace/domain/entities/product.entity';
import { ListingPreview } from '../../../marketplace/presentation/components/ListingPreview';
import { CATEGORY_LOOKS } from '../../../marketplace/utils/category-look';
import { draftPrice, listingProblems, MAX_PHOTOS } from '../../../marketplace/utils/listing-draft';

const CATEGORIES: ProductCategory[] = ['TECHNOLOGY', 'BOOKS', 'UNIFORMS', 'HOME', 'HOUSING', 'SERVICES', 'OTHER'];

/** Without base64 it is a photo already saved. */
type Photo = { uri: string; base64?: string; type: string; name: string };

/** Creates or edits a listing on top of its own stall, which changes as it is filled in. */
export const CreatePostScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<PostStackParamList, 'CreatePost'>>();
  const params = useRoute<RouteProp<PostStackParamList, 'CreatePost'>>().params;
  const editing = params?.product;
  const user = useAuthStore(s => s.user);
  const { createProduct, updateProduct } = useMarketplaceStore.getState();
  useHideNavbar(true);
  const scroll = useRef<ScrollView>(null);

  const [id] = useState(() => editing?.id ?? uuid());
  const [title, setTitle] = useState(editing?.title ?? '');
  const [price, setPrice] = useState(editing && editing.price > 0 ? priceToInput(editing.price) : '');
  const [askPrice, setAskPrice] = useState(!!editing && !(editing.price > 0));
  // Opened from the Arriendos section: start with that category picked.
  const [category, setCategory] = useState<ProductCategory | null>(editing?.category ?? params?.category ?? null);
  const [description, setDescription] = useState(editing?.description ?? '');
  const [contact, setContact] = useState(editing?.contact ?? '');
  const [photos, setPhotos] = useState<Photo[]>(
    () => (editing?.imageUrls ?? []).map(uri => ({ uri, type: 'image/jpeg', name: uri })),
  );
  // Nothing is marked as missing before trying to publish it.
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [published, setPublished] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const rental = category === 'HOUSING';
  const draft = { title, category, price, askPrice, description, contact, photos: photos.length };
  const problemsNow = () => listingProblems(draft, editing?.contact ?? null);
  const problems = tried ? problemsNow() : {};
  const amount = draftPrice(draft);

  const addPhotos = async () => {
    const result = await ImagePicker.launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      selectionLimit: MAX_PHOTOS - photos.length,
      includeBase64: true,
    });
    if (result.didCancel) {return;}
    if (result.errorCode) {
      setFailure(result.errorCode === 'permission'
        ? 'CamPlus no tiene permiso para usar la galería. Puedes activarlo en Ajustes.'
        : 'No pudimos abrir tus fotos. Intenta de nuevo.');
      return;
    }
    const picked = (result.assets ?? []).filter(asset => asset.uri && asset.base64).map((asset, i) => ({
      uri: asset.uri!,
      base64: asset.base64,
      type: asset.type ?? 'image/jpeg',
      name: asset.fileName ?? `image_${Date.now()}_${i}.jpg`,
    }));
    setPhotos(prev => [...prev, ...picked].slice(0, MAX_PHOTOS));
  };

  const save = async () => {
    setTried(true);
    const found = problemsNow();
    if (Object.keys(found).length > 0 || !category || amount === null) {
      // Everything but the description and the contact is at the top.
      if (found.photos || found.title || found.category) {scroll.current?.scrollTo({ y: 250, animated: true });}
      return;
    }
    const data = { title: title.trim(), description: description.trim(), price: amount, category, contact: contact.trim() };
    const added = photos.filter(p => p.base64).map(p => ({ base64: p.base64!, type: p.type, name: p.name }));
    setSaving(true);
    try {
      if (editing) {
        await updateProduct(editing, { ...data, imageUrls: photos.filter(p => !p.base64).map(p => p.uri) }, added);
        navigation.goBack();
      } else {
        if (!user) {throw new Error('No authenticated user');}
        await createProduct({ id, ...data, images: added, authorId: user.id });
        setPublished(true);
      }
    } catch (error: any) {
      console.warn('Saving listing:', error?.message);
      setFailure(editing
        ? 'No guardamos los cambios. Revisa tu conexión e intenta de nuevo.'
        : 'No pudimos publicar el anuncio. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    setPublished(false);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={editing ? 'Editar anuncio' : 'Crear anuncio'} onBack={() => navigation.goBack()} />

      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ListingPreview
          id={id}
          title={title.trim() || 'Tu anuncio'}
          price={amount === null ? 'Tu precio' : formatListingPrice(amount, rental)}
          category={category}
          photo={photos[0]?.uri ?? null}
          seller={(user?.name ?? '').trim().split(/\s+/)[0] || 'Tú'}
        />

        <View style={styles.form}>
          <FormField label="Fotos" hint="Hasta 4. La primera es la portada." error={problems.photos}>
            <View style={styles.photos}>
              {photos.map((photo, i) => (
                <View key={photo.uri} style={styles.slot}>
                  <Image source={{ uri: photo.uri }} style={styles.photo} accessible accessibilityLabel={`Foto ${i + 1} de ${photos.length}`} />
                  <TouchableOpacity
                    style={styles.remove}
                    onPress={() => setPhotos(prev => prev.filter(p => p !== photo))}
                    accessibilityRole="button"
                    accessibilityLabel={`Quitar foto ${i + 1}`}>
                    <View style={styles.removeMark}>
                      <MaterialCommunityIcons name="close" size={18} color="#FFFFFF" />
                    </View>
                  </TouchableOpacity>
                </View>
              ))}
              {photos.length < MAX_PHOTOS ? (
                <TouchableOpacity
                  style={[styles.slot, styles.add]}
                  onPress={addPhotos}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Agregar fotos">
                  <MaterialCommunityIcons name="camera-plus-outline" size={28} color={valley.tinta} />
                </TouchableOpacity>
              ) : null}
            </View>
          </FormField>

          <FormField label="Título" error={problems.title}>
            <TextField
              placeholder={rental ? 'Ej. Cuarto amoblado cerca de la U' : 'Ej. Calculadora Casio'}
              accessibilityLabel="Título"
              value={title}
              onChangeText={setTitle}
              invalid={!!problems.title}
            />
          </FormField>

          <FormField label="Categoría" error={problems.category}>
            <View style={styles.chips}>
              {CATEGORIES.map(key => {
                const look = CATEGORY_LOOKS[key];
                return (
                  <Chip key={key} label={look.label} selected={category === key} color={look.color} ink={look.ink} onPress={() => setCategory(key)} />
                );
              })}
            </View>
          </FormField>

          <FormField label={rental ? 'Precio al mes, en dólares' : 'Precio, en dólares'} error={problems.price}>
            {askPrice ? null : (
              <TextField
                icon="currency-usd"
                placeholder="0.00"
                accessibilityLabel={rental ? 'Precio al mes, en dólares' : 'Precio, en dólares'}
                keyboardType="decimal-pad"
                value={price}
                onChangeText={text => {
                  const cleaned = cleanPriceInput(text);
                  if (cleaned !== null) {setPrice(cleaned);}
                }}
                invalid={!!problems.price}
              />
            )}
            <TouchableOpacity
              style={styles.ask}
              onPress={() => setAskPrice(!askPrice)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: askPrice }}
              accessibilityLabel="Precio a consultar">
              <MaterialCommunityIcons name={askPrice ? 'checkbox-marked' : 'checkbox-blank-outline'} size={26} color={valley.selva} />
              <View style={styles.askText}>
                <Text style={styles.askTitle}>Precio a consultar</Text>
                <Text style={styles.askHint}>El anuncio dirá "Consultar" en lugar del precio.</Text>
              </View>
            </TouchableOpacity>
          </FormField>

          <FormField label="Descripción" error={problems.description}>
            <TextField
              placeholder={rental ? 'Qué incluye, a qué distancia queda, desde cuándo' : 'En qué estado está, qué incluye, dónde lo entregas'}
              accessibilityLabel="Descripción"
              value={description}
              onChangeText={setDescription}
              invalid={!!problems.description}
              multiline
            />
          </FormField>

          <FormField label="Tu número" hint="Te escribirán por WhatsApp. Se ve en el anuncio." error={problems.contact}>
            <TextField
              icon="whatsapp"
              placeholder="099 123 4567"
              accessibilityLabel="Tu número"
              keyboardType="phone-pad"
              value={contact}
              onChangeText={text => setContact(text.replace(/[^0-9+\s]/g, ''))}
              invalid={!!problems.contact}
            />
          </FormField>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        {Object.keys(problems).length > 0
          ? <Text style={styles.missing} accessibilityRole="alert">Revisa lo marcado en rojo.</Text>
          : editing ? null : <Text style={styles.note}>Estará en el Mercado durante 60 días.</Text>}
        <Button label={editing ? 'Guardar' : 'Publicar'} onPress={save} loading={saving} />
      </View>

      <SuccessModal
        visible={published}
        title="¡Anuncio publicado!"
        message="Ya está en el Mercado durante 60 días. En Mis publicaciones puedes editarlo, renovarlo o marcarlo como vendido."
        buttonText="Continuar"
        onClose={close}
      />
      <ErrorModal visible={!!failure} message={failure ?? ''} onClose={() => setFailure(null)} />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  content: { paddingBottom: 8 },
  form: { paddingHorizontal: 20 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { width: 76, height: 76, borderRadius: 4, borderTopRightRadius: 22, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  remove: { position: 'absolute', right: 0, bottom: 0, width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'flex-end' },
  removeMark: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 10, backgroundColor: valley.tinta },
  add: { alignItems: 'center', justifyContent: 'center', backgroundColor: valley.maiz },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, marginTop: 8 },
  askText: { flex: 1 },
  askTitle: { fontSize: 16, fontWeight: '600', color: valley.tinta },
  askHint: { fontSize: 14, lineHeight: 18, color: '#4C5A53' },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  note: { fontSize: 14, lineHeight: 19, color: '#33413A', marginBottom: 8 },
  missing: { fontSize: 15, lineHeight: 19, fontWeight: '600', color: '#B42318', marginBottom: 8 },
});

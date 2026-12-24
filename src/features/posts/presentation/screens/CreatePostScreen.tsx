import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Modal,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PostStackParamList } from '../../../../navigation/types';
import { useAuthStore, useMarketplaceStore } from '../../../../store';
import { ProductCategory } from '../../../marketplace/domain/entities/product.entity';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'react-native-image-picker';
import { colors } from '../../../../config/colors';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { cleanPriceInput, parsePrice, priceToInput } from '../../../../core/utils/price';
import { Text, TextInput } from '../../../../components/ui/Text';
import { Button } from '../../../../components/ui/Button';

// Form label → stored category.
const categoryMap: Record<string, ProductCategory> = {
  'Tecnología': 'TECHNOLOGY',
  'Libros': 'BOOKS',
  'Ropa': 'UNIFORMS',
  'Hogar': 'HOME',
  'Servicios': 'SERVICES',
  'Arriendos': 'HOUSING',
  'Otros': 'OTHER',
};

type CreatePostScreenNavigationProp = NativeStackNavigationProp<PostStackParamList, 'CreatePost'>;

/** Small "x" on a chosen photo. */
const RemoveImageButton = ({ onPress }: { onPress: () => void }) => (
  <TouchableOpacity
    style={removeStyles.button}
    onPress={onPress}
    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    accessibilityRole="button"
    accessibilityLabel="Quitar foto">
    <MaterialCommunityIcons name="close" size={14} color="#fff" />
  </TouchableOpacity>
);

const removeStyles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export const CreatePostScreen = () => {
  const route = useRoute<RouteProp<PostStackParamList, 'CreatePost'>>();
  const editing = route.params?.product;
  const [title, setTitle] = useState(editing?.title ?? '');
  const [price, setPrice] = useState(editing && editing.price > 0 ? priceToInput(editing.price) : '');
  const currency = 'USD'; // Ecuador uses US dollars
  const [askPrice, setAskPrice] = useState(!!editing && !(editing.price > 0));
  // Opened from the Arriendos section: start with that category picked.
  const [category, setCategory] = useState(() => {
    const preset = editing?.category ?? route.params?.category;
    return preset ? Object.keys(categoryMap).find(k => categoryMap[k] === preset) ?? '' : '';
  });
  const [description, setDescription] = useState(editing?.description ?? '');
  const [phoneNumber, setPhoneNumber] = useState(editing?.contact ?? '');
  const [loading, setLoading] = useState(false);
  // Photos without base64 are already saved (editing).
  const [images, setImages] = useState<{ uri: string; base64?: string; type: string; name: string }[]>(
    () => (editing?.imageUrls ?? []).map(uri => ({ uri, type: 'image/jpeg', name: uri })),
  );
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const navigation = useNavigation<CreatePostScreenNavigationProp>();
  const { user } = useAuthStore();

  const { createProduct, updateProduct } = useMarketplaceStore();

  useHideNavbar(true);

  const handleImagePick = async () => {
    try {
      const result = await ImagePicker.launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 4,
        includeBase64: true,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        showError('No se pudo acceder a las imágenes. Verifica los permisos de la aplicación.');
        return;
      }

      if (result.assets && result.assets.length > 0) {
        const availableSlots = 4 - images.length;
        const imagesToAdd = result.assets.slice(0, availableSlots).map((asset) => ({
          uri: asset.uri!,
          base64: asset.base64 ?? undefined,
          type: asset.type ?? 'image/jpeg',
          name: asset.fileName ?? `image_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`,
        }));

        if (imagesToAdd.length > 0) {
          setImages([...images, ...imagesToAdd]);
        } else {
          showError('Ya has seleccionado el máximo de 4 imágenes');
        }
      }
    } catch (error: any) {
      showError('Ocurrió un error al seleccionar las imágenes. Intenta nuevamente.');
      console.error('Error selecting images:', error);
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const showError = (message: string) => {
    setErrorMessage(message);
    setShowErrorModal(true);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !category.trim()) {
      showError('Por favor completa todos los campos requeridos');
      return;
    }

    // Stored as 0, which the Marketplace shows as "Consultar".
    const priceNumber = askPrice ? 0 : parsePrice(price);
    if (priceNumber === null || (!askPrice && priceNumber <= 0)) {
      showError('Escribe un precio o marca "Precio a consultar"');
      return;
    }

    if (!phoneNumber.trim()) {
      showError('El número de contacto es requerido');
      return;
    }

    if (images.length === 0) {
      showError('Por favor selecciona al menos una imagen');
      return;
    }

    try {
      setLoading(true);
      if (!user) throw new Error('Usuario no autenticado');

      const newImages = images.filter(img => img.base64).map(img => ({ base64: img.base64!, type: img.type, name: img.name }));

      if (editing) {
        await updateProduct(editing, {
          title: title.trim(),
          description: description.trim(),
          price: priceNumber,
          category: categoryMap[category] ?? 'OTHER',
          contact: phoneNumber.trim(),
          imageUrls: images.filter(img => !img.base64).map(img => img.uri),
        }, newImages);
        navigation.goBack();
        return;
      }

      await createProduct({
        title: title.trim(),
        description: description.trim(),
        price: priceNumber,
        category: categoryMap[category] ?? 'OTHER',
        images: newImages,
        contact: phoneNumber.trim(),
        authorId: user.id,
      });
      setShowSuccessModal(true);
    } catch (error: any) {
      console.warn('Saving listing:', error?.message);
      showError(editing
        ? 'No se guardaron los cambios. Revisa tu conexión e intenta de nuevo.'
        : 'No se pudo publicar. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };



  const categories = ['Tecnología', 'Libros', 'Ropa', 'Hogar', 'Arriendos', 'Servicios', 'Otros'];

  return (
    <View style={styles.container}>
      {/* Header */}
      <ScreenHeader title={editing ? 'Editar anuncio' : 'Crear publicación'} onBack={() => navigation.goBack()} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>

        {/* Título Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Título</Text>
          <TextInput
            style={styles.titleInput}
            placeholder="Ej: Vendo calculadora Casio"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Image Section */}
        <View style={styles.imageSection}>
          <TouchableOpacity
            style={styles.mainImageContainer}
            onPress={handleImagePick}
            accessible={!images[0]}
            accessibilityRole="button"
            accessibilityLabel="Agregar foto principal"
            activeOpacity={0.8}>
            {images[0] ? (
              <>
                <Image source={{ uri: images[0].uri }} style={styles.mainImage} />
                <RemoveImageButton onPress={() => handleRemoveImage(0)} />
              </>
            ) : (
              <View style={styles.imagePlaceholder}>
                <MaterialCommunityIcons name="image-multiple" size={48} color="#D9D9D9" />
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.sideImagesContainer}>
            {[1, 2, 3].map((index) => (
              <TouchableOpacity
                key={index}
                style={styles.sideImageContainer}
                onPress={handleImagePick}
                accessible={!images[index]}
                accessibilityRole="button"
                accessibilityLabel="Agregar otra foto"
                activeOpacity={0.8}>
                {images[index] ? (
                  <>
                    <Image source={{ uri: images[index].uri }} style={styles.sideImage} />
                    <RemoveImageButton onPress={() => handleRemoveImage(index)} />
                  </>
                ) : (
                  <View style={styles.sideImagePlaceholder}>
                    <MaterialCommunityIcons name="image-multiple" size={24} color="#D9D9D9" />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Precio Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Precio</Text>
          <View style={[styles.priceContainer, askPrice && styles.priceDisabled]}>
            <View
              style={styles.currencySelector}>
              <Text style={styles.currencyText}>{currency}</Text>
            </View>
            <View style={styles.priceInputWrapper}>
              <Text style={styles.pricePrefix}>$</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                value={askPrice ? '' : price}
                editable={!askPrice}
                onChangeText={(text) => {
                  const cleaned = cleanPriceInput(text);
                  if (cleaned !== null) {setPrice(cleaned);}
                }}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <TouchableOpacity
            style={styles.askPrice}
            onPress={() => setAskPrice(!askPrice)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: askPrice }}
            accessibilityLabel="Precio a consultar">
            <MaterialCommunityIcons
              name={askPrice ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={24}
              color={colors.primary}
            />
            <View style={styles.askPriceText}>
              <Text style={styles.askPriceTitle}>Precio a consultar</Text>
              <Text style={styles.askPriceHint}>El anuncio dirá "Consultar" en lugar del precio.</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Categoría Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categoría</Text>
          <TouchableOpacity
            style={styles.categoryInput}
            onPress={() => setShowCategoryModal(true)}>
            <Text style={[styles.categoryInputText, !category && styles.categoryPlaceholder]}>
              {category || 'Selecciona una categoría'}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={24} color="#131413" />
          </TouchableOpacity>
        </View>

        {/* Descripción Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Descripción</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="Escribe una descripción del producto..."
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
        </View>

        {/* Contacto Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contacto</Text>
          <TextInput
            style={styles.contactInput}
            placeholder="000 000 0000"
            placeholderTextColor={colors.textMuted}
            value={phoneNumber}
            onChangeText={(text) => {
              const cleaned = text.replace(/[^0-9+\s]/g, '');
              setPhoneNumber(cleaned);
            }}
            keyboardType="phone-pad"
          />
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <Button label="Cancelar" variant="secondary" onPress={() => navigation.goBack()} disabled={loading} style={styles.actionButton} />
        <Button label={editing ? 'Guardar' : 'Publicar'} onPress={handleSubmit} loading={loading} style={styles.actionButton} />
      </View>

      {/* Category Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar categoría</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)} accessibilityRole="button" accessibilityLabel="Cerrar">
                <MaterialCommunityIcons name="close" size={24} color="#131413" />
              </TouchableOpacity>
            </View>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={styles.modalOption}
                onPress={() => {
                  setCategory(cat);
                  setShowCategoryModal(false);
                }}>
                <Text style={styles.modalOptionText}>{cat}</Text>
                {category === cat && (
                  <MaterialCommunityIcons name="check" size={24} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Error Modal */}
      <Modal
        visible={showErrorModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowErrorModal(false)}>
        <View style={styles.successModalOverlay}>
          <View style={styles.successModalContent}>
            <View style={styles.successIconContainer}>
              <MaterialCommunityIcons name="alert-circle" size={64} color={colors.error} />
            </View>
            <Text style={styles.successTitle}>Error</Text>
            <Text style={styles.successMessage}>{errorMessage}</Text>
            <TouchableOpacity
              style={[styles.successButton, { backgroundColor: colors.error }]}
              onPress={() => setShowErrorModal(false)}
              activeOpacity={0.8}>
              <Text style={styles.successButtonText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          navigation.goBack();
        }}>
        <View style={styles.successModalOverlay}>
          <View style={styles.successModalContent}>
            <View style={styles.successIconContainer}>
              <MaterialCommunityIcons name="check-circle" size={64} color={colors.success} />
            </View>
            <Text style={styles.successTitle}>¡Publicación creada!</Text>
            <Text style={styles.successMessage}>
              Ya está en el Mercado durante 60 días. En Mis publicaciones puedes editarla, renovarla o marcarla como vendida.
            </Text>
            <TouchableOpacity
              style={styles.successButton}
              onPress={() => {
                setShowSuccessModal(false);
                navigation.goBack();
              }}
              activeOpacity={0.8}>
              <Text style={styles.successButtonText}>Continuar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  imageSection: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  mainImageContainer: {
    flex: 1,
    height: 200,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    overflow: 'hidden',
  },
  mainImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  sideImagesContainer: {
    gap: 8,
  },
  sideImageContainer: {
    width: 80,
    height: 60,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    overflow: 'hidden',
  },
  sideImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  sideImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#131413',
    marginBottom: 12,
  },
  titleInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#131413',
  },
  priceDisabled: { opacity: 0.45 },
  askPrice: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, marginTop: 8 },
  askPriceText: { flex: 1 },
  askPriceTitle: { fontSize: 15, fontWeight: '600', color: '#131413' },
  askPriceHint: { fontSize: 13, color: '#5F6461' },
  priceContainer: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
  },
  currencySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRightWidth: 1,
    borderRightColor: '#E0E0E0',
    gap: 8,
  },
  currencyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#131413',
  },
  priceInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  pricePrefix: {
    fontSize: 16,
    color: colors.textMuted,
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    color: '#131413',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#131413',
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#131413',
  },
  categoryInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
  },
  categoryInputText: {
    fontSize: 16,
    color: '#131413',
    flex: 1,
  },
  categoryPlaceholder: {
    color: colors.textMuted,
  },
  descriptionInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    minHeight: 120,
    fontSize: 16,
    color: '#131413',
  },
  contactInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#131413',
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  actionButton: { flex: 1 },
  successModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  successModalContent: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  successIconContainer: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primaryDark,
    marginBottom: 12,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 16,
    fontWeight: '400',
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  successButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
  },
});

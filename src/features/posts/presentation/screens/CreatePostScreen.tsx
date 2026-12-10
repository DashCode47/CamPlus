import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Text,
  ScrollView,
  TextInput,
  Modal,
  } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PostStackParamList } from '../../../../navigation/types';
import { useAuthStore, useMarketplaceStore } from '../../../../store';
import { ProductCategory } from '../../../marketplace/domain/entities/product.entity';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'react-native-image-picker';
import { colors } from '../../../../config/colors';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { ScreenHeader } from '../../../../components/ScreenHeader';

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
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const currency = 'USD'; // Ecuador uses US dollars
  const [paymentMethod, setPaymentMethod] = useState('Todas');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<{ uri: string; base64?: string; type: string; name: string }[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const navigation = useNavigation<CreatePostScreenNavigationProp>();
  const { user } = useAuthStore();

  const { createProduct } = useMarketplaceStore();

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

    if (!price.trim()) {
      showError('El precio es requerido');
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

      await createProduct({
        title: title.trim(),
        description: description.trim(),
        price: parseFloat(price),
        category: categoryMap[category] ?? 'OTHER',
        images: images.filter(img => img.base64).map(img => ({
          base64: img.base64!,
          type: img.type,
          name: img.name,
        })),
        contact: phoneNumber.trim(),
        authorId: user.id,
      });
      setShowSuccessModal(true);
    } catch (error: any) {
      showError(error.message || 'No se pudo crear la publicación. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const categoryMap: Record<string, ProductCategory> = {
    'Tecnología': 'TECHNOLOGY',
    'Libros': 'BOOKS',
    'Ropa': 'UNIFORMS',
    'Servicios': 'SERVICES',
    'Arriendos': 'HOUSING',
    'Otros': 'OTHER',
  };

  const paymentMethods = ['Todas', 'Efectivo', 'Transferencia', 'Tarjeta'];
  const categories = ['Tecnología', 'Libros', 'Ropa', 'Arriendos', 'Servicios', 'Otros'];

  return (
    <View style={styles.container}>
      {/* Header */}
      <ScreenHeader title="Crear publicación" onBack={() => navigation.goBack()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>

        {/* Título Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Título</Text>
          <TextInput
            style={styles.titleInput}
            placeholder="Ej: Vendo calculadora Casio"
            placeholderTextColor="#B6B6B6"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Image Section */}
        <View style={styles.imageSection}>
          <TouchableOpacity
            style={styles.mainImageContainer}
            onPress={handleImagePick}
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

        {/* Objetivo Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Objetivo</Text>
          <TouchableOpacity style={styles.saleButton}>
            <Text style={styles.saleButtonText}>Venta</Text>
          </TouchableOpacity>
        </View>

        {/* Precio Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Precio</Text>
          <View style={styles.priceContainer}>
            <View
              style={styles.currencySelector}>
              <Text style={styles.currencyText}>{currency}</Text>
            </View>
            <View style={styles.priceInputWrapper}>
              <Text style={styles.pricePrefix}>$</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="0.00"
                placeholderTextColor="#B6B6B6"
                value={price}
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^0-9.]/g, '');
                  const parts = cleaned.split('.');
                  if (parts.length > 2) return;
                  if (parts[1] && parts[1].length > 2) return;
                  setPrice(cleaned);
                }}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        {/* Métodos de pago Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Métodos de pago permitidos</Text>
          <TouchableOpacity
            style={styles.paymentSelector}
            onPress={() => setShowPaymentModal(true)}>
            <View style={styles.paymentSelectorLeft}>
              <View style={styles.paymentIcon}>
                <Text style={styles.paymentIconText}>$</Text>
              </View>
              <View style={styles.paymentTextContainer}>
                <Text style={styles.paymentLabel}>Seleccione como desea recibir el pago</Text>
                <Text style={styles.paymentValue}>{paymentMethod}</Text>
              </View>
            </View>
            <MaterialCommunityIcons name="chevron-down" size={24} color="#131413" />
          </TouchableOpacity>
        </View>

        {/* Categoría Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categoría</Text>
          <TouchableOpacity
            style={styles.categoryInput}
            onPress={() => setShowCategoryModal(true)}>
            <Text style={[styles.categoryInputText, !category && styles.categoryPlaceholder]}>
              {category || 'Seleccione una categoría'}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={24} color="#131413" />
          </TouchableOpacity>
        </View>

        {/* Descripción Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Descripción</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="Escriba una descripción del producto..."
            placeholderTextColor="#B6B6B6"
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
            placeholderTextColor="#B6B6B6"
            value={phoneNumber}
            onChangeText={(text) => {
              const cleaned = text.replace(/[^0-9\s]/g, '');
              setPhoneNumber(cleaned);
            }}
            keyboardType="phone-pad"
          />
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          disabled={loading}>
          <Text style={styles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.publishButton}
          onPress={handleSubmit}
          disabled={loading}>
          <Text style={styles.publishButtonText}>
            {loading ? 'Publicando...' : 'Publicar'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Payment Method Modal */}
      <Modal
        visible={showPaymentModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPaymentModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Métodos de Pago</Text>
              <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#131413" />
              </TouchableOpacity>
            </View>
            {paymentMethods.map((method) => (
              <TouchableOpacity
                key={method}
                style={styles.modalOption}
                onPress={() => {
                  setPaymentMethod(method);
                  setShowPaymentModal(false);
                }}>
                <Text style={styles.modalOptionText}>{method}</Text>
                {paymentMethod === method && (
                  <MaterialCommunityIcons name="check" size={24} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Category Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar Categoría</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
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
            <Text style={styles.successTitle}>¡Publicación Creada!</Text>
            <Text style={styles.successMessage}>
              Tu publicación ha sido creada exitosamente y ya está disponible en el marketplace.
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
  saleButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignSelf: 'flex-start',
  },
  saleButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.white,
  },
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
    color: '#B6B6B6',
    marginRight: 4,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    color: '#131413',
  },
  paymentSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    padding: 16,
  },
  paymentSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  paymentIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentIconText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#131413',
  },
  paymentTextContainer: {
    flex: 1,
  },
  paymentLabel: {
    fontSize: 12,
    color: '#B6B6B6',
    marginBottom: 4,
  },
  paymentValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#383938',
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
    color: '#B6B6B6',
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
  cancelButton: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  publishButton: {
    flex: 1,
    backgroundColor: '#131413',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.white,
  },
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

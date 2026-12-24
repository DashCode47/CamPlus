import { useEffect } from 'react';
import { openWhatsApp } from '../../../../core/utils/monetization';
import { analytics } from '../../../../services/analytics.service';
import { Product } from '../../domain/entities/product.entity';
import { useMarketplaceStore } from '../store/marketplace.store';
import { showDialog } from '../../../../components/Dialog';

/** What every listing card can do: open, save and write to the seller. */
export const useListing = (product: Product, onPress: () => void) => {
  const isSaved = useMarketplaceStore(s => s.favoriteIds.includes(product.id));
  const toggleFavorite = useMarketplaceStore(s => s.toggleFavorite);

  useEffect(() => {
    analytics.trackImpression('PRODUCT', product.id);
  }, [product.id]);

  const open = () => {
    analytics.trackClick('PRODUCT', product.id);
    onPress();
  };

  const toggleSave = () => {
    toggleFavorite(product).catch(() =>
      showDialog('No se pudo guardar', 'Revisa tu conexión e inténtalo de nuevo.'),
    );
  };

  const contact = async () => {
    analytics.trackContact('PRODUCT', product.id);
    const opened = product.contact
      ? await openWhatsApp(product.contact, `Hola, vi tu anuncio "${product.title}" en CamPlus. ¿Sigue disponible?`).catch(() => false)
      : false;
    if (!opened) {
      showDialog('Contactar', product.contact || 'Información de contacto no disponible');
    }
  };

  return { isSaved, open, toggleSave, contact };
};

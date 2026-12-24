/** Intereses que el estudiante puede elegir (registro y onboarding). */
export const AVAILABLE_INTERESTS = [
  'Música', 'Videojuegos', 'Deportes', 'Cine',
  'Tecnología', 'Conocer gente', 'Fiestas', 'Gimnasio',
  'Comida', 'Robótica', 'Arte', 'Lectura',
  'Fotografía', 'Viajes', 'Emprendimiento', 'Voluntariado',
];

export const MAX_INTERESTS = 5;

const ICONS: Record<string, string> = {
  'Música': 'music-note',
  'Videojuegos': 'controller-classic-outline',
  'Deportes': 'soccer',
  'Cine': 'movie-open-outline',
  'Tecnología': 'laptop',
  'Conocer gente': 'account-group-outline',
  'Fiestas': 'glass-cocktail',
  'Gimnasio': 'dumbbell',
  'Comida': 'food-variant',
  'Robótica': 'robot-outline',
  'Arte': 'palette-outline',
  'Lectura': 'book-open-variant',
  'Fotografía': 'camera-outline',
  'Viajes': 'airplane',
  'Emprendimiento': 'lightbulb-outline',
  'Voluntariado': 'hand-heart-outline',
};

export const interestIcon = (interest: string): string => ICONS[interest] ?? 'tag-outline';

/**
 * Términos y Privacidad que se ven en la app.
 *
 * BORRADOR: describe lo que la app hace hoy, pero no lo ha revisado un abogado.
 * Antes de lanzar: revisarlo.
 * Después de cambiar algo aquí: "node scripts/build-legal-pages.js" y publicar
 * links/, para que las páginas web (App Store y Google Play piden el enlace)
 * digan lo mismo.
 * Si la app empieza a guardar o compartir otros datos, hay que actualizarlo.
 */

/** El único correo que muestra la app: soporte, textos legales y ofertas de empleo. */
export const SUPPORT_EMAIL = 'daviddev47@hotmail.com';

export const LEGAL_UPDATED = '24 de diciembre de 2026';

export interface LegalSection {
  title: string;
  body: string;
}

const contact = SUPPORT_EMAIL ? [{ title: 'Contacto', body: `Escríbenos a ${SUPPORT_EMAIL}.` }] : [];

export const TERMS: LegalSection[] = [
  {
    title: 'Qué es CamPlus',
    body: 'CamPlus es una app para estudiantes: horario, eventos, planes, confesiones, compra y venta, beneficios y viajes compartidos. Es un proyecto independiente: no es una app oficial de la Universidad de las Fuerzas Armadas ESPE ni la representa.',
  },
  {
    title: 'Tu cuenta',
    body: 'Usa tus datos reales, no compartas tu contraseña y no te hagas pasar por otra persona. Puedes eliminar tu cuenta cuando quieras desde Perfil.',
  },
  {
    title: 'Lo que publicas',
    body: 'Eres responsable de lo que publicas. No se permite acoso, odio, amenazas, contenido sexual, datos personales de otras personas, estafas, spam, ni vender artículos ilegales o peligrosos. Podemos ocultar o borrar contenido y suspender cuentas que no cumplan.',
  },
  {
    title: 'Seguridad infantil',
    body: 'Está prohibido cualquier contenido o conducta de abuso o explotación sexual infantil, incluido el material de abuso sexual infantil, el acercamiento a menores con fines sexuales, la sextorsión y la trata. Si lo ves, repórtalo con el motivo "Abuso o explotación de menores". Eliminamos ese contenido, suspendemos la cuenta y lo reportamos a las autoridades.',
  },
  {
    title: 'Reportar y bloquear',
    body: 'Puedes reportar una confesión, un producto, un evento, un plan o un viaje. Las personas que administran CamPlus revisan los reportes. Quien publicó no sabe quién lo reportó. También puedes bloquear a una persona: dejan de ver lo que publica el otro, salvo los planes y viajes en los que ya van juntos y las confesiones, que son anónimas. No le avisamos.',
  },
  {
    title: 'Compras y beneficios',
    body: 'Los tratos del Mercado son entre estudiantes. CamPlus no cobra, no entrega ni garantiza los productos. Los descuentos los ofrece cada negocio, que define sus condiciones.',
  },
  {
    title: 'Viajes compartidos',
    body: 'CamPlus solo ayuda a que estudiantes con la misma ruta se encuentren. No es un servicio de transporte y no verifica la identidad, la licencia, el seguro ni el vehículo de nadie. Confirma los datos antes de viajar y decide con cuidado.',
  },
  {
    title: 'Planes y eventos',
    body: 'Los organizan estudiantes u otras personas, no CamPlus. Asistir es tu decisión.',
  },
  {
    title: 'Cambios',
    body: 'Podemos actualizar estos términos. La fecha de la última versión está al inicio.',
  },
  ...contact,
];

export const PRIVACY: LegalSection[] = [
  {
    title: 'Qué datos guardamos',
    body: 'Los que tú das: nombre, correo, carrera, género, intereses, foto y horario. También lo que publicas, los mensajes de los planes, tus solicitudes y calificaciones de viajes, y el teléfono de contacto que agregues a una publicación, los datos de tu auto si ofreces un viaje, lo que reportas y a quién bloqueas. Además, la última vez que usaste la app y el identificador de tu teléfono para enviarte notificaciones.',
  },
  {
    title: 'Para qué los usamos',
    body: 'Para que la app funcione, mostrarte contenido que te interese, enviarte los avisos que actives, revisar reportes y entender qué secciones se usan.',
  },
  {
    title: 'Qué ven otros estudiantes',
    body: 'Tu nombre, tu foto y tu carrera junto a lo que publicas o a lo que te unes, y el contacto que agregues. Los datos de tu auto solo los ven los pasajeros que aceptas. Tu horario es solo tuyo.',
  },
  {
    title: 'Confesiones',
    body: 'Ni otros estudiantes ni quienes moderan ven en la app quién escribió una confesión. La base de datos sí guarda qué cuenta la publicó, para que puedas borrarla y para aplicar límites contra el abuso.',
  },
  {
    title: 'Servicios que usamos',
    body: 'Supabase guarda los datos y las fotos, Google Firebase envía las notificaciones y Mixpanel mide el uso de la app. A Mixpanel le llega un identificador de tu cuenta, tu carrera, cuántos intereses elegiste y si usas el horario, no tu nombre ni tu correo. No vendemos tus datos.',
  },
  {
    title: 'Eliminar tus datos',
    body: 'En Perfil › Eliminar mi cuenta borras tu cuenta, tus fotos y tus publicaciones. Pueden quedar por un tiempo las estadísticas de uso, sin tu nombre ni tu correo, y el registro de las revisiones que hicieron los administradores.',
  },
  ...contact,
];

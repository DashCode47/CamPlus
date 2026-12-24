/** For events whose source gives no hour: "Hasta el 22 dic" if it lasts several days. */
export const allDayLabel = (startTime: string, endTime: string | null): string => {
  const end = endTime ? new Date(endTime) : null;
  return end && end.toDateString() !== new Date(startTime).toDateString()
    ? `Hasta el ${end.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`
    : 'Hora por confirmar';
};

import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { BottomSheet } from '../../../confessions/presentation/components/BottomSheet';
import { CONTENT_REPORT_REASONS, ContentReportReason, ReportTarget, reportContent } from '../../report-content';
import { Text } from '../../../../components/ui/Text';

const NOUN: Record<ReportTarget, string> = {
  PRODUCT: 'este anuncio',
  EVENT: 'este evento',
  PLAN: 'este plan',
  TRIP: 'este viaje',
};

interface Props {
  target: ReportTarget;
  id: string;
  style?: StyleProp<ViewStyle>;
}

/** "Reportar" link with its reasons sheet. Do not render it for the student's own content. */
export const ReportLink: React.FC<Props> = ({ target, id, style }) => {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  // The result shows inside the sheet: an Alert would not appear over it on iOS.
  const [result, setResult] = useState<{ title: string; text: string } | null>(null);

  const send = async (reason: ContentReportReason) => {
    setSending(true);
    const { isNew, problem } = await reportContent(target, id, reason);
    setSending(false);
    setResult(
      problem
        ? { title: 'No se pudo reportar', text: problem }
        : isNew
          ? { title: 'Gracias por reportar', text: 'El equipo de CamPlus lo va a revisar.' }
          : { title: 'Ya lo habías reportado', text: 'Tu reporte anterior sigue en pie.' },
    );
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.link, style]}
        onPress={() => {
          setResult(null);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Reportar ${NOUN[target]}`}>
        <MaterialCommunityIcons name="flag-outline" size={18} color="#5F6461" />
        <Text style={styles.linkText}>Reportar {NOUN[target]}</Text>
      </TouchableOpacity>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        {result ? (
          <>
            <Text style={styles.title}>{result.title}</Text>
            <Text style={styles.subtitle}>{result.text}</Text>
            <TouchableOpacity style={styles.done} onPress={() => setOpen(false)} accessibilityRole="button">
              <Text style={styles.doneText}>Listo</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.title}>¿Por qué quieres reportarlo?</Text>
            <Text style={styles.subtitle}>Quien lo publicó no sabrá que fuiste tú.</Text>
            {sending ? (
              <ActivityIndicator color={colors.primary} style={styles.sending} />
            ) : (
              <ScrollView style={styles.list} bounces={false}>
                {CONTENT_REPORT_REASONS.map(reason => (
                  <TouchableOpacity
                    key={reason.value}
                    style={styles.option}
                    onPress={() => send(reason.value)}
                    accessibilityRole="button">
                    <Text style={styles.optionText}>{reason.label}</Text>
                    <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            <View style={styles.spacer} />
          </>
        )}
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  linkText: { fontSize: 14, fontWeight: '600', color: '#5F6461' },
  title: { fontSize: 20, fontWeight: '800', color: colors.primaryDark },
  subtitle: { fontSize: 14, color: '#5F6461', marginTop: 4, marginBottom: 8 },
  list: { maxHeight: 440 },
  sending: { paddingVertical: 60 },
  spacer: { height: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E6EAE8',
  },
  optionText: { flex: 1, fontSize: 16, color: colors.primaryDark },
  done: { marginTop: 14, minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontSize: 16, fontWeight: '700', color: colors.white },
});

import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { valley } from '../../../../config/colors';
import { BottomSheet } from '../../../confessions/presentation/components/BottomSheet';
import { CONTENT_REPORT_REASONS, ContentReportReason, ReportTarget, reportContent } from '../../report-content';
import { Button } from '../../../../components/ui/Button';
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
        <MaterialCommunityIcons name="flag-outline" size={18} color="#4C5A53" />
        <Text style={styles.linkText}>Reportar {NOUN[target]}</Text>
      </TouchableOpacity>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        {result ? (
          <>
            <Text style={styles.title}>{result.title}</Text>
            <Text style={styles.subtitle}>{result.text}</Text>
            <Button label="Listo" onPress={() => setOpen(false)} style={styles.done} />
          </>
        ) : (
          <>
            <Text style={styles.title}>¿Por qué quieres reportarlo?</Text>
            <Text style={styles.subtitle}>Quien lo publicó no sabrá que fuiste tú.</Text>
            {sending ? (
              <ActivityIndicator color={valley.selva} style={styles.sending} />
            ) : (
              <ScrollView style={styles.list} bounces={false}>
                {CONTENT_REPORT_REASONS.map(reason => (
                  <TouchableOpacity
                    key={reason.value}
                    style={styles.option}
                    onPress={() => send(reason.value)}
                    accessibilityRole="button">
                    <Text style={styles.optionText}>{reason.label}</Text>
                    <MaterialCommunityIcons name="chevron-right" size={20} color="#4C5A53" />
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
  linkText: { fontSize: 14, fontWeight: '600', color: '#4C5A53' },
  title: { fontSize: 24, lineHeight: 27, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  subtitle: { fontSize: 16, lineHeight: 21, color: '#33413A', marginTop: 6, marginBottom: 8 },
  list: { maxHeight: 440 },
  sending: { paddingVertical: 60 },
  spacer: { height: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#C9D3CE',
  },
  optionText: { flex: 1, fontSize: 16, color: valley.tinta },
  done: { marginTop: 14 },
});

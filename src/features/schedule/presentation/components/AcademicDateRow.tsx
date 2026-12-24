import React from 'react';
import { StyleSheet, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { AcademicDate } from '../../domain/entities/academic-date.entity';
import { formatDays, KIND_LOOK, whenLabel } from '../../utils/academic-dates';

export const AcademicDateRow: React.FC<{ date: AcademicDate; today: string }> = ({ date, today }) => {
  const look = KIND_LOOK[date.kind];
  return (
    <View style={styles.row} accessible accessibilityLabel={`${date.title}, ${formatDays(date)}, ${whenLabel(date, today)}`}>
      <View style={[styles.mark, { backgroundColor: look.color }]}>
        <MaterialCommunityIcons name={look.icon} size={24} color={valley.tinta} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.title}>{date.title}</Text>
        <Text style={styles.days}>{formatDays(date)} · {whenLabel(date, today)}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    marginBottom: 8,
    borderRadius: 4,
    borderTopRightRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  mark: { width: 46, height: 46, borderRadius: 4, borderTopRightRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  days: { fontSize: 14, color: '#4C5A53', marginTop: 2 },
});

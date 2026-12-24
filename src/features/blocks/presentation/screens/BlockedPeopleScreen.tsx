import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showDialog } from '../../../../components/Dialog';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { Avatar } from '../../../trips/presentation/components/Avatar';
import { BlockedPerson, fetchBlockedPeople, unblockPerson } from '../../blocks';

export const BlockedPeopleScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  /** Null while it loads. */
  const [people, setPeople] = useState<BlockedPerson[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    fetchBlockedPeople().then(setPeople).catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const unblock = async (id: string) => {
    setBusyId(id);
    const done = await unblockPerson(id);
    setBusyId(null);
    if (done) {setPeople(list => list?.filter(p => p.id !== id) ?? null);}
    else {showDialog('No se pudo desbloquear', 'Revisa tu conexión e intenta de nuevo.');}
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Personas bloqueadas" onBack={() => navigation.goBack()} />
      {failed ? (
        <LoadError what="a quién bloqueaste" onRetry={load} />
      ) : !people ? (
        <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
      ) : people.length === 0 ? (
        <EmptyState
          icon="account-cancel-outline"
          title="No has bloqueado a nadie"
          text="Puedes hacerlo desde un anuncio, evento, plan o viaje de esa persona."
        />
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }]}>
          <View style={styles.list}>
            {people.map((person, i) => (
              <View key={person.id} style={[styles.row, i > 0 && styles.divider]}>
                <Avatar name={person.name} url={person.avatarUrl} size={42} />
                <View style={styles.flex}>
                  <Text style={styles.name}>{person.name}</Text>
                  {person.career ? <Text style={styles.career}>{person.career}</Text> : null}
                </View>
                <Button
                  label="Desbloquear"
                  variant="secondary"
                  style={styles.button}
                  loading={busyId === person.id}
                  disabled={busyId !== null}
                  onPress={() => unblock(person.id)}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  loading: { paddingVertical: 80 },
  content: { padding: 20, paddingTop: 8 },
  list: { borderRadius: 4, borderBottomRightRadius: 34, backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70, paddingHorizontal: 16, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: '#EEF1EF' },
  name: { fontSize: 17, fontWeight: '700', color: valley.tinta },
  career: { fontSize: 14, color: '#4C5A53' },
  button: { paddingHorizontal: 14 },
});

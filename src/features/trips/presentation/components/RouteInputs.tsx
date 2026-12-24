import React, { useMemo, useRef } from 'react';
import { StyleSheet, TextInput as RNTextInput, View } from 'react-native';
import { TextInput } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { signRoad } from '../../utils/route-art';
import { RouteMap } from './RouteMap';

export const ROUTE_INPUTS_HEIGHT = 232;

interface Props {
  width: number;
  date: Date;
  origin: string;
  destination: string;
  onOrigin: (text: string) => void;
  onDestination: (text: string) => void;
  originPlaceholder: string;
  destinationPlaceholder: string;
  /** Changing it makes the car drive the route again. */
  drive: number;
  onSubmit?: () => void;
  /** Button in the free corner of the map. */
  action?: React.ReactNode;
}

/** The two ends of a trip, written on the signs at each end of the road. */
export const RouteInputs: React.FC<Props> = ({
  width, date, origin, destination, onOrigin, onDestination, originPlaceholder, destinationPlaceholder, drive, onSubmit, action,
}) => {
  const road = useMemo(() => signRoad(width, ROUTE_INPUTS_HEIGHT), [width]);
  const next = useRef<RNTextInput>(null);
  return (
    <View style={{ width, height: ROUTE_INPUTS_HEIGHT }}>
      <RouteMap id="valle" width={width} height={ROUTE_INPUTS_HEIGHT} date={date} road={road} drive={drive} />
      <View style={[styles.sign, styles.from]}>
        <View style={[styles.pin, { backgroundColor: valley.buganvilla }]} />
        <TextInput
          style={styles.input}
          placeholder={originPlaceholder}
          placeholderTextColor="#4C5A53"
          accessibilityLabel="Desde dónde"
          value={origin}
          onChangeText={onOrigin}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => next.current?.focus()}
        />
      </View>
      <View style={[styles.sign, styles.to]}>
        <View style={[styles.pin, { backgroundColor: valley.noche }]} />
        <TextInput
          ref={next}
          style={styles.input}
          placeholder={destinationPlaceholder}
          placeholderTextColor="#4C5A53"
          accessibilityLabel="A dónde"
          value={destination}
          onChangeText={onDestination}
          returnKeyType={onSubmit ? 'search' : 'done'}
          onSubmitEditing={onSubmit}
        />
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  sign: {
    position: 'absolute',
    width: '68%',
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
  },
  from: { left: 20, top: 16, borderTopRightRadius: 26 },
  to: { right: 20, bottom: 16, borderBottomLeftRadius: 26 },
  pin: { width: 14, height: 14, borderRadius: 7 },
  input: { flex: 1, alignSelf: 'stretch', fontSize: 16, fontWeight: '600', color: valley.tinta, paddingVertical: 0 },
  action: { position: 'absolute', left: 20, bottom: 16 },
});

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { RSVPButton } from '../components/RSVPButton';
import { MAX_PLUS_ONES } from '../../../../packages/shared/constants';
import { claimInvite, submitRSVP, EventAtCapacityError } from '../services/rsvp';
import { getEvent } from '../services/events';
import type { Event, RSVPStatus } from '../../../../packages/shared/types';

interface RSVPScreenProps {
  /** Either an invite token (deep link) or a known eventId. */
  route: { params: { token?: string; eventId?: string } };
  navigation: { goBack: () => void };
}

/**
 * Dedicated RSVP flow opened from an invite link. Lets the guest pick a
 * status, add plus-ones and leave a note for the host before confirming.
 */
export function RSVPScreen({ route, navigation }: RSVPScreenProps): JSX.Element {
  const { token, eventId } = route.params;
  const [event, setEvent] = useState<Event | null>(null);
  const [status, setStatus] = useState<RSVPStatus | null>(null);
  const [plusOnes, setPlusOnes] = useState(0);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (token) {
        const guest = await claimInvite(token);
        setEvent(await getEvent(guest.eventId));
      } else if (eventId) {
        setEvent(await getEvent(eventId));
      }
    })();
  }, [token, eventId]);

  async function handleConfirm(): Promise<void> {
    if (!event || !status) return;
    setError(null);
    try {
      await submitRSVP({ eventId: event.id, status, plusOnes, note });
      navigation.goBack();
    } catch (err) {
      if (err instanceof EventAtCapacityError) {
        setError("This event is full — you've been added to the waitlist.");
      } else {
        setError('Something went wrong. Please try again.');
      }
    }
  }

  if (!event) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Checking your invite…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{event.title}</Text>
      <Text style={styles.muted}>Let the host know if you can make it.</Text>

      <View style={styles.section}>
        <RSVPButton current={status} onSelect={(s) => setStatus(s)} />
      </View>

      {status === 'going' && (
        <View style={styles.section}>
          <Text style={styles.label}>Bringing anyone? (max {MAX_PLUS_ONES})</Text>
          <View style={styles.stepper}>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => setPlusOnes((n) => Math.max(0, n - 1))}
            >
              <Text style={styles.stepText}>–</Text>
            </TouchableOpacity>
            <Text style={styles.count}>{plusOnes}</Text>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => setPlusOnes((n) => Math.min(MAX_PLUS_ONES, n + 1))}
            >
              <Text style={styles.stepText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.label}>Note for the host</Text>
        <TextInput
          style={styles.input}
          placeholder="Optional"
          placeholderTextColor="#6b6478"
          value={note}
          onChangeText={setNote}
          multiline
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.confirm, !status && styles.confirmDisabled]}
        disabled={!status}
        onPress={handleConfirm}
      >
        <Text style={styles.confirmText}>Confirm RSVP</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d0b12', padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  muted: { color: '#9a93a8', marginTop: 6 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800' },
  section: { marginTop: 24 },
  label: { color: '#fff', fontWeight: '700', marginBottom: 10 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#211d2b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { color: '#fff', fontSize: 20 },
  count: { color: '#fff', fontSize: 18, fontWeight: '700' },
  input: {
    backgroundColor: '#15131c',
    borderRadius: 12,
    padding: 12,
    color: '#fff',
    minHeight: 72,
    textAlignVertical: 'top',
  },
  error: { color: '#ff6b6b', marginTop: 16 },
  confirm: {
    marginTop: 32,
    backgroundColor: '#7c4dff',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmDisabled: { backgroundColor: '#3a3447' },
  confirmText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});

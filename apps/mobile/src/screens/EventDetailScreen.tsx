import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { GuestList } from '../components/GuestList';
import { RSVPButton } from '../components/RSVPButton';
import { getEvent } from '../services/events';
import { getMyRSVP, submitRSVP } from '../services/rsvp';
import type { Event, Guest, RSVPStatus } from '../../../../packages/shared/types';

interface EventDetailScreenProps {
  route: { params: { eventId: string } };
  navigation: {
    navigate: (screen: string, params?: Record<string, unknown>) => void;
  };
}

/**
 * Full event detail view. Shows cover, description, host RSVP controls and a
 * preview of the guest list.
 */
export function EventDetailScreen({
  route,
  navigation,
}: EventDetailScreenProps): JSX.Element {
  const { eventId } = route.params;
  const [event, setEvent] = useState<Event | null>(null);
  const [myRsvp, setMyRsvp] = useState<Guest | null>(null);

  useEffect(() => {
    (async () => {
      const [loadedEvent, rsvp] = await Promise.all([
        getEvent(eventId),
        getMyRSVP(eventId),
      ]);
      setEvent(loadedEvent);
      setMyRsvp(rsvp);
    })();
  }, [eventId]);

  async function handleRsvp(status: RSVPStatus): Promise<void> {
    const updated = await submitRSVP({ eventId, status });
    setMyRsvp(updated);
  }

  if (!event) {
    return (
      <View style={styles.loading}>
        <Text style={styles.muted}>Loading…</Text>
      </View>
    );
  }

  const isCancelled = event.status === 'cancelled';

  return (
    <ScrollView style={styles.container}>
      {event.coverImageUrl ? (
        <Image source={{ uri: event.coverImageUrl }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.coverPlaceholder]} />
      )}

      <View style={styles.body}>
        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.meta}>{formatDateRange(event)}</Text>
        <Text style={styles.meta}>
          {event.location.isHidden ? 'Location shared after RSVP' : event.location.label}
        </Text>

        <Text style={styles.description}>{event.description}</Text>

        {isCancelled ? (
          <Text style={styles.cancelled}>This event was cancelled.</Text>
        ) : (
          <View style={styles.rsvpSection}>
            <Text style={styles.sectionLabel}>Are you in?</Text>
            <RSVPButton current={myRsvp?.status ?? null} onSelect={handleRsvp} />
          </View>
        )}

        <View style={styles.guestHeader}>
          <Text style={styles.sectionLabel}>
            {event.guestCounts.going} going
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('GuestList', { eventId })}
          >
            <Text style={styles.link}>See all</Text>
          </TouchableOpacity>
        </View>

        <GuestList guests={[]} filter="going" />
      </View>
    </ScrollView>
  );
}

function formatDateRange(event: Event): string {
  const start = new Date(event.startsAt);
  return start.toLocaleString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d0b12' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  muted: { color: '#9a93a8' },
  cover: { width: '100%', height: 220 },
  coverPlaceholder: { backgroundColor: '#2a2533' },
  body: { padding: 18 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800' },
  meta: { color: '#9a93a8', fontSize: 14, marginTop: 6 },
  description: { color: '#cfc8da', fontSize: 15, lineHeight: 22, marginTop: 16 },
  rsvpSection: { marginTop: 24 },
  sectionLabel: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 10 },
  guestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 28,
  },
  link: { color: '#c9a7ff', fontWeight: '600' },
  cancelled: { color: '#ff6b6b', marginTop: 20, fontWeight: '600' },
});

import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Event } from '../../../../packages/shared/types';

interface EventCardProps {
  event: Event;
  onPress: (eventId: string) => void;
}

/**
 * Compact event card used in the home feed. Shows the cover image, title,
 * date and a quick going-count.
 */
export function EventCard({ event, onPress }: EventCardProps): JSX.Element {
  const { going } = event.guestCounts;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => onPress(event.id)}
    >
      {event.coverImageUrl ? (
        <Image source={{ uri: event.coverImageUrl }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.coverPlaceholder]} />
      )}

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={styles.meta}>{formatEventDate(event.startsAt)}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {event.location.isHidden ? 'Location hidden' : event.location.label}
        </Text>

        {event.status === 'cancelled' ? (
          <Text style={styles.cancelled}>Cancelled</Text>
        ) : (
          <Text style={styles.going}>{going} going</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

/** Renders a short, human-friendly date like "Fri, May 23 · 7:00 PM". */
function formatEventDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    backgroundColor: '#15131c',
    overflow: 'hidden',
    marginBottom: 16,
  },
  cover: { width: '100%', height: 160 },
  coverPlaceholder: { backgroundColor: '#2a2533' },
  body: { padding: 14 },
  title: { color: '#fff', fontSize: 17, fontWeight: '700' },
  meta: { color: '#9a93a8', fontSize: 13, marginTop: 4 },
  going: { color: '#c9a7ff', fontSize: 13, marginTop: 8, fontWeight: '600' },
  cancelled: { color: '#ff6b6b', fontSize: 13, marginTop: 8, fontWeight: '600' },
});

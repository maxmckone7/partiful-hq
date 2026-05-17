import React from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { RSVP_STATUS_LABELS } from '../../../../packages/shared/constants';
import type { Guest, RSVPStatus } from '../../../../packages/shared/types';

interface GuestListProps {
  guests: Guest[];
  /** When set, only guests with this status are shown. */
  filter?: RSVPStatus;
  showNotes?: boolean;
}

/**
 * Scrollable guest list. Used both on the event detail screen (read-only)
 * and the dedicated GuestListScreen (host view, with notes).
 */
export function GuestList({
  guests,
  filter,
  showNotes = false,
}: GuestListProps): JSX.Element {
  const visible = filter
    ? guests.filter((g) => g.status === filter)
    : guests;

  return (
    <FlatList
      data={visible}
      keyExtractor={(g) => g.id}
      ListEmptyComponent={<Text style={styles.empty}>No guests yet</Text>}
      renderItem={({ item }) => (
        <GuestRow guest={item} showNote={showNotes} />
      )}
    />
  );
}

function GuestRow({
  guest,
  showNote,
}: {
  guest: Guest;
  showNote: boolean;
}): JSX.Element {
  return (
    <View style={styles.row}>
      {guest.user.avatarUrl ? (
        <Image source={{ uri: guest.user.avatarUrl }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.avatarPlaceholder]} />
      )}

      <View style={styles.info}>
        <Text style={styles.name}>{guest.user.displayName}</Text>
        <Text style={styles.status}>
          {RSVP_STATUS_LABELS[guest.status]}
          {guest.plusOnes > 0 ? ` +${guest.plusOnes}` : ''}
        </Text>
        {showNote && guest.note ? (
          <Text style={styles.note}>“{guest.note}”</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, marginRight: 12 },
  avatarPlaceholder: { backgroundColor: '#3a3447' },
  info: { flex: 1 },
  name: { color: '#fff', fontSize: 15, fontWeight: '600' },
  status: { color: '#9a93a8', fontSize: 13, marginTop: 2 },
  note: { color: '#cfc8da', fontSize: 13, fontStyle: 'italic', marginTop: 4 },
  empty: { color: '#9a93a8', textAlign: 'center', paddingVertical: 24 },
});

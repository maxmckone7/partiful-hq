import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { GuestList } from '../components/GuestList';
import { RSVP_STATUS_LABELS } from '../../../../packages/shared/constants';
import type { Guest, RSVPStatus } from '../../../../packages/shared/types';

interface GuestListScreenProps {
  route: { params: { eventId: string } };
}

type TabKey = RSVPStatus | 'all';

const TABS: TabKey[] = ['all', 'going', 'maybe', 'not_going', 'pending'];

/**
 * Host-facing guest list. Tabs across RSVP statuses and shows guest notes.
 * Guests are loaded once and filtered client-side.
 */
export function GuestListScreen({ route }: GuestListScreenProps): JSX.Element {
  const { eventId } = route.params;
  const [guests, setGuests] = useState<Guest[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('all');

  useEffect(() => {
    // TODO(guestlist): paginate once large events (>500 guests) ship.
    fetchGuests(eventId).then(setGuests);
  }, [eventId]);

  const counts = useMemo(() => tallyByStatus(guests), [guests]);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Guests</Text>

      <View style={styles.tabs}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.tabTextActive,
              ]}
            >
              {tab === 'all' ? 'All' : RSVP_STATUS_LABELS[tab]}
              {tab !== 'all' ? ` ${counts[tab] ?? 0}` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <GuestList
        guests={guests}
        filter={activeTab === 'all' ? undefined : activeTab}
        showNotes
      />
    </View>
  );
}

function tallyByStatus(guests: Guest[]): Partial<Record<RSVPStatus, number>> {
  return guests.reduce<Partial<Record<RSVPStatus, number>>>((acc, g) => {
    acc[g.status] = (acc[g.status] ?? 0) + 1;
    return acc;
  }, {});
}

/** Placeholder loader — real impl hits GET /events/:id/guests. */
async function fetchGuests(eventId: string): Promise<Guest[]> {
  void eventId;
  return [];
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d0b12', paddingHorizontal: 16 },
  heading: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 16,
    marginBottom: 12,
  },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  tab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#211d2b',
  },
  tabActive: { backgroundColor: '#7c4dff' },
  tabText: { color: '#cfc8da', fontSize: 13, fontWeight: '600' },
  tabTextActive: { color: '#fff' },
});

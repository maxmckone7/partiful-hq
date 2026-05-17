import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { EventCard } from '../components/EventCard';
import { listMyEvents } from '../services/events';
import type { Event } from '../../../../packages/shared/types';

interface HomeScreenProps {
  navigation: {
    navigate: (screen: string, params?: Record<string, unknown>) => void;
  };
}

/**
 * Home feed — the landing screen after auth. Lists upcoming events the user
 * hosts or has been invited to, newest first.
 */
export function HomeScreen({ navigation }: HomeScreenProps): JSX.Element {
  const [events, setEvents] = useState<Event[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadEvents = useCallback(async (reset: boolean) => {
    const page = await listMyEvents(reset ? undefined : cursor ?? undefined);
    setEvents((prev) => (reset ? page.items : [...prev, ...page.items]));
    setCursor(page.nextCursor);
    setLoading(false);
  }, [cursor]);

  useEffect(() => {
    loadEvents(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRefresh(): Promise<void> {
    setRefreshing(true);
    await loadEvents(true);
    setRefreshing(false);
  }

  function handleEndReached(): void {
    if (cursor) loadEvents(false);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Your events</Text>

      <FlatList
        data={events}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.empty}>
              Nothing on the calendar yet — create your first event.
            </Text>
          ) : null
        }
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={(id) => navigation.navigate('EventDetail', { eventId: id })}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d0b12', paddingHorizontal: 16 },
  heading: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 16,
    marginBottom: 12,
  },
  list: { paddingBottom: 40 },
  empty: { color: '#9a93a8', textAlign: 'center', marginTop: 64 },
});

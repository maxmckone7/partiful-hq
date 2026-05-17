import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  listNotifications,
  markAllAsRead,
  markAsRead,
  subscribe,
} from '../services/notifications';
import type { AppNotification } from '../../../../packages/shared/types';

interface NotificationsScreenProps {
  navigation: {
    navigate: (screen: string, params?: Record<string, unknown>) => void;
  };
}

/**
 * Notification inbox. Subscribes to the polling feed so new items appear
 * without an explicit pull-to-refresh.
 */
export function NotificationsScreen({
  navigation,
}: NotificationsScreenProps): JSX.Element {
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    listNotifications().then((page) => setItems(page.items));
    const unsubscribe = subscribe(setItems);
    return unsubscribe;
  }, []);

  async function handlePress(notification: AppNotification): Promise<void> {
    if (!notification.isRead) {
      await markAsRead(notification.id);
      setItems((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, isRead: true } : n,
        ),
      );
    }
    if (notification.eventId) {
      navigation.navigate('EventDetail', { eventId: notification.eventId });
    }
  }

  async function handleMarkAll(): Promise<void> {
    await markAllAsRead();
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Notifications</Text>
        <TouchableOpacity onPress={handleMarkAll}>
          <Text style={styles.link}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={
          <Text style={styles.empty}>You're all caught up.</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.row, !item.isRead && styles.rowUnread]}
            onPress={() => handlePress(item)}
          >
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body} numberOfLines={2}>
              {item.body}
            </Text>
            <Text style={styles.time}>{relativeTime(item.createdAt)}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

/** Rough "x minutes ago" formatting — good enough for the inbox. */
function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d0b12', paddingHorizontal: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  heading: { color: '#fff', fontSize: 24, fontWeight: '800' },
  link: { color: '#c9a7ff', fontWeight: '600' },
  row: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1c1925' },
  rowUnread: { backgroundColor: '#15131c' },
  title: { color: '#fff', fontWeight: '700' },
  body: { color: '#bdb6c9', marginTop: 2 },
  time: { color: '#6b6478', fontSize: 12, marginTop: 6 },
  empty: { color: '#9a93a8', textAlign: 'center', marginTop: 64 },
});

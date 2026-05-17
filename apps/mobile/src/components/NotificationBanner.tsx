import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import type { AppNotification } from '../../../../packages/shared/types';

interface NotificationBannerProps {
  notification: AppNotification | null;
  onPress: (notification: AppNotification) => void;
  onDismiss: () => void;
  /** Auto-dismiss delay in ms. */
  autoHideMs?: number;
}

/**
 * Transient in-app banner shown when a push arrives while the app is in the
 * foreground. Slides down from the top and auto-dismisses.
 */
export function NotificationBanner({
  notification,
  onPress,
  onDismiss,
  autoHideMs = 4000,
}: NotificationBannerProps): JSX.Element | null {
  const translateY = useRef(new Animated.Value(-120)).current;

  useEffect(() => {
    if (!notification) return;

    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(hide, autoHideMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notification]);

  function hide(): void {
    Animated.timing(translateY, {
      toValue: -120,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onDismiss());
  }

  if (!notification) return null;

  return (
    <Animated.View style={[styles.banner, { transform: [{ translateY }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          onPress(notification);
          hide();
        }}
      >
        <Text style={styles.title}>{notification.title}</Text>
        <Text style={styles.body} numberOfLines={2}>
          {notification.body}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    marginTop: 52,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#241f30',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  title: { color: '#fff', fontWeight: '700', fontSize: 14 },
  body: { color: '#bdb6c9', fontSize: 13, marginTop: 2 },
});

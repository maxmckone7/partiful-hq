import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RSVP_STATUS_LABELS } from '../../../../packages/shared/constants';
import type { RSVPStatus } from '../../../../packages/shared/types';

interface RSVPButtonProps {
  current: RSVPStatus | null;
  disabled?: boolean;
  onSelect: (status: RSVPStatus) => Promise<void> | void;
}

const CHOICES: RSVPStatus[] = ['going', 'maybe', 'not_going'];

/**
 * Segmented RSVP control. Optimistically highlights the tapped option while
 * the network request is in flight, then reverts if it fails.
 */
export function RSVPButton({
  current,
  disabled = false,
  onSelect,
}: RSVPButtonProps): JSX.Element {
  const [pending, setPending] = useState<RSVPStatus | null>(null);

  async function handlePress(status: RSVPStatus): Promise<void> {
    if (disabled || pending) return;
    setPending(status);
    try {
      await onSelect(status);
    } finally {
      setPending(null);
    }
  }

  return (
    <View style={styles.row}>
      {CHOICES.map((status) => {
        const isActive = current === status;
        const isLoading = pending === status;
        return (
          <TouchableOpacity
            key={status}
            disabled={disabled}
            style={[styles.choice, isActive && styles.choiceActive]}
            onPress={() => handlePress(status)}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={[styles.label, isActive && styles.labelActive]}>
                {RSVP_STATUS_LABELS[status]}
              </Text>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  choice: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#211d2b',
    alignItems: 'center',
  },
  choiceActive: { backgroundColor: '#7c4dff' },
  label: { color: '#cfc8da', fontWeight: '600' },
  labelActive: { color: '#fff' },
});

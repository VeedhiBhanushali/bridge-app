import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Nudge } from '../types/dashboard';

interface Props {
  nudge: Nudge;
}

const PRIORITY_COLORS = {
  low: '#4CAF50',
  medium: '#FF9800',
  high: '#F44336'
};

const ICONS = {
  visa: 'document-text',
  travel: 'airplane',
  housing: 'home',
  orientation: 'school',
  registration: 'calendar',
  default: 'information-circle'
};

export default function NudgeCard({ nudge }: Props) {
  const router = useRouter();

  const handleAction = () => {
    if (nudge.action) {
      router.push(nudge.action.route);
    }
  };

  const iconName = nudge.icon ? ICONS[nudge.icon as keyof typeof ICONS] : ICONS.default;
  const priorityColor = nudge.priority ? PRIORITY_COLORS[nudge.priority] : PRIORITY_COLORS.low;

  return (
    <TouchableOpacity 
      style={[styles.container, { borderLeftColor: priorityColor }]} 
      onPress={handleAction}
      disabled={!nudge.action}
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name={iconName as any} size={24} color={priorityColor} />
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.text}>{nudge.text}</Text>
          {nudge.action && (
            <Text style={[styles.actionText, { color: priorityColor }]}>
              {nudge.action.text} →
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  text: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
}); 
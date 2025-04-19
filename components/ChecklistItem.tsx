import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Text';
import { colors } from '@/lib/theme';

interface ChecklistItemProps {
  title: string;
  description: string;
  completed?: boolean;
  onPress?: () => void;
}

export function ChecklistItem({ title, description, completed, onPress }: ChecklistItemProps) {
  return (
    <TouchableOpacity 
      style={[styles.container, completed && styles.completedContainer]} 
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.content}>
        <View style={styles.checkbox}>
          {completed ? (
            <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
          ) : (
            <Ionicons name="ellipse-outline" size={24} color={colors.gray400} />
          )}
        </View>
        <View style={styles.textContainer}>
          <Text variant="h3" style={[styles.title, completed && styles.completedText]}>
            {title}
          </Text>
          <Text variant="body" style={[styles.description, completed && styles.completedText]}>
            {description}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  completedContainer: {
    backgroundColor: colors.gray50,
    borderColor: colors.gray200,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    marginRight: 12,
    marginTop: 2,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    marginBottom: 4,
  },
  description: {
    color: colors.textSecondary,
  },
  completedText: {
    color: colors.textSecondary,
  },
}); 
 
 
 
 
 
 
 
 
 
 
 
 
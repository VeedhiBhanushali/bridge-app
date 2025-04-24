import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ProgressBarProps } from '../../types';

export const Progress = {
  Bar: ({ progress, color, style, unfilledColor, borderColor, width, height }: ProgressBarProps) => {
    return (
      <View style={[styles.container, { width, height }, style]}>
        <View style={[styles.progress, { width: `${progress * 100}%`, backgroundColor: color }]} />
        <View style={[styles.unfilled, { backgroundColor: unfilledColor, borderColor }]} />
      </View>
    );
  }
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderRadius: 4,
  },
  progress: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  unfilled: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderWidth: 1,
  },
}); 
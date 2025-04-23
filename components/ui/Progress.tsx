import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { ProgressBarProps } from '../../types';

export const Progress = {
  Bar: ({ 
    progress, 
    color, 
    style, 
    unfilledColor, 
    borderColor, 
    width, 
    height, 
    showPercentage, 
    caption 
  }: ProgressBarProps & { 
    showPercentage?: boolean; 
    caption?: string; 
  }) => {
    return (
      <View style={styles.progressWrapper}>
        <View style={[styles.container, { width, height }, style]}>
          <View style={[styles.progress, { width: `${progress * 100}%`, backgroundColor: color }]} />
          <View style={[styles.unfilled, { backgroundColor: unfilledColor, borderColor }]} />
        </View>
        
        {showPercentage && (
          <Text style={styles.percentage}>
            {Math.round(progress * 100)}%
          </Text>
        )}
        
        {caption && (
          <Text style={styles.caption}>
            {caption}
          </Text>
        )}
      </View>
    );
  }
};

const styles = StyleSheet.create({
  progressWrapper: {
    marginVertical: 8,
  },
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
  percentage: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  caption: {
    marginTop: 2,
    fontSize: 12,
    color: '#666',
  }
}); 
import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Club } from '../types/dashboard';

interface Props {
  club: Club;
  onPress?: () => void;
}

export default function ClubCard({ club, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      {club.imageUrl ? (
        <Image source={{ uri: club.imageUrl }} style={styles.image} />
      ) : (
        <View style={styles.placeholderImage}>
          <Text style={styles.placeholderText}>
            {club.name.split(' ').map(word => word[0]).join('')}
          </Text>
        </View>
      )}
      
      <View style={styles.content}>
        <Text style={styles.name}>{club.name}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {club.description}
        </Text>
        
        <View style={styles.categories}>
          {club.categories.slice(0, 3).map((category, index) => (
            <View key={index} style={styles.category}>
              <Text style={styles.categoryText}>
                {category}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: 280,
    marginHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 140,
    backgroundColor: '#f0f0f0',
  },
  placeholderImage: {
    width: '100%',
    height: 140,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  content: {
    padding: 16,
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  category: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    color: '#666',
  },
}); 
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const stages = [
  {
    id: 'APPLYING',
    title: "I'm applying to schools",
    description: 'Get help with applications, tests, and visa process',
  },
  {
    id: 'ADMITTED',
    title: "I've been admitted",
    description: 'Prepare for your move and connect with future classmates',
  },
  {
    id: 'STUDYING',
    title: "I'm studying in the U.S.",
    description: 'Navigate campus life and build your career',
  },
];

export default function StageScreen() {
  const router = useRouter();
  const [selectedStage, setSelectedStage] = useState('');

  const handleContinue = async () => {
    if (selectedStage === 'APPLYING') {
      router.push('/(quiz)/applying-questions');
    } else if (selectedStage === 'ADMITTED' || selectedStage === 'STUDYING') {
      // Store the selected stage for later use
      try {
        await AsyncStorage.setItem('selectedStage', selectedStage);
        // First go through onboarding
        router.push('/onboarding');
      } catch (error) {
        console.error('Error saving stage:', error);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        
        <Text style={styles.title}>Welcome to Bridge</Text>
        <Text style={styles.subtitle}>Tell us where you are in your journey</Text>

        <View style={styles.stageList}>
          {stages.map((stage) => (
            <TouchableOpacity
              key={stage.id}
              style={[
                styles.stageButton,
                selectedStage === stage.id && styles.selectedStage,
              ]}
              onPress={() => setSelectedStage(stage.id)}
            >
              <View style={[
                styles.radioOuter,
                selectedStage === stage.id && styles.radioOuterSelected
              ]}>
                {selectedStage === stage.id && (
                  <View style={styles.radioInner} />
                )}
              </View>
              <View style={styles.stageInfo}>
                <Text style={styles.stageTitle}>{stage.title}</Text>
                <Text style={styles.stageDescription}>
                  {stage.description}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleContinue}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 32,
    textAlign: 'center',
  },
  stageList: {
    width: '100%',
    gap: 16,
  },
  stageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedStage: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f8ff',
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
    marginRight: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#007AFF',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#007AFF',
  },
  stageInfo: {
    flex: 1,
  },
  stageTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  stageDescription: {
    fontSize: 14,
    color: '#666',
  },
  continueButton: {
    width: '100%',
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
}); 
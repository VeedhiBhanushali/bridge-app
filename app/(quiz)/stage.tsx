import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/lib/auth';
import { logUserActivity, db, updateUserProfile } from '@/lib/firebase';
import { doc, updateDoc, getDoc, setDoc } from 'firebase/firestore';

// Define the StudentStage type
export type StudentStage = 'APPLYING' | 'ADMITTED' | 'STUDYING';

const stages = [
  {
    id: 'APPLYING' as StudentStage,
    title: "I'm applying to schools",
    description: 'Get help with applications, tests, and visa process',
  },
  {
    id: 'ADMITTED' as StudentStage,
    title: "I'm admitted and preparing for my future",
    description: 'Prepare for moving to and living in the US',
  },
  {
    id: 'STUDYING' as StudentStage,
    title: "I'm studying in the U.S.",
    description: 'Navigate campus life and build your career',
  },
];

export default function StageScreen() {
  const router = useRouter();
  const [selectedStage, setSelectedStage] = useState<StudentStage | ''>('');
  const [isSaving, setIsSaving] = useState(false);
  const { user, hasStoredUser, storedUserId } = useAuth();

  // On mount, immediately try to load any saved stage from AsyncStorage
  useEffect(() => {
    const loadSavedStage = async () => {
      try {
        console.log('Loading saved stage from AsyncStorage');
        const savedStage = await AsyncStorage.getItem('selectedStage');
        if (savedStage && (savedStage === 'APPLYING' || savedStage === 'ADMITTED' || savedStage === 'STUDYING')) {
          console.log('Found saved stage in AsyncStorage:', savedStage);
          setSelectedStage(savedStage as StudentStage);
        }
      } catch (err) {
        console.error('Error loading saved stage:', err);
      }
    };
    
    loadSavedStage();
  }, []);

  // If user is authenticated, try to get their stage from Firestore
  useEffect(() => {
    const loadUserStage = async () => {
      if (user) {
        try {
          const userRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userRef);
          
          if (userDoc.exists() && userDoc.data().stage) {
            const userStage = userDoc.data().stage;
            console.log('Found user stage in Firestore:', userStage);
            setSelectedStage(userStage as StudentStage);
          }
        } catch (err) {
          console.error('Error getting user stage from Firestore:', err);
        }
      }
    };
    
    loadUserStage();
  }, [user]);

  const handleStageSelect = (stageId: StudentStage) => {
    setSelectedStage(stageId);
    
    // Log the stage selection for ML training if user is authenticated
    if (user) {
      logUserActivity(user.uid, 'quiz_response', {
        quizId: 'stage_selection',
        response: stageId,
        timestamp: new Date()
      });
    }
    
    // Always store stage selection in AsyncStorage, even if not logged in yet
    AsyncStorage.setItem('selectedStage', stageId)
      .then(() => console.log(`Saved stage ${stageId} to AsyncStorage`))
      .catch(err => console.error('Error saving stage to AsyncStorage:', err));
  };

  const handleContinue = async () => {
    if (!selectedStage) return;
    
    try {
      setIsSaving(true);
      
      // Always store the selected stage in AsyncStorage regardless of auth state
      await AsyncStorage.setItem('selectedStage', selectedStage);
      console.log(`Stage saved to AsyncStorage: ${selectedStage}`);
      
      // Make sure the stage selection is immediately reflected in our application state
      // This is important because other components like index.tsx will check for this value
      
      // Determine the next screen based on stage
      let nextScreen: string;
      if (selectedStage === 'APPLYING') {
        nextScreen = '/(quiz)/applying-questions';
      } else if (selectedStage === 'ADMITTED') {
        nextScreen = '/onboarding';
      } else if (selectedStage === 'STUDYING') {
        nextScreen = '/onboarding';
      } else {
        throw new Error('Invalid stage selected');
      }
      
      // If user is authenticated, update Firestore
      if (user) {
        console.log('User is authenticated - updating Firestore');
        // Log the continue action for ML training
        await logUserActivity(user.uid, 'feature_use', {
          feature: 'stage_selection_continue',
          selectedStage,
          timestamp: new Date()
        });
        
        try {
          const userRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userRef);
          
          if (!userDoc.exists()) {
            console.log(`User document doesn't exist for ${user.uid}, creating it`);
            // Create basic user document if it doesn't exist
            await setDoc(userRef, {
              id: user.uid,
              stage: selectedStage as StudentStage,
              createdAt: new Date(),
              updatedAt: new Date()
            });
          } else {
            console.log(`Updating user ${user.uid} stage to ${selectedStage} in Firestore`);
            await updateDoc(userRef, {
              stage: selectedStage as StudentStage,
              updatedAt: new Date()
            });
          }
        } catch (error) {
          console.error('Error updating user stage in Firestore:', error);
          // Continue navigation even if Firestore update fails
        }
      } else if (hasStoredUser && storedUserId) {
        // We have a stored user ID but no active Firebase user
        console.log('Found stored user ID but no active Firebase user - continuing with local stage');
      } else {
        // No authentication at all - inform user but continue
        console.log('No authentication found - continuing with local stage only');
      }
      
      // Navigate to the next screen regardless of authentication status
      router.push(nextScreen);
    } catch (error) {
      console.error('Error in handleContinue:', error);
      Alert.alert('Error', 'Failed to save your selection. Please try again.');
    } finally {
      setIsSaving(false);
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
              onPress={() => handleStageSelect(stage.id)}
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
          style={[
            styles.continueButton,
            (!selectedStage || isSaving) && styles.continueButtonDisabled
          ]}
          onPress={handleContinue}
          disabled={!selectedStage || isSaving}
        >
          <Text style={styles.continueButtonText}>
            {isSaving ? 'Saving...' : 'Continue'}
          </Text>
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
  continueButtonDisabled: {
    backgroundColor: '#ccc',
  },
}); 
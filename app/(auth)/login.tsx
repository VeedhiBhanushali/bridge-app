import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { auth, logUserActivity, db, initializeUserProfile } from '../../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, Auth } from 'firebase/auth';
import { useAuth } from '../../lib/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc } from 'firebase/firestore';

// Type assertion for auth
const firebaseAuth = auth as Auth;

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();
  const router = useRouter();

  const handleAuth = async () => {
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }
    
    if (!isLogin && !name) {
      setError('Please enter your name');
      return;
    }
    
    setIsLoading(true);
    setError('');
    
    try {
      console.log(`Attempting to ${isLogin ? 'sign in' : 'sign up'} with email: ${email}`);
      
      let result;
      if (isLogin) {
        // Handle login
        result = await signInWithEmailAndPassword(firebaseAuth, email, password);
        console.log('Login successful for user:', result.user.uid);
        
        // Store user in AsyncStorage for persistence
        await AsyncStorage.setItem('currentUserId', result.user.uid);
        await AsyncStorage.setItem('userData', JSON.stringify({
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName
        }));
        console.log('User data stored in AsyncStorage');
        
        // Check if user profile exists in Firestore and get the stage
        let foundFirestoreProfile = false;
        let userStage = null;
        
        try {
          const userDocRef = doc(db, 'users', result.user.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            foundFirestoreProfile = true;
            const userData = userDoc.data();
            console.log('Found existing user profile in Firestore with stage:', userData.stage);
            userStage = userData.stage;
            
            // Save the stage to AsyncStorage
            if (userData.stage) {
              await AsyncStorage.setItem('selectedStage', userData.stage);
              console.log('Stage saved to AsyncStorage:', userData.stage);
              
              // Mark appropriate completion flags based on stage
              await AsyncStorage.setItem('onboardingCompleted', 'true');
              await AsyncStorage.setItem('studentInfoCompleted', 'true');
              
              if (userData.stage === 'ADMITTED' || userData.stage === 'STUDYING' || userData.stage === 'CPT') {
                await AsyncStorage.setItem('admittedQuizCompleted', 'true');
              }
              
              if (userData.stage === 'STUDYING' || userData.stage === 'CPT') {
                await AsyncStorage.setItem('studyingQuizCompleted', 'true');
              }
            }
          } else {
            console.log('No existing user profile found in Firestore, will check AsyncStorage');
          }
        } catch (error) {
          console.error('Error checking Firestore for user profile:', error);
        }
        
        // If Firestore failed, try to get the stage from AsyncStorage
        if (!foundFirestoreProfile) {
          try {
            userStage = await AsyncStorage.getItem('selectedStage');
            console.log('Checking AsyncStorage for stage:', userStage);
            
            // If we found a stage in AsyncStorage, make sure to set all completion flags too
            if (userStage) {
              console.log('Setting completion flags based on AsyncStorage stage:', userStage);
              await AsyncStorage.setItem('onboardingCompleted', 'true');
              await AsyncStorage.setItem('studentInfoCompleted', 'true');
              
              if (userStage === 'ADMITTED' || userStage === 'STUDYING' || userStage === 'CPT') {
                await AsyncStorage.setItem('admittedQuizCompleted', 'true');
              }
              
              if (userStage === 'STUDYING' || userStage === 'CPT') {
                await AsyncStorage.setItem('studyingQuizCompleted', 'true');
              }
            }
          } catch (asyncError) {
            console.error('Error checking AsyncStorage for stage:', asyncError);
          }
        }
        
        // Navigate based on the user's stage (from either Firestore or AsyncStorage)
        if (userStage) {
          console.log('Navigating based on user stage:', userStage);
          if (userStage === 'ADMITTED') {
            router.replace('/(admitted)');
            return;
          } else if (userStage === 'STUDYING' || userStage === 'CPT') {
            router.replace('/(studying)');
            return;
          } else {
            router.replace('/(applying)');
            return;
          }
        } else {
          // Only go to stage selection if we couldn't determine the stage
          console.log('Could not determine user stage, redirecting to stage selection');
          router.replace('/(quiz)/stage');
        }
      } else {
        // Handle sign up
        result = await createUserWithEmailAndPassword(firebaseAuth, email, password);
        
        // Update display name for new user
        if (result.user) {
          await updateProfile(result.user, { displayName: name });
          console.log('User display name updated:', name);
          
          // Store user in AsyncStorage for persistence
          await AsyncStorage.setItem('currentUserId', result.user.uid);
          await AsyncStorage.setItem('userData', JSON.stringify({
            uid: result.user.uid,
            email: result.user.email,
            displayName: name
          }));
          
          // Create user profile in Firestore
          try {
            console.log('Creating user profile in Firestore...');
            await initializeUserProfile(result.user.uid, email, name);
            console.log('User profile created successfully in Firestore');
          } catch (firestoreError) {
            console.error('Error creating user profile in Firestore:', firestoreError);
            // Continue execution even if Firestore save fails
          }
          
          // For new users, always go to stage selection first
          router.replace('/(quiz)/stage');
        }
      }
      
      // Log the login/signup event for ML training
      if (result.user) {
        try {
          await logUserActivity(result.user.uid, 'feature_use', {
            feature: isLogin ? 'user_login' : 'user_signup',
            timestamp: new Date()
          });
        } catch (logError) {
          console.error('Error logging user activity:', logError);
        }
      }
    } catch (err) {
      console.error('Authentication error:', err);
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      
      // Show a more user-friendly error
      if (errorMessage.includes('invalid-credential')) {
        setError('Invalid email or password. Please try again.');
      } else if (errorMessage.includes('email-already-in-use')) {
        setError('This email is already registered. Please sign in instead.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{isLogin ? 'Login' : 'Sign Up'}</Text>
      
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!isLogin && (
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleAuth}>
        <Text style={styles.buttonText}>{isLogin ? 'Login' : 'Sign Up'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsLogin(!isLogin)}>
        <Text style={styles.switchText}>
          {isLogin ? 'Need an account? Sign up' : 'Have an account? Login'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  centered: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    borderRadius: 5,
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 5,
    marginBottom: 10,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  error: {
    color: 'red',
    marginBottom: 10,
    textAlign: 'center',
  },
  switchText: {
    color: '#007AFF',
    textAlign: 'center',
  },
}); 
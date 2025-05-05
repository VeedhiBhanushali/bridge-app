import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, Text, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { auth } from '../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useRouter } from 'expo-router';
import { colors, spacing, typography, borderRadius } from '../lib/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../lib/auth';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const router = useRouter();
  const { isRemembered, hasStoredUser } = useAuth();

  // Check for remembered login on mount with increased delay for Firestore check
  useEffect(() => {
    const checkRememberedUser = async () => {
      try {
        // Check if remember me was previously enabled
        const rememberedUser = await AsyncStorage.getItem('rememberMe');
        setRememberMe(rememberedUser === 'true');
        
        // If user is remembered and has a stored user, redirect to appropriate home
        if (rememberedUser === 'true' && hasStoredUser) {
          console.log('Found remembered user session, checking stage');
          setStatusMessage('Retrieving your profile...');
          setIsLoading(true);
          
          // Add a small delay to ensure Firestore check completes
          // The checkForRememberedUser function now verifies the stage in Firestore
          setTimeout(async () => {
            // Check saved stage to route user to correct homepage - this should now match Firestore
            const savedStage = await AsyncStorage.getItem('selectedStage');
            console.log('Remembered user has verified stage:', savedStage);
            
            if (savedStage === 'ADMITTED') {
              console.log('Routing remembered user to ADMITTED homepage');
              router.replace('/(admitted)');
            } else if (savedStage === 'STUDYING' || savedStage === 'CPT') {
              console.log('Routing remembered user to STUDYING homepage');
              router.replace('/(studying)');
            } else if (savedStage === 'APPLYING') {
              console.log('Routing remembered user to APPLYING homepage');
              router.replace('/(applying)');
            } else {
              // If no stage is found, go to quiz flow
              console.log('No stage found for remembered user, routing to quiz');
              router.replace('/(quiz)/stage');
            }
            setIsLoading(false);
          }, 1500); // Added delay to ensure Firestore check completes
        }
      } catch (error) {
        console.error('Error checking for remembered user:', error);
        setIsLoading(false);
      }
    };
    
    checkRememberedUser();
  }, [hasStoredUser, router]);

  const handleEmailAuth = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      if (isLogin) {
        setStatusMessage('Signing in...');
        await signInWithEmailAndPassword(auth, email, password);
        
        // Store the remember me preference
        await AsyncStorage.setItem('rememberMe', rememberMe ? 'true' : 'false');
        
        // Display retrieving profile message
        setStatusMessage('Retrieving your profile...');
        
        // Wait for profile retrieval and route to the correct homepage
        setTimeout(async () => {
          // Check saved stage to route user to correct homepage
          const savedStage = await AsyncStorage.getItem('selectedStage');
          console.log('Routing based on saved stage:', savedStage);
          
          if (savedStage === 'ADMITTED') {
            console.log('Routing to ADMITTED homepage');
            router.replace('/(admitted)');
          } else if (savedStage === 'STUDYING' || savedStage === 'CPT') {
            console.log('Routing to STUDYING homepage');
            router.replace('/(studying)');
          } else {
            // Default to APPLYING or handle missing stage
            console.log('Routing to APPLYING homepage');
            router.replace('/(applying)');
          }
        }, 1500);
      } else {
        setStatusMessage('Creating your account...');
        await createUserWithEmailAndPassword(auth, email, password);
        router.replace('/(quiz)/stage');
      }
    } catch (error: any) {
      setError(error.message);
      setIsLoading(false);
      setStatusMessage('');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      setError('');
      setStatusMessage('Signing in with Google...');
      
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      
      // For Google login, we'll also store the remember me preference
      await AsyncStorage.setItem('rememberMe', rememberMe ? 'true' : 'false');
      
      // Display retrieving profile message
      setStatusMessage('Retrieving your profile from Firestore...');
      
      // Wait for profile retrieval and route to the correct homepage
      setTimeout(async () => {
        // Check saved stage to route user to correct homepage
        const savedStage = await AsyncStorage.getItem('selectedStage');
        console.log('Routing based on saved stage:', savedStage);
        
        if (savedStage === 'ADMITTED') {
          console.log('Routing to ADMITTED homepage');
          router.replace('/(admitted)');
        } else if (savedStage === 'STUDYING' || savedStage === 'CPT') {
          console.log('Routing to STUDYING homepage');
          router.replace('/(studying)');
        } else {
          // Default to quiz flow for new users or missing stage
          console.log('No stage found or new user, routing to quiz flow');
          router.replace('/(quiz)/stage');
        }
      }, 1500);
    } catch (error: any) {
      setError(error.message);
      setIsLoading(false);
      setStatusMessage('');
    }
  };

  // Toggle remember me state
  const toggleRememberMe = () => {
    setRememberMe(!rememberMe);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Welcome to Bridge</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholderTextColor="#999"
          editable={!isLoading}
        />
        
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholderTextColor="#999"
          editable={!isLoading}
        />
        
        <TouchableOpacity 
          style={styles.checkboxContainer} 
          onPress={toggleRememberMe}
          disabled={isLoading}
        >
          <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
            {rememberMe && <View style={styles.checkboxInner} />}
          </View>
          <Text style={styles.checkboxLabel}>Remember Me</Text>
        </TouchableOpacity>
        
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {statusMessage ? <Text style={styles.statusMessage}>{statusMessage}</Text> : null}
        
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
        <TouchableOpacity 
          style={[styles.button, styles.emailButton]} 
          onPress={handleEmailAuth}
        >
          <Text style={styles.buttonText}>
            {isLogin ? 'Login with Email' : 'Sign up with Email'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.button, styles.googleButton]} 
          onPress={handleGoogleLogin}
        >
          <Text style={styles.buttonText}>Login with Google</Text>
        </TouchableOpacity>
          </>
        )}

        <TouchableOpacity 
          style={styles.switchContainer} 
          onPress={() => setIsLogin(!isLogin)}
          disabled={isLoading}
        >
          <Text style={styles.switchText}>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <Text style={styles.switchAction}>
              {isLogin ? 'Sign up' : 'Login'}
            </Text>
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.resetContainer} 
          onPress={() => router.push('/reset')}
          disabled={isLoading}
        >
          <Text style={styles.resetText}>
            Having trouble logging in? <Text style={styles.resetAction}>Reset App</Text>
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
    justifyContent: 'center',
    padding: spacing.xl,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: spacing.xxl,
    textAlign: 'center',
    color: '#000',
  },
  input: {
    height: 56,
    backgroundColor: '#F5F5F5',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    fontSize: 16,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
  },
  checkboxInner: {
    width: 12,
    height: 12,
    backgroundColor: 'white',
    borderRadius: 2,
  },
  checkboxLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  loadingContainer: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusMessage: {
    textAlign: 'center',
    marginBottom: spacing.md,
    color: colors.primary,
  },
  button: {
    height: 56,
    borderRadius: borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emailButton: {
    backgroundColor: colors.primary,
  },
  googleButton: {
    backgroundColor: '#4285F4',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  error: {
    color: 'red',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  switchContainer: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  switchAction: {
    color: colors.primary,
    fontWeight: '600',
  },
  resetContainer: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  resetText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  resetAction: {
    color: '#E53935',
    fontWeight: '600',
  },
}); 
import { Stack } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useEffect, useState } from 'react';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile, StudentStage } from '@/types/profile';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '@/lib/firebase'; // Import directly without renaming
import { signOut, Auth, onAuthStateChanged } from 'firebase/auth';
import { Alert, Platform, View, ActivityIndicator, Text, Image, StyleSheet } from 'react-native';
import { colors, spacing } from '@/lib/theme';
import { MenuProvider } from 'react-native-popup-menu';

// Declare auth as Auth type
const typedAuth = auth as Auth;

export default function RootLayout() {
  const { user, isFirebaseLoaded } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [localUserCheck, setLocalUserCheck] = useState(false);
  const [localUserData, setLocalUserData] = useState<{
    stage: StudentStage | null,
    userId: string | null
  }>({ stage: null, userId: null });

  // Track when auth state and data are both ready
  const [isReadyToRoute, setIsReadyToRoute] = useState(false);
  
  // Track when Firebase Auth has ACTUALLY initialized (independent of isFirebaseLoaded from useAuth)
  const [authInitialized, setAuthInitialized] = useState(false);

  // Listen directly to Firebase Auth state changes to accurately detect initialization
  useEffect(() => {
    console.log('RootLayout: Setting up direct Firebase Auth state listener');
    const unsubscribe = onAuthStateChanged(typedAuth, (authUser) => {
      console.log('RootLayout: Auth state change detected -', 
        authUser ? `User ${authUser.uid} signed in` : 'No user signed in');
      
      // Mark auth as initialized regardless of whether user is signed in or not
      setAuthInitialized(true);
    });

    // Clean up listener
    return () => unsubscribe();
  }, []);

  // Immediately check AsyncStorage for user data on mount
  useEffect(() => {
    async function checkLocalUserData() {
      try {
        console.log('RootLayout: Checking AsyncStorage for user data');
        const savedStage = await AsyncStorage.getItem('selectedStage') as StudentStage | null;
        const storedUserId = await AsyncStorage.getItem('currentUserId');
        
        console.log('RootLayout: Local data -', { savedStage, storedUserId });
        
        setLocalUserData({
          stage: savedStage as StudentStage | null,
          userId: storedUserId
        });
        
        setLocalUserCheck(true);
      } catch (error) {
        console.error('Error checking local user data:', error);
        setLocalUserCheck(true); // Mark as checked even on error
      }
    }
    
    checkLocalUserData();
  }, []);

  // Log current auth state when it changes
  useEffect(() => {
    console.log('RootLayout: Auth state -', { 
      isFirebaseLoaded, 
      authInitialized,
      user: user?.uid || 'none',
      localUserChecked: localUserCheck,
      localUser: localUserData.userId || 'none',
      localStage: localUserData.stage || 'none'
    });
  }, [isFirebaseLoaded, authInitialized, user, localUserCheck, localUserData]);

  // Add a one-time cleanup on component mount
  useEffect(() => {
    async function cleanupTestData() {
      console.log('Checking for test user data on app startup');
      try {
        // Check for any signs of the test user
        const storedUserId = await AsyncStorage.getItem('currentUserId');
        const storedUser = await AsyncStorage.getItem('currentUser');
        
        let needsCleanup = false;
        
        if (storedUserId === 'test-user-123') {
          console.warn('TEST USER ID DETECTED AT APP STARTUP');
          needsCleanup = true;
        }
        
        if (storedUser) {
          try {
            const userData = JSON.parse(storedUser);
            if (userData.uid === 'test-user-123') {
              console.warn('TEST USER DATA DETECTED IN ASYNC STORAGE');
              needsCleanup = true;
            }
          } catch (e) {
            console.error('Error parsing user data:', e);
          }
        }
        
        if (needsCleanup) {
          console.warn('CLEARING ALL DATA TO FIX TEST USER ISSUE');
          // Clear all of AsyncStorage to ensure we get all keys
          await AsyncStorage.clear();
          
          // Sign out from Firebase if possible
          try {
            await signOut(typedAuth);
          } catch (e) {
            console.error('Error signing out:', e);
          }
          
          if (Platform.OS === 'web') {
            window.location.reload();
          } else {
            // Display alert to user for clarity
            Alert.alert(
              'Session Reset',
              'Your session had invalid data and has been reset. Please sign in again.',
              [{ text: 'OK', onPress: () => console.log('Alert closed') }]
            );
          }
        }
      } catch (error) {
        console.error('Error checking for test user:', error);
      }
    }
    
    cleanupTestData();
  }, []);

  // Only attempt to load profile when we have both Firebase and local data available
  useEffect(() => {
    // Wait for both Firebase auth INITIALIZATION and AsyncStorage to be ready
    // Note: We now check authInitialized instead of isFirebaseLoaded
    if (!authInitialized || !localUserCheck) {
      console.log('RootLayout: Waiting for auth initialization and AsyncStorage checks to complete');
      return; // Don't proceed until both are ready
    }

    console.log('RootLayout: Both auth and AsyncStorage are ready, proceeding to load profile');

    async function loadProfile() {
      // Determine the effective user ID - either from Firebase or AsyncStorage
      const effectiveUserId = user?.uid || localUserData.userId;
      
      if (!effectiveUserId) {
        console.log('RootLayout: No user found in Firebase or AsyncStorage');
        setLoading(false);
        setIsReadyToRoute(true);
        return;
      }

      // Double-check for test user here
      if (effectiveUserId === 'test-user-123') {
        console.warn('TEST USER DETECTED WHEN LOADING PROFILE');
        try {
          await AsyncStorage.clear();
          await signOut(typedAuth);
      } catch (error) {
          console.error('Error signing out test user:', error);
        }
        setLoading(false);
        setIsReadyToRoute(true);
        return;
      }

      // First, load the saved stage from AsyncStorage as a baseline
      let savedStage: string | null = localUserData.stage || null;
      if (!savedStage) {
        try {
          savedStage = await AsyncStorage.getItem('selectedStage');
          console.log('RootLayout: Found stage in AsyncStorage:', savedStage || 'none');
        } catch (asyncError) {
          console.error('Error reading stage from AsyncStorage:', asyncError);
        }
      }

      // Maximum number of Firestore retry attempts
      const MAX_RETRIES = 2;
      let firestoreProfile: UserProfile | null = null;
      
      // Only try Firestore if we have an actual Firebase user
      if (user?.uid) {
        // Try to get the Firestore profile with retries
        for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
          try {
            console.log(`RootLayout: Firestore fetch attempt ${attempt + 1} of ${MAX_RETRIES}`);
            const docRef = doc(db, 'users', user.uid);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
              console.log('RootLayout: Successfully loaded user profile from Firestore');
              const profileData = docSnap.data() as UserProfile;
              firestoreProfile = profileData;
              
              // IMPORTANT: Always update AsyncStorage with the stage from Firestore
              if (profileData && profileData.stage) {
                console.log('Stage saved to AsyncStorage:', profileData.stage);
                await AsyncStorage.setItem('selectedStage', profileData.stage);
                savedStage = profileData.stage;
                
                // Also update flags based on stage
                if (profileData.stage === 'ADMITTED' || profileData.stage === 'STUDYING' || profileData.stage === 'CPT') {
                  await AsyncStorage.setItem('onboardingCompleted', 'true');
                  await AsyncStorage.setItem('studentInfoCompleted', 'true');
                }
                
                if (profileData.stage === 'ADMITTED') {
                  await AsyncStorage.setItem('admittedQuizCompleted', 'true');
                }
              }

              break; // Exit the retry loop on success
            } else {
              console.warn('RootLayout: No user profile found in Firestore');
            }
          } catch (error) {
            console.error(`RootLayout: Firestore error on attempt ${attempt + 1}:`, error);
            // Wait a short time before retrying
            if (attempt < MAX_RETRIES - 1) {
              await new Promise(resolve => setTimeout(resolve, 300 * (attempt + 1)));
            }
          }
        }
      }

      let finalProfile: UserProfile | null = null;

      // Prioritize data from Firestore but ensure we have a stage
      if (firestoreProfile) {
        finalProfile = firestoreProfile;
        
        // If Firestore profile has no stage but AsyncStorage does, use the AsyncStorage stage
        if (!finalProfile.stage && savedStage) {
          console.log('RootLayout: Using AsyncStorage stage as Firestore profile has none');
          finalProfile.stage = savedStage as StudentStage;
          
          // Also save this back to Firestore to synchronize
          if (user?.uid) {
            try {
              const userRef = doc(db, 'users', user.uid);
              await updateDoc(userRef, { stage: savedStage });
              console.log('RootLayout: Synchronized stage back to Firestore');
            } catch (updateError) {
              console.error('RootLayout: Failed to sync stage to Firestore:', updateError);
            }
          }
        }
      }
      // If no Firestore profile but we have a stage in AsyncStorage, create a minimal profile
      else if (savedStage) {
        console.log('RootLayout: Creating minimal profile from AsyncStorage stage');
        finalProfile = {
          id: effectiveUserId,
          email: user?.email || '',
          name: user?.displayName || 'User',
          stage: savedStage as StudentStage,
        };
        
        // Try to save this minimal profile to Firestore if Firebase user is available
        if (user?.uid) {
          try {
            const userRef = doc(db, 'users', user.uid);
            await setDoc(userRef, finalProfile);
            console.log('RootLayout: Saved minimal profile to Firestore');
          } catch (saveError) {
            console.error('RootLayout: Failed to save minimal profile to Firestore:', saveError);
          }
        }
      }

      // Update state with our final profile
      setUserProfile(finalProfile);
      setLoading(false);
      
      // Now we can safely route
      setIsReadyToRoute(true);
    }

    // Load profile if we have both Firebase auth state and AsyncStorage data
    loadProfile();
  }, [user, authInitialized, localUserCheck, localUserData]);

  // Debug log the routing decision now that we're ready
  const effectiveStage = userProfile?.stage || localUserData.stage;
  const hasEffectiveUser = !!user || !!localUserData.userId;
  
  console.log('RootLayout: Routing decision -', {
    hasUser: hasEffectiveUser,
    hasUserProfile: !!userProfile,
    userStage: effectiveStage || 'none',
    firebaseStatus: isFirebaseLoaded ? 'loaded' : 'not-loaded',
    isReadyToRoute
  });

  // If still loading, show the splash screen
  if (!isReadyToRoute || loading) {
    return (
      <View style={styles.splashContainer}>
        <Image 
          source={require('@/assets/images/logo.png')} 
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.logoText}>Bridge</Text>
        <Text style={styles.tagline}>Your gateway to U.S. education</Text>
      </View>
    );
  }

  return (
    <MenuProvider>
      <Stack screenOptions={{ headerShown: false }}>
        {!hasEffectiveUser ? (
          // Show the welcome/index page for unauthenticated users
          <Stack.Screen name="index" />
        ) : !effectiveStage ? (
          // Quiz group - for new users
          <Stack.Screen name="(quiz)" />
        ) : effectiveStage === 'APPLYING' ? (
          // Applying stage group
          <Stack.Screen name="(applying)" />
        ) : effectiveStage === 'ADMITTED' ? (
          // Admitted stage group
          <Stack.Screen name="(admitted)" />
        ) : (
          // Studying stage group (default)
          <Stack.Screen name="(studying)" />
        )}
      </Stack>
    </MenuProvider>
  );
} 

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    color: colors.gray500,
  },
}); 
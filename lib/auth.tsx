import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  User
} from 'firebase/auth';
// @ts-ignore - Firebase auth import
import { auth, db, initializeUserProfile, checkForRememberedUser } from './firebase';
import { useRouter, useSegments } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { UserProfile } from '@/types/profile';

// Simple AuthState type to track authentication state
type AuthState = {
  user: User | null;
  isFirebaseLoaded: boolean;
  hasStoredUser: boolean;
  storedUserId: string | null;
};

// Auth context definition
interface AuthContextType {
  user: User | null;
  signIn: (email: string, password: string) => Promise<User | null>;
  signUp: (email: string, password: string, name: string) => Promise<User | null>;
  signOut: () => Promise<void>;
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (value: boolean) => void;
  userProfile: UserProfile | null;
  isFirebaseLoaded: boolean;
  hasStoredUser: boolean;
  storedUserId: string | null;
  isRemembered: boolean;
}

// Create auth context with default values
const AuthContext = createContext<AuthContextType>({
  user: null,
  signIn: async () => null,
  signUp: async () => null,
  signOut: async () => {},
  hasCompletedOnboarding: false,
  setHasCompletedOnboarding: () => {},
  userProfile: null,
  isFirebaseLoaded: false,
  hasStoredUser: false,
  storedUserId: null,
  isRemembered: false
});

// Hook to access auth context
export const useAuth = () => useContext(AuthContext);

// AuthProvider component that handles authentication state
export const AuthProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  // State for auth and UI
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isFirebaseLoaded: false,
    hasStoredUser: false,
    storedUserId: null
  });
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const router = useRouter();
  const segments = useSegments();

  // Add this at the top level of the component to handle local user data
  const [localUserData, setLocalUserData] = useState<any>(null);

  // Add this useEffect to load local user data from AsyncStorage
  useEffect(() => {
    const loadLocalUserData = async () => {
      if (authState.hasStoredUser && authState.storedUserId && !authState.user) {
        try {
          const userDataStr = await AsyncStorage.getItem('userData');
          if (userDataStr) {
            const parsedData = JSON.parse(userDataStr);
            console.log('Loaded local user data from AsyncStorage:', parsedData.email || 'unknown');
            setLocalUserData(parsedData);
        }
        } catch (error) {
          console.error('Error loading local user data:', error);
}
      } else if (authState.user) {
        // Clear local user data when we have a Firebase user
        setLocalUserData(null);
      }
    };
    
    loadLocalUserData();
  }, [authState.hasStoredUser, authState.storedUserId, authState.user]);

  // IMMEDIATELY check AsyncStorage for stored user on app initialization
  useEffect(() => {
    const initializeAuth = async () => {
      console.log('=== AUTH INITIALIZATION STARTED ===');
      try {
        // First, check for remembered user (Remember Me feature)
        const rememberedUserInfo = await checkForRememberedUser();

        if (rememberedUserInfo.isRemembered && rememberedUserInfo.userId) {
          console.log('Found remembered user:', rememberedUserInfo.userId);
          setRememberMe(true);
          
          // Update auth state to indicate we have a remembered user
          setAuthState(prev => ({
            ...prev,
            hasStoredUser: true,
            storedUserId: rememberedUserInfo.userId
          }));
          
          // If we have the userData, we can use it directly before Firebase loads
          if (rememberedUserInfo.userData) {
            console.log('Using remembered user data for session information');
            
            // Try to get user profile information as well
            try {
              const userDocRef = doc(db, 'users', rememberedUserInfo.userId);
              const userDoc = await getDoc(userDocRef);
              
              if (userDoc.exists()) {
                const profileData = userDoc.data() as UserProfile;
                setUserProfile(profileData);
                console.log('Loaded user profile for remembered user');
              }
            } catch (profileError) {
              console.error('Error loading profile for remembered user:', profileError);
            }
          }
        } else {
          // Standard flow - check for stored user ID
          const storedUserId = await AsyncStorage.getItem('currentUserId');
          
          // Check for "Remember Me" preference
          const rememberedUser = await AsyncStorage.getItem('rememberMe');
          setRememberMe(rememberedUser === 'true');
          console.log('Remember Me preference:', rememberedUser);
          
          // Also check for saved stage, which can help with routing
          const savedStage = await AsyncStorage.getItem('selectedStage');
          console.log('Saved stage from AsyncStorage:', savedStage || 'none');
          
          if (storedUserId) {
            console.log('FOUND STORED USER ID:', storedUserId);
            // Update auth state to indicate we have a stored user
            setAuthState(prev => ({
              ...prev,
              hasStoredUser: true,
              storedUserId
            }));
            
            // Try to load user profile from AsyncStorage too
            const storedUserData = await AsyncStorage.getItem('userData');
            if (storedUserData) {
              try {
                const userData = JSON.parse(storedUserData);
                console.log('Successfully loaded user data from AsyncStorage');
                
                // If Firebase hasn't initialized a user yet, we'll use this data
                // for navigation purposes but won't try to force a re-auth
                if (!authState.user && userData.email) {
                  console.log('Have user data but no Firebase user - will use for session information');
                }
              } catch (e) {
                console.error('Error parsing stored user data:', e);
              }
            }
          } else {
            console.log('NO STORED USER ID FOUND - will check Firebase auth state');
        }
        }
        
        // Check all important status flags
        await checkAuthStatusFlags();
      } catch (error) {
        console.error('Error initializing auth state:', error);
      }
    };
    
    initializeAuth();
  }, []);
  
  // Helper function to check all auth-related status flags
  const checkAuthStatusFlags = async () => {
    try {
      const currentUserId = await AsyncStorage.getItem('currentUserId');
      const savedStage = await AsyncStorage.getItem('selectedStage');
      const onboardingCompleted = await AsyncStorage.getItem('onboardingCompleted');
      const studentInfoCompleted = await AsyncStorage.getItem('studentInfoCompleted');
      const admittedQuizCompleted = await AsyncStorage.getItem('admittedQuizCompleted');
      const studyingQuizCompleted = await AsyncStorage.getItem('studyingQuizCompleted');
      const rememberedUser = await AsyncStorage.getItem('rememberMe');
      
      console.log('=== AUTH STATUS SUMMARY ===');
      console.log('currentUserId:', currentUserId || 'null');
      console.log('savedStage:', savedStage || 'null');
      console.log('onboardingCompleted:', onboardingCompleted || 'null');
      console.log('studentInfoCompleted:', studentInfoCompleted || 'null');
      console.log('admittedQuizCompleted:', admittedQuizCompleted || 'null');
      console.log('studyingQuizCompleted:', studyingQuizCompleted || 'null');
      console.log('rememberMe:', rememberedUser || 'false');
      console.log('=========================');
      
      return {
        currentUserId,
        savedStage,
        onboardingCompleted,
        studentInfoCompleted,
        rememberMe: rememberedUser === 'true'
      };
    } catch (error) {
      console.error('Error checking auth status flags:', error);
      return null;
    }
  };

  // Set up Firebase auth state listener
  useEffect(() => {
    console.log('Setting up Firebase auth state listener');
    
    // @ts-ignore - Firebase auth type
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('Firebase auth state changed:', firebaseUser ? `User ${firebaseUser.uid}` : 'No user');
      
      if (firebaseUser) {
        // Get Remember Me preference before storing data
        const rememberedUser = await AsyncStorage.getItem('rememberMe');
        const persistenceType = rememberedUser === 'true' ? 'PERSISTENT' : 'SESSION';
        
        // Store persistence type for later reference
        await AsyncStorage.setItem('authPersistence', persistenceType);
        console.log(`Setting auth persistence to ${persistenceType} based on Remember Me: ${rememberedUser}`);
        
        // Immediately store user info in AsyncStorage for persistence - BEFORE setting state
        try {
          await AsyncStorage.setItem('currentUserId', firebaseUser.uid);
          await AsyncStorage.setItem('userData', JSON.stringify({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName
        }));
          console.log('User data stored in AsyncStorage');

          // Store auth token for potential session recovery
          if (rememberedUser === 'true') {
            try {
              const token = await firebaseUser.getIdToken();
              await AsyncStorage.setItem('authToken', token);
              console.log('Auth token stored for remembered user');
            } catch (tokenError) {
              console.warn('Could not store auth token:', tokenError);
            }
          }
          
          // Only after AsyncStorage is updated, update the auth state
          setAuthState(prev => ({
            ...prev,
            user: firebaseUser,
            isFirebaseLoaded: true,
            hasStoredUser: true,
            storedUserId: firebaseUser.uid
          }));
          
          // Fetch user profile from Firestore immediately
          try {
            console.log('Fetching user profile from Firestore after auth state change');
            const userDocRef = doc(db, 'users', firebaseUser.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists()) {
              const profileData = userDoc.data() as UserProfile;
              setUserProfile(profileData);
              console.log('Successfully loaded user profile from Firestore on auth state change');
              
              // Update AsyncStorage with any information from Firestore that might differ
              if (profileData.stage) {
                await AsyncStorage.setItem('selectedStage', profileData.stage);
                console.log('Saved stage from Firestore to AsyncStorage:', profileData.stage);
              }
            } else {
              console.log('User authenticated but no Firestore profile found');
            }
          } catch (firestoreError) {
            console.error('Error fetching Firestore profile on auth state change:', firestoreError);
          }
          
        } catch (asyncError) {
          console.error('Error storing user data in AsyncStorage:', asyncError);
          
          // Even if AsyncStorage fails, still update the auth state with the user
          // This ensures the app still works even if storage fails
          setAuthState(prev => ({
            ...prev,
            user: firebaseUser,
            isFirebaseLoaded: true
          }));
        }
      } else {
        // No user from Firebase
        console.log('Firebase auth returned null user');
        
        // Check if we cleared auth storage on signout or still want to remember the user
        const shouldClearStorage = await AsyncStorage.getItem('shouldClearAuthStorageOnSignOut');
        const rememberedUser = await AsyncStorage.getItem('rememberMe');
        
        if (shouldClearStorage === 'true') {
          console.log('Clearing auth storage as requested');
          // If we should clear storage, update auth state to indicate no user
          setAuthState(prev => ({
            ...prev,
            user: null,
            isFirebaseLoaded: true,
            hasStoredUser: false,
            storedUserId: null
          }));
          
          // Also clear user profile
          setUserProfile(null);
        } else {
          // If we have a remembered user, maintain the stored user ID
          const storedUserId = await AsyncStorage.getItem('currentUserId');
          
          setAuthState(prev => ({
            ...prev,
            user: null,
            isFirebaseLoaded: true,
            hasStoredUser: !!storedUserId,
            storedUserId
          }));
          
          console.log('Auth state is null but keeping stored user info for Remember Me');
        }
      }
    });

    // Clean up subscription
    return () => unsubscribe();
  }, []);

  // Use effect to protect routes that require authentication
  useEffect(() => {
    const checkAppState = async () => {
      try {
        // If we've loaded Firebase state and user is authenticated, proceed
        if (authState.isFirebaseLoaded) {
          // First determine what groups/screens we're in
          const inAuthGroup = segments?.[0] === '(auth)' || segments?.[0] === 'login' || segments?.[0] === 'signup';
          const inQuizGroup = segments?.[0] === '(quiz)';
          const segments0NoParens = segments?.[0]?.replace(/[()]/g, '') || '';
          const isOnboarding = segments?.[0] === 'onboarding';
          const isStudentInfo = segments?.[0] === 'student-info';
          
          // Check flags
          const onboardingCompleted = await AsyncStorage.getItem('onboardingCompleted');
          const studentInfoCompleted = await AsyncStorage.getItem('studentInfoCompleted');
          let savedStage = await AsyncStorage.getItem('selectedStage');
          
          console.log('Navigation check - Current status:', {
            onboardingStatus: onboardingCompleted || 'null',
            savedStage: savedStage || 'null',
            studentInfoStatus: studentInfoCompleted || 'null'
          });
          
          // Get direct stage from Firestore if possible to avoid the quiz flow
          // This is crucial for returning users who already completed quizzes
          if (authState.user && !savedStage) {
            try {
              console.log('Checking Firestore for user stage...');
              const userDocRef = doc(db, 'users', authState.user.uid);
              const userDoc = await getDoc(userDocRef);
              
              if (userDoc.exists()) {
                const userData = userDoc.data() as UserProfile;
                if (userData.stage) {
                  savedStage = userData.stage;
                  await AsyncStorage.setItem('selectedStage', userData.stage);
                  console.log('Found stage in Firestore:', userData.stage);
                }
              }
            } catch (error) {
              console.error('Error getting stage from Firestore:', error);
            }
          }
          
          // Now use the flags and current state to determine routing
          await checkForSavedStages();
          
        } else {
          console.log('Firebase auth state not loaded yet, waiting...');
        }
      } catch (error) {
        console.error('Error in route protection effect:', error);
      }
    };
    
    // Only run this when segments or authState changes
    if (segments && segments.length > 0) {
      checkAppState();
    }
  }, [segments, authState.isFirebaseLoaded, authState.user]);

  // Check for saved stages
  const checkForSavedStages = async () => {
    try {
      let savedStage = await AsyncStorage.getItem('selectedStage');
      console.log('Saved stage for routing:', savedStage);
      
      // Determine if we need to route the user
      if (segments) {
        const inAuthGroup = segments[0] === '(auth)' || segments[0] === 'login' || segments[0] === 'signup';
        const inQuizGroup = segments[0] === '(quiz)';
        const inMainApp = segments[0] === '(app)';
        
        if (authState.user) {
          // User is authenticated - now check if they have a complete profile in Firestore
          const userId = authState.user.uid;
          console.log('Checking Firestore for complete user profile:', userId);
          
          try {
            const userDocRef = doc(db, 'users', userId);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists()) {
              const userData = userDoc.data() as UserProfile;
              
              // Set user profile in state
              setUserProfile(userData);
              
              // If user already has a stage and preferences in Firestore
              // Override the local storage with values from Firestore
              if (userData.stage) {
                await AsyncStorage.setItem('selectedStage', userData.stage);
                await AsyncStorage.setItem('onboardingCompleted', 'true');
                await AsyncStorage.setItem('studentInfoCompleted', 'true');
                
                if (userData.stage === 'APPLYING') {
                  await AsyncStorage.setItem('applyingQuizCompleted', 'true');
                }
                
                if (userData.stage === 'ADMITTED' || userData.stage === 'STUDYING' || userData.stage === 'CPT') {
                  await AsyncStorage.setItem('admittedQuizCompleted', 'true');
                }
                
                if (userData.stage === 'STUDYING' || userData.stage === 'CPT') {
                  await AsyncStorage.setItem('studyingQuizCompleted', 'true');
                }
                
                // Update the savedStage variable with the value from Firestore
                savedStage = userData.stage;
                
                console.log('Found existing user profile in Firestore with stage:', userData.stage);
              }
            }
          } catch (error) {
            console.error('Error fetching user profile from Firestore:', error);
          }
          
          // Now route based on the updated stage information
          if (savedStage) {
            // We have a stage, check if user is in the right place
            if (inAuthGroup || inQuizGroup) {
              console.log('User is authenticated and has a stage:', savedStage);
              
              // Route to the appropriate homepage based on stage
              if (savedStage === 'ADMITTED') {
                console.log('Redirecting user to ADMITTED homepage');
                router.replace('/(app)/(tabs)');
              } else if (savedStage === 'STUDYING' || savedStage === 'CPT') {
                console.log('Redirecting user to STUDYING homepage');
                router.replace('/(app)/(tabs)');
              } else {
                // Default to applying
                console.log('Redirecting user to APPLYING homepage');
                router.replace('/(app)/(tabs)');
              }
            } else {
              console.log('User is authenticated and in the correct place (app)');
            }
          } else {
            // No stage yet, should be in quiz flow
            if (!inQuizGroup && !inMainApp) {
              console.log('User is authenticated but has no stage, redirecting to quiz');
              router.replace('/(quiz)/stage');
            } else {
              console.log('User is authenticated and in the correct place (quiz or app)');
            }
          }
        } else {
          // User is not authenticated or AuthStorage has no user
          // Check if we should allow staying on the current screen or redirect to login
          const rememberedUser = await AsyncStorage.getItem('rememberMe');
          const rememberedUserId = await AsyncStorage.getItem('currentUserId');
          
          if (rememberedUser === 'true' && rememberedUserId) {
            console.log('User not authenticated but has Remember Me enabled and stored user ID');
            // Don't force redirect to login, let the app try to restore session
          } else if (!inAuthGroup) {
            console.log('User not authenticated, redirecting to login');
            router.replace('/login');
          }
        }
      }
    } catch (error) {
      console.error('Error checking saved stages:', error);
    }
  };

  // SignIn function
  const signIn = async (email: string, password: string) => {
    try {
      console.log('Signing in with email and password...');
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // After successful sign-in, check if "Remember Me" is enabled
      const rememberedUser = await AsyncStorage.getItem('rememberMe');
      console.log('Remember Me during sign in:', rememberedUser);
      
      // If RememberMe is true, store token with longer expiration
      if (rememberedUser === 'true') {
    try {
          // Store remember me state for persistence management
          await AsyncStorage.setItem('authPersistence', 'PERSISTENT');
          
          // Get and store the auth token with a longer expiration
          const token = await userCredential.user.getIdToken();
          await AsyncStorage.setItem('authToken', token);
          console.log('Stored auth token with Remember Me enabled');
        } catch (e) {
          console.error('Error setting persistent auth:', e);
        }
      } else {
        // If not remembering the user, set AuthStorage to clear on sign out
        await AsyncStorage.setItem('authPersistence', 'SESSION');
        console.log('Set session-only persistence (no Remember Me)');
      }
      
      // Immediately fetch user profile to get their preferences and stage
      try {
        console.log('Fetching existing user profile from Firestore');
        const userDocRef = doc(db, 'users', userCredential.user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data() as UserProfile;
          
          // Set user profile in state
          setUserProfile(userData);
          
          // IMPORTANT: Always use the stage from Firestore, not AsyncStorage
          // This ensures correct routing based on the current state in the database
          const stageFromFirestore = userData.stage;
          console.log('Stage from Firestore:', stageFromFirestore);
          
          // Store important information in AsyncStorage for persistence
          // Update with the definitive stage from Firestore
          if (stageFromFirestore) {
            await AsyncStorage.setItem('selectedStage', stageFromFirestore);
            await AsyncStorage.setItem('onboardingCompleted', 'true');
            await AsyncStorage.setItem('studentInfoCompleted', 'true');
            
            if (userData.studentInfo) {
              // Store student info data too
              await AsyncStorage.setItem('studentInfo', JSON.stringify(userData.studentInfo));
            }
            
            // Set quiz completion flags based on stage
            if (stageFromFirestore === 'APPLYING') {
              await AsyncStorage.setItem('applyingQuizCompleted', 'true');
            }
            
            if (stageFromFirestore === 'ADMITTED' || stageFromFirestore === 'STUDYING' || stageFromFirestore === 'CPT') {
              await AsyncStorage.setItem('admittedQuizCompleted', 'true');
            }
            
            if (stageFromFirestore === 'STUDYING' || stageFromFirestore === 'CPT') {
              await AsyncStorage.setItem('studyingQuizCompleted', 'true');
            }
            
            console.log('Retrieved and saved user profile with stage from Firestore:', stageFromFirestore);
          }
        } else {
          console.log('No existing user profile found, user will need to complete onboarding');
        }
    } catch (error) {
        console.error('Error fetching user profile after sign in:', error);
      }
      
      return userCredential.user;
    } catch (error: any) {
      console.error('Sign in error:', error.message);
      throw error;
    }
  };

  // SignUp function
  const signUp = async (email: string, password: string, name: string) => {
    try {
      console.log('Signing up with email and password...');
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update the user's display name
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: name
        });
      }
      
      // Initialize user profile in Firestore
      try {
        await initializeUserProfile(
          userCredential.user.uid,
          email,
          name
        );
        
        // After creating the user, check if we should remember them
        const rememberedUser = await AsyncStorage.getItem('rememberMe');
        if (rememberedUser === 'true') {
          await AsyncStorage.setItem('authPersistence', 'PERSISTENT');
        } else {
          await AsyncStorage.setItem('authPersistence', 'SESSION');
        }
        
      } catch (profileError) {
        console.error('Error initializing user profile:', profileError);
      }
      
      return userCredential.user;
    } catch (error: any) {
      console.error('Sign up error:', error.message);
      throw error;
    }
  };

  // SignOut function
  const signOut = async () => {
    try {
      // Check the Remember Me preference before signing out
      const rememberedUser = await AsyncStorage.getItem('rememberMe');
      console.log('Remember Me status during sign out:', rememberedUser);
      
      // Get persistence type (PERSISTENT or SESSION)
      const persistenceType = await AsyncStorage.getItem('authPersistence');
      
      if (rememberedUser === 'true' && persistenceType === 'PERSISTENT') {
        // If Remember Me is enabled, mark this as a soft sign out
        // We'll keep some user data in AsyncStorage
        console.log('Performing soft sign out (Remember Me is enabled)');
        await AsyncStorage.setItem('shouldClearAuthStorageOnSignOut', 'false');
        
        // Still sign out from Firebase
        await firebaseSignOut(auth);
        
        // But keep minimal user data for faster re-auth
        // By not clearing these keys, we allow faster login next time
        
      } else {
        // If Remember Me is not enabled, perform a full sign out
        console.log('Performing full sign out (clearing all auth data)');
        await AsyncStorage.setItem('shouldClearAuthStorageOnSignOut', 'true');
        
        // Sign out from Firebase
      await firebaseSignOut(auth);
        
        // Clear all auth-related items manually to ensure clean state
      await AsyncStorage.removeItem('currentUserId');
        await AsyncStorage.removeItem('userData');
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('authPersistence');
      }
      
      // Redirect to login screen
      router.replace('/login');
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        // Only pass the Firebase authenticated user
        user: authState.user,
      signIn, 
      signUp, 
      signOut,
      hasCompletedOnboarding,
        setHasCompletedOnboarding,
        userProfile,
        isFirebaseLoaded: authState.isFirebaseLoaded,
        hasStoredUser: authState.hasStoredUser,
        storedUserId: authState.storedUserId,
        isRemembered: rememberMe
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}; 
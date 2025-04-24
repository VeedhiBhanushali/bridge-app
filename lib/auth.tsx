import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  User,
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';
import { auth, db } from './firebase';
import { useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { UserProfile } from '@/types/profile';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<User | null>;
  signUp: (email: string, password: string, name: string) => Promise<User | null>;
  signOut: () => Promise<void>;
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  error: null,
  signIn: async () => null,
  signUp: async () => null,
  signOut: async () => {},
  hasCompletedOnboarding: false,
  setHasCompletedOnboarding: () => {},
});

// This hook can be used to access the user info.
export const useAuth = () => useContext(AuthContext);

// This hook will protect the route access based on user authentication.
function useProtectedRoute() {
  const { user, loading, hasCompletedOnboarding } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      const inAuthGroup = segments[0] === "(auth)";
      const inOnboardingGroup = segments[0] === "(quiz)";

      if (
        // If the user is not signed in and the initial segment is not the auth group.
        !user && !inAuthGroup
      ) {
        // Redirect to the sign-in page.
        router.replace("/login");
      } else if (user && inAuthGroup) {
        // Redirect away from the sign-in page if the user is signed in.
        if (!hasCompletedOnboarding) {
          router.replace("/(quiz)/stage");
        } else {
          router.replace("/");
        }
      }
    }
  }, [user, loading, segments, hasCompletedOnboarding]);
}

export const AuthProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  useProtectedRoute();

  // Set up the auth state listener
  useEffect(() => {
    // Try to get user from AsyncStorage first for faster UI display
    const checkStoredUser = async () => {
      try {
        const storedUserJson = await AsyncStorage.getItem('currentUser');
        if (storedUserJson) {
          const storedUser = JSON.parse(storedUserJson);
          // We store minimal user data to avoid storage limits
          console.log('Retrieved user from AsyncStorage:', storedUser.uid);
        }
      } catch (err) {
        console.error('Error reading user from AsyncStorage:', err);
      }
    };
    checkStoredUser();

    // Set up the auth state listener
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        // Store user ID in AsyncStorage
        await AsyncStorage.setItem('currentUserId', user.uid);
        // Store minimal user info for quicker loading
        await AsyncStorage.setItem('currentUser', JSON.stringify({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName
        }));
        console.log('Saved user to AsyncStorage:', user.uid);
      } else {
        // Clear stored user on sign out
        await AsyncStorage.removeItem('currentUserId');
        await AsyncStorage.removeItem('currentUser');
      }
      setLoading(false);
    });

    // Clean up subscription
    return () => unsubscribe();
  }, []);

  // Sign in
  const signIn = async (email: string, password: string) => {
    setError(null);
    try {
      // Set persistence to local to persist the session
      await setPersistence(auth, browserLocalPersistence);
      const result = await signInWithEmailAndPassword(auth, email, password);
      setUser(result.user);
      return result.user;
    } catch (error) {
      setError((error as Error).message);
      return null;
    }
  };

  // Sign up
  const signUp = async (email: string, password: string, name: string) => {
    setError(null);
    try {
      // Set persistence to local to persist the session
      await setPersistence(auth, browserLocalPersistence);
      const result = await createUserWithEmailAndPassword(auth, email, password);
      if (result.user) {
        // Update the user's profile
        await updateProfile(result.user, { displayName: name });
        
        // Create a user profile document
        const userData: UserProfile = {
          id: result.user.uid,
          email: email,
          name: name,
          stage: 'APPLYING', // Default stage for new users
          preferences: {
            degreeType: 'MS'
          }
        };
        
        await setDoc(doc(db, 'users', result.user.uid), userData);
        
        setUser(result.user);
        return result.user;
      }
      return null;
    } catch (error) {
      setError((error as Error).message);
      return null;
    }
  };

  // Sign out
  const signOut = async () => {
    setError(null);
    try {
      await firebaseSignOut(auth);
      setUser(null);
      // Clear stored user on sign out
      await AsyncStorage.removeItem('currentUserId');
      await AsyncStorage.removeItem('currentUser');
    } catch (error) {
      setError((error as Error).message);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      error, 
      signIn, 
      signUp, 
      signOut,
      hasCompletedOnboarding,
      setHasCompletedOnboarding 
    }}>
      {children}
    </AuthContext.Provider>
  );
}; 
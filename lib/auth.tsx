import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { auth } from './firebase';
import { useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (value: boolean) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  hasCompletedOnboarding: false,
  setHasCompletedOnboarding: () => {},
});

// This hook can be used to access the user info.
export function useAuth() {
  return useContext(AuthContext);
}

// This hook will protect the route access based on user authentication.
export function useProtectedRoute() {
  const segments = useSegments();
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === "(auth)";
    const isStageSelection = segments[0] === "(quiz)" && segments[1] === "stage";
    
    if (!user && !inAuthGroup && !isStageSelection) {
      // If no user, redirect to sign in
      router.replace("/sign-in");
    } else if (user && inAuthGroup) {
      // After sign in, go directly to stage selection
      router.replace("/(quiz)/stage");
    } else if (user && !isStageSelection && !user.displayName) {
      // If user hasn't selected stage yet, redirect to stage selection
      router.replace("/(quiz)/stage");
    }
  }, [user, segments, loading]);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  useProtectedRoute();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <AuthContext.Provider 
      value={{
        user,
        loading,
        hasCompletedOnboarding,
        setHasCompletedOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
} 
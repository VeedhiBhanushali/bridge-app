import { Stack } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile } from '@/types/profile';

export default function RootLayout() {
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserProfile(docSnap.data() as UserProfile);
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [user]);

  if (loading) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {!user ? (
        // Auth group
        <Stack.Screen name="(auth)" />
      ) : !userProfile?.stage ? (
        // Quiz group - for new users
        <Stack.Screen name="(quiz)" />
      ) : userProfile.stage === 'APPLYING' ? (
        // Applying stage group
        <Stack.Screen name="(applying)" />
      ) : userProfile.stage === 'ADMITTED' ? (
        // Admitted stage group
        <Stack.Screen name="(admitted)" />
      ) : (
        // Studying stage group (default)
        <Stack.Screen name="(studying)" />
      )}
    </Stack>
  );
} 
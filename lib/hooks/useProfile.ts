import { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';

export interface StageChecklist {
  profileCompleted?: boolean;
  quizCompleted?: boolean;
  documentsReviewed?: boolean;
  applicationSubmitted?: boolean;
}

export interface Profile {
  id: string;
  user_id: string;
  stages: {
    APPLYING?: StageChecklist;
    REVIEWING?: StageChecklist;
    ACCEPTED?: StageChecklist;
  };
  created_at: string;
  updated_at: string;
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    async function fetchProfile() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        const docRef = doc(db, 'profiles', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setProfile(docSnap.data() as Profile);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to fetch profile'));
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [user]);

  const updateStage = async (stage: keyof Profile['stages'], checklist: StageChecklist) => {
    try {
      if (!profile || !user?.uid) return;

      const docRef = doc(db, 'profiles', user.uid);
      await updateDoc(docRef, {
        [`stages.${stage}`]: checklist,
        updated_at: new Date().toISOString(),
      });

      // Update local state
      setProfile(prev => prev ? {
        ...prev,
        stages: {
          ...prev.stages,
          [stage]: checklist,
        },
        updated_at: new Date().toISOString(),
      } : null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update profile'));
    }
  };

  return {
    profile,
    loading,
    error,
    updateStage,
  };
} 
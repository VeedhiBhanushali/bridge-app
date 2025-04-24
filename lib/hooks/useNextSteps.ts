import { useState, useEffect, useCallback } from 'react';
import { TIMELINE_TASKS } from '@/lib/timeline-data';
import { UserProfile, StudentStage, ProfileCompletion } from '@/types/profile';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type NextStep = {
  id: string;
  name: string;
  description: string;
  completed: boolean;
};

export function useNextSteps(userId: string | null, stage: StudentStage = 'ADMITTED') {
  const [nextSteps, setNextSteps] = useState<NextStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNextSteps = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('No user ID provided');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get timeline tasks for this stage
      const stageTasks = TIMELINE_TASKS[stage] || [];
      
      // Get the user profile to check completion status
      const userDoc = await getDoc(doc(db, 'users', userId));
      
      if (!userDoc.exists()) {
        throw new Error('User profile not found');
      }
      
      const userData = userDoc.data() as UserProfile;
      const completionData = userData.profileCompletion?.[stage] || {};
      
      // Build next steps array
      const steps: NextStep[] = [];
      
      // Process all tasks and filter for incomplete ones
      stageTasks.forEach(task => {
        const taskCompletion = completionData[task.id];
        const isCompleted = taskCompletion?.completed || false;
        
        // Add to steps list (we'll take the top 3 incomplete tasks later)
        steps.push({
          id: task.id,
          name: task.name,
          description: task.description,
          completed: isCompleted
        });
      });
      
      // Sort by completion status (incomplete first) and then by original order
      const sortedSteps = [...steps].sort((a, b) => {
        if (a.completed === b.completed) {
          return 0; // Maintain original order for same completion status
        }
        return a.completed ? 1 : -1; // Incomplete tasks first
      });
      
      // Get the top 3 steps (prioritizing incomplete tasks)
      const topSteps = sortedSteps.slice(0, 3);
      setNextSteps(topSteps);
      
    } catch (err) {
      console.error('Error fetching next steps:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch next steps');
    } finally {
      setLoading(false);
    }
  }, [userId, stage]);

  useEffect(() => {
    fetchNextSteps();
  }, [fetchNextSteps]);

  return {
    nextSteps,
    loading,
    error,
    refetch: fetchNextSteps
  };
} 
 
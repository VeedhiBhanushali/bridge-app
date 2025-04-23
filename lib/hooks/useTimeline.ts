import { useMemo } from 'react';
import { UserProfile } from '@/types/profile';
import { TIMELINE_TASKS } from '@/lib/timeline-data';

export function useTimeline(userProfile: UserProfile | null) {
  return useMemo(() => {
    // Log the full profile
    console.log('useTimeline - Profile object received:', 
      userProfile ? JSON.stringify({
        id: userProfile.id,
        preferences: userProfile.preferences || null
      }, null, 2) : 'null');
    
    // If no profile, return default tasks
    if (!userProfile) {
      console.log('useTimeline - No profile, using default MS tasks');
      return TIMELINE_TASKS.MS;
    }
    
    // Use fallback logic to determine degree type, with multiple safety checks
    try {
      // Check if preferences exist and have degreeType
      const degreeType = userProfile.preferences?.degreeType;
      console.log('useTimeline - Extracted degree type:', degreeType);
      
      // Explicit comparison to determine task set
      if (degreeType === 'UG') {
        console.log('useTimeline - Using UG tasks');
        return TIMELINE_TASKS.UG;
      } else {
        console.log('useTimeline - Using MS tasks');
        return TIMELINE_TASKS.MS;
      }
    } catch (error) {
      console.error('useTimeline - Error determining timeline:', error);
      return TIMELINE_TASKS.MS; // Default fallback
    }
  }, [userProfile]);
} 
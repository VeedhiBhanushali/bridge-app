import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Platform, Alert } from 'react-native';
import Text from '@/components/ui/Text';
import { colors, spacing } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { useTimeline } from '@/lib/hooks/useTimeline';
import { getUserProfile } from '@/lib/firebase';
import { UserProfile } from '@/types/profile';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Progress } from '@/components/ui/Progress';

export default function Timeline() {
  const router = useRouter();
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true); 
  const [retryCount, setRetryCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string | null>(null);
  
  // Map to track completed tasks
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({});
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);

  // Get user ID from AsyncStorage if not available from auth
  useEffect(() => {
    const getUserIdFromStorage = async () => {
      try {
        if (!user) {
          // No authenticated user, try to get from AsyncStorage
          const storedUserId = await AsyncStorage.getItem('currentUserId');
          console.log('Got user ID from AsyncStorage:', storedUserId);
          if (storedUserId) {
            setUserId(storedUserId);
          } else {
            console.warn('No user ID found in AsyncStorage');
            setDebugInfo('No user ID found. Please log in again.');
            setIsLoading(false);
          }
        } else {
          // User is authenticated, use their ID
          setUserId(user.uid);
        }
      } catch (error) {
        console.error('Error getting userId from AsyncStorage:', error);
        setDebugInfo('Error retrieving user ID');
        setIsLoading(false);
      }
    };
    
    getUserIdFromStorage();
  }, [user]);

  // Function to directly fetch profile from Firestore
  const fetchProfileFromFirestore = useCallback(async (id: string) => {
    try {
      console.log('Directly fetching profile from Firestore for user:', id);
      const userDoc = await getDoc(doc(db, 'users', id));
      
      if (userDoc.exists()) {
        const data = userDoc.data() as UserProfile;
        console.log('Profile data from Firestore:', JSON.stringify(data, null, 2));
        console.log('Degree type from Firestore:', data.preferences?.degreeType);
        return data;
      }
      
      console.log('No document found in Firestore');
      return null;
    } catch (error) {
      console.error('Error fetching from Firestore:', error);
      return null;
    }
  }, []);

  // Build the completedMap from profileCompletion data
  useEffect(() => {
    if (userProfile && userProfile.profileCompletion && userProfile.profileCompletion.APPLYING) {
      const newCompletedMap: Record<string, boolean> = {};
      
      // Extract completion status from profileCompletion
      Object.entries(userProfile.profileCompletion.APPLYING).forEach(([taskId, taskData]) => {
        if (taskData && typeof taskData === 'object' && 'completed' in taskData) {
          newCompletedMap[taskId] = !!taskData.completed;
        }
      });
      
      console.log('Built completed map:', newCompletedMap);
      setCompletedMap(newCompletedMap);
    }
  }, [userProfile]);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!userId) {
        console.log('No user ID available yet');
        return;
      }
      
      setIsLoading(true);
      setDebugInfo(null);
      
      try {
        console.log('Fetching profile for user ID:', userId);
        
        // Try direct Firestore access since we have the userId
        const profile = await fetchProfileFromFirestore(userId);
        
        if (profile && profile.preferences) {
          console.log('Degree type from preferences:', profile.preferences.degreeType);
          setUserProfile(profile);
          
          // Initialize any missing profileCompletion data
          if (!profile.profileCompletion) {
            await updateDoc(doc(db, 'users', userId), {
              profileCompletion: {
                APPLYING: {},
                ADMITTED: {},
                STUDYING: {},
                CPT: {}
              }
            });
          }
          
          setIsLoading(false);
        } else {
          // If still no profile and retries remaining, retry after delay
          if (retryCount < 3) {
            console.log(`No profile found, retrying (${retryCount + 1}/3)...`);
            setRetryCount(retryCount + 1);
            setTimeout(() => fetchProfile(), 1000); // Retry after 1 second
            return;
          }
          
          // Create default profile after retries exhausted
          console.log('Creating default profile after retries exhausted');
          setUserProfile({
            id: userId,
            email: 'test@example.com',
            name: 'Test User',
            stage: 'APPLYING',
            preferences: {
              degreeType: 'MS' // Default to MS for consistency with useTimeline hook
            }
          });
          setDebugInfo('Created default profile after failed retrieval');
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
        setDebugInfo('Error fetching profile data');
        setIsLoading(false);
      }
    };
    
    if (userId) {
      fetchProfile();
    }
  }, [userId, fetchProfileFromFirestore, retryCount]);

  // Use the timeline hook to get tasks based on user profile
  const tasks = useTimeline(userProfile);

  // Calculate completed tasks
  const completedCount = useMemo(() => {
    return Object.values(completedMap).filter(Boolean).length;
  }, [completedMap]);

  // Calculate progress value
  const progressValue = useMemo(() => {
    if (!tasks || tasks.length === 0) return 0;
    return completedCount / tasks.length;
  }, [completedCount, tasks]);

  // Handle task toggling and Firebase updates
  const handleToggleTask = async (taskId: string) => {
    if (!userId || !userProfile || updatingTask) return;
    
    // Set updating state
    setUpdatingTask(taskId);
    
    try {
      // First update local state
      const newCompletedValue = !(completedMap[taskId] || false);
      
      // Update local state immediately for better UX
      setCompletedMap(prev => ({
        ...prev,
        [taskId]: newCompletedValue
      }));
      
      // Get the task data from the timeline tasks
      const taskData = tasks?.find(task => task.id === taskId);
      
      if (!taskData) {
        console.error('Task not found in timeline:', taskId);
        setUpdatingTask(null);
        return;
      }
      
      // Prepare the task data to update in Firestore
      const taskUpdate = {
        ...taskData,
        completed: newCompletedValue
      };
      
      // Update Firestore
      await updateDoc(doc(db, 'users', userId), {
        [`profileCompletion.APPLYING.${taskId}`]: taskUpdate
      });
      
      console.log(`Task ${taskId} completion toggled to ${newCompletedValue}`);
      
      // Check if all tasks are now completed
      const updatedCompletedMap = {
        ...completedMap,
        [taskId]: newCompletedValue
      };
      
      // Check if all tasks are completed
      const allTasksCompleted = tasks?.every(task => updatedCompletedMap[task.id] === true) || false;
      
      if (allTasksCompleted && userProfile.stage === 'APPLYING') {
        Alert.alert(
          "Congratulations! 🎉",
          "You've completed all tasks in the Applying stage. Would you like to advance to the Admitted stage?",
          [
            {
              text: "Not yet",
              style: "cancel"
            },
            {
              text: "Yes, proceed",
              onPress: () => handleAdvanceStage()
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error updating task completion:', error);
      
      // Revert local state on error
      setCompletedMap(prev => ({
        ...prev,
        [taskId]: !(completedMap[taskId] || false)
      }));
      
      Alert.alert(
        "Error",
        "Failed to update task. Please try again."
      );
    } finally {
      setUpdatingTask(null);
    }
  };
  
  // Handle advancing to next stage
  const handleAdvanceStage = async () => {
    if (!userId) return;
    
    try {
      await updateDoc(doc(db, 'users', userId), {
        stage: 'ADMITTED'
      });
      
      // Update local state
      if (userProfile) {
        setUserProfile({
          ...userProfile,
          stage: 'ADMITTED'
        });
      }
      
      Alert.alert(
        "Stage Advanced",
        "You've been moved to the Admitted stage. Let's update your profile to reflect this new phase!",
        [
          {
            text: "OK",
            onPress: () => router.push("/onboarding")
          }
        ]
      );
    } catch (error) {
      console.error('Error advancing stage:', error);
      Alert.alert(
        "Error",
        "Failed to advance to next stage. Please try again."
      );
    }
  };

  const toggleStep = (stepId: string) => {
    setExpandedStep(expandedStep === stepId ? null : stepId);
  };

  if (isLoading) {
    return (
      <View style={styles.outerContainer}>
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Timeline</Text>
            <Text style={styles.headerSubtitle}>Track your application progress</Text>
          </View>
          <View style={[styles.content, { justifyContent: 'center', alignItems: 'center' }]}>
            <Text variant="body1">Loading your application timeline...</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // Handle case with no tasks
  if (!tasks || tasks.length === 0) {
    return (
      <View style={styles.outerContainer}>
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Timeline</Text>
            <Text style={styles.headerSubtitle}>Track your application progress</Text>
          </View>
          <View style={[styles.content, { justifyContent: 'center', alignItems: 'center' }]}>
            <Text variant="body1">No timeline tasks available for your profile.</Text>
            {debugInfo && <Text variant="caption" style={{color: colors.error, marginTop: spacing.md}}>{debugInfo}</Text>}
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.outerContainer}>
      <SafeAreaView style={styles.container}>
        {/* Header Section */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Timeline</Text>
          <Text style={styles.headerSubtitle}>Track your application progress</Text>
          
          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <Progress.Bar 
              progress={progressValue} 
              showPercentage 
              caption={`${completedCount} of ${tasks.length} tasks completed`}
            />
          </View>
        </View>

        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            {tasks.map((task, index) => (
              <View key={task.id} style={styles.stepContainer}>
                {/* Connection Line */}
                {index > 0 && (
                  <View style={[
                    styles.connectionLine,
                    completedMap[task.id] && styles.completedLine,
                    (!completedMap[task.id] && index > 0 && completedMap[tasks[index-1].id]) && styles.inProgressLine
                  ]} />
                )}
                
                {/* Step Card */}
                <TouchableOpacity
                  style={[
                    styles.stepCard,
                    expandedStep === task.id && styles.expandedCard
                  ]}
                  onPress={() => toggleStep(task.id)}
                >
                  <View style={styles.stepHeader}>
                    <View style={[
                      styles.stepIconContainer,
                      completedMap[task.id] && styles.completedIcon,
                      (!completedMap[task.id] && index > 0 && completedMap[tasks[index-1].id]) && styles.inProgressIcon
                    ]}>
                      {completedMap[task.id] ? (
                        <Ionicons name="checkmark" size={20} color={colors.white} />
                      ) : (
                        <View style={[
                          styles.stepDot,
                          (!completedMap[task.id] && index > 0 && completedMap[tasks[index-1].id]) && styles.inProgressDot
                        ]} />
                      )}
                    </View>
                    <View style={styles.stepTitleContainer}>
                      <Text variant="subtitle1" style={styles.stepTitle}>{task.name}</Text>
                      <Text variant="body2" style={styles.stepDescription}>{task.description}</Text>
                    </View>
                    <Ionicons
                      name={expandedStep === task.id ? "chevron-up" : "chevron-down"}
                      size={24}
                      color={colors.gray400}
                    />
                  </View>

                  {/* Expanded Content */}
                  {expandedStep === task.id && (
                    <View style={styles.taskList}>
                      <View style={styles.taskItem}>
                          <TouchableOpacity 
                            style={styles.checkbox}
                          onPress={() => handleToggleTask(task.id)}
                          disabled={updatingTask !== null}
                          >
                          {completedMap[task.id] && (
                              <Ionicons name="checkmark" size={16} color={colors.primary} />
                            )}
                          </TouchableOpacity>
                          <Text
                          variant="body1"
                            style={[
                              styles.taskText,
                            completedMap[task.id] && styles.completedTaskText
                            ]}
                          >
                          {`Complete ${task.name}`}
                          </Text>
                      </View>
                      
                      {/* Optional Resources Links */}
                      {task.links && task.links.length > 0 && (
                        <View style={styles.resourcesContainer}>
                          <Text variant="subtitle2" style={styles.resourcesTitle}>Resources</Text>
                          {task.links.map((link, linkIndex) => (
                            <TouchableOpacity 
                              key={linkIndex} 
                              style={styles.resourceItem}
                              onPress={() => {/* Handle link press */}}
                            >
                              <Ionicons name="link" size={16} color={colors.primary} />
                              <Text variant="body1" style={styles.resourceText}>{link}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity 
            style={styles.navItem}
            onPress={() => router.push("/(applying)")}
          >
            <Ionicons name="home-outline" size={24} color={colors.gray400} />
            <Text style={styles.navTextInactive}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.navItem}
            onPress={() => router.push("/(applying)/timeline")}
          >
            <Ionicons name="time" size={24} color={colors.primary} />
            <Text style={styles.navText}>Timeline</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.navItem}
            onPress={() => router.push("/(applying)/bri")}
          >
            <Ionicons name="chatbubble-outline" size={24} color={colors.gray400} />
            <Text style={styles.navTextInactive}>Bri</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: colors.white,
  },
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F0F8FF', // Light blue background for content area
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: 16,
    color: colors.gray500,
    marginBottom: spacing.md,
  },
  progressContainer: {
    marginTop: spacing.sm,
  },
  content: {
    padding: spacing.lg,
    backgroundColor: '#F0F8FF',
  },
  stepContainer: {
    marginBottom: spacing.lg,
    position: 'relative',
  },
  connectionLine: {
    position: 'absolute',
    left: 24,
    top: -spacing.lg,
    width: 2,
    height: spacing.lg,
    backgroundColor: colors.gray200,
    zIndex: 1,
  },
  completedLine: {
    backgroundColor: colors.primary,
  },
  inProgressLine: {
    backgroundColor: colors.primary,
    opacity: 0.5,
  },
  stepCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: colors.gray900,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  expandedCard: {
    padding: spacing.lg,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.gray200,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  completedIcon: {
    backgroundColor: colors.primary,
  },
  inProgressIcon: {
    backgroundColor: colors.primary + '40',
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.gray400,
  },
  inProgressDot: {
    backgroundColor: colors.primary,
  },
  stepTitleContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  stepTitle: {
    marginBottom: 2,
  },
  stepDescription: {
    color: colors.gray500,
  },
  taskList: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskText: {
    flex: 1,
  },
  completedTaskText: {
    textDecorationLine: 'line-through',
    color: colors.gray400,
  },
  resourcesContainer: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
  },
  resourcesTitle: {
    marginBottom: spacing.sm,
  },
  resourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  resourceText: {
    color: colors.primary,
    marginLeft: spacing.sm,
    textDecorationLine: 'underline',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
    backgroundColor: colors.white,
  },
  navItem: {
    alignItems: 'center',
  },
  navText: {
    fontSize: 12,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  navTextInactive: {
    fontSize: 12,
    color: colors.gray400,
    marginTop: spacing.xs,
  },
}); 
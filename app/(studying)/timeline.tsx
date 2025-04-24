import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Platform, Alert, Linking } from 'react-native';
import Text from '@/components/ui/Text';
import { colors, spacing } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { getUserProfile } from '@/lib/firebase';
import { UserProfile } from '@/types/profile';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TIMELINE_TASKS } from '@/lib/timeline-data';
import { Progress } from '@/components/ui/Progress';

export default function StudyingTimeline() {
  const router = useRouter();
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'Personal' | 'Career'>('Personal');
  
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
            // If there's no user ID in storage, save the current user's ID to AsyncStorage
            if (user?.uid) {
              await AsyncStorage.setItem('currentUserId', user.uid);
              console.log('Saved user ID to AsyncStorage:', user.uid);
            }
          }
        } else {
          // User is authenticated, use their ID and save to AsyncStorage
          setUserId(user.uid);
          await AsyncStorage.setItem('currentUserId', user.uid);
          console.log('Updated user ID in AsyncStorage:', user.uid);
        }
      } catch (error) {
        console.error('Error handling userId from AsyncStorage:', error);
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
    if (userProfile && userProfile.profileCompletion && userProfile.profileCompletion.STUDYING) {
      const newCompletedMap: Record<string, boolean> = {};
      
      // Extract completion status from profileCompletion
      Object.entries(userProfile.profileCompletion.STUDYING).forEach(([taskId, taskData]) => {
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
      
      try {
        console.log('Fetching profile for user ID:', userId);
        
        // Try direct Firestore access since we have the userId
        const profile = await fetchProfileFromFirestore(userId);
        
        if (profile) {
          console.log('Got profile with stage:', profile.stage);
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
          } else if (!profile.profileCompletion.STUDYING) {
            await updateDoc(doc(db, 'users', userId), {
              'profileCompletion.STUDYING': {}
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
            stage: 'STUDYING',
            preferences: {
              degreeType: 'MS' // Default to MS
            }
          });
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
        setIsLoading(false);
      }
    };
    
    if (userId) {
      fetchProfile();
    }
  }, [userId, fetchProfileFromFirestore, retryCount]);

  // Get the studying tasks based on active tab
  const tasks = activeTab === 'Personal' ? TIMELINE_TASKS.STUDYING : TIMELINE_TASKS.STUDYING; // For now, use same tasks for both tabs

  // Calculate progress
  const completedCount = Object.values(completedMap).filter(Boolean).length;
  const progressValue = tasks && tasks.length > 0 ? completedCount / tasks.length : 0;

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
      const taskData = tasks.find(task => task.id === taskId);
      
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
        [`profileCompletion.STUDYING.${taskId}`]: taskUpdate
      });
      
      console.log(`Task ${taskId} completion toggled to ${newCompletedValue}`);
      
      // Check if all tasks are now completed
      const updatedCompletedMap = {
        ...completedMap,
        [taskId]: newCompletedValue
      };
      
      // Check if all tasks are completed
      const allTasksCompleted = tasks.every(task => updatedCompletedMap[task.id] === true);
      
      if (allTasksCompleted) {
        Alert.alert(
          "Congratulations! 🎉",
          "You've completed all your semester preparation tasks!",
          [
            {
              text: "Great!",
              style: "default"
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

  const toggleStep = (stepId: string) => {
    setExpandedStep(expandedStep === stepId ? null : stepId);
  };
  
  const handleLinkPress = (url: string) => {
    Linking.openURL(url).catch(err => {
      console.error('Error opening URL:', err);
      Alert.alert('Error', 'Could not open the link. Please try again later.');
    });
  };

  if (isLoading || !tasks) {
    return (
      <View style={styles.outerContainer}>
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Student Checklist</Text>
            <Text style={styles.headerSubtitle}>Track your semester tasks</Text>
          </View>
          <View style={[styles.content, { justifyContent: 'center', alignItems: 'center' }]}>
            <Text>Loading your checklist...</Text>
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
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.gray900} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Student Checklist</Text>
            <Text style={styles.headerSubtitle}>Track your semester tasks</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'Personal' && styles.activeTab]}
            onPress={() => setActiveTab('Personal')}
          >
            <Text style={[styles.tabText, activeTab === 'Personal' && styles.activeTabText]}>
              Personal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'Career' && styles.activeTab]}
            onPress={() => setActiveTab('Career')}
          >
            <Text style={[styles.tabText, activeTab === 'Career' && styles.activeTabText]}>
              Career
            </Text>
          </TouchableOpacity>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <Progress.Bar 
            progress={progressValue} 
            width={undefined}
            height={8}
            color={colors.primary}
            style={styles.progressBar}
            showPercentage={false}
          />
          <Text style={styles.progressText}>{completedCount} of {tasks.length} tasks completed</Text>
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
                      <Text variant="body2" color="textSecondary">{task.description}</Text>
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
                          variant="body2"
                          color={completedMap[task.id] ? "textSecondary" : "textPrimary"}
                          style={[
                            styles.taskText,
                            completedMap[task.id] && styles.completedTaskText
                          ]}
                        >
                          {`Complete ${task.name}`}
                        </Text>
                      </View>
                      
                      {/* Links Section */}
                      {task.links && task.links.length > 0 && (
                        <View style={styles.linksContainer}>
                          <Text style={styles.linksTitle}>Helpful Resources:</Text>
                          {task.links.map((link, linkIndex) => (
                            <TouchableOpacity 
                              key={linkIndex}
                              style={styles.linkItem}
                              onPress={() => handleLinkPress(link)}
                            >
                              <Ionicons name="link-outline" size={16} color={colors.primary} style={styles.linkIcon} />
                              <Text style={styles.linkText}>
                                {link.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                              </Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  backButton: {
    marginRight: spacing.md,
  },
  headerTextContainer: {
    flex: 1,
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
  },
  progressContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.white,
  },
  progressBar: {
    width: '100%',
    marginBottom: spacing.xs,
  },
  progressText: {
    fontSize: 14,
    color: colors.gray600,
    textAlign: 'right',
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
  },
  linksContainer: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray50,
  },
  linksTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray700,
    marginBottom: spacing.sm,
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  linkIcon: {
    marginRight: spacing.sm,
  },
  linkText: {
    color: colors.primary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
    backgroundColor: colors.white,
  },
  tab: {
    marginRight: spacing.xl,
    paddingVertical: spacing.sm,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    marginBottom: -1,
  },
  tabText: {
    fontSize: 18,
    color: colors.gray500,
    fontWeight: '500',
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: '600',
  }
}); 
 
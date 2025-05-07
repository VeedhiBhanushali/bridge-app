import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Image,
  Dimensions,
  Alert,
  Animated,
  Modal,
  ViewStyle,
  TextStyle,
  ImageStyle,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import * as Progress from 'react-native-progress';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import { getTutorialStatus, setTutorialCompleted, TUTORIAL_KEYS } from '@/lib/tutorial';
import { TIMELINE_TASKS } from '@/lib/timeline-data';
import { getUserProfile, getTrendingPosts, Post } from '@/lib/firebase';
import { UserProfile } from '@/types/profile';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLiveBriSuggestion } from '@/lib/ai/getLiveBriSuggestion';

const TABS = ['Your Path', 'Admitted'] as const;

const YOUR_PATH_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 1,
    title: "Welcome to Bridge! 👋",
    description: "This is your admitted student dashboard where you can track your progress and connect with other admitted students.",
    target: "header",
    position: "top-right",
  },
  {
    id: 2,
    title: "Smart Suggestions",
    description: "Get personalized recommendations from Bri to help you with your transition.",
    target: "briCard",
    position: "bottom-left",
  },
  {
    id: 3,
    title: "Track Your Progress",
    description: "Keep track of important tasks and deadlines for your visa and housing applications.",
    target: "nextStepsCard",
    position: "left",
  },
  {
    id: 4,
    title: "Switch Views",
    description: "Toggle between Your Path and Admitted views to access different features.",
    target: "tabContainer",
    position: "left",
  }
];

const ADMITTED_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 1,
    title: "Join Your Community",
    description: "See what other admitted students are up to and join student organizations.",
    target: "suggestionCard",
    position: "bottom-left",
  },
  {
    id: 2,
    title: "Explore Your New City",
    description: "Watch videos and discover exciting places in San Jose.",
    target: "discoverCard",
    position: "left",
  },
  {
    id: 3,
    title: "Stay Connected",
    description: "See what's trending in your admitted student community.",
    target: "trendingSection",
    position: "left",
  }
];

interface TutorialStep {
  id: number;
  title: string;
  description: string;
  target: 'header' | 'briCard' | 'nextStepsCard' | 'discoverCard' | 'tabContainer' | 'suggestionCard' | 'trendingSection';
  position: 'top-right' | 'bottom-left' | 'left';
}

interface TutorialTooltipProps {
  step: TutorialStep;
  onNext: () => void;
  onFinish: () => void;
  style?: ViewStyle;
}

interface HighlightDimensions {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TutorialOverlayProps {
  highlightedElement: string;
  dimensions: HighlightDimensions | null;
}

const TutorialTooltip: React.FC<TutorialTooltipProps> = ({ step, onNext, onFinish, style }) => {
  const steps = step.target === 'briCard' || step.target === 'nextStepsCard' 
    ? YOUR_PATH_TUTORIAL_STEPS 
    : ADMITTED_TUTORIAL_STEPS;

  return (
    <View style={[styles.tooltip, style]}>
      <Text style={styles.tooltipTitle}>{step.title}</Text>
      <Text style={styles.tooltipDescription}>{step.description}</Text>
      <View style={styles.tooltipActions}>
        <TouchableOpacity 
          style={styles.tooltipButton} 
          onPress={step.id < steps.length ? onNext : onFinish}
        >
          <Text style={styles.tooltipButtonText}>
            {step.id < steps.length ? 'Next' : 'Got it!'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.tooltipCloseButton} 
          onPress={onFinish}
        >
          <Ionicons name="close" size={20} color={colors.white} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ highlightedElement, dimensions }) => {
  if (!dimensions) return null;
  const { x, y, width, height } = dimensions;

  return (
    <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <Mask id="mask" x="0" y="0" height="100%" width="100%">
          <Rect height="100%" width="100%" fill="white" />
          <Rect 
            x={x} 
            y={y} 
            width={width} 
            height={height} 
            rx={16} 
            ry={16} 
            fill="black" 
          />
        </Mask>
      </Defs>
      <Rect
        height="100%"
        width="100%"
        fill="rgba(0, 0, 0, 0.8)"
        mask="url(#mask)"
      />
    </Svg>
  );
};

export default function AdmittedHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Your Path');
  const [yourPathTutorialComplete, setYourPathTutorialComplete] = useState(false);
  const [admittedTutorialComplete, setAdmittedTutorialComplete] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [tooltipAnim] = useState(new Animated.Value(0));
  const [highlightedElement, setHighlightedElement] = useState('');
  const [highlightDimensions, setHighlightDimensions] = useState<HighlightDimensions | null>(null);
  const windowWidth = Dimensions.get('window').width;
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [briSuggestion, setBriSuggestion] = useState<string>('');
  const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  
  // Map to track completed tasks
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({});

  // Load user preferences and activity data
  useEffect(() => {
    const loadPreferences = async () => {
      setIsLoading(true);
      
      try {
        // Get user ID (either from Firebase auth or AsyncStorage)
          const storedUserId = await AsyncStorage.getItem('currentUserId');
        console.log('Using stored user ID from AsyncStorage:', storedUserId || 'null');
        
          if (storedUserId) {
            setUserId(storedUserId);
        } else if (user) {
          setUserId(user.uid);
        }
        
        // Try to load profile from AsyncStorage first
        console.log('Loading preferences from AsyncStorage');

        // Get Firestore profile if possible
        if (userId) {
      try {
        console.log('Fetching profile for user ID:', userId);
            const userRef = doc(db, 'users', userId);
            const userDoc = await getDoc(userRef);
        
        if (userDoc.exists()) {
          const data = userDoc.data() as UserProfile;
          console.log('Profile data from Firestore:', JSON.stringify(data, null, 2));
          setUserProfile(data);
          
              // IMPORTANT: Check if user is actually in the STUDYING or APPLYING stage
              // and redirect them to the correct homepage
              if (data.stage === 'STUDYING' || data.stage === 'CPT') {
                console.log('User is in the STUDYING/CPT stage but viewing ADMITTED homepage');
                // Update AsyncStorage with the correct stage
                await AsyncStorage.setItem('selectedStage', data.stage);
                await AsyncStorage.setItem('studyingTutorialCompleted', 'true');
                await AsyncStorage.setItem('admittedQuizCompleted', 'true');
                await AsyncStorage.setItem('studentInfoCompleted', 'true');
                await AsyncStorage.setItem('onboardingCompleted', 'true');
                
                // Redirect to the studying homepage after a short delay
                setTimeout(() => {
                  console.log('Redirecting to STUDYING homepage');
                  router.replace('/(studying)');
                }, 500);
                return;
              } else if (data.stage === 'APPLYING') {
                console.log('User is in the APPLYING stage but viewing ADMITTED homepage');
                // Update AsyncStorage with the correct stage
                await AsyncStorage.setItem('selectedStage', 'APPLYING');
                await AsyncStorage.setItem('onboardingCompleted', 'true');
                await AsyncStorage.setItem('studentInfoCompleted', 'true');
                
                // Redirect to the applying homepage after a short delay
                setTimeout(() => {
                  console.log('Redirecting to APPLYING homepage');
                  router.replace('/(applying)');
                }, 500);
                return;
              }
              
              // Check if this is first time visiting this page after login/signup
              const hasVisitedAdmittedHome = await AsyncStorage.getItem('visited_admitted_home');
              if (hasVisitedAdmittedHome !== 'true') {
                // First time visit, always show tutorial
                console.log('First time visiting admitted home, showing tutorial');
                setShowTutorial(true);
                await AsyncStorage.setItem('visited_admitted_home', 'true');
              } else {
                // Not first time, check regular tutorial status
                const tutorialCompleted = await getTutorialStatus('ADMITTED');
                setShowTutorial(!tutorialCompleted);
              }
              
              // Build completed map from profile
              if (data.profileCompletion?.ADMITTED) {
                const completedObj = Object.entries(data.profileCompletion.ADMITTED).reduce((acc, [key, item]) => {
                  acc[key] = item.completed;
                  return acc;
                }, {} as Record<string, boolean>);
                console.log('Built completed map:', completedObj);
                setCompletedMap(completedObj);
          }
        }
      } catch (error) {
            console.error('Error fetching user profile from Firestore:', error);
          }
        }
      } catch (error) {
        console.error('Error loading preferences:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadPreferences();
  }, [user, userId]);

  // Get the top two tasks
  const topTasks = useMemo(() => {
    const tasks = userProfile?.preferences?.degreeType === 'UG' 
      ? TIMELINE_TASKS.UG 
      : TIMELINE_TASKS.MS;
    return tasks.slice(0, 3);
  }, [userProfile]);
    
  // Parse the completion data for metrics
  const completedCount = Object.values(completedMap).filter(Boolean).length;
  const totalTasks = Object.keys(completedMap).length || 10; // Fallback to 10 if no tasks
  const percentComplete = Math.round((completedCount / totalTasks) * 100);

  // Generate Bri suggestion if needed
  useEffect(() => {
    if (userProfile) {
      const getSuggestion = async () => {
        const suggestion = await getLiveBriSuggestion(userProfile);
        setBriSuggestion(suggestion);
      };
      getSuggestion();
    }
  }, [userProfile]);

  // Force tutorial to show for testing
  useEffect(() => {
    const checkTutorialStatus = async () => {
      try {
        const tutorialCompleted = await getTutorialStatus('ADMITTED');
        console.log('Admitted tutorial status:', tutorialCompleted);
        
        setShowTutorial(!tutorialCompleted);
        
        if (!tutorialCompleted) {
          setCurrentStep(1);
          // Animate the tooltip in
          Animated.spring(tooltipAnim, {
            toValue: 1,
            useNativeDriver: true,
          }).start();
        }
      } catch (error) {
        console.error('Error checking tutorial status:', error);
      }
    };
    
    checkTutorialStatus();
  }, []);

  useEffect(() => {
    if (showTutorial && currentStep) {
      const steps = activeTab === 'Your Path' ? YOUR_PATH_TUTORIAL_STEPS : ADMITTED_TUTORIAL_STEPS;
      const step = steps.find(s => s.id === currentStep);
      
      if (step) {
        setHighlightedElement(step.target);
        switch (step.target) {
          case 'header':
            setHighlightDimensions({
              x: 0,
              y: 0,
              width: windowWidth,
              height: 250,
            });
            break;
          case 'briCard':
            setHighlightDimensions({
              x: spacing.lg,
              y: 340,
              width: windowWidth - (spacing.lg * 2),
              height: 120,
            });
            break;
          case 'nextStepsCard':
            setHighlightDimensions({
              x: spacing.lg,
              y: 506,
              width: windowWidth - (spacing.lg * 2),
              height: 280,
            });
            break;
          case 'suggestionCard':
            setHighlightDimensions({
              x: spacing.lg,
              y: 340,
              width: windowWidth - (spacing.lg * 2),
              height: 120,
            });
            break;
          case 'discoverCard':
            setHighlightDimensions({
              x: spacing.lg,
              y: 491,
              width: windowWidth - (spacing.lg * 2),
              height: 200,
            });
            break;
          case 'trendingSection':
            setHighlightDimensions({
              x: spacing.lg,
              y: 766,
              width: windowWidth - (spacing.lg * 2),
              height: 80,
            });
            break;
          case 'tabContainer':
            setHighlightDimensions({
              x: 0,
              y: 255,
              width: windowWidth,
              height: 50,
            });
            break;
        }
      }
    } else {
      setHighlightedElement('');
      setHighlightDimensions(null);
    }
  }, [currentStep, showTutorial, windowWidth, activeTab]);

  const handleNextStep = () => {
    const steps = activeTab === 'Your Path' ? YOUR_PATH_TUTORIAL_STEPS : ADMITTED_TUTORIAL_STEPS;
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      handleFinishTutorial();
    }
  };

  const handleFinishTutorial = useCallback(() => {
    setShowTutorial(false);
    setTutorialCompleted('ADMITTED');

    // Reset tutorial state
    setCurrentStep(0);
    tooltipAnim.setValue(0);
  }, [tooltipAnim]);

  const handleTutorialComplete = useCallback(() => {
    setShowTutorial(false);
    setTutorialCompleted('ADMITTED');
  }, []);

  const renderTutorial = () => {
    if (!showTutorial) return null;

    const steps = activeTab === 'Your Path' ? YOUR_PATH_TUTORIAL_STEPS : ADMITTED_TUTORIAL_STEPS;
    const currentTutorialStep = steps.find(step => step.id === currentStep);
    if (!currentTutorialStep) return null;

    return (
      <Modal transparent visible={showTutorial}>
        <View style={styles.tutorialOverlay}>
          <TutorialOverlay
            highlightedElement={highlightedElement}
            dimensions={highlightDimensions}
          />
          
          <TutorialTooltip
            step={currentTutorialStep}
            onNext={handleNextStep}
            onFinish={handleTutorialComplete}
            style={styles[`tooltipPosition${currentTutorialStep.target}`]}
          />
        </View>
      </Modal>
    );
  };

  const handleStudyingPress = () => {
    Alert.alert(
      "Moving to Studying Flow",
      "Are you sure you want to move to the studying student flow?",
      [
        {
          text: "Go Back",
          style: "cancel"
        },
        { 
          text: "Yes, Continue", 
          onPress: () => router.push("/(quiz)/studying-questions")
        }
      ],
      { cancelable: true }
    );
  };

  const renderYourPathTab = () => (
    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Bri's Smart Suggestions */}
        <TouchableOpacity style={styles.briCard} onPress={() => router.push('/(admitted)/bri')}>
          <View style={styles.briHeader}>
            <Image 
              source={require('@/assets/images/bri-avatar.png')}
              style={styles.briAvatar}
            />
            <Text style={styles.briTitle}>Bri's Smart Suggestions</Text>
            <Ionicons name="chevron-forward" size={24} color={colors.gray400} />
          </View>
          <Text style={styles.briMessage}>
            Complete your visa checklist before the deadline
          </Text>
        </TouchableOpacity>

        {/* Next Steps */}
        <TouchableOpacity style={styles.nextStepsCard} onPress={() => router.push('/(admitted)/timeline')}>
          <View style={styles.sectionHeader}>
            <View style={styles.iconContainer}>
              <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Next Steps</Text>
          </View>

          {isLoading ? (
            <View style={styles.taskItem}>
              <Text style={styles.taskTitle}>Loading tasks...</Text>
            </View>
          ) : topTasks.length > 0 ? (
            <>
              {/* First Task */}
              {topTasks[0] && (
                <View style={styles.taskItem}>
                  <View style={styles.taskHeader}>
                    <Text style={styles.taskTitle}>{topTasks[0].name}</Text>
                    <Text style={styles.taskProgress}>
                      {completedMap[topTasks[0].id] ? '100%' : '0%'}
                    </Text>
                  </View>
                  <Text style={styles.taskDue}>Due soon</Text>
                  <Progress.Bar 
                    progress={completedMap[topTasks[0].id] ? 1 : 0}
                    width={null}
                    height={4}
                    color={colors.primary}
                    unfilledColor={colors.gray100}
                    borderWidth={0}
                    borderRadius={2}
                    style={styles.progressBar}
                  />
                </View>
              )}

              {/* Second Task */}
              {topTasks[1] && (
                <View style={styles.taskItem}>
                  <View style={styles.taskHeader}>
                    <Text style={styles.taskTitle}>{topTasks[1].name}</Text>
                    <Text style={styles.taskProgress}>
                      {completedMap[topTasks[1].id] ? '100%' : '0%'}
                    </Text>
                  </View>
                  <Text style={styles.taskDue}>Due soon</Text>
                  <Progress.Bar 
                    progress={completedMap[topTasks[1].id] ? 1 : 0}
                    width={null}
                    height={4}
                    color={colors.primary}
                    unfilledColor={colors.gray100}
                    borderWidth={0}
                    borderRadius={2}
                    style={styles.progressBar}
                  />
                </View>
              )}
            </>
          ) : (
            <View style={styles.taskItem}>
              <Text style={styles.taskTitle}>No tasks available</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderAdmittedTab = () => (
    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Bri's Smart Suggestions */}
        <TouchableOpacity 
          style={styles.suggestionCard} 
          onPress={() => {
            // Navigate to Bri with the suggestion as a parameter
            router.push({
              pathname: '/(admitted)/bri',
              params: { initialMessage: encodeURIComponent(briSuggestion) }
            });
          }}
        >
          <View style={styles.suggestionContent}>
            <Image 
              source={require('@/assets/images/bri-avatar.png')}
              style={styles.briAvatar}
            />
            <Text style={styles.suggestionText}>
              {briSuggestion.includes('\n') ? (
                briSuggestion.split('\n').map((line, idx) => (
                  <Text key={idx} style={idx === 0 ? styles.suggestionText : [styles.suggestionText, { color: colors.primary }]}>{line}{'\n'}</Text>
                ))
              ) : briSuggestion}
            </Text>
          </View>
          <Image 
            source={require('@/assets/images/statue-of-liberty.png')}
            style={styles.libertyImage}
            resizeMode="contain"
          />
        </TouchableOpacity>

        {/* Discover Los Angeles Card */}
        <TouchableOpacity style={styles.discoverCard}>
          <Image 
            source={require('@/assets/images/san-jose.jpg')}
            style={styles.cityImage}
          />
          <View style={styles.discoverContent}>
            <Text style={styles.discoverTitle}>Discover San Jose</Text>
            <TouchableOpacity style={styles.watchButton} onPress={() => router.push('/discover')}>
              <Text style={styles.watchButtonText}>Watch Video</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* Trending Posts */}
        <View style={styles.trendingSection}>
          <Text style={styles.sectionTitle}>Trending in Your Community</Text>
          {trendingLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : trendingPosts.length > 0 ? (
            <TouchableOpacity 
              style={styles.trendingCard}
              onPress={() => router.push('/feed')}
            >
            <View style={styles.trendingHeader}>
                <Text style={styles.trendingUser}>{trendingPosts[0].authorName}</Text>
            </View>
            <View style={styles.trendingContent}>
              <View style={styles.trendingTextContainer}>
                  <Text style={styles.trendingText}>{trendingPosts[0].title}</Text>
                  <Text style={styles.trendingTime}>{formatTimestamp(trendingPosts[0].timestamp)}</Text>
              </View>
              <Image 
                  source={{ uri: trendingPosts[0].imageUrl }}
                style={styles.trendingImage}
              />
            </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.trendingCard}
              onPress={() => router.push('/feed')}
            >
              <View style={styles.trendingHeader}>
                <Text style={styles.trendingUser}>Community Posts</Text>
          </View>
              <View style={styles.trendingContent}>
                <View style={styles.trendingTextContainer}>
                  <Text style={styles.trendingText}>Check out conversations in your community</Text>
                  <Text style={styles.trendingTime}>Join the discussion</Text>
                </View>
                <Image 
                  source={require('@/assets/images/beach-view.jpg')}
                  style={styles.trendingImage}
                />
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </ScrollView>
  );

  const loadTrendingPosts = async () => {
    try {
      setTrendingLoading(true);
      const posts = await getTrendingPosts({
        limit: 3,
        prioritizeImages: true,
        timeWindow: 'week'
      });
      setTrendingPosts(posts.filter(post => post.imageUrl)); // Only keep posts with images
    } catch (error) {
      console.error('Error loading trending posts:', error);
    } finally {
      setTrendingLoading(false);
    }
  };

  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const date = timestamp.toDate();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  // Add useEffect hook to load trending posts
  useEffect(() => {
    loadTrendingPosts();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.titleContainer}>
        <Text style={styles.screenTitle}>Home</Text>
        <TouchableOpacity 
          onPress={handleStudyingPress}
          style={styles.studyingLink}
        >
          <Text style={styles.studyingText}>Studying?</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Hey {user?.displayName?.split(' ')[0] || 'there'} 👋
        </Text>
        <Text style={styles.welcomeText}>
          Welcome to the U.S.! We're excited to help you get started.
        </Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'Your Path' ? renderYourPathTab() : renderAdmittedTab()}
      {renderTutorial()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    backgroundColor: colors.white,
  },
  screenTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
  },
  studyingLink: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
  },
  studyingText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  header: {
    padding: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.lg : spacing.xl,
    paddingBottom: spacing.md,
  },
  greeting: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: spacing.xs,
    includeFontPadding: false,
    lineHeight: 41,
  },
  welcomeText: {
    fontSize: 17,
    color: colors.gray500,
    lineHeight: 24,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
    backgroundColor: colors.white,
    position: 'relative',
    zIndex: 0,
  },
  tab: {
    marginRight: spacing.xl,
    paddingVertical: spacing.sm,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    marginBottom: -1, // To overlap the tabContainer border
  },
  tabText: {
    fontSize: 18,
    color: colors.gray500,
    fontWeight: '500',
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    overflow: 'visible',
  },
  content: {
    padding: spacing.lg,
    overflow: 'visible',
    position: 'relative',
  },
  // Your Path tab styles
  briCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  briHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  briAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: spacing.md,
  },
  briTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
  },
  briMessage: {
    fontSize: 17,
    color: colors.gray600,
    lineHeight: 24,
  },
  nextStepsCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  iconContainer: {
    marginRight: spacing.sm,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
  },
  taskItem: {
    marginBottom: spacing.lg,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  taskTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
  },
  taskProgress: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.primary,
  },
  taskDue: {
    fontSize: 15,
    color: colors.gray400,
    marginBottom: spacing.sm,
  },
  progressBar: {
    marginTop: spacing.xs,
  },
  // Admitted tab styles
  suggestionCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    overflow: 'visible',
    position: 'relative',
    height: 120,
    zIndex: 1,
  },
  suggestionContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    zIndex: 3,
    flex: 1,
    maxWidth: '70%',
    position: 'relative',
  },
  suggestionText: {
    flex: 1,
    fontSize: 16,
    color: colors.gray900,
    lineHeight: 22,
    zIndex: 3,
  },
  libertyImage: {
    position: 'absolute',
    right: -4,
    top: -60,
    width: 180,
    height: 180,
    zIndex: 1,
  },
  discoverCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  cityImage: {
    width: '100%',
    height: 200,
  },
  discoverContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
  },
  discoverTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
    marginBottom: spacing.md,
  },
  watchButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: 100,
    alignSelf: 'flex-start',
  },
  watchButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  trendingSection: {
    marginTop: 10,
  },
  trendingCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginTop: spacing.xs,
  },
  trendingHeader: {
    marginBottom: 4,
  },
  trendingContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  trendingTextContainer: {
    flex: 1,
  },
  trendingUser: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.gray900,
  },
  trendingTime: {
    fontSize: 14,
    color: colors.gray400,
    marginTop: 2,
  },
  trendingText: {
    fontSize: 15,
    color: colors.gray900,
  },
  trendingImage: {
    width: 90,
    height: 60,
    borderRadius: 6,
  },
  tutorialOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    zIndex: 999,
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: colors.primary,
    padding: spacing.lg,
    borderRadius: 16,
    maxWidth: 300,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tooltipTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.white,
    marginBottom: spacing.sm,
  },
  tooltipDescription: {
    fontSize: 16,
    color: colors.white,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  tooltipActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tooltipButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: 20,
  },
  tooltipButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  tooltipCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tooltipPositionheader: {
    top: 270,
    left: spacing.lg,
  },
  tooltipPositionbriCard: {
    top: 480,
    left: spacing.lg,
  },
  tooltipPositionnextStepsCard: {
    top: 280,
    left: spacing.lg,
  },
  tooltipPositionsuggestionCard: {
    top: 480,
    left: spacing.lg,
  },
  tooltipPositiondiscoverCard: {
    top: 720,
    left: spacing.lg,
  },
  tooltipPositiontrendingSection: {
    top: 547,
    left: spacing.lg,
  },
  tooltipPositiontabContainer: {
    top: 330,
    left: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
}); 
 
 
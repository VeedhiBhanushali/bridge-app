import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  UIManager,
  Text as RNText,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import { getTutorialStatus, setTutorialCompleted } from '@/lib/tutorial';
import { ProgressBarProps } from '../../types';
import { Progress } from '../../components/ui/Progress';
import { useTimeline } from '@/lib/hooks/useTimeline';
import { getUserProfile } from '@/lib/firebase';
import { UserProfile } from '@/types/profile';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TIMELINE_TASKS } from '@/lib/timeline-data';

// We'll replace this with dynamic tasks from the timeline
const FALLBACK_TASKS = [
  { id: 1, title: 'Write Statement of Purpose', completed: false },
  { id: 2, title: 'Request Letters of Recommendation', completed: false },
  { id: 3, title: 'Gather Financial Documents', completed: false },
];

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 1,
    title: "Welcome to Bridge! 👋",
    description: "We'll help you navigate your application journey with a clear, stress-free plan.",
    target: "greetingContainer",
    position: "top-right",
  },
  {
    id: 2,
    title: "Track Your Progress",
    description: "Follow your application path and complete tasks step by step.",
    target: "pathContainer",
    position: "bottom-left",
  },
  {
    id: 3,
    title: "Get Smart Tips",
    description: "Bri will guide you with personalized suggestions and templates.",
    target: "tipCard",
    position: "left",
  },
  {
    id: 4,
    title: "Stay on Schedule",
    description: "Keep track of your daily tasks and important application deadlines.",
    target: "focusSection",
    position: "left",
  }
];

interface TutorialStep {
  id: number;
  title: string;
  description: string;
  target: 'greetingContainer' | 'pathContainer' | 'tipCard' | 'focusSection';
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
  onFinish: () => void;
}

const TutorialTooltip: React.FC<TutorialTooltipProps> = ({ step, onNext, onFinish, style }) => (
  <View style={[styles.tooltip, style]}>
    <Text style={styles.tooltipTitle}>{step.title}</Text>
    <Text style={styles.tooltipDescription}>{step.description}</Text>
    <View style={styles.tooltipActions}>
      <TouchableOpacity 
        style={styles.tooltipButton} 
        onPress={step.id < TUTORIAL_STEPS.length ? onNext : onFinish}
      >
        <Text style={styles.tooltipButtonText}>
          {step.id < TUTORIAL_STEPS.length ? 'Next' : 'Got it!'}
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

const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ highlightedElement, dimensions, onFinish }) => {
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

const ProgressBar: React.FC<ProgressBarProps> = ({ progress, color, style, unfilledColor, borderColor, width, height }) => (
  <Progress.Bar
    progress={progress}
    color={color}
    style={style}
    unfilledColor={unfilledColor}
    borderColor={borderColor}
    width={width}
    height={height}
  />
);

export default function ApplyingHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [tooltipAnim] = useState(new Animated.Value(0));
  const [highlightedElement, setHighlightedElement] = useState('');
  const [highlightDimensions, setHighlightDimensions] = useState<HighlightDimensions | null>(null);
  const windowWidth = Dimensions.get('window').width;
  
  // State for timeline tasks
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [timelineTasks, setTimelineTasks] = useState<{ id: string; title: string; completed: boolean; }[]>(FALLBACK_TASKS.map(task => ({
    id: String(task.id),  // Convert number to string
    title: task.title,
    completed: task.completed
  })));
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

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
          }
        } else {
          // User is authenticated, use their ID
          setUserId(user.uid);
        }
      } catch (error) {
        console.error('Error getting userId from AsyncStorage:', error);
      }
    };
    
    getUserIdFromStorage();
  }, [user]);

  // Fetch user profile from Firestore
  const fetchProfileFromFirestore = async (id: string) => {
    try {
      console.log('Fetching profile from Firestore for user:', id);
      const userDoc = await getDoc(doc(db, 'users', id));
      
      if (userDoc.exists()) {
        const data = userDoc.data() as UserProfile;
        return data;
      }
      
      console.log('No document found in Firestore');
      return null;
    } catch (error) {
      console.error('Error fetching from Firestore:', error);
      return null;
    }
  };

  // Fetch user profile and timeline tasks
  useEffect(() => {
    const fetchProfile = async () => {
      if (!userId) {
        console.log('No user ID available yet');
        return;
      }
      
      setIsLoading(true);
      
      try {
        // Try direct Firestore access since we have the userId
        const profile = await fetchProfileFromFirestore(userId);
        
        if (profile) {
          setUserProfile(profile);
          
          // IMPORTANT: Check if user is actually in the ADMITTED or STUDYING stage
          // and redirect them to the correct homepage
          if (profile.stage === 'ADMITTED') {
            console.log('User is in the ADMITTED stage but viewing APPLYING homepage');
            // Update AsyncStorage with the correct stage
            await AsyncStorage.setItem('selectedStage', 'ADMITTED');
            await AsyncStorage.setItem('admittedQuizCompleted', 'true');
            await AsyncStorage.setItem('studentInfoCompleted', 'true');
            await AsyncStorage.setItem('onboardingCompleted', 'true');
            
            // Redirect to the admitted homepage after a short delay
            setTimeout(() => {
              console.log('Redirecting to ADMITTED homepage');
              router.replace('/(admitted)');
            }, 500);
            return;
          } else if (profile.stage === 'STUDYING' || profile.stage === 'CPT') {
            console.log('User is in the STUDYING/CPT stage but viewing APPLYING homepage');
            // Update AsyncStorage with the correct stage
            await AsyncStorage.setItem('selectedStage', profile.stage);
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
          }
          
          // Get the top 3 tasks based on degree type
          const tasks = profile.preferences?.degreeType === 'UG' 
            ? TIMELINE_TASKS.UG 
            : TIMELINE_TASKS.MS;
          
          // Get top 3 tasks
          const topThreeTasks = tasks.slice(0, 3).map(task => ({
            id: task.id,
            title: task.name,
            completed: task.completed
          }));
          
          setTimelineTasks(topThreeTasks);
        }
      } catch (error) {
        console.error('Error fetching user profile:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchProfile();
  }, [userId]);

  const completedTasks = timelineTasks.filter(task => task.completed).length;

  useEffect(() => {
    const checkTutorialStatus = async () => {
      const tutorialCompleted = await getTutorialStatus('APPLYING');
      setShowTutorial(!tutorialCompleted);
    };
    
    checkTutorialStatus();
  }, []);

  useEffect(() => {
    if (showTutorial && currentStep) {
      const step = TUTORIAL_STEPS.find(s => s.id === currentStep);
      if (step) {
        setHighlightedElement(step.target);
        switch (step.target) {
          case 'greetingContainer':
            setHighlightDimensions({
              x: 0,
              y: 0,
              width: windowWidth,
              height: 200,
            });
            break;
          case 'pathContainer':
            setHighlightDimensions({
              x: spacing.xl,
              y: 286,
              width: windowWidth - (spacing.xl * 2),
              height: 310,
            });
            break;
          case 'tipCard':
            setHighlightDimensions({
              x: spacing.xl,
              y: 627,
              width: windowWidth - (spacing.xl * 2),
              height: 145,
            });
            break;
          case 'focusSection':
            setHighlightDimensions({
              x: 0,
              y: 770,
              width: windowWidth - (0 * 2),
              height: 120,
            });
            break;
        }
      }
    } else {
      setHighlightedElement('');
      setHighlightDimensions(null);
    }
  }, [currentStep, showTutorial, windowWidth]);

  const handleNextStep = () => {
    if (currentStep < TUTORIAL_STEPS.length) {
      setCurrentStep(currentStep + 1);
    } else {
      handleTutorialComplete();
    }
  };

  const handleTutorialComplete = useCallback(() => {
    setShowTutorial(false);
    setTutorialCompleted('APPLYING');
    
    // Reset tutorial state
    setCurrentStep(0);
    tooltipAnim.setValue(0);
  }, [tooltipAnim]);

  const renderTutorial = () => {
    if (!showTutorial) return null;

    const currentTutorialStep = TUTORIAL_STEPS.find(step => step.id === currentStep);
    if (!currentTutorialStep) return null;

    return (
      <Modal transparent visible={showTutorial}>
        <View style={styles.tutorialOverlay}>
          <TutorialOverlay
            highlightedElement={highlightedElement}
            dimensions={highlightDimensions}
            onFinish={handleTutorialComplete}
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

  const handleAdmittedPress = () => {
    Alert.alert(
      "Moving to Admitted Flow",
      "Are you sure you want to move to the admitted student flow?",
      [
        {
          text: "Go Back",
          style: "cancel"
        },
        { 
          text: "Yes, Continue", 
          onPress: () => router.push("/onboarding")
        }
      ],
      { cancelable: true }
    );
  };

  const handleTaskPress = () => {
    router.push("/(applying)/timeline");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.titleContainer}>
        <Text style={styles.screenTitle}>Home</Text>
        <TouchableOpacity 
          onPress={handleAdmittedPress}
          style={styles.admittedLink}
        >
          <Text style={styles.admittedText}>Admitted?</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>
              Hey {user?.displayName?.split(' ')[0] || 'there'} 👋
            </Text>
            <Text style={styles.subtitle}>
              We've built a clear plan to help you apply stress-free.
            </Text>
          </View>

          {/* Application Path Section */}
          <TouchableOpacity style={styles.pathContainer} onPress={handleTaskPress}>
            <View style={styles.imageContainer}>
              <Image 
                source={require('@/assets/images/student-character.png')}
                style={styles.characterImage}
                resizeMode="cover"
              />
            </View>
            <View style={styles.pathContent}>
              <View style={styles.pathHeader}>
                <Text style={styles.pathTitle}>Your Application Path</Text>
                <Text style={styles.pathProgress}>{completedTasks} of {timelineTasks.length} tasks complete</Text>
              </View>
              
              <View style={styles.tasksContainer}>
                {timelineTasks.map((task) => (
                  <View key={task.id} style={styles.taskCard}>
                    <View style={[styles.checkCircle, task.completed && styles.checkCircleCompleted]}>
                      {task.completed ? (
                        <Ionicons name="checkmark" size={12} color="#fff" />
                      ) : null}
                    </View>
                    <Text style={[styles.taskText, task.completed && styles.taskTextCompleted]}>
                      {task.title}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </TouchableOpacity>

          {/* Bri's Tip */}
          <View style={styles.tipCard}>
            <View style={styles.tipHeader}>
              <Image 
                source={require('@/assets/images/bri-avatar.png')}
                style={styles.briAvatar}
              />
              <Text style={styles.tipText}>
                Tip: Most students start by writing a resume – want Bri to show a template?
              </Text>
            </View>
            <View style={styles.tipButtons}>
              <TouchableOpacity 
                style={styles.showMeButton}
                onPress={() => router.push('/bri')}
              >
                <Text style={styles.showMeButtonText}>Show Me</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.askButton}>
                <Text style={styles.askButtonText}>Ask Something Else</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Today's Focus */}
          <View style={styles.section}>
            <Text style={styles.pathTitle}>Today's Focus</Text>
            <TouchableOpacity 
              style={styles.focusCard}
              onPress={() => router.push("/(applying)/timeline")}
            >
              <Ionicons name="arrow-up-outline" size={24} color={colors.primary} />
              <View style={styles.focusContent}>
                <Text style={styles.focusTitle}>
                  {timelineTasks[0]?.title || "Check your timeline"}
                </Text>
                <Text style={styles.focusSubtitle}>View Timeline</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Important Dates */}
          <View style={styles.section}>
            <Text style={styles.pathTitle}>Important Dates</Text>
            <TouchableOpacity style={styles.dateCard}>
              <Ionicons name="calendar-outline" size={24} color={colors.primary} />
              <Text style={styles.dateText}>SJSU MS CS - Jan 10, 2025</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Ionicons name="home" size={24} color={colors.primary} />
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => router.push('/(applying)/timeline')}
        >
          <Ionicons name="time-outline" size={24} color={colors.gray400} />
          <Text style={styles.navTextInactive}>Timeline</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => router.push('/(applying)/bri')}
        >
          <Ionicons name="chatbubble-outline" size={24} color={colors.gray400} />
          <Text style={styles.navTextInactive}>Bri</Text>
        </TouchableOpacity>
      </View>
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
  admittedLink: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
  },
  admittedText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
  },
  greetingContainer: {
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: spacing.sm,
    includeFontPadding: false,
    lineHeight: 41,
  },
  subtitle: {
    fontSize: 17,
    color: colors.gray500,
    lineHeight: 24,
  },
  pathContainer: {
    width: '100%',
    aspectRatio: 1.1,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.primaryLight,
  },
  imageContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 24,
    overflow: 'hidden',
  },
  characterImage: {
    width: '120%',
    height: '100%',
    position: 'absolute',
    right: '-20%',
  },
  pathContent: {
    padding: spacing.lg,
    paddingLeft: spacing.xl,
    gap: spacing.sm,
    zIndex: 1,
    width: '75%',
  },
  pathHeader: {
    alignItems: 'flex-start',
  },
  pathTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    includeFontPadding: false,
    lineHeight: 24,
  },
  pathProgress: {
    fontSize: 15,
    color: colors.gray600,
    marginTop: spacing.xs,
  },
  tasksContainer: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  checkCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.primary,
    marginRight: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleCompleted: {
    backgroundColor: colors.primary,
  },
  taskText: {
    fontSize: 15,
    color: colors.gray900,
    lineHeight: 20,
    fontWeight: '500',
  },
  taskTextCompleted: {
    color: colors.gray900,
  },
  tipCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.md,
    marginTop: spacing.xl,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  briAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  tipText: {
    flex: 1,
    fontSize: 15,
    color: colors.gray900,
    lineHeight: 20,
  },
  tipButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  showMeButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showMeButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  askButton: {
    backgroundColor: colors.white,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  askButtonText: {
    color: colors.gray900,
    fontSize: 15,
    fontWeight: '400',
  },
  section: {
    marginTop: spacing.xl,
  },
  focusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  focusContent: {
    flex: 1,
  },
  focusTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.xs,
    lineHeight: 22,
  },
  focusSubtitle: {
    fontSize: 15,
    color: colors.gray500,
    lineHeight: 20,
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  dateText: {
    fontSize: 17,
    color: colors.gray900,
    lineHeight: 22,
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
  tooltipPositiongreetingContainer: {
    top: 220,
    left: spacing.lg,
  },
  tooltipPositionpathContainer: {
    top: 640,
    left: spacing.lg,
  },
  tooltipPositiontipCard: {
    top: 400,
    left: spacing.lg,
  },
  tooltipPositionfocusSection: {
    top: 580,
    left: spacing.lg,
  },
}); 
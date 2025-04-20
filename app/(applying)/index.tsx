import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import { getTutorialStatus, setTutorialCompleted } from '@/lib/tutorial';

const tasks = [
  { id: 1, title: 'Write Statement of Purpose', completed: true },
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

export default function ApplyingHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [tooltipAnim] = useState(new Animated.Value(0));
  const [highlightedElement, setHighlightedElement] = useState('');
  const [highlightDimensions, setHighlightDimensions] = useState<HighlightDimensions | null>(null);
  const windowWidth = Dimensions.get('window').width;
  const completedTasks = tasks.filter(task => task.completed).length;

  // Force tutorial to show for testing
  useEffect(() => {
    // For testing purposes, force the tutorial to show
    setShowTutorial(true);
    setCurrentStep(1);
    
    // Animate the tooltip in
    Animated.spring(tooltipAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
    
    // Comment out the actual tutorial check for now
    /*
    const checkTutorialStatus = async () => {
      try {
        const isCompleted = await getTutorialStatus('APPLYING');
        console.log('Applying tutorial status:', isCompleted);
        if (!isCompleted) {
          setShowTutorial(true);
          setCurrentStep(1);
          // Animate the tooltip in
          Animated.spring(tooltipAnim, {
            toValue: 1,
            useNativeDriver: true,
          }).start();
        }
      } catch (error) {
        console.error('Error checking tutorial status:', error);
        // Default to showing tutorial if there's an error
        setShowTutorial(true);
        setCurrentStep(1);
      }
    };
    checkTutorialStatus();
    */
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
      handleFinishTutorial();
    }
  };

  const handleFinishTutorial = async () => {
    try {
      await setTutorialCompleted('APPLYING');
      setShowTutorial(false);
      setCurrentStep(1);
    } catch (error) {
      console.error('Error finishing tutorial:', error);
    }
  };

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
          />
          
          <TutorialTooltip
            step={currentTutorialStep}
            onNext={handleNextStep}
            onFinish={handleFinishTutorial}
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
          <View style={styles.pathContainer}>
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
                <Text style={styles.pathProgress}>{completedTasks} of {tasks.length} tasks complete</Text>
              </View>
              
              <View style={styles.tasksContainer}>
                {tasks.map((task) => (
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
          </View>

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
            <TouchableOpacity style={styles.focusCard}>
              <Ionicons name="arrow-up-outline" size={24} color={colors.primary} />
              <View style={styles.focusContent}>
                <Text style={styles.focusTitle}>Upload a sample SOP</Text>
                <Text style={styles.focusSubtitle}>Upload File</Text>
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
          onPress={() => router.push('/timeline')}
        >
          <Ionicons name="time-outline" size={24} color={colors.gray400} />
          <Text style={styles.navTextInactive}>Timeline</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem} 
          onPress={() => router.push('/bri')}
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
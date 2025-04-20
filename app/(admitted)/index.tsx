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
import * as Progress from 'react-native-progress';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import { getTutorialStatus, setTutorialCompleted } from '@/lib/tutorial';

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
        const yourPathCompleted = await getTutorialStatus('ADMITTED_YOUR_PATH');
        const admittedCompleted = await getTutorialStatus('ADMITTED');
        console.log('Admitted tutorial status:', { yourPathCompleted, admittedCompleted });
        
        setYourPathTutorialComplete(yourPathCompleted);
        setAdmittedTutorialComplete(admittedCompleted);
        
        const shouldShowTutorial = activeTab === 'Your Path' ? !yourPathCompleted : !admittedCompleted;
        setShowTutorial(shouldShowTutorial);
        
        if (shouldShowTutorial) {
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
    */
  }, [activeTab]);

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
              y: 494,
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

  const handleFinishTutorial = async () => {
    try {
      const tutorialType = activeTab === 'Your Path' ? 'ADMITTED_YOUR_PATH' : 'ADMITTED';
      await setTutorialCompleted(tutorialType);
      setShowTutorial(false);
      setCurrentStep(1);
    } catch (error) {
      console.error('Error finishing tutorial:', error);
    }
  };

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
            onFinish={handleFinishTutorial}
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
        <View style={styles.nextStepsCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.iconContainer}>
              <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Next Steps</Text>
          </View>

          {/* I-20 Form Task */}
          <View style={styles.taskItem}>
            <View style={styles.taskHeader}>
              <Text style={styles.taskTitle}>Complete I-20 Form</Text>
              <Text style={styles.taskProgress}>60%</Text>
            </View>
            <Text style={styles.taskDue}>Due in 5 days</Text>
            <Progress.Bar 
              progress={0.6}
              width={null}
              height={4}
              color={colors.primary}
              unfilledColor={colors.gray100}
              borderWidth={0}
              borderRadius={2}
              style={styles.progressBar}
            />
          </View>

          {/* Housing Application Task */}
          <View style={styles.taskItem}>
            <View style={styles.taskHeader}>
              <Text style={styles.taskTitle}>Housing Application</Text>
              <Text style={styles.taskProgress}>30%</Text>
            </View>
            <Text style={styles.taskDue}>Due in 2 weeks</Text>
            <Progress.Bar 
              progress={0.3}
              width={null}
              height={4}
              color={colors.primary}
              unfilledColor={colors.gray100}
              borderWidth={0}
              borderRadius={2}
              style={styles.progressBar}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderAdmittedTab = () => (
    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Bri's Smart Suggestions */}
        <View style={styles.suggestionCard}>
          <View style={styles.suggestionContent}>
            <Image 
              source={require('@/assets/images/bri-avatar.png')}
              style={styles.briAvatar}
            />
            <Text style={styles.suggestionText}>
              4 other CS students from India joined IEEE — want to join?
            </Text>
          </View>
          <Image 
            source={require('@/assets/images/statue-of-liberty.png')}
            style={styles.libertyImage}
            resizeMode="contain"
          />
        </View>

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

        {/* Trending Section */}
        <View style={styles.trendingSection}>
          <Text style={styles.sectionTitle}>Trending in Your Community</Text>
          <View style={styles.trendingCard}>
            <View style={styles.trendingHeader}>
              <Text style={styles.trendingUser}>Ali from Mech</Text>
            </View>
            <View style={styles.trendingContent}>
              <View style={styles.trendingTextContainer}>
                <Text style={styles.trendingText}>Beautiful view! 😍</Text>
                <Text style={styles.trendingTime}>2 hours ago</Text>
              </View>
              <Image 
                source={require('@/assets/images/beach-view.jpg')}
                style={styles.trendingImage}
              />
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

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
}); 
 
 
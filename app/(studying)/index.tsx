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
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import * as Progress from 'react-native-progress';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Rect, Mask } from 'react-native-svg';
import { getTutorialStatus, setTutorialCompleted } from '@/lib/tutorial';

const TABS = ['Personal', 'Career'] as const;

interface TutorialStep {
  id: number;
  title: string;
  description: string;
  target: 'header' | 'progressCard' | 'discoverCard' | 'quickActionsBox' | 'tabContainer' | 'bottomTabs';
  position: 'top-right' | 'bottom-left' | 'left';
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 1,
    title: "Welcome to Bridge! 👋",
    description: "This is your personal dashboard where you can track your progress and stay updated.",
    target: "header",
    position: "top-right",
  },
  {
    id: 2,
    title: "Track Your Progress",
    description: "See how you're doing in both personal and career goals.",
    target: "progressCard",
    position: "bottom-left",
  },
  {
    id: 3,
    title: "Discover San Jose",
    description: "Explore your new city and find exciting places to visit.",
    target: "discoverCard",
    position: "left",
  },
  {
    id: 4,
    title: "Upcoming Events",
    description: "Stay updated with the latest events and opportunities.",
    target: "quickActionsBox",
    position: "left",
  },
  {
    id: 5,
    title: "Switch Views",
    description: "Toggle between Personal and Career views to access different features like Timeline, Events, Jobs, and Mentors from here.",
    target: "tabContainer",
    position: "left",
  },
  {
    id: 6,
    title: "Quick Navigation",
    description: "Access key features like Feed, Bri and your Profile here.",
    target: "bottomTabs",
    position: "bottom-left",
  }
];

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

interface StyleProps {
  container: ViewStyle;
  header: ViewStyle;
  greeting: TextStyle;
  name: TextStyle;
  scrollView: ViewStyle;
  content: ViewStyle;
  card: ViewStyle;
  cardContainer: ViewStyle;
  progressCard: ViewStyle;
  progressItem: ViewStyle;
  progressLabel: TextStyle;
  progressBar: ViewStyle;
  progressDate: TextStyle;
  discoverCard: ViewStyle;
  cityImage: ImageStyle;
  discoverContent: ViewStyle;
  discoverTitle: TextStyle;
  quickActionsBox: ViewStyle;
  quickActionsGrid: ViewStyle;
  quickActionImage: ImageStyle;
  quickActionLabel: TextStyle;
  roommateCard: ViewStyle;
  roommateImage: ImageStyle;
  roommateDarkOverlay: ViewStyle;
  roommateLabel: TextStyle;
  dotsContainer: ViewStyle;
  dot: ViewStyle;
  dotActive: ViewStyle;
  messageCard: ViewStyle;
  messageHeader: ViewStyle;
  briAvatar: ImageStyle;
  messageText: TextStyle;
  trendingSection: ViewStyle;
  sectionTitle: TextStyle;
  trendingCard: ViewStyle;
  trendingContent: ViewStyle;
  trendingImage: ImageStyle;
  trendingTextContainer: ViewStyle;
  trendingTitle: TextStyle;
  trendingTime: TextStyle;
  resourcesCard: ViewStyle;
  resourcesHeader: ViewStyle;
  resourceIcon: ImageStyle;
  resourcesTitle: TextStyle;
  resourcesGrid: ViewStyle;
  resourceItem: ViewStyle;
  resourceIconBox: ViewStyle;
  resourceItemLabel: TextStyle;
  section: ViewStyle;
  eventsCard: ViewStyle;
  eventItem: ViewStyle;
  eventItemWithBorder: ViewStyle;
  eventIcon: ImageStyle;
  eventDetails: ViewStyle;
  eventTitle: TextStyle;
  eventTime: TextStyle;
  postCard: ViewStyle;
  postHeader: ViewStyle;
  postAvatar: ImageStyle;
  postHeaderText: ViewStyle;
  postAuthor: TextStyle;
  postTitle: TextStyle;
  postPreview: TextStyle;
  postActions: ViewStyle;
  postAction: ViewStyle;
  postActionText: TextStyle;
  commentButton: ViewStyle;
  commentButtonText: TextStyle;
  logoContainer: ViewStyle;
  logo: ImageStyle;
  tabContainer: ViewStyle;
  tab: ViewStyle;
  activeTab: ViewStyle;
  tabText: TextStyle;
  activeTabText: TextStyle;
  tutorialOverlay: ViewStyle;
  darkOverlay: ViewStyle;
  headerHighlight: ViewStyle;
  progressCardHighlight: ViewStyle;
  discoverCardHighlight: ViewStyle;
  quickActionsBoxHighlight: ViewStyle;
  tabContainerHighlight: ViewStyle;
  bottomTabsHighlight: ViewStyle;
  tooltip: ViewStyle;
  tooltipTitle: TextStyle;
  tooltipDescription: TextStyle;
  tooltipButton: ViewStyle;
  tooltipButtonText: TextStyle;
  tooltipPositionheader: ViewStyle;
  tooltipPositionprogressCard: ViewStyle;
  tooltipPositiondiscoverCard: ViewStyle;
  tooltipPositionquickActionsBox: ViewStyle;
  tooltipPositiontabContainer: ViewStyle;
  tooltipPositionbottomTabs: ViewStyle;
  tutorialContent: ViewStyle;
  tooltipGradient: ViewStyle;
  tooltipHeader: TextStyle;
  tooltipStep: TextStyle;
  tooltipNavigation: ViewStyle;
  tooltipNavigationText: TextStyle;
  tooltipNavigationButton: ViewStyle;
  tooltipNavigationButtonText: TextStyle;
  tooltipNavigationDots: ViewStyle;
  tooltipNavigationDot: ViewStyle;
  tooltipNavigationDotActive: ViewStyle;
  highlightedElement: ViewStyle;
  tooltipActions: ViewStyle;
  tooltipCloseButton: ViewStyle;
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

export default function StudyingHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Personal');
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [tooltipAnim] = useState(new Animated.Value(0));
  const [highlightedElement, setHighlightedElement] = useState('');
  const [highlightDimensions, setHighlightDimensions] = useState<HighlightDimensions | null>(null);
  const windowWidth = Dimensions.get('window').width;

  // Force tutorial to show for testing
  useFocusEffect(
    React.useCallback(() => {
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
          const isCompleted = await getTutorialStatus('STUDYING');
          console.log('Tutorial completed status:', isCompleted);
          setShowTutorial(!isCompleted);
          if (!isCompleted) {
            setCurrentStep(1);
          }
        } catch (error) {
          console.error('Error checking tutorial status:', error);
        }
      };
      
      checkTutorialStatus();
      */
    }, [])
  );

  useEffect(() => {
    if (showTutorial && currentStep) {
      const step = TUTORIAL_STEPS.find(s => s.id === currentStep);
      if (step) {
        setHighlightedElement(step.target);
        // Set dimensions based on the target
        switch (step.target) {
          case 'progressCard':
            setHighlightDimensions({
              x: spacing.lg,
              y: 280,
              width: windowWidth - (spacing.lg * 2),
              height: 120,
            });
            break;
          case 'header':
            setHighlightDimensions({
              x: 0,
              y: 0,
              width: windowWidth,
              height: 230,
            });
            break;
          case 'discoverCard':
            setHighlightDimensions({
              x: spacing.lg,
              y: 444,
              width: ((windowWidth - (spacing.md * 3)) * 0.56),
              height: 120,
            });
            break;
          case 'quickActionsBox':
            setHighlightDimensions({
              x: windowWidth * 0.6,
              y: 444,
              width: (windowWidth - (spacing.lg * 3)) * 0.4,
              height: 140,
            });
            break;
          case 'tabContainer':
            setHighlightDimensions({
              x: 0,
              y: 185,
              width: windowWidth,
              height: 50,
            });
            break;
          case 'bottomTabs':
            setHighlightDimensions({
              x: 0,
              y: windowWidth * 2,
              width: windowWidth,
              height: 80,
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
      await setTutorialCompleted('STUDYING');
      setShowTutorial(false);
      setCurrentStep(1);
    } catch (error) {
      console.error('Error finishing tutorial:', error);
    }
  };

  const renderPersonalTab = () => (
    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Progress Card */}
        <View style={[styles.card, styles.progressCard]}>
          <View style={styles.progressItem}>
            <Text style={styles.progressLabel}>Personal</Text>
            <Progress.Bar 
              progress={0.8}
              width={null}
              height={8}
              color={colors.primary}
              unfilledColor={colors.gray100}
              borderWidth={0}
              borderRadius={4}
              style={styles.progressBar}
            />
          </View>
          <View style={styles.progressItem}>
            <Text style={styles.progressLabel}>Career</Text>
            <Progress.Bar 
              progress={0.4}
              width={null}
              height={8}
              color={colors.primary}
              unfilledColor={colors.gray100}
              borderWidth={0}
              borderRadius={4}
              style={styles.progressBar}
            />
          </View>
          <Text style={styles.progressDate}>Apr 20</Text>
        </View>

        {/* Horizontal Scrolling Cards */}
        <ScrollView 
          horizontal 
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={(event) => {
            const contentOffset = event.nativeEvent.contentOffset.x;
            const viewSize = event.nativeEvent.layoutMeasurement.width;
            const newIndex = Math.round(contentOffset / viewSize);
            setActiveCardIndex(newIndex);
          }}
          scrollEventThrottle={16}
        >
          <View style={styles.cardContainer}>
            {/* Discover San Jose Card */}
            <TouchableOpacity 
              style={[styles.card, styles.discoverCard]} 
              onPress={() => router.push('/discover')}
            >
              <Image 
                source={require('@/assets/images/san-jose.jpg')}
                style={styles.cityImage}
              />
              <View style={styles.discoverContent}>
                <Text style={styles.discoverTitle}>Discover San Jose</Text>
              </View>
            </TouchableOpacity>

            {/* Quick Actions Box */}
            <View style={[styles.card, styles.quickActionsBox]}>
              <View style={styles.quickActionsGrid}>
                <Image 
                  source={require('@/assets/images/google.jpeg')}
                  style={styles.quickActionImage}
                />
                <Image 
                  source={require('@/assets/images/meta.jpeg')}
                  style={styles.quickActionImage}
                />
                <Image 
                  source={require('@/assets/images/discord.png')}
                  style={styles.quickActionImage}
                />
                <Image 
                  source={require('@/assets/images/pizza.png')}
                  style={styles.quickActionImage}
                />
              </View>
              <Text style={styles.quickActionLabel}>Upcoming Events</Text>
            </View>
          </View>

          {/* Roommates Card Container */}
          <View style={styles.cardContainer}>
            <View style={[styles.card, styles.roommateCard]}>
              <Image 
                source={require('@/assets/images/joe-west.jpeg')}
                style={styles.roommateImage}
              />
              <View style={styles.roommateDarkOverlay} />
              <Text style={styles.roommateLabel}>Roommates?</Text>
            </View>
          </View>
        </ScrollView>

        {/* Dots */}
        <View style={styles.dotsContainer}>
          <View style={[styles.dot, activeCardIndex === 0 && styles.dotActive]} />
          <View style={[styles.dot, activeCardIndex === 1 && styles.dotActive]} />
          <View style={[styles.dot, activeCardIndex === 2 && styles.dotActive]} />
        </View>

        {/* Bri's Message */}
        <View style={[styles.card, styles.messageCard]}>
          <View style={styles.messageHeader}>
            <Image 
              source={require('@/assets/images/bri-avatar.png')}
              style={styles.briAvatar}
            />
            <Text style={styles.messageText}>
              We're having a club fair next week! Interested in getting involved?
            </Text>
          </View>
        </View>

        {/* Trending Posts */}
        <View style={styles.trendingSection}>
          <Text style={styles.sectionTitle}>Trending Posts</Text>
          <TouchableOpacity style={[styles.card, styles.trendingCard]} onPress={() => router.push('/feed')}>
            <View style={styles.trendingContent}>
              <Image 
                source={require('@/assets/images/coding.jpeg')}
                style={styles.trendingImage}
              />
              <View style={styles.trendingTextContainer}>
                <Text style={styles.trendingTitle}>Software Intern Opportunity</Text>
                <Text style={styles.trendingTime}>2 hours ago • 4 comments</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  const renderCareerTab = () => (
    <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Career Resources */}
        <View style={[styles.card, styles.resourcesCard]}>
          <View style={styles.resourcesHeader}>
            <Image 
              source={require('@/assets/images/graduation-cap.png')}
              style={styles.resourceIcon}
            />
            <Text style={styles.resourcesTitle}>Career Resources</Text>
          </View>
          <View style={styles.resourcesGrid}>
            <TouchableOpacity 
              style={styles.resourceItem}
              onPress={() => router.push('/timeline')}
            >
              <View style={styles.resourceIconBox}>
                <Ionicons name="time-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.resourceItemLabel}>Timeline</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.resourceItem}
              onPress={() => router.push('/events')}
            >
              <View style={styles.resourceIconBox}>
                <Ionicons name="calendar-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.resourceItemLabel}>Events</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.resourceItem}
              onPress={() => router.push('/jobs')}
            >
              <View style={styles.resourceIconBox}>
                <Ionicons name="briefcase-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.resourceItemLabel}>Jobs</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.resourceItem}
              onPress={() => router.push('/mentors')}
            >
              <View style={styles.resourceIconBox}>
                <Ionicons name="people-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.resourceItemLabel}>Mentors</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Upcoming Events */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming Events</Text>
          <View style={[styles.card, styles.eventsCard]}>
            <TouchableOpacity style={[styles.eventItem, styles.eventItemWithBorder]}>
              <Image 
                source={require('@/assets/images/google.jpeg')}
                style={styles.eventIcon}
              />
              <View style={styles.eventDetails}>
                <Text style={styles.eventTitle}>Google Tech Talk</Text>
                <Text style={styles.eventTime}>Apr 22 • 4:00 PM</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.eventItem}>
              <Image 
                source={require('@/assets/images/meta.jpeg')}
                style={styles.eventIcon}
              />
              <View style={styles.eventDetails}>
                <Text style={styles.eventTitle}>Meta Recruitment</Text>
                <Text style={styles.eventTime}>Apr 24 • 1:00 PM</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* What's Happening */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What's Happening</Text>
          <TouchableOpacity style={[styles.card, styles.postCard]}>
            <View style={styles.postHeader}>
              <Image 
                source={require('@/assets/images/bri-avatar.png')}
                style={styles.postAvatar}
              />
              <View style={styles.postHeaderText}>
                <Text style={styles.postAuthor}>Sarah Johnson</Text>
                <Text style={styles.postTitle}>Internship Experience at Google</Text>
                <Text style={styles.postPreview}>Here are some tips for anyone applyi...</Text>
              </View>
            </View>
            <View style={styles.postActions}>
              <View style={styles.postAction}>
                <Ionicons name="thumbs-up" size={20} color={colors.primary} />
                <Text style={styles.postActionText}>32</Text>
              </View>
              <View style={styles.postAction}>
                <Ionicons name="chatbubble-outline" size={20} color={colors.gray500} />
                <Text style={styles.postActionText}>8</Text>
              </View>
              <TouchableOpacity style={styles.commentButton}>
                <Text style={styles.commentButtonText}>Comment</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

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

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Good morning,{'\n'}{user?.displayName?.split(' ')[0] || 'there'} 👋
        </Text>
        <TouchableOpacity 
          style={styles.logoContainer}
          onPress={() => router.push('/profile')}
        >
          <Image 
            source={require('@/assets/images/mini-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </TouchableOpacity>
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
      {activeTab === 'Personal' ? renderPersonalTab() : renderCareerTab()}
      {renderTutorial()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create<StyleProps>({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.lg : spacing.xl,
  },
  greeting: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.gray900,
    includeFontPadding: false,
    lineHeight: 41,
  },
  name: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.primary,
    includeFontPadding: false,
    lineHeight: 41,
  },
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 24,
    height: 24,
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
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  progressCard: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    position: 'relative',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginBottom: spacing.md,
  },
  progressItem: {
    marginBottom: spacing.md,
  },
  progressLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  progressBar: {
    width: '100%',
  },
  progressDate: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    fontSize: 15,
    color: colors.gray500,
  },
  cardContainer: {
    flexDirection: 'row',
    width: Dimensions.get('window').width - (spacing.lg * 2),
    gap: spacing.md,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  discoverCard: {
    flex: 1.3,
    height: 120,
  },
  cityImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  discoverContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  discoverTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.white,
  },
  quickActionsBox: {
    flex: 0.7,
    height: 140,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    alignItems: 'center',
  },
  quickActionsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: spacing.xs,
    marginTop: -spacing.sm,
  },
  quickActionImage: {
    width: '40%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: colors.gray50,
  },
  quickActionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.gray900,
    position: 'absolute',
    bottom: spacing.xs,
    width: '100%',
    textAlign: 'center',
    paddingHorizontal: spacing.xs,
  },
  messageCard: {
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginBottom: spacing.md,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  briAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  messageText: {
    flex: 1,
    fontSize: 16,
    color: colors.gray900,
    lineHeight: 22,
  },
  trendingSection: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.sm,
  },
  trendingCard: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginBottom: spacing.md,
  },
  trendingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  trendingImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  trendingTextContainer: {
    flex: 1,
  },
  trendingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.gray900,
    marginBottom: 2,
  },
  trendingTime: {
    fontSize: 14,
    color: colors.gray500,
  },
  resourcesCard: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginBottom: spacing.lg,
  },
  resourcesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  resourceIcon: {
    width: 24,
    height: 24,
    marginRight: spacing.sm,
  },
  resourcesTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.gray900,
  },
  resourcesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  resourceItem: {
    alignItems: 'center',
    width: '23%',
  },
  resourceIconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.gray50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  resourceItemLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray900,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  section: {
    marginBottom: spacing.lg,
  },
  eventsCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    padding: spacing.md,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 65,
  },
  eventItemWithBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  eventIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    marginRight: spacing.md,
  },
  eventDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 2,
    includeFontPadding: false,
  },
  eventTime: {
    fontSize: 14,
    color: colors.gray500,
    includeFontPadding: false,
  },
  postCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    padding: spacing.md,
  },
  postHeader: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing.md,
  },
  postHeaderText: {
    flex: 1,
  },
  postAuthor: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 1,
    includeFontPadding: false,
  },
  postTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.gray900,
    marginBottom: 1,
    includeFontPadding: false,
  },
  postPreview: {
    fontSize: 14,
    color: colors.gray500,
    includeFontPadding: false,
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  postAction: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  postActionText: {
    fontSize: 15,
    color: colors.gray500,
    marginLeft: spacing.xs,
  },
  commentButton: {
    marginLeft: 'auto',
  },
  commentButtonText: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: '500',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gray200,
    marginHorizontal: 3,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 24,
  },
  roommateCard: {
    flex: 0.7,
    height: 140,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
    overflow: 'hidden',
    position: 'relative',
  },
  roommateImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  roommateLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.white,
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  roommateDarkOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  tutorialOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    zIndex: 999,
  },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    zIndex: 1000,
  },
  highlightedElement: {
    position: 'absolute',
    backgroundColor: 'transparent',
    zIndex: 1001,
  },
  headerHighlight: {
    top: 0,
    left: 0,
    right: 0,
    height: 230,
    backgroundColor: 'transparent',
  },
  progressCardHighlight: {
    top: 280,
    left: spacing.lg,
    right: spacing.lg,
    height: 120,
  },
  discoverCardHighlight: {
    top: 425,
    left: spacing.lg,
    right: '40%',
    height: 110,
  },
  quickActionsBoxHighlight: {
    top: 440,
    left: '60%',
    right: spacing.lg,
    height: 140,
  },
  tabContainerHighlight: {
    top: 170,
    left: 0,
    right: 0,
    height: 50,
  },
  bottomTabsHighlight: {
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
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
    top: 250,
    left: spacing.lg,
  },
  tooltipPositionprogressCard: {
    top: 420,
    left: spacing.lg,
  },
  tooltipPositiondiscoverCard: {
    top: 595,
    left: spacing.lg,
  },
  tooltipPositionquickActionsBox: {
    top: 600,
    right: spacing.lg,
  },
  tooltipPositiontabContainer: {
    top: 250,
    left: spacing.lg,
  },
  tooltipPositionbottomTabs: {
    bottom: 100,
    left: spacing.lg,
  },
  tutorialContent: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  tooltipGradient: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  tooltipHeader: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
    marginBottom: spacing.sm,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  tooltipStep: {
    fontSize: 16,
    color: colors.white,
    lineHeight: 24,
    marginBottom: spacing.md,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  tooltipNavigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
  },
  tooltipNavigationText: {
    fontSize: 16,
    color: colors.white,
    lineHeight: 24,
    marginBottom: spacing.md,
  },
  tooltipNavigationButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: 20,
  },
  tooltipNavigationButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  tooltipNavigationDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    marginTop: spacing.xs,
  },
  tooltipNavigationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gray200,
    marginHorizontal: 3,
  },
  tooltipNavigationDotActive: {
    backgroundColor: colors.primary,
    width: 24,
  },
}); 
 
 
 
 
 
 
 
 
 
 
 
 
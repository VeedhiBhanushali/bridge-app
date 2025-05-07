import React, { useState, useEffect, useCallback } from 'react';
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
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import * as Progress from 'react-native-progress';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Rect, Mask } from 'react-native-svg';
import { getTutorialStatus, setTutorialCompleted } from '@/lib/tutorial';
import { useEvents, formatEventDate, formatEventTime } from '@/lib/hooks/useEvents';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc } from 'firebase/firestore';
import { db, getTrendingPosts, Post } from '@/lib/firebase';
import { UserProfile } from '@/types/profile';
import { getLiveBriSuggestion } from '@/lib/ai/getLiveBriSuggestion';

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
  sectionHeader: ViewStyle;
  viewAllButton: ViewStyle;
  viewAllText: TextStyle;
  eventsLoadingContainer: ViewStyle;
  noEventsContainer: ViewStyle;
  noEventsText: TextStyle;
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
  eventsGrid: ViewStyle;
  eventPreview: ViewStyle;
  eventPreviewImage: ImageStyle;
  eventPreviewTitle: TextStyle;
  eventTypeBadge: ViewStyle;
  eventTypeText: TextStyle;
  progressDateContainer: ViewStyle;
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
  const [activePage, setActivePage] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [tooltipAnim] = useState(new Animated.Value(0));
  const [highlightedElement, setHighlightedElement] = useState('');
  const [highlightDimensions, setHighlightDimensions] = useState<HighlightDimensions | null>(null);
  const windowWidth = Dimensions.get('window').width;
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingProfessional, setTrendingProfessional] = useState<Post | null>(null);
  const [trendingNonProfessional, setTrendingNonProfessional] = useState<Post | null>(null);
  const [briSuggestion, setBriSuggestion] = useState<string>('');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  const PROFESSIONAL_CATEGORIES = ['General', 'SJSU']; // Professional categories
  const NON_PROFESSIONAL_CATEGORIES = ['Introduce Yourself'];
  
  // Move the useEvents hook here at the top level
  const { events: upcomingEvents, loading: eventsLoading } = useEvents({ 
    limit: 4, 
    upcoming: true,
    type: 'Technical'
  });

  // Fetch user profile and Bri suggestion
  useEffect(() => {
    const fetchProfileAndSuggestion = async () => {
      let profile: UserProfile | null = null;
      if (user?.uid) {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          profile = userDoc.data() as UserProfile;
        }
      } else {
        const storedUserId = await AsyncStorage.getItem('currentUserId');
        if (storedUserId) {
          const userDocRef = doc(db, 'users', storedUserId);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            profile = userDoc.data() as UserProfile;
          }
        }
      }
      setUserProfile(profile);
      if (profile) {
        const suggestion = await getLiveBriSuggestion(profile);
        setBriSuggestion(suggestion);
      }
    };
    fetchProfileAndSuggestion();
  }, [user?.uid]);

  // Fetch user profile from Firestore and verify stage
  useEffect(() => {
    const fetchAndVerifyUserProfile = async () => {
      if (!user?.uid) {
        // Try to get userId from AsyncStorage if not available from auth
        const storedUserId = await AsyncStorage.getItem('currentUserId');
        if (!storedUserId) {
          console.log('No user ID found, cannot verify profile');
          setIsLoadingProfile(false);
          return;
        }
        
        try {
          // Fetch profile from Firestore
          console.log('Verifying user stage from Firestore for:', storedUserId);
          const userDocRef = doc(db, 'users', storedUserId);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data() as UserProfile;
            console.log('User profile stage from Firestore:', userData.stage);
            
            // Check if user should be in a different stage
            if (userData.stage === 'ADMITTED') {
              console.log('User is in ADMITTED stage but viewing STUDYING homepage');
              // Update AsyncStorage with the correct stage
              await AsyncStorage.setItem('selectedStage', 'ADMITTED');
              
              // Redirect to correct homepage
              setTimeout(() => {
                console.log('Redirecting to ADMITTED homepage');
                router.replace('/(admitted)');
              }, 500);
              return;
            } else if (userData.stage === 'APPLYING') {
              console.log('User is in APPLYING stage but viewing STUDYING homepage');
              // Update AsyncStorage with the correct stage
              await AsyncStorage.setItem('selectedStage', 'APPLYING');
              
              // Redirect to correct homepage
              setTimeout(() => {
                console.log('Redirecting to APPLYING homepage');
                router.replace('/(applying)');
              }, 500);
              return;
            }
          }
        } catch (error) {
          console.error('Error verifying user profile:', error);
        }
      }
      
      setIsLoadingProfile(false);
    };
    
    fetchAndVerifyUserProfile();
  }, [user?.uid, router]);

  // Check tutorial status
  useEffect(() => {
    const checkTutorialStatus = async () => {
      try {
        const tutorialCompleted = await getTutorialStatus('STUDYING');
        console.log('Studying tutorial status:', tutorialCompleted);
        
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
      const step = TUTORIAL_STEPS.find(s => s.id === currentStep);
      if (step) {
        setHighlightedElement(step.target);
        switch (step.target) {
          case 'header':
            setHighlightDimensions({
              x: 0,
              y: 0,
              width: windowWidth,
              height: 200,
            });
            break;
          case 'progressCard':
            setHighlightDimensions({
              x: spacing.xl,
              y: 286,
              width: windowWidth - (spacing.xl * 2),
              height: 310,
            });
            break;
          case 'discoverCard':
            setHighlightDimensions({
              x: spacing.xl,
              y: 627,
              width: windowWidth - (spacing.xl * 2),
              height: 145,
            });
            break;
          case 'quickActionsBox':
            setHighlightDimensions({
              x: spacing.xl,
              y: 800,
              width: windowWidth - (spacing.xl * 2),
              height: 200,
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
          case 'bottomTabs':
            setHighlightDimensions({
              x: 0,
              y: Dimensions.get('window').height - 100,
              width: windowWidth,
              height: 100,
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

  const handleFinishTutorial = useCallback(() => {
    setShowTutorial(false);
    setTutorialCompleted('STUDYING');

    // Reset tutorial state
    setCurrentStep(0);
    tooltipAnim.setValue(0);
  }, [tooltipAnim]);

  const loadTrendingPosts = async () => {
    try {
      setTrendingLoading(true);
      const posts = await getTrendingPosts({
        limit: 20,
        prioritizeImages: true,
        timeWindow: 'week'
      });
      // Top professional post (prefer postType, fallback to category)
      const professional = posts.find(post =>
        (post.postType === 'professional') ||
        (!post.postType && PROFESSIONAL_CATEGORIES.includes(post.category))
      );
      // All non-professional posts, sorted by trending score
      const nonProfessionalPosts = posts.filter(
        post => post.postType === 'non-professional' ||
          (!post.postType && !PROFESSIONAL_CATEGORIES.includes(post.category))
      );
      // Prefer posts with images
      let trendingNonProfessional = nonProfessionalPosts.find(post => post.imageUrl);
      if (!trendingNonProfessional && nonProfessionalPosts.length > 0) {
        trendingNonProfessional = nonProfessionalPosts[0];
      }
      setTrendingProfessional(professional || null);
      setTrendingNonProfessional(trendingNonProfessional || null);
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

  const renderPersonalTab = () => {
    // Remove the useEvents hook from here
    
    return (
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Progress Card */}
          <TouchableOpacity 
            style={[styles.card, styles.progressCard]}
            onPress={() => router.push('/(studying)/timeline')}
          >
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
            <View style={styles.progressDateContainer}>
              <Text style={styles.progressDate}>
                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.gray400} />
            </View>
          </TouchableOpacity>

          {/* Horizontal Scrolling Cards */}
          <ScrollView 
            horizontal 
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={Dimensions.get('window').width - (spacing.lg * 2)}
            snapToAlignment="start"
            contentContainerStyle={{ paddingEnd: spacing.lg }}
            onScroll={(event) => {
              const contentOffset = event.nativeEvent.contentOffset.x;
              const viewSize = Dimensions.get('window').width - (spacing.lg * 2);
              const newIndex = Math.floor(contentOffset / viewSize);
              if (newIndex >= 0 && newIndex < 2) {
                setActivePage(newIndex);
              }
            }}
            scrollEventThrottle={16}
          >
            {/* First page - Discover + Events */}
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

              {/* Upcoming Events Box */}
              <View style={[styles.card, styles.quickActionsBox]}>
                <View style={styles.quickActionsGrid}>
                  {/* Always use hardcoded images */}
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
                <TouchableOpacity onPress={() => router.push('/(studying)/events')}>
                  <Text style={styles.quickActionLabel}>Upcoming Events</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Second page - Roommates */}
            <View style={styles.cardContainer}>
              <TouchableOpacity 
                style={[styles.card, styles.roommateCard, { flex: 1 }]} 
                onPress={() => Alert.alert('Roommates', 'Find roommates feature coming soon!')}
              >
                <Image 
                  source={require('@/assets/images/joe-west.jpeg')}
                  style={styles.roommateImage}
                />
                <View style={styles.roommateDarkOverlay} />
                <Text style={styles.roommateLabel}>Roommates?</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Dots */}
          <View style={styles.dotsContainer}>
            <View style={[styles.dot, activePage === 0 && styles.dotActive]} />
            <View style={[styles.dot, activePage === 1 && styles.dotActive]} />
          </View>

          {/* Bri's Message */}
          <View style={[styles.card, styles.messageCard]}>
            <TouchableOpacity style={styles.messageHeader} onPress={() => router.push({ pathname: '/bri', params: { initialMessage: briSuggestion } })}>
              <Image 
                source={require('@/assets/images/bri-avatar.png')}
                style={styles.briAvatar}
              />
              <Text style={styles.messageText}>
                {briSuggestion.includes('\n') ? (
                  briSuggestion.split('\n').map((line, idx) => (
                    <Text key={idx} style={idx === 0 ? styles.messageText : [styles.messageText, { color: colors.primary }]}>{line}{'\n'}</Text>
                  ))
                ) : briSuggestion}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Trending Posts */}
          <View style={styles.trendingSection}>
            <Text style={styles.sectionTitle}>Trending Posts</Text>
            {trendingLoading ? (
              <View style={styles.eventsLoadingContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : trendingNonProfessional ? (
              <TouchableOpacity 
                style={[styles.card, styles.trendingCard]} 
                onPress={() => router.push('/feed')}
              >
                <View style={styles.trendingContent}>
                  <Image 
                    source={{ uri: trendingNonProfessional.imageUrl }}
                    style={styles.trendingImage}
                  />
                  <View style={styles.trendingTextContainer}>
                    <Text style={styles.trendingTitle}>
                      {trendingNonProfessional.title}
                    </Text>
                    <Text style={styles.trendingTime}>
                      {formatTimestamp(trendingNonProfessional.timestamp)} • {trendingNonProfessional.comments?.length || 0} comments
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity 
                style={[styles.card, styles.trendingCard]} 
                onPress={() => router.push('/feed')}
              >
                <View style={styles.trendingContent}>
                  <Image 
                    source={require('@/assets/images/coding.jpeg')}
                    style={styles.trendingImage}
                  />
                  <View style={styles.trendingTextContainer}>
                    <Text style={styles.trendingTitle}>Explore Community Posts</Text>
                    <Text style={styles.trendingTime}>Join the conversation</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderCareerTab = () => {
    // Technical events are already filtered in the hook
    const technicalEvents = upcomingEvents.slice(0, 3);
    const hasEvents = technicalEvents.length > 0;
    
    // Debug log to see available events
    console.log(`DEBUG: Technical events available: ${technicalEvents.length}`);
    if (technicalEvents.length > 0) {
      console.log(`First event: ${technicalEvents[0].title}`);
    }
    
    return (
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
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Events</Text>
              <TouchableOpacity 
                style={styles.viewAllButton}
                onPress={() => router.push('/(studying)/events')}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
            
            {eventsLoading ? (
              <View style={styles.eventsLoadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.noEventsText}>Loading events...</Text>
              </View>
            ) : !hasEvents ? (
              <View style={styles.noEventsContainer}>
                <Ionicons name="calendar-outline" size={24} color={colors.gray400} />
                <Text style={styles.noEventsText}>No technical events found</Text>
              </View>
            ) : (
              <View style={[styles.card, styles.eventsCard]}>
                {technicalEvents.map((event, index) => (
                  <TouchableOpacity 
                    key={event.id}
                    style={[
                      styles.eventItem, 
                      index < technicalEvents.length - 1 && styles.eventItemWithBorder
                    ]}
                    onPress={() => {
                      router.push({
                        pathname: '/(studying)/events',
                        params: { eventId: event.id }
                      });
                    }}
                  >
                    <Image 
                      source={
                        event.title.toLowerCase().includes('game') 
                          ? require('@/assets/images/events/event-game-dev-workshop.jpg')
                          : event.title.toLowerCase().includes('comput') || event.title.toLowerCase().includes('ai')
                            ? require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg')
                            : event.title.toLowerCase().includes('case') || event.title.toLowerCase().includes('workshop')
                              ? require('@/assets/images/events/event-case-competition-workshop.jpg')
                              : require('@/assets/images/events/event-banquet.jpg')
                      }
                      style={styles.eventIcon}
                    />
                    <View style={styles.eventDetails}>
                      <Text style={styles.eventTitle}>{event.title}</Text>
                      <Text style={styles.eventTime}>
                        {new Date(event.date.toDate()).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })} • {new Date(event.date.toDate()).toLocaleTimeString('en-US', { 
                          hour: 'numeric', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* What's Happening */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What's Happening</Text>
            {trendingLoading ? (
              <View style={styles.eventsLoadingContainer}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : trendingProfessional ? (
              <TouchableOpacity style={[styles.card, styles.postCard]} onPress={() => router.push('/feed')}>
                <View style={styles.postHeader}>
                  <Image 
                    source={require('@/assets/images/bri-avatar.png')}
                    style={styles.postAvatar}
                  />
                  <View style={styles.postHeaderText}>
                    <Text style={styles.postAuthor}>{trendingProfessional.authorName}</Text>
                    <Text style={styles.postTitle}>{trendingProfessional.title}</Text>
                    <Text style={styles.postPreview}>{trendingProfessional.content?.slice(0, 40) + '...'}</Text>
                  </View>
                </View>
                <View style={styles.postActions}>
                  <View style={styles.postAction}>
                    <Ionicons name="thumbs-up" size={20} color={colors.primary} />
                    <Text style={styles.postActionText}>{trendingProfessional.likes?.length || 0}</Text>
                  </View>
                  <View style={styles.postAction}>
                    <Ionicons name="chatbubble-outline" size={20} color={colors.gray500} />
                    <Text style={styles.postActionText}>{trendingProfessional.comments?.length || 0}</Text>
                  </View>
                  <TouchableOpacity style={styles.commentButton}>
                    <Text style={styles.commentButtonText}>Comment</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.card, styles.postCard]} onPress={() => router.push('/feed')}>
                <View style={styles.postHeader}>
                  <Image 
                    source={require('@/assets/images/bri-avatar.png')}
                    style={styles.postAvatar}
                  />
                  <View style={styles.postHeaderText}>
                    <Text style={styles.postAuthor}>Bridge Community</Text>
                    <Text style={styles.postTitle}>See the latest career news</Text>
                    <Text style={styles.postPreview}>Check out trending professional posts and tips!</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>
    );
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
    fontSize: 15,
    color: colors.gray500,
  },
  progressDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: spacing.xs,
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
    position: 'relative',
    bottom: spacing.xs,
    width: '100%',
    marginTop:spacing.xs,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  eventsCard: {
    flex: 0.7,
    height: 220,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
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
    flex: 1,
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
    top: 421,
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
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    color: colors.primary,
    marginRight: spacing.xs,
  },
  eventsLoadingContainer: {
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  noEventsContainer: {
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  noEventsText: {
    fontSize: 14,
    color: colors.gray400,
    marginTop: spacing.sm,
  },
  eventsGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  eventPreview: {
    width: '48%',
    marginBottom: spacing.sm,
    position: 'relative',
  },
  eventPreviewImage: {
    width: '100%',
    aspectRatio: 1.5,
    borderRadius: 8,
  },
  eventPreviewTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray900,
    marginTop: spacing.xs,
  },
  eventTypeBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    backgroundColor: colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  eventTypeText: {
    fontSize: 10,
    color: colors.white,
    fontWeight: '500',
  },
}); 
 
 
 
 
 
 
 
 
 
 
 
 
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  SafeAreaView,
  useWindowDimensions,
  Platform
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../lib/auth';
import {
  getUserProfile,
  getRecommendedClubs,
  getRelevantNudges,
} from '../lib/firebase';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../lib/theme';
import { UserProfile } from '../types/profile';

const STAGES = ['APPLYING', 'ADMITTED', 'STUDYING'] as const;
type Stage = typeof STAGES[number];

interface TaskStatus {
  completed: boolean;
}

export default function Dashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;

    try {
      const profile = await getUserProfile(user.uid);
      setUserProfile(profile);
      setError(null);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError('Failed to load dashboard data');
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData().finally(() => setLoading(false));
  }, [loadDashboardData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  }, [loadDashboardData]);

  const getStageCompletion = useCallback((stage: Stage) => {
    const completion = userProfile?.profileCompletion?.[stage];
    return completion || {};
  }, [userProfile?.profileCompletion]);

  const getCurrentStage = useCallback(() => {
    return userProfile?.stage || STAGES[0];
  }, [userProfile?.stage]);

  const isStageCompleted = useCallback((stage: Stage) => {
    const currentStage = getCurrentStage();
    const currentStageIndex = STAGES.indexOf(currentStage);
    const stageIndex = STAGES.indexOf(stage);
    
    // Only stages before the current stage can be completed
    return stageIndex < currentStageIndex;
  }, [getCurrentStage]);

  const isStageInProgress = useCallback((stage: Stage) => {
    const currentStage = getCurrentStage();
    return stage === currentStage;
  }, [getCurrentStage]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const currentStage = getCurrentStage();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Good morning</Text>
        <TouchableOpacity 
          style={styles.logoContainer}
          onPress={() => router.push('/profile')}
        >
          <Image 
            source={require('../assets/images/mini-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.pathCard}>
          <Text style={styles.pathTitle}>Your Path</Text>
          <View style={styles.pathProgress}>
            {STAGES.map((stage, index) => {
              const completed = isStageCompleted(stage);
              const inProgress = isStageInProgress(stage);
              const isCurrentStage = stage === currentStage;
              const isActive = isCurrentStage || completed || inProgress;
              
              return (
                <React.Fragment key={stage}>
                  <View style={styles.pathItem}>
                    <View style={[
                      styles.pathIcon,
                      completed && styles.completedIcon,
                      inProgress && styles.inProgressIcon,
                      !completed && !inProgress && styles.upcomingIcon
                    ]}>
                      {completed ? (
                        <Ionicons name="checkmark-sharp" size={14} color={colors.white} />
                      ) : (inProgress || isCurrentStage) ? (
                        <View style={styles.dot} />
                      ) : null}
                    </View>
                    <Text style={[
                      styles.pathText,
                      isActive && styles.pathTextActive
                    ]}>
                      {stage.charAt(0) + stage.slice(1).toLowerCase()}
                    </Text>
                  </View>
                  {index < STAGES.length - 1 && (
                    <View style={[
                      styles.pathLine,
                      completed && styles.completedLine,
                      inProgress && styles.inProgressLine
                    ]} />
                  )}
                </React.Fragment>
              );
            })}
          </View>
        </View>

        <TouchableOpacity 
          style={styles.card}
          onPress={() => router.push('/bri')}
        >
          <View style={styles.suggestionHeader}>
            <View style={styles.suggestionIcon}>
              <Ionicons name="bulb" size={24} color="#000" />
            </View>
            <Text style={styles.suggestionTitle}>Bri's Smart Suggestions</Text>
          </View>
          <Text style={styles.suggestionText}>
            4 other CS students from India joined IEEE — want to join?
          </Text>
          <Ionicons 
            name="chevron-forward" 
            size={24} 
            color={colors.gray600}
            style={styles.suggestionArrow} 
          />
        </TouchableOpacity>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="information-circle" size={24} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Nearby & Recommended</Text>
          </View>
          <View style={styles.recommendedGrid}>
            <TouchableOpacity 
              style={styles.recommendedCard}
              onPress={() => router.push('/discover')}
            >
              <Text style={styles.recommendedTitle}>Grocery Outlet</Text>
              <Text style={styles.recommendedSubtitle}>Popular among students from CV2</Text>
              <Text style={styles.recommendedMeta}>0.5 mi • 1.0 mi</Text>
            </TouchableOpacity>
            <View style={styles.recommendedCard}>
              <Text style={styles.recommendedTitle}>Upcoming</Text>
              <Text style={styles.recommendedSubtitle}>CPT workshop</Text>
              <TouchableOpacity onPress={() => router.push('/career')}>
                <Text style={styles.recommendedLink}>FAQ on CPT</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="chatbubbles" size={24} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Trending in Your Community</Text>
          </View>
          <TouchableOpacity 
            style={styles.trendingPost}
            onPress={() => router.push('/feed')}
          >
            <Text style={styles.trendingMeta}>Ali from Mech posted</Text>
            <View style={styles.trendingContent}>
              <Image 
                source={require('../assets/images/room-post.jpg')}
                style={styles.trendingImage}
              />
              <View style={styles.trendingInfo}>
                <Text style={styles.trendingTitle}>Room for rent</Text>
                <Text style={styles.trendingTime}>2 hours ago</Text>
              </View>
            </View>
            <View style={styles.trendingFooter}>
              <View style={styles.trendingStats}>
                <View style={styles.trendingStat}>
                  <Ionicons name="thumbs-up" size={16} color={colors.gray600} />
                  <Text>8</Text>
                </View>
                <View style={styles.trendingStat}>
                  <Ionicons name="chatbubble" size={16} color={colors.gray600} />
                  <Text>Comments</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.gray600} />
            </View>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={styles.card}
          onPress={() => router.push('/career')}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="checkmark-circle" size={24} color="#F6C33E" />
            </View>
            <Text style={styles.sectionTitle}>Next Best Action</Text>
          </View>
          <Text style={styles.actionText}>RSVP for the Career Fair</Text>
          <Ionicons 
            name="chevron-forward" 
            size={24} 
            color={colors.gray600}
            style={styles.actionArrow} 
          />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.xs : spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '600',
    color: colors.gray900,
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
  pathCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    ...shadows.sm,
  },
  pathTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.sm,
  },
  pathProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pathItem: {
    alignItems: 'center',
    gap: spacing.xs / 2,
  },
  pathIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.gray200,
    backgroundColor: colors.white,
  },
  completedIcon: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  inProgressIcon: {
    backgroundColor: colors.white,
    borderColor: '#007AFF',
    borderWidth: 1.5,
  },
  upcomingIcon: {
    backgroundColor: colors.white,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
  },
  pathLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: colors.gray200,
    marginHorizontal: spacing.sm,
  },
  completedLine: {
    backgroundColor: '#34C759',
  },
  inProgressLine: {
    backgroundColor: '#007AFF',
  },
  pathText: {
    fontSize: 14,
    color: colors.gray600,
    marginTop: spacing.xs,
  },
  pathTextActive: {
    color: colors.gray900,
    fontWeight: '500',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    ...shadows.sm,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.lg,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  suggestionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFE5B4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  suggestionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
  },
  suggestionText: {
    fontSize: 16,
    color: colors.gray600,
    lineHeight: 22,
  },
  suggestionArrow: {
    position: 'absolute',
    right: spacing.lg,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
  },
  recommendedGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  recommendedCard: {
    flex: 1,
    gap: spacing.xs,
  },
  recommendedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
  },
  recommendedSubtitle: {
    fontSize: 14,
    color: colors.gray600,
  },
  recommendedMeta: {
    fontSize: 12,
    color: colors.gray500,
  },
  recommendedLink: {
    fontSize: 14,
    color: colors.primary,
  },
  trendingPost: {
    gap: spacing.md,
  },
  trendingMeta: {
    fontSize: 14,
    color: colors.gray600,
  },
  trendingContent: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  trendingImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
  },
  trendingInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  trendingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  trendingTime: {
    fontSize: 12,
    color: colors.gray500,
  },
  trendingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendingStats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  trendingStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
  },
  actionArrow: {
    position: 'absolute',
    right: spacing.lg,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
}); 
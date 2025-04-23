import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  useWindowDimensions,
  Platform,
  SafeAreaView,
  Image,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../lib/theme';
import { useAuth } from '@/lib/auth';
import { getUserProfile } from '@/lib/firebase';
import { useDiscoveryFeed } from '@/lib/hooks/useDiscoveryFeed';
import { UserProfile } from '@/types/profile';
import { DiscoveryItem, DiscoverySection } from '@/types/discovery';
import DiscoverQuiz from '@/components/ui/DiscoverQuiz';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DiscoveryQuizResult } from '@/components/ui/DiscoverQuiz';

export default function DiscoveryScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { user } = useAuth();
  const cardWidth = width * 0.8;
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);

  // Load user profile and check if quiz has been completed
  useEffect(() => {
    const loadUserProfile = async () => {
      if (user) {
        try {
          const profile = await getUserProfile(user.uid);
          setUserProfile(profile);
          
          // Check if quiz has been completed before
          const hasCompletedQuiz = await AsyncStorage.getItem(`discovery_quiz_completed_${user.uid}`);
          
          // Show quiz if:
          // 1. User hasn't completed it before
          // 2. User doesn't have discovery preferences set
          if (!hasCompletedQuiz && (!profile?.preferences?.discovery || 
              Object.keys(profile?.preferences?.discovery || {}).length === 0)) {
            setShowQuiz(true);
            setQuizCompleted(false);
          } else {
            setQuizCompleted(true);
          }
        } catch (error) {
          console.error('Error loading user profile:', error);
        }
      } else {
        // For non-logged in users, show quiz by default
        setShowQuiz(true);
      }
    };
    
    loadUserProfile();
  }, [user]);

  // Only fetch discovery feed if quiz is completed or user is logged out
  const shouldFetchData = quizCompleted || !user;
  
  // Use the discovery feed hook
  const { sections, loading, error, refreshData } = useDiscoveryFeed(
    shouldFetchData ? userProfile : null
  );
  
  useEffect(() => {
    console.log('Discovery feed results:', { 
      sectionsCount: sections.length, 
      loading, 
      error: error?.message,
      userProfile: userProfile?.id ? 'Available' : 'Not Available',
      quizCompleted,
      shouldFetchData
    });
  }, [sections, loading, error, userProfile, quizCompleted, shouldFetchData]);

  const handleQuizComplete = async (preferences: DiscoveryQuizResult) => {
    setShowQuiz(false);
    setQuizCompleted(true);
    
    // Store that user has completed the quiz
    if (user) {
      try {
        await AsyncStorage.setItem(`discovery_quiz_completed_${user.uid}`, 'true');
        
        // Update user profile with new preferences
        if (userProfile) {
          setUserProfile({
            ...userProfile,
            preferences: {
              ...userProfile.preferences,
              discovery: preferences.discovery
            }
          });
        }
        
        // Refresh data to show personalized content
        await refreshData();
      } catch (error) {
        console.error('Error saving quiz completion status:', error);
      }
    }
  };

  const handleOpenMap = (mapLink: string) => {
    Linking.openURL(mapLink);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  const renderItem = (item: DiscoveryItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.itemCard, { width: cardWidth }]}
      onPress={() => handleOpenMap(item.mapLink)}
    >
      <View style={styles.itemHeader}>
        <View>
          <Text style={styles.itemName}>{item.name}</Text>
          {item.distance && (
            <Text style={styles.itemDistance}>
              <Ionicons name="location-outline" size={12} color="#666" /> {item.distance}
            </Text>
          )}
        </View>
        {item.rating && (
          <View style={styles.ratingContainer}>
            <Ionicons name="star-outline" size={16} color="#FFD700" />
            <Text style={styles.rating}>{item.rating}</Text>
          </View>
        )}
      </View>

      <Text style={styles.itemDescription}>{item.description}</Text>
      
      {item.address && (
        <Text style={styles.itemAddress}>
          {item.address}
        </Text>
      )}

      {item.tags && item.tags.length > 0 && (
        <View style={styles.tagsContainer}>
          {item.tags.map((tag, index) => (
            <View key={index} style={styles.tagPill}>
              <Text style={styles.tagText}>#{tag}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.itemFooter}>
        <TouchableOpacity 
          style={styles.mapButton}
          onPress={() => handleOpenMap(item.mapLink)}
        >
          <Ionicons name="map-outline" size={16} color="#007AFF" />
          <Text style={styles.mapButtonText}>Open in Maps</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderSection = (section: DiscoverySection) => (
    <View key={section.id} style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleContainer}>
          <Ionicons name={section.icon as any} size={24} color="#333" />
          <Text style={styles.sectionTitle}>{section.title}</Text>
        </View>
        <TouchableOpacity 
          style={styles.seeAllButton}
          onPress={() => router.push({
            pathname: '/discovery-list',
            params: { category: section.id, title: section.title }
          })}
        >
          <Text style={styles.seeAllText}>See All</Text>
          <Ionicons name="chevron-forward-outline" size={16} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.itemsContainer}
        decelerationRate="fast"
        snapToInterval={cardWidth + 16}
        snapToAlignment="start"
      >
        {section.items.map(renderItem)}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Local Discovery</Text>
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
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >
        <Text style={styles.subtitle}>Find essential services near you</Text>
        
        {/* Show loading state while waiting for quiz to complete */}
        {!quizCompleted && user ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>
              Complete the preferences quiz to see personalized recommendations
            </Text>
          </View>
        ) : loading && sections.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading discovery data...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
            <Text style={styles.errorText}>
              Unable to load discovery data. Please try again later.
            </Text>
          </View>
        ) : sections.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color={colors.gray400} />
            <Text style={styles.emptyText}>
              No discovery items found. Please check back later.
            </Text>
          </View>
        ) : (
          <>
            {sections.map(renderSection)}
          </>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            All locations are verified and recommended by international students
          </Text>
        </View>
      </ScrollView>
      
      {/* Discovery Preferences Quiz - show for all users by default */}
      <DiscoverQuiz 
        userId={user?.uid || 'guest'}
        visible={showQuiz} 
        onComplete={handleQuizComplete} 
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.xxl : spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
  },
  headerTitle: {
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
  scrollView: {
    flex: 1,
  },
  subtitle: {
    fontSize: 16,
    color: colors.gray600,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop:20,
    marginBottom: 12,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: 14,
    color: '#007AFF',
    marginRight: 4,
  },
  itemsContainer: {
    paddingHorizontal: 16,
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  itemDistance: {
    fontSize: 12,
    color: '#666',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rating: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 4,
  },
  itemDescription: {
    fontSize: 14,
    color: '#444',
    lineHeight: 20,
    marginBottom: 8,
  },
  itemAddress: {
    fontSize: 13,
    color: '#666',
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  },
  tagPill: {
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    color: '#0077cc',
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  mapButtonText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
  },
  footer: {
    padding: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  loadingContainer: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.gray600,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  errorContainer: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  emptyContainer: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: colors.gray600,
    marginTop: spacing.md,
    textAlign: 'center',
  },
}); 
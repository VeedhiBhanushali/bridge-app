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
import { getUserProfile, updateUserProfile } from '@/lib/firebase';
import { useDiscoveryFeed } from '@/lib/hooks/useDiscoveryFeed';
import { UserProfile } from '@/types/profile';
import { DiscoveryItem, DiscoverySection } from '@/types/discovery';
import DiscoverQuiz from '@/components/ui/DiscoverQuiz';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DiscoveryQuizResult } from '@/components/ui/DiscoverQuiz';

// Helper to ensure all required fields have values
const ensureCompleteDiscoveryPreferences = (prefs: any): DiscoveryQuizResult => {
  return {
    discovery: {
      dietary: prefs.discovery.dietary || [],
      grocery: prefs.discovery.grocery || [],
      restaurant: prefs.discovery.restaurant || [],
      budget: prefs.discovery.budget || 'budget',
      location: prefs.discovery.location || ['near campus'],
      quality: prefs.discovery.quality || ['highly rated'],
      essentials: prefs.discovery.essentials || [],
      favoriteCategories: prefs.discovery.favoriteCategories || ['grocery', 'restaurant', 'essentials']
    }
  };
};

export default function DiscoveryScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { user } = useAuth();
  const cardWidth = width * 0.8;
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [userPreferences, setUserPreferences] = useState<DiscoveryQuizResult | null>(null);
  const [debugMode, setDebugMode] = useState(false);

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
          const hasDiscoveryPreferences = 
            profile?.preferences?.discovery && 
            ((profile.preferences.discovery.grocery && profile.preferences.discovery.grocery.length > 0) || 
             (profile.preferences.discovery.restaurant && profile.preferences.discovery.restaurant.length > 0) ||
             profile.preferences.discovery.budget);
          
          if (!hasCompletedQuiz && !hasDiscoveryPreferences) {
            console.log('DEBUG - First time user or missing preferences, showing quiz');
            setShowQuiz(true);
            setQuizCompleted(false);
          } else {
            console.log('DEBUG - User has completed quiz before or has preferences, not showing quiz');
            setQuizCompleted(true);
            // Store the preferences for use even after the profile is loaded
            if (profile?.preferences?.discovery) {
              // Create a valid DiscoveryQuizResult with all required fields
              const validPreferences = ensureCompleteDiscoveryPreferences({
                discovery: profile.preferences.discovery
              });
              
              setUserPreferences(validPreferences);
              console.log('DEBUG - Loaded user preferences from profile:', validPreferences);
            }
          }
        } catch (error) {
          console.error('Error loading user profile:', error);
        }
      } else {
        // For non-logged in users, check if they've completed the quiz before
        try {
          const guestPrefsString = await AsyncStorage.getItem('guest_discovery_preferences');
          const hasGuestCompletedQuiz = await AsyncStorage.getItem('guest_discovery_quiz_completed');
          
          if (hasGuestCompletedQuiz && guestPrefsString) {
            // Guest has completed the quiz before, load their preferences
            const guestPreferences = JSON.parse(guestPrefsString);
            const validPreferences = ensureCompleteDiscoveryPreferences(guestPreferences);
            setUserPreferences(validPreferences);
            setQuizCompleted(true);
            console.log('DEBUG - Loaded guest preferences:', validPreferences);
          } else {
            // First-time guest user, show the quiz
            setShowQuiz(true);
          }
        } catch (error) {
          console.error('Error loading guest preferences:', error);
          // If there's an error, show the quiz
          setShowQuiz(true);
        }
      }
    };
    
    loadUserProfile();
  }, [user]);

  // Force a refresh when preferences change
  useEffect(() => {
    if (userPreferences && quizCompleted) {
      refreshData();
      console.log('DEBUG - Quiz completed, refreshing with new preferences:', userPreferences);
    }
  }, [userPreferences, quizCompleted]);

  // Create a combined profile that includes latest preferences
  const effectiveProfile = React.useMemo(() => {
    // If we have preferences from the quiz but no user profile (guest user)
    if (userPreferences && !userProfile) {
      // Create a mock profile for guest users
      return {
        id: 'guest',
        name: 'Guest User',
        email: 'guest@example.com',
        stage: 'STUDYING' as const,
        preferences: {
          discovery: userPreferences.discovery
        }
      };
    }
    
    // If we have a real user profile and new preferences from the quiz
    if (userProfile && userPreferences) {
      return {
        ...userProfile,
        preferences: {
          ...userProfile.preferences,
          discovery: userPreferences.discovery
        }
      };
    }
    
    // If we just have a user profile with no new preferences
    if (userProfile && userProfile.preferences?.discovery) {
      // Make sure all required fields are present in discovery preferences
      const validPreferences = ensureCompleteDiscoveryPreferences({
        discovery: userProfile.preferences.discovery
      });
      
      return {
        ...userProfile,
        preferences: {
          ...userProfile.preferences,
          discovery: validPreferences.discovery
        }
      };
    }
    
    if (userProfile) {
      return userProfile;
    }
    
    return null;
  }, [userProfile, userPreferences]);
  
  // Only fetch discovery feed if quiz is completed or user is logged out
  const shouldFetchData = quizCompleted || !user;
  
  // Use the discovery feed hook with the effective profile
  const { sections, loading, error, refreshData } = useDiscoveryFeed(
    shouldFetchData ? effectiveProfile : null
  );
  
  // Log discovery feed details for debugging
  useEffect(() => {
    console.log('Discovery feed results:', { 
      sectionsCount: sections.length, 
      loading, 
      error: error?.message,
      userProfile: userProfile?.id ? 'Available' : 'Not Available',
      hasPreferences: !!userPreferences,
      quizCompleted,
      shouldFetchData
    });
    
    // Log first few items from first section if available
    if (sections.length > 0 && sections[0].items.length > 0) {
      console.log('First section items:', sections[0].items.slice(0, 3).map(item => ({
        name: item.name,
        score: (item as any).relevancyScore || 'N/A',
        matchesAllCriteria: (item as any).matchesAllCriteria || false,
        tags: item.tags?.join(', ') || 'none'
      })));
    }
  }, [sections, loading, error, userProfile, userPreferences, quizCompleted, shouldFetchData]);

  const handleQuizComplete = async (preferences: DiscoveryQuizResult) => {
    // Ensure all required fields exist
    const completePreferences = ensureCompleteDiscoveryPreferences(preferences);
    
    console.log('DEBUG - Quiz completed with preferences:', completePreferences);
    setShowQuiz(false);
    setQuizCompleted(true);
    setUserPreferences(completePreferences);
    
    if (user) {
      // User is logged in
      try {
        // Mark quiz as completed
        await AsyncStorage.setItem(`discovery_quiz_completed_${user.uid}`, 'true');
        
        // Update user profile with new preferences
        if (userProfile) {
          const updatedProfile = {
            ...userProfile,
            preferences: {
              ...userProfile.preferences,
              discovery: completePreferences.discovery
            }
          };
          setUserProfile(updatedProfile);
          
          // Save to Firebase
          try {
            await updateUserProfile(user.uid, {
              preferences: {
                ...userProfile.preferences,
                discovery: completePreferences.discovery
              }
            });
            console.log('DEBUG - Saved preferences to Firebase');
          } catch (error) {
            console.error('Error updating user profile in Firebase:', error);
          }
        }
      } catch (error) {
        console.error('Error saving quiz completion status:', error);
      }
    } else {
      // Guest user - save preferences locally
      try {
        await AsyncStorage.setItem('guest_discovery_quiz_completed', 'true');
        await AsyncStorage.setItem('guest_discovery_preferences', JSON.stringify(completePreferences));
        console.log('DEBUG - Saved guest preferences to AsyncStorage');
      } catch (error) {
        console.error('Error saving guest preferences:', error);
      }
    }
  };

  const handleRetakeQuiz = () => {
    setShowQuiz(true);
  };

  const toggleDebugMode = () => {
    setDebugMode(!debugMode);
  };

  const handleOpenMap = (mapLink: string) => {
    Linking.openURL(mapLink);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };
  
  // Helper to render user preferences more visibly
  const renderPreferencesView = () => {
    if (!userPreferences) return null;
    
    return (
      <View style={styles.preferencesContainer}>
        <View style={styles.preferencesHeader}>
          <Text style={styles.preferencesTitle}>Your Discovery Preferences</Text>
          <TouchableOpacity 
            style={styles.editButton}
            onPress={handleRetakeQuiz}
          >
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.preferencesList}>
          {userPreferences.discovery.dietary?.length > 0 && (
            <View style={styles.preferenceItem}>
              <Text style={styles.preferenceLabel}>Diet:</Text>
              <Text style={styles.preferenceValue}>{userPreferences.discovery.dietary.join(', ')}</Text>
            </View>
          )}
          
          {userPreferences.discovery.grocery?.length > 0 && (
            <View style={styles.preferenceItem}>
              <Text style={styles.preferenceLabel}>Food:</Text>
              <Text style={styles.preferenceValue}>{userPreferences.discovery.grocery.join(', ')}</Text>
            </View>
          )}
          
          {userPreferences.discovery.budget && (
            <View style={styles.preferenceItem}>
              <Text style={styles.preferenceLabel}>Budget:</Text>
              <Text style={styles.preferenceValue}>
                {Array.isArray(userPreferences.discovery.budget) 
                  ? userPreferences.discovery.budget.join(', ')
                  : userPreferences.discovery.budget}
              </Text>
            </View>
          )}
          
          {userPreferences.discovery.location && (
            <View style={styles.preferenceItem}>
              <Text style={styles.preferenceLabel}>Location:</Text>
              <Text style={styles.preferenceValue}>
                {Array.isArray(userPreferences.discovery.location)
                  ? userPreferences.discovery.location.join(', ')
                  : userPreferences.discovery.location}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  // Render a debug item that shows scores and filtering information
  const renderDebugItem = (item: DiscoveryItem) => {
    const debug = (item as any)._debug || {};
    const score = (item as any).relevancyScore || 0;
    const matchesAll = (item as any).matchesAllCriteria || false;
    const matchesAllFive = (item as any).matchesAllFiveMainCriteria || false;
    
    return (
      <View 
        key={item.id}
        style={styles.debugItem}
      >
        <Text style={styles.debugTitle}>{item.name}</Text>
        <Text>Score: {score}</Text>
        <Text>Rating: {item.rating || 'N/A'}</Text>
        <Text>Distance: {item.distance || 'N/A'}</Text>
        <Text>Matches all criteria: {matchesAll ? '✅' : '❌'}</Text>
        <Text>Matches all 5 main: {matchesAllFive ? '✅' : '❌'}</Text>
        <Text>Tags: {item.tags?.join(', ') || 'none'}</Text>
        
        <View style={{marginTop: 8}}>
          <Text>Indian: {debug.isIndian ? '✅' : '❌'}</Text>
          <Text>Vegetarian: {debug.isVegetarian ? '✅' : '❌'}</Text>
          <Text>Budget: {debug.isBudget ? '✅' : '❌'}</Text>
          <Text>Near Campus: {debug.isNearCampus ? '✅' : '❌'}</Text>
          <Text>Highly Rated: {debug.isHighlyRated ? '✅' : '❌'}</Text>
        </View>
      </View>
    );
  };

  // Render regular or debug item based on debug mode
  const renderItem = (item: DiscoveryItem) => 
    debugMode ? renderDebugItem(item) : (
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
            <View key={`${item.id}-tag-${index}`} style={styles.tagPill}>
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
        {section.items.map(item => renderItem(item))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Local Discovery</Text>
        <View style={styles.headerRightContainer}>
          {quizCompleted && (
            <TouchableOpacity 
              style={styles.quizButton}
              onPress={handleRetakeQuiz}
            >
              <Ionicons name="options-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
          )}
          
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
          
          <TouchableOpacity 
            style={[styles.debugButton, debugMode && styles.debugButtonActive]}
            onPress={toggleDebugMode}
          >
            <Ionicons name="bug-outline" size={18} color={debugMode ? "#fff" : "#666"} />
          </TouchableOpacity>
        </View>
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
        
        {/* Show current preferences for all users */}
        {quizCompleted && userPreferences && renderPreferencesView()}
        
        {/* Show current preferences for debugging */}
        {debugMode && userPreferences && (
          <View style={styles.debugPreferences}>
            <Text style={styles.debugPreferencesTitle}>Current Preferences:</Text>
            {userPreferences.discovery.dietary?.length > 0 && (
              <Text>Dietary: {userPreferences.discovery.dietary.join(', ')}</Text>
            )}
            {userPreferences.discovery.grocery?.length > 0 && (
              <Text>Grocery: {userPreferences.discovery.grocery.join(', ')}</Text>
            )}
            {userPreferences.discovery.restaurant?.length > 0 && (
              <Text>Restaurant: {userPreferences.discovery.restaurant.join(', ')}</Text>
            )}
            {userPreferences.discovery.budget && (
              <Text>Budget: {Array.isArray(userPreferences.discovery.budget) ? 
                userPreferences.discovery.budget.join(', ') : 
                userPreferences.discovery.budget}</Text>
            )}
            {userPreferences.discovery.location && (
              <Text>Location: {Array.isArray(userPreferences.discovery.location) ? 
                userPreferences.discovery.location.join(', ') : 
                userPreferences.discovery.location}</Text>
            )}
            {userPreferences.discovery.quality && (
              <Text>Quality: {Array.isArray(userPreferences.discovery.quality) ? 
                userPreferences.discovery.quality.join(', ') : 
                userPreferences.discovery.quality}</Text>
            )}
          </View>
        )}
        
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
            {sections.map(section => renderSection(section))}
          </>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            All locations are verified and recommended by international students
          </Text>
        </View>
      </ScrollView>
      
      {/* Discovery Preferences Quiz */}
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
  headerRightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quizButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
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
  debugItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  debugTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  debugPreferences: {
    padding: 16,
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    marginBottom: 24,
  },
  debugPreferencesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  debugButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  debugButtonActive: {
    backgroundColor: colors.primary,
  },
  preferencesContainer: {
    marginHorizontal: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  preferencesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  preferencesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  editButton: {
    padding: 8,
    backgroundColor: '#f0f9ff',
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: 14,
    color: '#007AFF',
  },
  preferencesList: {
    marginBottom: 8,
  },
  preferenceItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  preferenceLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    width: 70,
  },
  preferenceValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
}); 
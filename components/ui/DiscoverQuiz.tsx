import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@/lib/theme';
import { UserProfile } from '@/types/profile';
import { updateUserProfile } from '@/lib/firebase';

// Define types for quiz steps and preferences
interface QuizOption {
  label: string;
  value: string | boolean;
}

interface QuizStep {
  question: string;
  subtext: string;
  type: 'select' | 'multiselect' | 'boolean';
  field: keyof DiscoveryPreferences;
  options: QuizOption[];
}

interface DiscoveryPreferences {
  grocery: string[];
  dietary: string | null;
  budget: string;
  essentials: string[];
  nearCampus: boolean;
  priority: string;
  location: string;
  quality: string;
  [key: string]: string[] | string | boolean | null;
}

export interface DiscoveryQuizResult {
  discovery: {
    dietary: string[];
    grocery: string[];
    restaurant: string[];
    budget: string | string[];
    location: string | string[];
    quality: string | string[];
    essentials: string[];
    favoriteCategories?: string[];
  };
}

interface DiscoverQuizProps {
  userId: string;
  onComplete: (preferences: DiscoveryQuizResult) => void;
  visible: boolean;
}

const DiscoverQuiz: React.FC<DiscoverQuizProps> = ({ userId, onComplete, visible }) => {
  const [preferences, setPreferences] = useState<DiscoveryPreferences>({
    grocery: [],
    dietary: null,
    budget: '',
    essentials: [],
    nearCampus: true,
    priority: '',
    location: '',
    quality: ''
  });

  // Define options for each question
  const groceryOptions = [
    { label: 'Indian', value: 'indian' },
    { label: 'Asian', value: 'asian' },
    { label: 'Mexican', value: 'mexican' },
    { label: 'American', value: 'american' },
    { label: 'Middle Eastern', value: 'middle-eastern' },
    { label: 'Italian', value: 'italian' }
  ];

  const dietaryOptions = [
    { label: 'Vegetarian', value: 'vegetarian' },
    { label: 'Vegan', value: 'vegan' },
    { label: 'Halal', value: 'halal' }
  ];

  const budgetOptions = [
    { label: 'Budget', value: 'budget' },
    { label: 'Mid-range', value: 'mid-range' },
    { label: 'Premium', value: 'premium' }
  ];

  const locationOptions = [
    { label: 'On campus only', value: 'on campus' },
    { label: 'Near campus', value: 'near campus' },
    { label: 'Transit distance', value: 'transit distance' },
    { label: 'Car distance', value: 'car distance' }
  ];

  const qualityOptions = [
    { label: 'Highly rated only', value: 'highly rated' },
    { label: 'Good quality', value: 'good quality' },
    { label: 'Student-recommended', value: 'student-recommended' },
    { label: 'Affordable over quality', value: 'affordable' }
  ];

  const essentialsOptions = [
    { label: 'SIM card / Mobile plan', value: 'sim' },
    { label: 'Bank account', value: 'banking' },
    { label: 'Thrift shopping', value: 'thrift' },
    { label: 'Home essentials', value: 'home' }
  ];

  const handleSelectMulti = (field: keyof DiscoveryPreferences, value: string) => {
    setPreferences(prev => {
      const currentValues = [...(prev[field] as string[] || [])];
      
      if (currentValues.includes(value)) {
        return { ...prev, [field]: currentValues.filter(v => v !== value) };
      } else {
        return { ...prev, [field]: [...currentValues, value] };
      }
    });
  };

  const handleSelectSingle = (field: keyof DiscoveryPreferences, value: string) => {
    setPreferences(prev => ({ ...prev, [field]: value }));
  };

  const savePreferences = async () => {
    try {
      // Format the preferences for saving to user profile
      const discoveryPreferences: DiscoveryQuizResult = {
        discovery: {
          dietary: preferences.dietary === 'none' || !preferences.dietary ? [] : [preferences.dietary],
          grocery: preferences.grocery || [],
          restaurant: preferences.grocery || [], // Use the same preferences for restaurants for now
          budget: preferences.budget || 'budget', // Default to budget-friendly
          location: preferences.location ? [preferences.location] : ['near campus'],
          quality: preferences.quality ? [preferences.quality] : ['highly rated'],
          essentials: preferences.essentials || [],
          favoriteCategories: determineDefaultCategories(preferences)
        }
      };
      
      // Save to Firebase if it's a real user (not a guest)
      if (userId && userId !== 'guest') {
        try {
          await updateUserProfile(userId, { 
            preferences: {
              discovery: discoveryPreferences.discovery
            }
          });
        } catch (error) {
          console.error('Error saving discovery preferences to Firebase:', error);
          // Continue with local preferences even if Firebase update fails
        }
      }
      
      // Notify parent component
      onComplete(discoveryPreferences);
    } catch (error) {
      console.error('Error saving discovery preferences:', error);
      
      // Attempt to complete with minimal preferences in case of error
      const fallbackPreferences: DiscoveryQuizResult = {
        discovery: {
          dietary: [],
          grocery: [],
          restaurant: [],
          budget: 'budget',
          location: ['near campus'],
          quality: ['highly rated'],
          essentials: [],
          favoriteCategories: ['grocery', 'restaurant', 'essentials']
        }
      };
      onComplete(fallbackPreferences);
    }
  };

  // Helper function to determine default favorite categories based on preferences
  const determineDefaultCategories = (prefs: DiscoveryPreferences): string[] => {
    const categories: string[] = [];
    
    // Add grocery if they selected food preferences
    if (prefs.grocery && prefs.grocery.length > 0) {
      categories.push('grocery', 'restaurant');
    }
    
    // Add essentials if they selected any
    if (prefs.essentials && prefs.essentials.length > 0) {
      categories.push('essentials');
    }
    
    // Default: Include all categories
    if (categories.length === 0) {
      return ['grocery', 'restaurant', 'essentials'];
    }
    
    return categories;
  };

  // Render a pill button for selection options
  const renderPillButton = (
    label: string, 
    value: string, 
    field: keyof DiscoveryPreferences, 
    isMulti = false,
    isSelected = false
  ) => {
    return (
      <TouchableOpacity
        key={`${field}-${value}`}
        style={[
          styles.pillButton,
          isSelected && styles.pillButtonSelected
        ]}
        onPress={() => {
          if (isMulti) {
            handleSelectMulti(field, value);
          } else {
            handleSelectSingle(field, value);
          }
        }}
      >
        <Text 
          style={[
            styles.pillButtonText,
            isSelected && styles.pillButtonTextSelected
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
    >
      <SafeAreaView style={styles.modalContainer}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Image 
              source={require('@/assets/images/discovery-quiz.png')} 
              style={styles.headerImage}
              resizeMode="contain"
            />
            <Text style={styles.title}>Discover Preferences Quiz</Text>
          </View>

          {/* Groceries Question */}
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>What kind of groceries do you buy?</Text>
            <View style={styles.optionsContainer}>
              {groceryOptions.map(option => renderPillButton(
                option.label, 
                option.value as string, 
                'grocery', 
                true,
                preferences.grocery.includes(option.value as string)
              ))}
            </View>
          </View>

          {/* Dietary Question */}
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>Dietary preferences?</Text>
            <View style={styles.optionsContainer}>
              {dietaryOptions.map(option => renderPillButton(
                option.label, 
                option.value as string, 
                'dietary', 
                false,
                preferences.dietary === option.value
              ))}
            </View>
          </View>

          {/* Budget Question */}
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>Preferred price range?</Text>
            <View style={styles.optionsContainer}>
              {budgetOptions.map(option => renderPillButton(
                option.label, 
                option.value as string, 
                'budget', 
                false,
                preferences.budget === option.value
              ))}
            </View>
          </View>

          {/* Location Question */}
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>How important is location to you?</Text>
            <View style={styles.optionsContainer}>
              {locationOptions.map(option => renderPillButton(
                option.label, 
                option.value as string, 
                'location', 
                false,
                preferences.location === option.value
              ))}
            </View>
          </View>

          {/* Quality Question */}
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>What quality level are you looking for?</Text>
            <View style={styles.optionsContainer}>
              {qualityOptions.map(option => renderPillButton(
                option.label, 
                option.value as string, 
                'quality', 
                false,
                preferences.quality === option.value
              ))}
            </View>
          </View>

          {/* Essentials Question */}
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>Which of these local services do you need?</Text>
            <View style={styles.optionsContainer}>
              {essentialsOptions.map(option => renderPillButton(
                option.label, 
                option.value as string, 
                'essentials', 
                true,
                (preferences.essentials || []).includes(option.value as string)
              ))}
            </View>
          </View>

          <TouchableOpacity 
            style={styles.saveButton}
            onPress={savePreferences}
          >
            <Text style={styles.saveButtonText}>Save Preferences</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#f0f4f9',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  headerImage: {
    width: 120,
    height: 120,
    marginVertical: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 10,
  },
  questionContainer: {
    marginHorizontal: 16,
    marginBottom: 24,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#2c3e50',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  pillButton: {
    backgroundColor: '#f1f5f9',
    borderRadius: 50,
    paddingHorizontal: 16,
    paddingVertical: 10,
    margin: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pillButtonSelected: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: '#3b82f6',
  },
  pillButtonText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500',
  },
  pillButtonTextSelected: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default DiscoverQuiz;
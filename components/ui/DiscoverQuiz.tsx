import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  Platform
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
  [key: string]: string[] | string | boolean | null;
}

export interface DiscoveryQuizResult {
  discovery: {
    dietary: string[];
    grocery: string[];
    budget: string;
    essentials: string[];
    nearCampus: boolean;
    priority: string;
  };
}

interface DiscoverQuizProps {
  userId: string;
  onComplete: (preferences: DiscoveryQuizResult) => void;
  visible: boolean;
}

const DiscoverQuiz: React.FC<DiscoverQuizProps> = ({ userId, onComplete, visible }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [preferences, setPreferences] = useState<DiscoveryPreferences>({
    grocery: [],
    dietary: null,
    budget: '',
    essentials: [],
    nearCampus: true,
    priority: ''
  });

  // Define quiz steps
  const steps: QuizStep[] = [
    {
      question: 'What kind of groceries do you usually buy?',
      subtext: 'This helps us recommend stores with the items you care about.',
      type: 'multiselect',
      field: 'grocery',
      options: [
        { label: 'Indian', value: 'indian' },
        { label: 'Asian (Chinese, Korean, Japanese)', value: 'asian' },
        { label: 'Mexican', value: 'mexican' },
        { label: 'American', value: 'american' },
        { label: 'Organic / Vegan', value: 'organic' },
        { label: 'Budget / Thrift stores', value: 'budget' }
      ]
    },
    {
      question: 'Do you have any dietary preferences?',
      subtext: 'For personalized restaurant and grocery suggestions.',
      type: 'select',
      field: 'dietary',
      options: [
        { label: 'Vegetarian', value: 'vegetarian' },
        { label: 'Vegan', value: 'vegan' },
        { label: 'Halal', value: 'halal' },
        { label: 'No preference', value: 'none' }
      ]
    },
    {
      question: 'What\'s your preferred price range for essentials & food?',
      subtext: 'So we can find places that fit your budget.',
      type: 'select',
      field: 'budget',
      options: [
        { label: '💸 Budget (thrift, student-friendly)', value: 'Budget' },
        { label: '💵 Mid-range (mix of affordable + good quality)', value: 'Medium' },
        { label: '💎 Premium (organic, brand-focused)', value: 'Premium' }
      ]
    },
    {
      question: 'Which of these local services do you plan to set up soon?',
      subtext: 'We\'ll help you discover the best nearby options.',
      type: 'multiselect',
      field: 'essentials',
      options: [
        { label: 'SIM card / Mobile plan', value: 'sim' },
        { label: 'Bank account', value: 'banking' },
        { label: 'Thrift shopping (clothes, furniture)', value: 'thrift' },
        { label: 'Home essentials (kitchen, bedding, etc.)', value: 'home' }
      ]
    },
    {
      question: 'Would you like Discover to prioritize places near campus?',
      subtext: 'We\'ll highlight locations within walking distance.',
      type: 'boolean',
      field: 'nearCampus',
      options: [
        { label: 'Yes', value: true },
        { label: 'No', value: false }
      ]
    },
    {
      question: 'What\'s more important to you when discovering a place?',
      subtext: 'This helps us customize your results.',
      type: 'select',
      field: 'priority',
      options: [
        { label: '👍 Student-reviewed', value: 'student-reviewed' },
        { label: '🌟 Highly rated (4.5+)', value: 'highly-rated' },
        { label: '💰 Affordable', value: 'affordable' },
        { label: '📍 Close to me', value: 'nearby' }
      ]
    }
  ];

  const handleSelect = (field: keyof DiscoveryPreferences, value: string | boolean, isMultiSelect = false) => {
    if (isMultiSelect) {
      // For multiselect, toggle the value in array
      setPreferences(prev => {
        const currentValues = [...(prev[field] as string[] || [])];
        const stringValue = value as string;
        
        if (currentValues.includes(stringValue)) {
          return { ...prev, [field]: currentValues.filter(v => v !== stringValue) };
        } else {
          return { ...prev, [field]: [...currentValues, stringValue] };
        }
      });
    } else {
      // For single select, just set the value
      setPreferences(prev => ({ ...prev, [field]: value }));
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Last step, save preferences
      savePreferences();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const savePreferences = async () => {
    try {
      // Format the preferences for saving to user profile
      const discoveryPreferences: DiscoveryQuizResult = {
        discovery: {
          dietary: preferences.dietary === 'none' || !preferences.dietary ? [] : [preferences.dietary],
          grocery: preferences.grocery,
          budget: preferences.budget || 'Medium',
          essentials: preferences.essentials,
          nearCampus: !!preferences.nearCampus,
          priority: preferences.priority || 'highly-rated'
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
        }
      }
      
      // Notify parent component
      onComplete(discoveryPreferences);
    } catch (error) {
      console.error('Error saving discovery preferences:', error);
    }
  };

  const renderCurrentStep = () => {
    const step = steps[currentStep];
    const isMultiSelect = step.type === 'multiselect';
    
    return (
      <View style={styles.stepContainer}>
        <Text style={styles.question}>{step.question}</Text>
        <Text style={styles.subtext}>{step.subtext}</Text>
        
        <View style={styles.optionsContainer}>
          {step.options.map((option, index) => {
            const fieldValue = preferences[step.field];
            
            // Check if option is selected based on field type
            const isSelected = isMultiSelect 
              ? Array.isArray(fieldValue) && fieldValue.includes(option.value as string)
              : fieldValue === option.value;
              
            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.optionButton,
                  isSelected && styles.selectedOption
                ]}
                onPress={() => handleSelect(step.field, option.value, isMultiSelect)}
              >
                {isSelected && (
                  <View style={styles.checkmark}>
                    <Ionicons name="checkmark" size={16} color="white" />
                  </View>
                )}
                <Text style={[
                  styles.optionText,
                  isSelected && styles.selectedOptionText
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Discover Preferences</Text>
          <Text style={styles.headerSubtitle}>Step {currentStep + 1} of {steps.length}</Text>
        </View>
        
        <ScrollView style={styles.content}>
          {renderCurrentStep()}
        </ScrollView>
        
        <View style={styles.footer}>
          {currentStep > 0 && (
            <TouchableOpacity 
              style={styles.backButton} 
              onPress={prevStep}
            >
              <Ionicons name="arrow-back" size={20} color={colors.primary} />
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity 
            style={styles.nextButton}
            onPress={nextStep}
          >
            <Text style={styles.nextButtonText}>
              {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
            </Text>
            {currentStep < steps.length - 1 && (
              <Ionicons name="arrow-forward" size={20} color="white" />
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? spacing.md : spacing.xl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: 16,
    color: colors.gray600,
  },
  content: {
    flex: 1,
  },
  stepContainer: {
    padding: spacing.lg,
  },
  question: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.sm,
  },
  subtext: {
    fontSize: 16,
    color: colors.gray600,
    marginBottom: spacing.lg,
  },
  optionsContainer: {
    marginTop: spacing.md,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.sm,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  selectedOption: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  optionText: {
    fontSize: 16,
    color: colors.gray800,
  },
  selectedOptionText: {
    color: colors.primary,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  backButtonText: {
    marginLeft: spacing.xs,
    fontSize: 16,
    color: colors.primary,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
    marginRight: spacing.xs,
  },
});

export default DiscoverQuiz; 
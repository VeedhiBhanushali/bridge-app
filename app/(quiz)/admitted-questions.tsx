import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Platform,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { db, auth, logUserActivity } from '@/lib/firebase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, shadows } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import AsyncStorage from '@react-native-async-storage/async-storage';

const housingOptions = [
  'On-campus dorm',
  'On-campus apartment',
  'Off-campus apartment',
  'Not decided',
];

const foodPreferences = ['Meal plan', 'Cook', 'Mix of both'];

const budgetRanges = [
  'Under $800',
  '$800 - $1200',
  '$1200 - $1600',
  'Above $1600',
];

type School = {
  name: string;
  selected: boolean;
};

// Define types for preferences
type CommunityPreference = string;
type HousingPreference = string;
type ClubInterest = string;

// Type for form data
interface AdmittedFormData {
  arrivalDate: Date;
  meetIndianStudents: boolean;
  wantRoommateHelp: boolean;
  wantsOnCampusJob: boolean;
  wantsAcademicHelp: boolean;
  monthlyBudget: number;
  wantsBridgeBuddy: boolean;
  interestedInClubs: boolean;
  selectedCommunities: CommunityPreference[];
  selectedHousing: HousingPreference[];
  selectedClubInterests: ClubInterest[];
  degreeType: 'UG' | 'MS' | 'PhD';
}

export default function AdmittedQuestionsScreen() {
  const { user, hasStoredUser, storedUserId } = useAuth();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAdditionalPreferences, setShowAdditionalPreferences] = useState(false);
  
  // Initialize form with defaults
  const [formData, setFormData] = useState<AdmittedFormData>({
    arrivalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    meetIndianStudents: false,
    wantRoommateHelp: false,
    wantsOnCampusJob: false,
    wantsAcademicHelp: false,
    monthlyBudget: 1200,
    wantsBridgeBuddy: false,
    interestedInClubs: false,
    selectedCommunities: [],
    selectedHousing: [],
    selectedClubInterests: [],
    degreeType: 'UG', // Start with UG but we'll update this from actual data
  });
  
  // Helper function to load existing preferences
  const loadExistingPreferences = async () => {
    // First try to get degree type from student info
    try {
      const studentInfoStr = await AsyncStorage.getItem('studentInfo');
      if (studentInfoStr) {
        const studentInfo = JSON.parse(studentInfoStr);
        console.log('Found student info in AsyncStorage:', studentInfo);
        
        let degreeType: 'UG' | 'MS' = 'UG';
        
        // Map degree level correctly
        if (studentInfo.degreeLevel) {
          if (studentInfo.degreeLevel === 'undergraduate') {
            degreeType = 'UG';
          } else if (studentInfo.degreeLevel === 'graduate') {
            degreeType = 'MS';
          }
        }
        
        // Update form with just the degree type for now
        setFormData(prev => ({ ...prev, degreeType }));
      }
    } catch (err) {
      console.error('Error loading student info from AsyncStorage:', err);
    }
    
    // Try to load from AsyncStorage first for quick display
    try {
      const savedPrefsJson = await AsyncStorage.getItem('admittedPreferences');
      if (savedPrefsJson) {
        const savedPrefs = JSON.parse(savedPrefsJson);
        console.log('Found saved admitted preferences in AsyncStorage');
        
        // Convert stored date string back to Date object
        if (savedPrefs.arrivalDate) {
          savedPrefs.arrivalDate = new Date(savedPrefs.arrivalDate);
        }
        
        setFormData(prev => ({ ...prev, ...savedPrefs }));
      }
    } catch (err) {
      console.error('Error loading preferences from AsyncStorage:', err);
    }
    
    // If we have a Firebase user, try to load from Firestore
    if (user) {
      try {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists() && userDoc.data().preferences) {
          const firestorePrefs = userDoc.data().preferences;
          console.log('Found user preferences in Firestore');
          
          // Convert stored date string back to Date object
          if (firestorePrefs.arrivalDate) {
            firestorePrefs.arrivalDate = new Date(firestorePrefs.arrivalDate);
          }
          
          // Update form with Firestore data
          setFormData(prev => ({ ...prev, ...firestorePrefs }));
        }
      } catch (error) {
        console.error('Error loading preferences from Firestore:', error);
      }
    }
  };
  
  // Check for authentication on component mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('AdmittedQuestions - Current auth state:', {
          firebaseUser: user ? user.uid : 'null',
          hasStoredUser,
          storedUserId: await AsyncStorage.getItem('currentUserId') || 'null'
        });
        
        // Check for stored user data in AsyncStorage
        const storedUserData = await AsyncStorage.getItem('userData');
        console.log('Stored user in AsyncStorage:', storedUserData || 'null');
      } catch (error) {
        console.error('Error checking authentication:', error);
      }
    };
    
    checkAuth();
  }, [user, hasStoredUser, storedUserId]);
  
  // Load any existing preferences on mount
  useEffect(() => {
    loadExistingPreferences();
  }, [user]);

  // Helper to save preferences to AsyncStorage
  const saveToAsyncStorage = async () => {
    try {
      // Format date to string for storage
      const dataToStore = {
        ...formData,
        arrivalDate: formData.arrivalDate.toISOString(),
      };
      
      await AsyncStorage.setItem('admittedPreferences', JSON.stringify(dataToStore));
      await AsyncStorage.setItem('selectedStage', 'ADMITTED');
      
      // Mark the admitted quiz as completed
      await AsyncStorage.setItem('admittedQuizCompleted', 'true');
      
      console.log('Preferences saved to AsyncStorage');
      return true;
    } catch (error) {
      console.error('Error saving to AsyncStorage:', error);
      return false;
    }
  };

  // Handle save button press
  const handleSave = async () => {
    // Prevent double submission
    if (isSaving) return;
    setIsSaving(true);
    
    try {
      // Always save to AsyncStorage first
      await saveToAsyncStorage();
      
      // Get stored user ID
      const storedUserId = await AsyncStorage.getItem('currentUserId');
      
      // First check if user is already authenticated with Firebase
      if (user) {
        console.log('User is authenticated with Firebase, saving to Firestore');
        
        // User is authenticated - save to Firestore
        const userRef = doc(db, 'users', user.uid);
        
        // Format the data for Firestore
        const dataToSave = {
          stage: 'ADMITTED',
          preferences: {
            ...formData,
            arrivalDate: formData.arrivalDate.toISOString(),
          },
          updatedAt: new Date(),
        };
        
        // Check if user document exists
        const userDoc = await getDoc(userRef);
        
        if (!userDoc.exists()) {
          console.log('User document does not exist - creating new document');
          await setDoc(userRef, {
            id: user.uid,
            ...dataToSave,
            createdAt: new Date(),
          });
        } else {
          // Update existing document
          await updateDoc(userRef, dataToSave);
        }
        
        // Log activity for ML training
        await logUserActivity(user.uid, 'feature_use', {
          feature: 'preferences_saved',
          stage: 'ADMITTED',
          timestamp: new Date()
        });
        
        console.log('Preferences saved successfully to Firestore');
        
        // Navigate directly to admitted dashboard
        router.push('/(admitted)');
        return;
      } else if (storedUserId) {
        // User has a stored ID but not authenticated with Firebase
        console.log('Found stored user ID, attempting to save to Firestore:', storedUserId);
        
        try {
          const userRef = doc(db, 'users', storedUserId);
          
          // Format the data for Firestore
          const dataToSave = {
            stage: 'ADMITTED',
            preferences: {
              ...formData,
              arrivalDate: formData.arrivalDate.toISOString(),
            },
            updatedAt: new Date(),
          };
          
          // Attempt to update the document
          await updateDoc(userRef, dataToSave);
          console.log('Preferences saved to Firestore using stored ID');
        } catch (firestoreError) {
          console.error('Error saving to Firestore with stored ID:', firestoreError);
          // Continue anyway, since we already saved to AsyncStorage
        }
        
        // Navigate to admitted dashboard
        router.push('/(admitted)');
        return;
      }
      
      // If we get here, the user is not authenticated at all
      console.log('No authentication found, showing login prompt');
      Alert.alert(
        'Authentication Required',
        'Your preferences have been saved locally. Would you like to create an account to sync your data across devices?',
        [
          { 
            text: 'Create Account', 
            onPress: () => router.push('/login')
          },
          {
            text: 'Continue Without Account',
            onPress: () => router.push('/(admitted)')
          }
        ]
      );
    } catch (error) {
      console.error('Error saving preferences:', error);
      Alert.alert(
        'Error',
        'Failed to save your preferences. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSaving(false);
    }
  };

  const SwitchOption = ({ label, value, onChange, icon }: {
    label: string;
    value: boolean;
    onChange: (value: boolean) => void;
    icon: keyof typeof Ionicons.glyphMap;
  }) => (
    <View style={styles.switchContainer}>
      <View style={styles.switchLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <Text style={styles.switchLabel}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.gray200, true: colors.primary }}
        ios_backgroundColor={colors.gray200}
      />
    </View>
  );

  const OptionCard = ({ option, selected, onPress, icon }: {
    option: string;
    selected: boolean;
    onPress: () => void;
    icon: keyof typeof Ionicons.glyphMap;
  }) => (
    <TouchableOpacity
      style={[
        styles.optionCard,
        selected && styles.optionCardSelected,
      ]}
      onPress={onPress}
    >
      <Ionicons 
        name={icon} 
        size={24} 
        color={selected ? colors.white : colors.primary}
        style={styles.optionIcon}
      />
      <Text
        style={[
          styles.optionText,
          selected && styles.optionTextSelected,
        ]}
      >
        {option}
      </Text>
    </TouchableOpacity>
  );

  const EventTypeOption = ({ label, checked, onToggle }: {
    label: string;
    checked: boolean;
    onToggle: () => void;
  }) => (
    <TouchableOpacity 
      style={styles.eventTypeOption}
      onPress={onToggle}
    >
      <Ionicons 
        name={checked ? "checkmark-circle" : "checkmark-circle-outline"} 
        size={22} 
        color={checked ? colors.primary : colors.gray400} 
      />
      <Text style={[styles.eventTypeLabel, checked && styles.eventTypeLabelSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const toggleCommunity = (community: CommunityPreference) => {
    setFormData(prev => {
      if (prev.selectedCommunities.includes(community)) {
        return {
          ...prev,
          selectedCommunities: prev.selectedCommunities.filter(c => c !== community)
        };
    } else {
        return {
          ...prev,
          selectedCommunities: [...prev.selectedCommunities, community]
        };
    }
    });
  };

  const toggleHousing = (housing: HousingPreference) => {
    setFormData(prev => {
      if (prev.selectedHousing.includes(housing)) {
        return {
          ...prev,
          selectedHousing: prev.selectedHousing.filter(h => h !== housing)
        };
    } else {
        return {
          ...prev,
          selectedHousing: [...prev.selectedHousing, housing]
        };
    }
    });
  };

  const toggleClubInterest = (clubType: ClubInterest) => {
    setFormData(prev => {
      if (prev.selectedClubInterests.includes(clubType)) {
        return {
          ...prev,
          selectedClubInterests: prev.selectedClubInterests.filter(c => c !== clubType)
        };
    } else {
        return {
          ...prev,
          selectedClubInterests: [...prev.selectedClubInterests, clubType]
        };
    }
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={28} color={colors.gray900} />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Welcome to your new journey!</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Image
          source={require('@/assets/images/admitted-quiz.png')}
          style={styles.headerImage}
          resizeMode="cover"
        />

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>When will you arrive?</Text>
          <TouchableOpacity
            style={styles.dateInput} 
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateInputText}>
              {formData.arrivalDate.toLocaleDateString(undefined, {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
            <Ionicons name="chevron-forward" size={24} color={colors.gray400} />
          </TouchableOpacity>
          {showDatePicker && (
            Platform.OS === 'ios' ? (
            <DateTimePicker
              value={formData.arrivalDate}
              mode="date"
                display="inline"
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                if (selectedDate) {
                    setFormData(prev => ({ ...prev, arrivalDate: selectedDate }));
                }
              }}
              style={styles.datePicker}
            />
            ) : (
              <DateTimePicker
                value={formData.arrivalDate}
                mode="date"
                display="default"
                minimumDate={new Date()}
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setFormData(prev => ({ ...prev, arrivalDate: selectedDate }));
                  }
                }}
              />
            )
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Housing Options</Text>
          <Text style={styles.sectionSubtitle}>Select your monthly budget and preferences</Text>
          <Slider
            style={{width: '100%', height: 40}}
            minimumValue={500}
            maximumValue={3000}
            step={100}
            value={formData.monthlyBudget}
            onValueChange={(value: number) => setFormData(prev => ({ ...prev, monthlyBudget: value }))}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.gray200}
          />
         <Text style={styles.budgetText}>${formData.monthlyBudget}</Text>
          {/* <TouchableOpacity
            style={styles.findOptionButton}
            onPress={() => setShowAdditionalPreferences(!showAdditionalPreferences)}
          >
            <Text style={styles.findOptionButtonText}>Find Your Perfect Option</Text>
          </TouchableOpacity>
          {showAdditionalPreferences && (
            <View style={styles.additionalPreferences}>
              <OptionCard
                option="On-campus"
                selected={formData.housing === 'On-campus'}
                onPress={() => setFormData({ ...formData, housing: 'On-campus' })}
                icon="home-outline"
              />
              <OptionCard
                option="Off-campus"
                selected={formData.housing === 'Off-campus'}
                onPress={() => setFormData({ ...formData, housing: 'Off-campus' })}
                icon="home-outline"
              />
              <OptionCard
                option="AC"
                selected={formData.housing === 'AC'}
                onPress={() => setFormData({ ...formData, housing: 'AC' })}
                icon="snow-outline"
              />
              <OptionCard
                option="Non-AC"
                selected={formData.housing === 'Non-AC'}
                onPress={() => setFormData({ ...formData, housing: 'Non-AC' })}
                icon="sunny-outline"
              />
              <OptionCard
                option="Apartment"
                selected={formData.housing === 'Apartment'}
                onPress={() => setFormData({ ...formData, housing: 'Apartment' })}
                icon="business-outline"
              />
              <OptionCard
                option="Social Options"
                selected={formData.housing === 'Social Options'}
                onPress={() => setFormData({ ...formData, housing: 'Social Options' })}
                icon="people-outline"
              />
            </View> 
          )} */}
        </View> 

        


        <View style={[styles.formGroup, styles.preferencesCard]}>
          <Text style={styles.sectionTitle}>Additional Preferences</Text>
          <SwitchOption
            label="Bridge Buddy / Mentorship"
            value={formData.wantsBridgeBuddy}
            onChange={(value) => setFormData(prev => ({ ...prev, wantsBridgeBuddy: value }))}
            icon="people-circle-outline"
          />
          {formData.wantsBridgeBuddy && (
            <View style={styles.eventPreferencesContainer}>
              <Text style={styles.eventPreferencesTitle}>Would you like a student mentor to help you get started?</Text>
              <Text style={styles.infoText}>👉 Triggers mentor matching or "Bridge Buddy" feature post-arrival</Text>
            </View>
          )}
          
          <SwitchOption
            label="Student Organizations Preview"
            value={formData.interestedInClubs}
            onChange={(value) => setFormData(prev => ({ ...prev, interestedInClubs: value }))}
            icon="people-outline"
          />
          {formData.interestedInClubs && (
            <View style={styles.eventPreferencesContainer}>
              <Text style={styles.eventPreferencesTitle}>Which organizations would you like to learn more about?</Text>
              {[
                'Student Government',
                'Fraternities',
                'Sororities',
                'Business Fraternities',
                'Engineering Fraternities',
                'Professional Clubs',
                'Social Clubs'
              ].map((clubType) => (
                <EventTypeOption
                  key={clubType}
                  label={clubType}
                  checked={formData.selectedClubInterests.includes(clubType)}
                  onToggle={() => toggleClubInterest(clubType)}
                />
              ))}
              <Text style={styles.infoText}>👉 Get sneak peeks and early information about student organizations</Text>
            </View>
          )}
          
          <SwitchOption
            label="Connect with Indian students"
            value={formData.meetIndianStudents}
            onChange={(value) => setFormData(prev => ({ ...prev, meetIndianStudents: value }))}
            icon="people-outline"
          />
          {formData.meetIndianStudents && (
            <View style={styles.eventPreferencesContainer}>
              <Text style={styles.eventPreferencesTitle}>Which cultural communities would you like to be part of?</Text>
              {['Hindi-speaking', 'South Indian (Tamil, Telugu, Malayalam)', 'Punjabi/North Indian', 'Mixed / Open to all'].map((community) => (
                <EventTypeOption
                  key={community}
                  label={community}
                  checked={formData.selectedCommunities.includes(community)}
                  onToggle={() => toggleCommunity(community)}
                />
              ))}
              <Text style={styles.infoText}>👉 Powers Feed recommendations, community chat invites</Text>
            </View>
          )}
          <SwitchOption
            label="Help finding roommates"
            value={formData.wantRoommateHelp}
            onChange={(value) => setFormData(prev => ({ ...prev, wantRoommateHelp: value }))}
            icon="home-outline"
          />
          {formData.wantRoommateHelp && (
            <View style={styles.eventPreferencesContainer}>
              <Text style={styles.eventPreferencesTitle}>What type of housing are you looking for?</Text>
              {['Private room', 'Shared room', 'Female-only housing', 'Furnished only', 'Near campus preferred'].map((housing) => (
                <EventTypeOption
                  key={housing}
                  label={housing}
                  checked={formData.selectedHousing.includes(housing)}
                  onToggle={() => toggleHousing(housing)}
                />
              ))}
              <Text style={styles.infoText}>👉 Powers roommate recommendations, housing posts, timeline guidance respectively</Text>
            </View>
          )}
          <SwitchOption
            label="On-campus job interest"
            value={formData.wantsOnCampusJob}
            onChange={(value) => setFormData(prev => ({ ...prev, wantsOnCampusJob: value }))}
            icon="briefcase-outline"
          />
          <SwitchOption
            label="Academic guidance"
            value={formData.wantsAcademicHelp}
            onChange={(value) => setFormData(prev => ({ ...prev, wantsAcademicHelp: value }))}
            icon="school-outline"
          />
          
        </View>
        <TouchableOpacity 
          style={[
            styles.submitButton,
            isSaving && styles.submitButtonDisabled
          ]} 
          onPress={handleSave}
          disabled={isSaving}
        >
          <Text style={styles.submitButtonText}>
            {isSaving ? 'Saving...' : 'Continue'}
          </Text>
          <Ionicons name="arrow-forward-outline" size={20} color={colors.white} style={styles.submitIcon} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: spacing.sm,
    padding: spacing.xs,
    marginLeft: -spacing.xs,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 2,
  },
  headerImage: {
    width: '100%',
    height: 200,
    marginBottom: spacing.lg,
  },
  scrollView: {
    flex: 1,
    padding: spacing.lg,
  },
  formGroup: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.lg,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: colors.gray600,
    marginBottom: spacing.md,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gray200,
    ...shadows.sm,
  },
  dateInputText: {
    flex: 1,
    fontSize: 17,
    color: colors.gray900,
  },
  datePicker: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: 8,
    overflow: 'hidden',
    width: '100%',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  optionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.sm,
  },
  optionCardSelected: {
    backgroundColor: colors.primary,
  },
  optionIcon: {
    marginBottom: spacing.md,
  },
  optionText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.gray900,
    textAlign: 'center',
  },
  optionTextSelected: {
    color: colors.white,
  },
  preferencesCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    ...shadows.sm,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  switchLabel: {
    fontSize: 16,
    color: colors.gray900,
    flex: 1,
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.lg,
    padding: spacing.md,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
  submitIcon: {
    marginLeft: spacing.xs,
  },
  section: {
    marginTop: spacing.xl,
    padding: spacing.lg,
  },
  budgetText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginTop: spacing.md,
  },
  findOptionButton: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  findOptionButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  additionalPreferences: {
    marginTop: spacing.md,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderRadius: 12,
    padding: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  eventTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  eventTypeLabel: {
    fontSize: 16,
    color: colors.gray900,
    marginLeft: spacing.md,
  },
  eventTypeLabelSelected: {
    color: colors.primary,
  },
  eventPreferencesContainer: {
    marginTop: spacing.md,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderRadius: 12,
    padding: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  eventPreferencesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.md,
  },
  infoText: {
    fontSize: 14,
    color: colors.gray600,
  },
  submitButtonDisabled: {
    backgroundColor: colors.gray400,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
}); 
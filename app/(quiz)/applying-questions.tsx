import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Platform,
  Dimensions,
  Modal,
  Image,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, shadows } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const countries = [
  'India',
  'China',
  'South Korea',
  'Vietnam',
  'Taiwan',
  'Japan',
  'Indonesia',
  'Malaysia',
  'Philippines',
  'Thailand',
  'Bangladesh',
  'Nepal',
  'Pakistan',
  'Sri Lanka',
  'Other',
];

const degreeTypes = ['UG', 'MS'];

const challenges = [
  { label: 'Finding the right university', icon: 'school-outline' },
  { label: 'Test preparation', icon: 'book-outline' },
  { label: 'Visa process', icon: 'document-text-outline' },
  { label: 'Financial planning', icon: 'wallet-outline' },
  { label: 'Application essays', icon: 'create-outline' },
  { label: 'Recommendation letters', icon: 'mail-outline' },
];

export default function ApplyingQuestionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [formData, setFormData] = useState<{
    country: string;
    degreeType: 'UG' | 'MS';
    major: string;
    moveDate: Date;
    selectedChallenges: string[];
    checklistStyle: string;
    facingChallenges: boolean;
  }>({
    country: '',
    degreeType: 'UG',
    major: '',
    moveDate: new Date(),
    selectedChallenges: [] as string[],
    checklistStyle: '',
    facingChallenges: false,
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const handleSave = async () => {
    try {
      console.log('Saving form data:', formData);
      console.log('Current user:', user);
      
      // First save preferences to AsyncStorage for persistence
      const prefsToStore = {
        ...formData,
        moveDate: formData.moveDate.toISOString(),
      };
      
      await AsyncStorage.setItem('applyingPreferences', JSON.stringify(prefsToStore));
      await AsyncStorage.setItem('selectedStage', 'APPLYING');
      // Mark the applying quiz as completed
      await AsyncStorage.setItem('applyingQuizCompleted', 'true');
      console.log('Preferences saved to AsyncStorage');
      
      // If we have a Firebase user, save to Firestore
      if (user) {
        console.log('User is authenticated with Firebase, saving to Firestore');
        
        // User is authenticated - save to Firestore
        const userRef = doc(db, 'users', user.uid);
        
        // Check if user document already exists
        const existingDoc = await getDoc(userRef);
        
        // Format the data for Firestore
        const userData = {
          id: user.uid,
          email: user.email,
          name: user.displayName || 'New User',
          stage: 'APPLYING',
          preferences: {
            ...formData,
            degreeType: formData.degreeType,
            moveDate: formData.moveDate.toISOString(),
          },
          updatedAt: new Date(),
          profileCompletion: {
            APPLYING: {},
            ADMITTED: {},
            STUDYING: {},
            CPT: {}
          }
        };
        
        // If document exists, merge with existing data
        if (existingDoc.exists()) {
          const existingData = existingDoc.data();
          console.log('Found existing user document, merging data');
          
          // Merge profileCompletion to not lose existing items
          if (existingData.profileCompletion) {
            userData.profileCompletion = {
              ...existingData.profileCompletion,
              ...userData.profileCompletion
            };
          }
          
          // Preserve other important fields
          if (existingData.studentInfo) {
            (userData as any).studentInfo = existingData.studentInfo;
          }
        }
        
        console.log('Saving user data:', userData);
        console.log('Saving to UID:', user.uid);
        
        // Save to Firestore
        await setDoc(userRef, userData);
        console.log('User data saved successfully to Firestore');
        
        // Navigate directly to applying dashboard
        router.replace('/(applying)');
        return;
      }
      
      // Get stored user ID
      const storedUserId = await AsyncStorage.getItem('currentUserId');
      
      if (storedUserId) {
        // User has a stored ID but not authenticated with Firebase
        console.log('Found stored user ID, attempting to save to Firestore:', storedUserId);
        
        try {
          // Get stored user data for email and name if available
          let userEmail = '';
          let userName = 'New User';
          
          const storedUserDataStr = await AsyncStorage.getItem('userData');
          if (storedUserDataStr) {
            try {
              const storedUserData = JSON.parse(storedUserDataStr);
              userEmail = storedUserData.email || '';
              userName = storedUserData.displayName || 'New User';
              console.log('Retrieved stored user email:', userEmail);
            } catch (parseError) {
              console.error('Error parsing stored user data:', parseError);
            }
          }
          
          const userRef = doc(db, 'users', storedUserId);
          
          // Check if user document already exists
          const existingDoc = await getDoc(userRef);
          
          // Format the data for Firestore
          const userData = {
            id: storedUserId,
            email: userEmail,
            name: userName,
            stage: 'APPLYING',
            preferences: {
              ...formData,
              degreeType: formData.degreeType,
              moveDate: formData.moveDate.toISOString(),
            },
            updatedAt: new Date(),
            profileCompletion: {
              APPLYING: {},
              ADMITTED: {},
              STUDYING: {},
              CPT: {}
            }
          };
          
          // If document exists, merge with existing data
          if (existingDoc.exists()) {
            const existingData = existingDoc.data();
            console.log('Found existing user document, merging data');
            
            // Merge profileCompletion to not lose existing items
            if (existingData.profileCompletion) {
              userData.profileCompletion = {
                ...existingData.profileCompletion,
                ...userData.profileCompletion
              };
            }
            
            // Preserve other important fields
            if (existingData.studentInfo) {
              (userData as any).studentInfo = existingData.studentInfo;
            }
          }
          
          // Attempt to update the document
          await setDoc(userRef, userData);
          console.log('Preferences saved to Firestore using stored ID');
        } catch (firestoreError) {
          console.error('Error saving to Firestore with stored ID:', firestoreError);
          // Log specific error details for debugging
          if (firestoreError instanceof Error) {
            console.error('Error message:', firestoreError.message);
            console.error('Error stack:', firestoreError.stack);
          }
          console.log('Will continue with AsyncStorage data only');
          // Continue anyway, since we already saved to AsyncStorage
        }
        
        // Navigate to applying dashboard
        router.replace('/(applying)');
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
            onPress: () => router.replace('/(applying)')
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
    }
  };

  const toggleChallenge = (challenge: string) => {
    setFormData(prev => ({
      ...prev,
      selectedChallenges: prev.selectedChallenges.includes(challenge)
        ? prev.selectedChallenges.filter(c => c !== challenge)
        : [...prev.selectedChallenges, challenge],
    }));
  };

  const handleDegreeTypeSelect = (type: string) => {
    // Validate that type is one of the allowed values
    if (type !== 'UG' && type !== 'MS') {
      console.error('Invalid degree type selected:', type);
      return;
    }
    
    // Type is now guaranteed to be either 'UG' or 'MS'
    const degreeType = type as 'UG' | 'MS';
    
    console.log('Selected degree type:', degreeType); 
    setFormData({ ...formData, degreeType });
  };

  const renderCountryPicker = () => {
    if (Platform.OS === 'ios') {
      return (
        <>
          <TouchableOpacity
            style={styles.dropdownButton}
            onPress={() => setShowCountryPicker(true)}
          >
            <Ionicons name="flag-outline" size={24} color={colors.primary} style={styles.dropdownIcon} />
            <Text style={[styles.dropdownButtonText, !formData.country && styles.placeholderText]}>
              {formData.country || 'Select your country'}
            </Text>
            <Ionicons name="chevron-down-outline" size={24} color={colors.gray400} />
          </TouchableOpacity>

          <Modal
            visible={showCountryPicker}
            animationType="slide"
            transparent={true}
          >
            <TouchableOpacity 
              style={styles.modalOverlay}
              activeOpacity={1}
              onPress={() => setShowCountryPicker(false)}
            >
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Select Country</Text>
                  <TouchableOpacity 
                    onPress={() => setShowCountryPicker(false)}
                    style={styles.modalButton}
                  >
                    <Text style={styles.modalButtonText}>Done</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={formData.country}
                    onValueChange={(value) => {
                      setFormData({ ...formData, country: value });
                    }}
                    itemStyle={styles.pickerItem}
                  >
                    <Picker.Item 
                      label="Select your country" 
                      value="" 
                      color={colors.gray400}
                    />
                    {countries.map((country) => (
                      <Picker.Item 
                        key={country} 
                        label={country} 
                        value={country}
                        color={colors.gray900}
                      />
                    ))}
                  </Picker>
                </View>
              </View>
            </TouchableOpacity>
          </Modal>
        </>
      );
    }

    return (
      <View style={styles.androidDropdownContainer}>
        <View style={styles.dropdownButton}>
          <Ionicons name="flag-outline" size={24} color={colors.primary} style={styles.dropdownIcon} />
          <Picker
            selectedValue={formData.country}
            onValueChange={(value) => setFormData({ ...formData, country: value })}
            style={styles.androidPicker}
            dropdownIconColor={colors.gray400}
          >
            <Picker.Item 
              label="Select your country" 
              value="" 
              style={styles.pickerPlaceholder}
            />
            {countries.map((country) => (
              <Picker.Item 
                key={country} 
                label={country} 
                value={country} 
                style={styles.pickerItem}
              />
            ))}
          </Picker>
        </View>
      </View>
    );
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
          <Text style={styles.headerTitle}>Tell us about your plans</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Image
          source={require('@/assets/images/applying-quiz.png')}
          style={styles.headerImage}
          resizeMode="cover"
        />

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Where are you from?</Text>
          {renderCountryPicker()}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Degree Type</Text>
          <View style={styles.optionsGrid}>
            {degreeTypes.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.optionCard,
                  formData.degreeType === type && styles.optionCardSelected,
                ]}
                onPress={() => handleDegreeTypeSelect(type)}
              >
                <Ionicons 
                  name="school-outline"
                  size={24} 
                  color={formData.degreeType === type ? colors.white : colors.primary}
                  style={styles.optionIcon}
                />
                <Text
                  style={[
                    styles.optionText,
                    formData.degreeType === type && styles.optionTextSelected,
                  ]}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.inputContainer}>
            <Ionicons name="book-outline" size={24} color={colors.primary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={formData.major}
              onChangeText={(text) => setFormData({ ...formData, major: text })}
              placeholder="Enter your intended major"
              placeholderTextColor={colors.gray400}
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>When do you plan to move?</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={24} color={colors.primary} style={styles.dateIcon} />
            <Text style={styles.dateButtonText}>
              {formData.moveDate.toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
            <Ionicons name="chevron-forward" size={24} color={colors.gray400} />
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={formData.moveDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) {
                  setFormData({ ...formData, moveDate: selectedDate });
                }
              }}
              style={styles.datePicker}
            />
          )}
        </View>

        <View style={styles.formGroup}>
          <View style={styles.switchRow}>
            <Text style={styles.sectionTitle}>Are you facing any particular challenges?</Text>
            <Switch
              value={formData.facingChallenges}
              onValueChange={(value) => setFormData({ ...formData, facingChallenges: value })}
            />
          </View>
          {formData.facingChallenges && (
            <View style={[styles.eventPreferencesContainer, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
              {challenges.map(({ label, icon }) => (
                <TouchableOpacity
                  key={label}
                  style={styles.eventTypeOption}
                  onPress={() => toggleChallenge(label)}
                >
                  <Ionicons 
                    name={formData.selectedChallenges.includes(label) ? "checkmark-circle" : "checkmark-circle-outline"}
                    size={22} 
                    color={formData.selectedChallenges.includes(label) ? colors.primary : colors.gray400}
                  />
                  <Text style={[styles.eventTypeLabel, formData.selectedChallenges.includes(label) && styles.eventTypeLabelSelected]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleSave}>
          <Text style={styles.submitButtonText}>Continue</Text>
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
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  optionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  optionCardSelected: {
    backgroundColor: colors.primary,
  },
  optionIcon: {
    marginBottom: spacing.sm,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray900,
    textAlign: 'center',
  },
  optionTextSelected: {
    color: colors.white,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    marginTop: spacing.md,
    ...shadows.sm,
  },
  inputIcon: {
    marginRight: spacing.md,
  },
  input: {
    flex: 1,
    fontSize: 17,
    color: colors.gray900,
    padding: 0,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: 16,
    ...shadows.sm,
  },
  dateIcon: {
    marginRight: spacing.md,
  },
  dateButtonText: {
    flex: 1,
    fontSize: 17,
    color: colors.gray900,
  },
  datePicker: {
    marginTop: spacing.md,
    backgroundColor: colors.white,
    borderRadius: 16,
    ...shadows.sm,
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.xl,
    paddingVertical: spacing.md,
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
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    ...shadows.sm,
  },
  androidDropdownContainer: {
    backgroundColor: colors.white,
    borderRadius: 16,
    ...shadows.sm,
  },
  dropdownIcon: {
    marginRight: spacing.md,
  },
  dropdownButtonText: {
    flex: 1,
    fontSize: 17,
    color: colors.gray900,
  },
  placeholderText: {
    color: colors.gray400,
  },
  androidPicker: {
    flex: 1,
    height: 50,
    marginLeft: -spacing.md,
    color: colors.gray900,
  },
  pickerPlaceholder: {
    fontSize: 17,
    color: colors.gray400,
  },
  pickerItem: {
    fontSize: 17,
    color: colors.gray900,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
  },
  modalButton: {
    padding: spacing.sm,
  },
  modalButtonText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '600',
  },
  pickerContainer: {
    paddingVertical: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventPreferencesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.gray100,
    borderRadius: 12,
  },
  eventTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  eventTypeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray900,
    marginLeft: spacing.md,
  },
  eventTypeLabelSelected: {
    color: colors.gray900,
  },
}); 
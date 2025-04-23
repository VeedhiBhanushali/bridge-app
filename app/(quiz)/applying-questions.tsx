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
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, shadows } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';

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

const degreeTypes = ['UG', 'MS', 'PhD'];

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
  const [formData, setFormData] = useState({
    country: '',
    degreeType: 'MS',
    major: '',
    moveDate: new Date(),
    selectedChallenges: [] as string[],
    checklistStyle: '',
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const handleSave = async () => {
    try {
      console.log('Saving form data:', formData);
      console.log('Current user:', user);
      
      // For testing purposes, allow saving even if user is null
      // This lets us test the functionality in Expo Go
      const testUserId = 'test-user-123';
      const actualUserId = user?.uid || testUserId;
      
      // Save to user-specific document
      const userData = {
        id: actualUserId,
        email: user?.email || 'test@example.com',
        name: user?.displayName || 'Test User',
        stage: 'APPLYING',
        preferences: {
          ...formData,
          degreeType: formData.degreeType === 'UG' ? 'UG' : 
                     formData.degreeType === 'MS' ? 'MS' : 
                     formData.degreeType === 'PhD' ? 'PhD' : 'MS',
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
      
      console.log('Saving user data:', userData);
      console.log('Saving to UID:', actualUserId);
      
      // Save to Firestore
      await setDoc(doc(db, 'users', actualUserId), userData);
      console.log('User data saved successfully');
      
      // Save the current user ID to AsyncStorage
      try {
        // Import AsyncStorage
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        await AsyncStorage.setItem('currentUserId', actualUserId);
        console.log('Saved user ID to AsyncStorage:', actualUserId);
      } catch (asyncError) {
        console.error('Error saving to AsyncStorage:', asyncError);
      }
      
      // Wait before navigation
      setTimeout(() => {
        console.log('Navigating to applying screen');
        router.replace('/(applying)');
      }, 1000);
    } catch (error) {
      console.error('Error saving user data:', error);
      router.replace('/(applying)');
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
    const normalizedType = type === 'UG' ? 'UG' : 
                         type === 'MS' ? 'MS' : 
                         type === 'PhD' ? 'PhD' : 'MS';
    
    console.log('Selected degree type:', normalizedType); // Debug log
    setFormData({ ...formData, degreeType: normalizedType });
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
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Tell us about{'\n'}your plans</Text>
          <Text style={styles.subtitle}>Help us personalize your journey</Text>
        </View>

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
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Major</Text>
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
          <Text style={styles.sectionTitle}>What challenges are you facing?</Text>
          <View style={styles.challengesGrid}>
            {challenges.map(({ label, icon }) => (
              <TouchableOpacity
                key={label}
                style={[
                  styles.challengeCard,
                  formData.selectedChallenges.includes(label) && styles.challengeCardSelected,
                ]}
                onPress={() => toggleChallenge(label)}
              >
                <Ionicons 
                  name={icon as keyof typeof Ionicons.glyphMap}
                  size={24} 
                  color={formData.selectedChallenges.includes(label) ? colors.white : colors.primary}
                  style={styles.challengeIcon}
                />
                <Text
                  style={[
                    styles.challengeText,
                    formData.selectedChallenges.includes(label) && styles.challengeTextSelected,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Preferred checklist style</Text>
          <View style={styles.optionsGrid}>
            {[
              { value: 'guided', label: 'Guided', icon: 'navigate-outline' },
              { value: 'to-do', label: 'To-do List', icon: 'list-outline' }
            ].map(({ value, label, icon }) => (
              <TouchableOpacity
                key={value}
                style={[
                  styles.optionCard,
                  formData.checklistStyle === value && styles.optionCardSelected,
                ]}
                onPress={() => setFormData({ ...formData, checklistStyle: value })}
              >
                <Ionicons 
                  name={icon as keyof typeof Ionicons.glyphMap}
                  size={24} 
                  color={formData.checklistStyle === value ? colors.white : colors.primary}
                  style={styles.optionIcon}
                />
                <Text
                  style={[
                    styles.optionText,
                    formData.checklistStyle === value && styles.optionTextSelected,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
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
    backgroundColor: colors.gray50,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.xxl : spacing.xxl + spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  title: {
    fontSize: 40,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: spacing.sm,
    includeFontPadding: false,
    lineHeight: 48,
  },
  subtitle: {
    fontSize: 18,
    color: colors.gray600,
    lineHeight: 24,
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
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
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
  challengesGrid: {
    gap: spacing.md,
  },
  challengeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    ...shadows.sm,
  },
  challengeCardSelected: {
    backgroundColor: colors.primary,
  },
  challengeIcon: {
    marginRight: spacing.md,
  },
  challengeText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    flex: 1,
  },
  challengeTextSelected: {
    color: colors.white,
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.xl,
    padding: spacing.lg,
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
}); 
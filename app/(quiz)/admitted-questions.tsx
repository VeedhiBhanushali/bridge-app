import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, shadows } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';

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

export default function AdmittedQuestionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    arrivalDate: new Date(),
    housing: '',
    meetIndianStudents: false,
    wantRoommateHelp: false,
    foodPreference: '',
    hasDietaryRestrictions: false,
    wantsOnCampusJob: false,
    wantsAcademicHelp: false,
    monthlyBudget: '',
    needsScholarshipInfo: false,
    interestedInPartTimeWork: false,
  });
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleSave = async () => {
    try {
      if (user?.uid) {
        await setDoc(doc(db, 'users', user.uid), {
          stage: 'ADMITTED',
          preferences: {
            ...formData,
            arrivalDate: formData.arrivalDate.toISOString(),
          },
          updatedAt: new Date(),
        }, { merge: true });
      }
      router.replace('/(admitted)');
    } catch (error) {
      console.error('Error:', error);
      router.replace('/(admitted)');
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome!</Text>
          <Text style={styles.subtitle}>Let's personalize your experience</Text>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>When will you arrive?</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={24} color={colors.primary} style={styles.dateIcon} />
            <Text style={styles.dateButtonText}>
              {formData.arrivalDate.toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
            <Ionicons name="chevron-forward" size={24} color={colors.gray400} />
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={formData.arrivalDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) {
                  setFormData({ ...formData, arrivalDate: selectedDate });
                }
              }}
              style={styles.datePicker}
            />
          )}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Monthly Budget for Housing</Text>
          <View style={styles.optionsGrid}>
            {budgetRanges.map((budget) => (
              <TouchableOpacity
                key={budget}
                style={[
                  styles.optionCard,
                  formData.monthlyBudget === budget && styles.optionCardSelected,
                ]}
                onPress={() => setFormData({ ...formData, monthlyBudget: budget })}
              >
                <Ionicons 
                  name="wallet-outline"
                  size={24} 
                  color={formData.monthlyBudget === budget ? colors.white : colors.primary}
                  style={styles.optionIcon}
                />
                <Text
                  style={[
                    styles.optionText,
                    formData.monthlyBudget === budget && styles.optionTextSelected,
                  ]}
                >
                  {budget}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Where will you live?</Text>
          <View style={styles.optionsGrid}>
            {housingOptions.map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionCard,
                  formData.housing === option && styles.optionCardSelected,
                ]}
                onPress={() => setFormData({ ...formData, housing: option })}
              >
                <Ionicons 
                  name={option === 'Not decided' ? 'help-circle-outline' : 'home-outline'} 
                  size={24} 
                  color={formData.housing === option ? colors.white : colors.primary}
                  style={styles.optionIcon}
                />
                <Text
                  style={[
                    styles.optionText,
                    formData.housing === option && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Food preferences</Text>
          <View style={styles.optionsGrid}>
            {foodPreferences.map((pref) => (
              <TouchableOpacity
                key={pref}
                style={[
                  styles.optionCard,
                  formData.foodPreference === pref && styles.optionCardSelected,
                ]}
                onPress={() => setFormData({ ...formData, foodPreference: pref })}
              >
                <Ionicons 
                  name={pref === 'Cook' ? 'restaurant-outline' : pref === 'Meal plan' ? 'card-outline' : 'fast-food-outline'} 
                  size={24} 
                  color={formData.foodPreference === pref ? colors.white : colors.primary}
                  style={styles.optionIcon}
                />
                <Text
                  style={[
                    styles.optionText,
                    formData.foodPreference === pref && styles.optionTextSelected,
                  ]}
                >
                  {pref}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.formGroup, styles.preferencesCard]}>
          <Text style={styles.sectionTitle}>Additional Preferences</Text>
          <SwitchOption
            label="Connect with Indian students"
            value={formData.meetIndianStudents}
            onChange={(value) => setFormData({ ...formData, meetIndianStudents: value })}
            icon="people-outline"
          />
          <SwitchOption
            label="Help finding roommates"
            value={formData.wantRoommateHelp}
            onChange={(value) => setFormData({ ...formData, wantRoommateHelp: value })}
            icon="home-outline"
          />
          <SwitchOption
            label="Dietary restrictions"
            value={formData.hasDietaryRestrictions}
            onChange={(value) => setFormData({ ...formData, hasDietaryRestrictions: value })}
            icon="nutrition-outline"
          />
          <SwitchOption
            label="On-campus job interest"
            value={formData.wantsOnCampusJob}
            onChange={(value) => setFormData({ ...formData, wantsOnCampusJob: value })}
            icon="briefcase-outline"
          />
          <SwitchOption
            label="Academic guidance"
            value={formData.wantsAcademicHelp}
            onChange={(value) => setFormData({ ...formData, wantsAcademicHelp: value })}
            icon="school-outline"
          />
          <SwitchOption
            label="Scholarship information"
            value={formData.needsScholarshipInfo}
            onChange={(value) => setFormData({ ...formData, needsScholarshipInfo: value })}
            icon="cash-outline"
          />
          <SwitchOption
            label="Part-time work opportunities"
            value={formData.interestedInPartTimeWork}
            onChange={(value) => setFormData({ ...formData, interestedInPartTimeWork: value })}
            icon="business-outline"
          />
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
}); 
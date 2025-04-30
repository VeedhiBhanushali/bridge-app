import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Platform,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, shadows } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';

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
    monthlyBudget: 0,
    needsScholarshipInfo: false,
    interestedInPartTimeWork: false,
    selectedCommunities: [] as string[],
    selectedHousing: [] as string[],
    wantsBridgeBuddy: false,
    interestedInClubs: false,
    selectedClubInterests: [] as string[],
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAdditionalPreferences, setShowAdditionalPreferences] = useState(false);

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

  const toggleCommunity = (community: string) => {
    if (formData.selectedCommunities.includes(community)) {
      setFormData({ ...formData, selectedCommunities: formData.selectedCommunities.filter((c) => c !== community) });
    } else {
      setFormData({ ...formData, selectedCommunities: [...formData.selectedCommunities, community] });
    }
  };

  const toggleHousing = (housing: string) => {
    if (formData.selectedHousing.includes(housing)) {
      setFormData({ ...formData, selectedHousing: formData.selectedHousing.filter((h) => h !== housing) });
    } else {
      setFormData({ ...formData, selectedHousing: [...formData.selectedHousing, housing] });
    }
  };

  const toggleClubInterest = (clubType: string) => {
    if (formData.selectedClubInterests.includes(clubType)) {
      setFormData({ ...formData, selectedClubInterests: formData.selectedClubInterests.filter((c) => c !== clubType) });
    } else {
      setFormData({ ...formData, selectedClubInterests: [...formData.selectedClubInterests, clubType] });
    }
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Housing Options</Text>
          <Text style={styles.sectionSubtitle}>Select your monthly budget and preferences</Text>
          <Slider
            style={{width: '100%', height: 40}}
            minimumValue={500}
            maximumValue={3000}
            step={100}
            value={formData.monthlyBudget}
            onValueChange={(value: number) => setFormData({ ...formData, monthlyBudget: value })}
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
            onChange={(value) => setFormData({ ...formData, wantsBridgeBuddy: value })}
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
            onChange={(value) => setFormData({ ...formData, interestedInClubs: value })}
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
                  onToggle={() => {
                    const newInterests = formData.selectedClubInterests.includes(clubType)
                      ? formData.selectedClubInterests.filter(c => c !== clubType)
                      : [...formData.selectedClubInterests, clubType];
                    setFormData({ ...formData, selectedClubInterests: newInterests });
                  }}
                />
              ))}
              <Text style={styles.infoText}>👉 Get sneak peeks and early information about student organizations</Text>
            </View>
          )}
          
          <SwitchOption
            label="Connect with Indian students"
            value={formData.meetIndianStudents}
            onChange={(value) => setFormData({ ...formData, meetIndianStudents: value })}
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
            onChange={(value) => setFormData({ ...formData, wantRoommateHelp: value })}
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
            onChange={(value) => setFormData({ ...formData, wantsOnCampusJob: value })}
            icon="briefcase-outline"
          />
          <SwitchOption
            label="Academic guidance"
            value={formData.wantsAcademicHelp}
            onChange={(value) => setFormData({ ...formData, wantsAcademicHelp: value })}
            icon="school-outline"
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
}); 
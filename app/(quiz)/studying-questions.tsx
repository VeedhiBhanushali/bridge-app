import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Switch,
  Alert,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Ionicons } from '@expo/vector-icons';
import Text from '@/components/ui/Text';
import { colors, spacing } from '@/lib/theme';
import * as Haptics from 'expo-haptics';

const groceryPreferences = ['Indian', 'U.S.', 'Mix'];

export default function StudyingQuestionsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    major: '',
    openToSwitching: false,
    knowsCPTOPT: false,
    lookingForInternships: false,
    inClubs: false,
    clubNames: '',
    groceryPreference: '',
    wantsResumeHelp: false,
    wantsFunTips: false,
  });

  const handleSave = async () => {
    try {
      setIsLoading(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      if (!formData.major || !formData.groceryPreference) {
        Alert.alert(
          "Missing Information",
          "Please fill in your major and grocery preference before continuing.",
          [{ text: "OK" }]
        );
        return;
      }

      if (user?.uid) {
        await setDoc(doc(db, 'users', user.uid), {
          ...formData,
          updatedAt: new Date().toISOString(),
          flow: 'studying',
        }, { merge: true });
      }

      router.push('/(studying)');
    } catch (error) {
      console.error('Error saving data:', error);
      Alert.alert(
        "Error",
        "There was a problem saving your preferences. Please try again.",
        [{ text: "OK" }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const SwitchOption = ({ label, value, onChange, icon }: {
    label: string;
    value: boolean;
    onChange: (value: boolean) => void;
    icon: string;
  }) => (
    <TouchableOpacity 
      style={styles.switchContainer}
      onPress={() => onChange(!value)}
    >
      <View style={styles.switchLeft}>
        <Ionicons name={icon as any} size={24} color={colors.gray600} style={styles.switchIcon} />
        <Text style={styles.switchLabel}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.gray200, true: colors.primary }}
        thumbColor={value ? colors.white : colors.white}
        ios_backgroundColor={colors.gray200}
      />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={28} color={colors.gray900} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Studying Questions</Text>
            <Text style={styles.headerSubtitle}>Help us personalize your experience</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formGroup}>
            <Text style={styles.label}>What's your major?</Text>
            <TextInput
              style={styles.input}
              value={formData.major}
              onChangeText={(text) => setFormData({ ...formData, major: text })}
              placeholder="Enter your major"
              placeholderTextColor={colors.gray400}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Grocery preferences</Text>
            <View style={styles.radioGroup}>
              {groceryPreferences.map((pref) => (
                <TouchableOpacity
                  key={pref}
                  style={[
                    styles.radioButton,
                    formData.groceryPreference === pref && styles.radioButtonSelected,
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setFormData({ ...formData, groceryPreference: pref });
                  }}
                >
                  <Text
                    style={[
                      styles.radioButtonText,
                      formData.groceryPreference === pref && styles.radioButtonTextSelected,
                    ]}
                  >
                    {pref}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formGroup}>
            <SwitchOption
              label="Open to switching majors?"
              value={formData.openToSwitching}
              onChange={(value) => setFormData({ ...formData, openToSwitching: value })}
              icon="school-outline"
            />

            <SwitchOption
              label="Familiar with CPT/OPT?"
              value={formData.knowsCPTOPT}
              onChange={(value) => setFormData({ ...formData, knowsCPTOPT: value })}
              icon="document-text-outline"
            />

            <SwitchOption
              label="Looking for internships?"
              value={formData.lookingForInternships}
              onChange={(value) => setFormData({ ...formData, lookingForInternships: value })}
              icon="briefcase-outline"
            />

            <SwitchOption
              label="Want resume help from Bri?"
              value={formData.wantsResumeHelp}
              onChange={(value) => setFormData({ ...formData, wantsResumeHelp: value })}
              icon="document-outline"
            />

            <SwitchOption
              label="Want fun tips & events?"
              value={formData.wantsFunTips}
              onChange={(value) => setFormData({ ...formData, wantsFunTips: value })}
              icon="star-outline"
            />

            <SwitchOption
              label="Are you in any clubs?"
              value={formData.inClubs}
              onChange={(value) => setFormData({ ...formData, inClubs: value })}
              icon="people-outline"
            />
          </View>

          {formData.inClubs && (
            <View style={styles.formGroup}>
              <Text style={styles.label}>Which clubs?</Text>
              <TextInput
                style={[styles.input, styles.multilineInput]}
                value={formData.clubNames}
                onChangeText={(text) => setFormData({ ...formData, clubNames: text })}
                placeholder="Enter club names"
                placeholderTextColor={colors.gray400}
                multiline
                numberOfLines={3}
                returnKeyType="done"
                blurOnSubmit={true}
                onSubmitEditing={() => Keyboard.dismiss()}
              />
            </View>
          )}

          <TouchableOpacity 
            style={styles.submitButton} 
            onPress={() => {
              Keyboard.dismiss();
              handleSave();
            }}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitButtonText}>Continue</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.gray500,
  },
  scrollView: {
    flex: 1,
    padding: spacing.lg,
  },
  formGroup: {
    marginBottom: spacing.xl,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: spacing.sm,
    color: colors.gray900,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: 12,
    padding: spacing.md,
    fontSize: 16,
    backgroundColor: colors.gray50,
    minHeight: 48,
    color: colors.gray900,
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  radioGroup: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  radioButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.gray200,
    backgroundColor: colors.gray50,
    alignItems: 'center',
  },
  radioButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  radioButtonText: {
    color: colors.gray900,
    fontSize: 15,
    fontWeight: '500',
  },
  radioButtonTextSelected: {
    color: colors.white,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  switchIcon: {
    marginRight: spacing.sm,
  },
  switchLabel: {
    fontSize: 15,
    color: colors.gray900,
    flex: 1,
    marginRight: spacing.md,
  },
  submitButton: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '600',
  },
}); 
 
 
 
 
 
 
 
 
 
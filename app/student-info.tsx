import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../lib/theme';
import Text from '../components/ui/Text';
import Button from '../components/ui/Button';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_KEYS } from '../lib/tutorial';

export default function StudentInfo() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    major: '',
    graduationYear: '',
  });

  const handleSubmit = async () => {
    try {
      // Get the selected stage from storage
      const selectedStage = await AsyncStorage.getItem('selectedStage');
      
      if (!selectedStage) {
        Alert.alert('Error', 'Could not determine your stage. Please try again.');
        return;
      }

      // Update profile information
      const currentProfile = await AsyncStorage.getItem('userProfile');
      const baseProfile = currentProfile ? JSON.parse(currentProfile) : {
        displayName: '',
        bio: '',
        location: '',
        profilePicture: '',
        interests: [],
        photos: [],
        connections: 0
      };

      const updatedProfile = {
        ...baseProfile,
        displayName: formData.name,
        major: formData.major,
        graduationYear: formData.graduationYear.substring(2), // Convert 2025 to '25
      };

      // Save updated profile
      await AsyncStorage.setItem('userProfile', JSON.stringify(updatedProfile));

      // Reset tutorial completion status for the selected stage
      if (selectedStage === 'ADMITTED') {
        await AsyncStorage.removeItem(TUTORIAL_KEYS.ADMITTED);
        await AsyncStorage.removeItem(TUTORIAL_KEYS.ADMITTED_YOUR_PATH);
      } else if (selectedStage === 'STUDYING') {
        await AsyncStorage.removeItem(TUTORIAL_KEYS.STUDYING);
      }
      
      // Route to appropriate quiz based on stage
      if (selectedStage === 'ADMITTED') {
        router.replace('/(quiz)/admitted-questions');
      } else if (selectedStage === 'STUDYING') {
        router.replace('/(quiz)/studying-questions');
      }
    } catch (error) {
      console.error('Error handling form submission:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text variant="h1" style={styles.title}>Tell us about yourself</Text>
          
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Text variant="body2" style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                placeholder="Enter your full name"
                placeholderTextColor={colors.textTertiary}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text variant="body2" style={styles.label}>Major</Text>
              <TextInput
                style={styles.input}
                value={formData.major}
                onChangeText={(text) => setFormData({ ...formData, major: text })}
                placeholder="Enter your major"
                placeholderTextColor={colors.textTertiary}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text variant="body2" style={styles.label}>Expected Graduation Year</Text>
              <TextInput
                style={styles.input}
                value={formData.graduationYear}
                onChangeText={(text) => setFormData({ ...formData, graduationYear: text })}
                placeholder="Enter graduation year"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
            </View>
          </View>

          <Button
            variant="primary"
            size="large"
            fullWidth
            onPress={handleSubmit}
            style={styles.submitButton}
            disabled={!formData.name || !formData.major || !formData.graduationYear}
          >
            Continue
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
  },
  title: {
    marginBottom: spacing.xl,
    textAlign: 'center',
  },
  form: {
    gap: spacing.lg,
    marginBottom: spacing.xl,
  },
  inputContainer: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textSecondary,
  },
  input: {
    height: 56,
    backgroundColor: colors.gray100,
    borderRadius: 12,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.textPrimary,
  },
  submitButton: {
    marginTop: spacing.xl,
  },
}); 
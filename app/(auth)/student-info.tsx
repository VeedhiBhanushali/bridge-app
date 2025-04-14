import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography, shadows } from '../../lib/theme';
import Text from '../../components/ui/Text';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { auth, db, initializeUserProfile } from '../../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';

interface StudentInfo {
  fullName: string;
  major: string;
  graduationYear: string;
  interests: string;
  goals: string;
}

export default function StudentInfoScreen() {
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<StudentInfo>({
    fullName: '',
    major: '',
    graduationYear: '',
    interests: '',
    goals: '',
  });
  const [errors, setErrors] = useState<Partial<StudentInfo>>({});

  const validateForm = () => {
    const newErrors: Partial<StudentInfo> = {};
    if (!info.fullName) newErrors.fullName = 'Name is required';
    if (!info.major) newErrors.major = 'Major is required';
    if (!info.graduationYear) newErrors.graduationYear = 'Graduation year is required';
    if (!info.interests) newErrors.interests = 'Interests are required';
    if (!info.goals) newErrors.goals = 'Goals are required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        router.replace('/login');
        return;
      }

      await initializeUserProfile(user.uid, user.email || '', info.fullName);
      
      // Initialize user profile with additional info
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, {
        major: info.major,
        graduationYear: info.graduationYear,
        interests: info.interests.split(',').map(i => i.trim()),
        goals: info.goals,
        updatedAt: new Date().toISOString(),
      });

      // Update display name to mark profile as complete
      await updateProfile(user, { displayName: info.fullName });
      
      // Navigate to the main index
      router.replace('/');
    } catch (error) {
      console.error('Error saving student info:', error);
      setErrors({ fullName: 'An error occurred. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          {/* Header */}
          <View style={styles.header}>
            <Text variant="h1" style={styles.title}>
              Tell us about yourself
            </Text>
            <Text variant="subtitle1" style={styles.subtitle}>
              Help us personalize your experience
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Input
              label="Full Name"
              value={info.fullName}
              onChangeText={(text) => setInfo({ ...info, fullName: text })}
              error={errors.fullName}
              placeholder="Enter your full name"
              autoCapitalize="words"
            />

            <Input
              label="Major"
              value={info.major}
              onChangeText={(text) => setInfo({ ...info, major: text })}
              error={errors.major}
              placeholder="e.g. Computer Science"
              autoCapitalize="words"
            />

            <Input
              label="Expected Graduation Year"
              value={info.graduationYear}
              onChangeText={(text) => setInfo({ ...info, graduationYear: text })}
              error={errors.graduationYear}
              placeholder="e.g. 2025"
              keyboardType="number-pad"
            />

            <Input
              label="Interests"
              value={info.interests}
              onChangeText={(text) => setInfo({ ...info, interests: text })}
              error={errors.interests}
              placeholder="e.g. AI, Web Development, Data Science"
              helper="Separate multiple interests with commas"
            />

            <Input
              label="Career Goals"
              value={info.goals}
              onChangeText={(text) => setInfo({ ...info, goals: text })}
              error={errors.goals}
              placeholder="What are your career aspirations?"
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Submit Button */}
          <Button
            variant="primary"
            size="large"
            fullWidth
            onPress={handleSubmit}
            loading={loading}
            style={styles.submitButton}
          >
            Complete Profile
          </Button>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.xl,
  },
  logo: {
    width: '100%',
    height: 70,
    marginTop: spacing.md,
  },
  header: {
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: typography.sizes.xxl,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    textAlign: 'center',
    color: colors.textSecondary,
  },
  form: {
    marginTop: spacing.lg,
  },
  submitButton: {
    marginTop: spacing.xl,
  },
}); 
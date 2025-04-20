import React from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Image,
  SafeAreaView,
  useWindowDimensions,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing } from '@/lib/theme';

export default function Welcome() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <Text style={styles.title}>
          One App. Built for International Students Like You
        </Text>

        {/* Main Illustration */}
        <View style={styles.illustrationContainer}>
          <Image 
            source={require('@/assets/images/welcome-illustration.png')}
            style={styles.illustration}
            resizeMode="contain"
          />
        </View>

        {/* Description */}
        <Text style={styles.description}>
          Bridge helps you feel at home, get ahead in school, and build your community.
        </Text>

        {/* Feature Buttons */}
        <View style={styles.featureGrid}>
          <TouchableOpacity style={styles.featureButton}>
            <Text style={styles.featureText}>AI Mentor{'\n'}Guidance</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.featureButton}>
            <Text style={styles.featureText}>Timeline{'\n'}Checklist</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.featureButton}>
            <Text style={styles.featureText}>Roommate &{'\n'}Jobs</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.featureButton}>
            <Text style={styles.featureText}>Student{'\n'}Meetups</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.buttonContainer}>
          {/* Sign Up Button */}
          <TouchableOpacity 
            style={styles.signUpButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.signUpText}>Sign up, it's free</Text>
          </TouchableOpacity>

          {/* Learn More Button */}
          <TouchableOpacity 
            style={styles.getStartedButton}
            onPress={() => router.push('/(quiz)/stage')}
          >
            <Text style={styles.getStartedText}>Learn More</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? 36 : 40,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.gray900,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 41,
  },
  illustrationContainer: {
    width: '100%',
    aspectRatio: 1.5,
    marginBottom: spacing.lg,
  },
  illustration: {
    width: '100%',
    height: '100%',
  },
  description: {
    fontSize: 17,
    color: colors.gray900,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  featureButton: {
    width: '49%',
    aspectRatio: 2.3,
    backgroundColor: colors.gray50,
    borderRadius: 10,
    padding: spacing.sm,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    textAlign: 'left',
    lineHeight: 26,
  },
  buttonContainer: {
    width: '100%',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  signUpButton: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: 100,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  signUpText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
  },
  getStartedButton: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: 100,
    padding: spacing.sm,
    alignItems: 'center',
  },
  getStartedText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.white,
  },
}); 
import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  Alert,
  useWindowDimensions,
  SafeAreaView,
  Image
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../lib/auth';
import { CareerProgress } from '../types/career';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { colors, spacing } from '../styles/theme';

interface QuickAskButtonProps {
  title: string;
  prompt: string;
  onPress: (prompt: string) => void;
}

const QuickAskButton = ({ title, prompt, onPress }: QuickAskButtonProps) => (
  <TouchableOpacity 
    style={styles.quickAskButton} 
    onPress={() => onPress(prompt)}
  >
    <Text style={styles.quickAskText}>{title}</Text>
    <Ionicons name="chevron-forward" size={20} color="#007AFF" />
  </TouchableOpacity>
);

const CareerScreen = () => {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const [resumeText, setResumeText] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<CareerProgress>({
    cptEligible: false,
    resumeReviewed: false,
    savedJobs: [],
  });

  useEffect(() => {
    if (user?.uid) {
      loadCareerProgress();
    }
  }, [user]);

  const loadCareerProgress = async () => {
    if (!user?.uid) return;
    try {
      const docRef = doc(db, 'users', user.uid, 'careerProgress', 'status');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setProgress(docSnap.data() as CareerProgress);
      }
    } catch (error) {
      console.error('Error loading career progress:', error);
    }
  };

  const handleQuickAsk = (prompt: string) => {
    router.push({
      pathname: '/bri',
      params: { prompt }
    });
  };

  const handleUploadResume = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        // TODO: Implement PDF parsing
        Alert.alert('Success', 'Resume uploaded! PDF parsing coming soon.');
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to upload resume. Please try again.');
    }
  };

  const handleReviewResume = async () => {
    if (!user?.uid) {
      Alert.alert('Error', 'Please log in to use this feature.');
      return;
    }

    if (!resumeText.trim()) {
      Alert.alert('Error', 'Please paste your resume text or upload a PDF.');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement OpenAI resume review
      // For now, just update the progress
      const updates = {
        ...progress,
        resumeReviewed: true,
        lastResumeReview: {
          timestamp: new Date(),
          feedback: ['Sample feedback - implement OpenAI review']
        }
      };
      
      await updateDoc(doc(db, 'users', user.uid, 'careerProgress', 'status'), updates);
      setProgress(updates);
      Alert.alert('Success', 'Resume review completed!');
    } catch (error) {
      console.error('Error reviewing resume:', error);
      Alert.alert('Error', 'Failed to review resume. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const careerActions = [
    {
      title: 'Resume Review',
      icon: 'document-text',
      description: 'Get feedback on your resume from Bri',
      action: () => router.push('/bri?topic=resume'),
    },
    {
      title: 'Mock Interview',
      icon: 'videocam',
      description: 'Practice interviews with AI feedback',
      action: () => router.push('/bri?topic=interview'),
    },
    {
      title: 'Job Search',
      icon: 'briefcase',
      description: 'Browse and track job applications',
      action: () => router.push('/bri?topic=jobs'),
    },
    {
      title: 'Visa Guide',
      icon: 'card',
      description: 'Learn about CPT, OPT, and work visas',
      action: () => router.push('/bri?topic=visa'),
    },
  ];

  const sections = [
    {
      title: 'Timeline & Progress',
      icon: 'time',
      description: 'View your journey and achievements',
      action: () => router.push('/timeline'),
      color: '#4CAF50'
    },
    {
      title: 'Find Mentors',
      icon: 'people',
      description: 'Connect with industry professionals',
      action: () => router.push('/mentors'),
      color: '#FF9800'
    }
  ];

  const renderActionCard = ({
    title,
    icon,
    description,
    action,
  }: typeof careerActions[0]) => (
    <TouchableOpacity
      key={title}
      style={[styles.actionCard, { width: width - 32 }]}
      onPress={action}
    >
      <View style={styles.actionHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon as any} size={24} color="#007AFF" />
        </View>
        <Text style={styles.actionTitle}>{title}</Text>
      </View>
      <Text style={styles.actionDescription}>{description}</Text>
      <View style={styles.actionFooter}>
        <Text style={styles.actionButton}>Get Started</Text>
        <Ionicons name="arrow-forward" size={20} color="#007AFF" />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Career Development</Text>
        <TouchableOpacity 
          style={styles.logoContainer}
          onPress={() => router.push('/profile')}
        >
          <Image 
            source={require('../assets/images/mini-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        <Text style={styles.subtitle}>
          Build your career path with personalized guidance
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.actionsList}
          snapToInterval={width - 32}
          decelerationRate="fast"
          pagingEnabled
        >
          {careerActions.map(renderActionCard)}
        </ScrollView>

        <View style={styles.section}>
          {sections.map((section, index) => (
            <TouchableOpacity
              key={index}
              style={styles.sectionCard}
              onPress={section.action}
            >
              <View style={[styles.sectionIcon, { backgroundColor: section.color + '15' }]}>
                <Ionicons name={section.icon as any} size={24} color={section.color} />
              </View>
              <View style={styles.sectionContent}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <Text style={styles.sectionDescription}>{section.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#666" />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Tips</Text>
          <View style={styles.tipCard}>
            <Ionicons name="bulb" size={24} color="#FFD700" />
            <Text style={styles.tipText}>
              Keep your resume updated with new projects and experiences
            </Text>
          </View>
          <View style={styles.tipCard}>
            <Ionicons name="time" size={24} color="#4CAF50" />
            <Text style={styles.tipText}>
              Start your internship search 6-8 months before your target start date
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resume Review</Text>
          <Text style={styles.sectionDescription}>
            Get AI-powered feedback on your resume to improve your chances of landing an internship.
          </Text>
          <TextInput
            style={styles.resumeInput}
            multiline
            placeholder="Paste your resume text here..."
            value={resumeText}
            onChangeText={setResumeText}
          />
          <View style={styles.resumeActions}>
            <TouchableOpacity 
              style={styles.uploadButton}
              onPress={handleUploadResume}
            >
              <Ionicons name="document" size={20} color="#007AFF" />
              <Text style={styles.uploadButtonText}>Upload PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.reviewButton, loading && styles.reviewButtonDisabled]}
              onPress={handleReviewResume}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.reviewButtonText}>Review Resume</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.xs : spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '600',
    color: colors.gray900,
  },
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 24,
    height: 24,
  },
  scrollView: {
    flex: 1,
  },
  subtitle: {
    fontSize: 16,
    color: colors.gray600,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  actionsList: {
    padding: 16,
  },
  actionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f8ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  actionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  actionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    fontSize: 16,
    color: '#007AFF',
    marginRight: 8,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  timeline: {
    marginTop: 16,
  },
  timelineStep: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: 12,
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineDotCompleted: {
    backgroundColor: '#28a745',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#e9ecef',
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  timelineStatus: {
    fontSize: 14,
    color: '#666',
  },
  timelineStatusCompleted: {
    color: '#28a745',
  },
  timelineDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  resourceLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  resourceText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
  },
  resumeInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    height: 120,
    marginBottom: 16,
    textAlignVertical: 'top',
  },
  resumeActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  uploadButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  reviewButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  reviewButtonDisabled: {
    opacity: 0.7,
  },
  reviewButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  quickAskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  quickAskText: {
    fontSize: 16,
    color: '#007AFF',
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#444',
    marginLeft: 12,
  },
  sectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  sectionContent: {
    flex: 1,
  },
});

export default CareerScreen; 
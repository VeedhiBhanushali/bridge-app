import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Platform,
  Modal,
  Dimensions,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography, shadows } from '../lib/theme';
import Text from '../components/ui/Text';
import Button from '../components/ui/Button';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../lib/auth';

// List of universities (you can expand this)
const UNIVERSITIES = [
  'Stanford University',
  'San José State University',
  'UC Berkeley',
  'UC Davis',
  'UCLA',
  'UC San Diego',
  'UC Santa Barbara',
  'UC Irvine',
  'Cal Poly SLO',
  'Cal State Long Beach',
];

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function Onboarding() {
  const [currentPage, setCurrentPage] = useState(0);
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [showUniversityList, setShowUniversityList] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { user, hasStoredUser, storedUserId } = useAuth();
  
  // Check authentication status on component mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedUserId = await AsyncStorage.getItem('currentUserId');
        console.log('Onboarding - Auth check:', {
          firebaseUser: user ? 'found' : 'not found',
          hasStoredUser,
          storedUserId: storedUserId || 'none'
        });
        
        // Check for university selection
        const savedUniversity = await AsyncStorage.getItem('selectedUniversity');
        if (savedUniversity) {
          setSelectedUniversity(savedUniversity);
          console.log('Found previously selected university:', savedUniversity);
        }
      } catch (error) {
        console.error('Error checking auth in onboarding:', error);
      }
    };
    
    checkAuth();
  }, [user, hasStoredUser, storedUserId]);

  const handleContinue = () => {
    if (currentPage === 0) {
      if (!selectedUniversity) {
        return; // Prevent continuing without university selection
      }
      setCurrentPage(1);
    }
  };

  const handleUniversitySelect = (university: string) => {
    setSelectedUniversity(university);
    setShowUniversityList(false);
  };

  const renderPage0 = () => (
    <View style={styles.pageContainer}>
      {/* Logo */}
      <Image
        source={require('../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* Welcome Text */}
      <View style={styles.textContainer}>
        <Text variant="h1" style={styles.title}>Welcome to Bridge</Text>
        <Text variant="subtitle1" style={styles.subtitle}>
          Personalized recommendations to help you thrive at your new university
        </Text>
      </View>

      {/* Main Image */}
      <Image
        source={require('../assets/images/man.jpg')}
        style={styles.mainImage}
        resizeMode="contain"
      />

      {/* University Selector */}
      <TouchableOpacity
        style={styles.selectorButton}
        onPress={() => setShowUniversityList(true)}
      >
        <View style={styles.selectorContent}>
          <Text variant="body1" color={selectedUniversity ? 'textPrimary' : 'textTertiary'}>
            {selectedUniversity || 'Select Your University'}
          </Text>
          <Ionicons 
            name="chevron-forward" 
            size={24} 
            color={colors.gray400}
          />
        </View>
      </TouchableOpacity>

     
      {/* Continue Button */}
      <Button
        variant="primary"
        size="large"
        fullWidth
        onPress={handleContinue}
        disabled={!selectedUniversity}
        style={styles.continueButton}
      >
        Continue
      </Button>

      {/* University Selection Modal */}
      <Modal
        visible={showUniversityList}
        transparent
        animationType="slide"
        onRequestClose={() => setShowUniversityList(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text variant="h4">Select University</Text>
              <TouchableOpacity 
                onPress={() => setShowUniversityList(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.universitiesList}>
              {UNIVERSITIES.map((university) => (
                <TouchableOpacity
                  key={university}
                  style={styles.universityOption}
                  onPress={() => handleUniversitySelect(university)}
                >
                  <Text 
                    variant="body1" 
                    color={selectedUniversity === university ? 'primary' : 'textPrimary'}
                  >
                    {university}
                  </Text>
                  {selectedUniversity === university && (
                    <Ionicons name="checkmark" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );

  const renderPage1 = () => (
    <View style={styles.pageContainer}>
      {/* Logo */}
      <Image
        source={require('../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* Title */}
      <View style={styles.textContainer}>
        <Text variant="h1" style={styles.title}>
          Personalize Your{'\n'}Recommendations
        </Text>
      </View>

      {/* Main Image */}
      <Image
        source={require('../assets/images/women.jpg')}
        style={[styles.mainImage, styles.personalizationImage]}
        resizeMode="contain"
      />

      {/* Continue Button */}
      <Button
        variant="primary"
        size="large"
        fullWidth
        onPress={async () => {
          try {
            setIsLoading(true);
            console.log('Proceeding with university selection:', selectedUniversity);
            
            // Check for authentication
            const userId = user?.uid || await AsyncStorage.getItem('currentUserId');
            console.log('Current authentication state:', {
              selectedUniversity,
              userId: userId || 'none',
              firebaseUser: user ? 'found' : 'not found'
            });
            
            // Check for any existing saved status
            const onboardingStatus = await AsyncStorage.getItem('onboardingCompleted');
            const studentInfoStatus = await AsyncStorage.getItem('studentInfoCompleted');
            const savedStage = await AsyncStorage.getItem('selectedStage');
            
            console.log('Navigation flow check - Current status:', {
              onboardingStatus: onboardingStatus || 'null',
              studentInfoStatus: studentInfoStatus || 'null',
              savedStage: savedStage || 'null'
            });
            
            // Save onboarding completion status
            await AsyncStorage.setItem('onboardingCompleted', 'true');
            
            // Store selected university in multiple places for redundancy
            if (selectedUniversity) {
              await AsyncStorage.setItem('selectedUniversity', selectedUniversity);
              await AsyncStorage.setItem('universityName', selectedUniversity);
              console.log('University selection saved:', selectedUniversity);
            }
            
            console.log('Onboarding completed status saved to AsyncStorage');
            
            // If no stage is selected yet, set it to temporary value to ensure flow continues
            if (!savedStage) {
              await AsyncStorage.setItem('selectedStage', 'ONBOARDING_COMPLETED');
              console.log('Setting temporary stage: ONBOARDING_COMPLETED');
            }
            
            // Navigate to student info
            router.push('/student-info');
          } catch (error) {
            console.error('Error saving onboarding status:', error);
            Alert.alert(
              'Error',
              'There was a problem saving your selection. Please try again.',
              [{ text: 'OK' }]
            );
          } finally {
            setIsLoading(false);
          }
        }}
        style={styles.continueButton}
        disabled={!selectedUniversity || isLoading}
      >
        {isLoading ? 'Saving...' : 'Continue'}
      </Button>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {currentPage === 0 ? renderPage0() : renderPage1()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  pageContainer: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.lg,
    justifyContent: 'space-between',
  },
  logo: {
    width: '100%',
    height: 70,
    marginTop: spacing.md,
  },
  textContainer: {
    marginVertical: spacing.md,
  },
  title: {
    fontSize: typography.sizes.xxxl,
    lineHeight: typography.sizes.xxxl * 1.2,
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginHorizontal: spacing.xl,
  },
  mainImage: {
    width: '100%',
    height: SCREEN_HEIGHT * 0.45,
  },
  selectorButton: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  selectorContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  continueButton: {
    marginBottom: Platform.OS === 'ios' ? spacing.md : spacing.lg,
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
    maxHeight: SCREEN_HEIGHT * 0.7,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  closeButton: {
    padding: spacing.xs,
  },
  universitiesList: {
    maxHeight: SCREEN_HEIGHT * 0.6,
  },
  universityOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  personalizationImage: {
    height: SCREEN_HEIGHT * 0.5,
    marginVertical: spacing.lg,
  },
  personalizationFeatures: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  featureText: {
    textAlign: 'center',
    marginVertical: spacing.sm,
    fontSize: typography.sizes.lg,
    lineHeight: typography.sizes.lg * 1.4,
  },
}); 
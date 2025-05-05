import React, { useState, useEffect } from 'react';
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
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { db, logUserActivity } from '@/lib/firebase';
import { Ionicons } from '@expo/vector-icons';
import Text from '@/components/ui/Text';
import { colors, spacing } from '@/lib/theme';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function StudyingQuestionsScreen() {
  const router = useRouter();
  const { user, hasStoredUser, storedUserId } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    careerDirection: 'Software Engineering',
    lookingForEmployment: false,
    employmentPreferences: {
      internships: false,
      fullTimeJobs: false,
    },
    wantsSkillBuilding: false,
    skillPreferences: {
      codingProjects: false,
      resumeInterviews: false,
      publicSpeaking: false,
      researchSkills: false,
      leadership: false,
    },
    wantsCampusInvolvement: false,
    campusInvolvementPreferences: {
      professionalClubs: false,
      culturalClubs: false,
      sportsAndFitness: false,
      volunteerOpportunities: false,
    },
    wantsTipsAndEvents: false,
    eventPreferences: {
      freeFoodEvents: false,
      networkingEvents: false,
      workshopsEvents: false,
      socialEvents: false,
      careerFairs: false,
    },
    needsHousing: false,
    housingPreferences: {
      onCampus: false,
      offCampus: false,
      roommates: false,
      shortTerm: false,
      longTerm: false,
    },
  });

  // Log authentication state when component mounts
  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('StudyingQuestions - Current auth state:', {
          firebaseUser: user ? user.uid : 'null',
          hasStoredUser,
          storedUserId: await AsyncStorage.getItem('currentUserId') || 'null'
        });
      } catch (error) {
        console.error('Error checking auth status:', error);
      }
    };
    
    checkAuth();
  }, [user, hasStoredUser, storedUserId]);
  
  // Load any existing preferences on mount
  useEffect(() => {
    loadExistingPreferences();
  }, [user]);

  // Helper to load existing preferences - defined outside useEffect
  const loadExistingPreferences = async () => {
    // Try to load from AsyncStorage first for quick display
    try {
      const savedPrefsJson = await AsyncStorage.getItem('studyingPreferences');
      if (savedPrefsJson) {
        const savedPrefs = JSON.parse(savedPrefsJson);
        console.log('Found saved studying preferences in AsyncStorage');
        setFormData(prev => ({ ...prev, ...savedPrefs }));
      }
    } catch (err) {
      console.error('Error loading preferences from AsyncStorage:', err);
    }
    
    // If we have a Firebase user, try to load from Firestore
    if (user) {
      try {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists() && userDoc.data().preferences) {
          const firestorePrefs = userDoc.data().preferences;
          console.log('Found user preferences in Firestore');
          setFormData(prev => ({ ...prev, ...firestorePrefs }));
        }
      } catch (error) {
        console.error('Error loading preferences from Firestore:', error);
      }
    }
  };

  // Handle save button press
  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    
    try {
      // Trigger haptic feedback
      if (Platform.OS === 'ios') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      
      // Always save to AsyncStorage first for local persistence
      try {
        await AsyncStorage.setItem('studyingPreferences', JSON.stringify(formData));
        await AsyncStorage.setItem('selectedStage', 'STUDYING');
        await AsyncStorage.setItem('studyingQuizCompleted', 'true');
        console.log('Preferences saved to AsyncStorage');
      } catch (error) {
        console.error('Error saving to AsyncStorage:', error);
      }
      
      // Get stored user ID
      const storedUserId = await AsyncStorage.getItem('currentUserId');
      
      // First check if user is already authenticated with Firebase
      if (user) {
        console.log('User is authenticated with Firebase, saving to Firestore');
        
        // User is authenticated - save to Firestore
        const userRef = doc(db, 'users', user.uid);
        
        // Format the data for Firestore
        const dataToSave = {
          stage: 'STUDYING',
          preferences: formData,
          updatedAt: new Date(),
        };
        
        // Check if user document exists
        const userDoc = await getDoc(userRef);
        
        if (!userDoc.exists()) {
          console.log('User document does not exist - creating new document');
          await setDoc(userRef, {
            id: user.uid,
            ...dataToSave,
            createdAt: new Date(),
          });
        } else {
          // Update existing document
          await updateDoc(userRef, dataToSave);
        }
        
        // Log activity for ML training
        await logUserActivity(user.uid, 'feature_use', {
          feature: 'preferences_saved',
          stage: 'STUDYING',
          timestamp: new Date()
        });
        
        console.log('Preferences saved successfully to Firestore');
        
        // Navigate directly to studying dashboard
        router.push('/(studying)');
        return;
      } else if (storedUserId) {
        // User has a stored ID but not authenticated with Firebase
        console.log('Found stored user ID, attempting to save to Firestore:', storedUserId);
        
        try {
          const userRef = doc(db, 'users', storedUserId);
          
          // Format the data for Firestore
          const dataToSave = {
            stage: 'STUDYING',
            preferences: formData,
            updatedAt: new Date(),
          };
          
          // Attempt to update the document
          await updateDoc(userRef, dataToSave);
          console.log('Preferences saved to Firestore using stored ID');
        } catch (firestoreError) {
          console.error('Error saving to Firestore with stored ID:', firestoreError);
          // Continue anyway, since we already saved to AsyncStorage
        }
        
        // Navigate to studying dashboard
        router.push('/(studying)');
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
            onPress: () => router.push('/(studying)')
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
    } finally {
      setIsSaving(false);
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

  const CardItem = ({ title, description, icon }: {
    title: string;
    description: string;
    icon: string;
  }) => (
    <View style={styles.card}>
      <View style={styles.cardIconContainer}>
        <Ionicons name={icon as any} size={22} color={colors.primary} />
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDescription}>{description}</Text>
      </View>
    </View>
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
            <Text style={styles.headerTitle}>Let's design the next chapter of your journey</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Image
            source={require('@/assets/images/graduation-compass.png')}
            style={styles.headerImage}
            resizeMode="contain"
          />

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Career Direction</Text>
            <Text style={styles.sectionSubtitle}>Which field interests you most?</Text>
            
            <View style={styles.careerOptions}>
              <TouchableOpacity 
                style={[styles.careerOption, formData.careerDirection === 'Software Engineering' && styles.careerOptionSelected]}
                onPress={() => setFormData({ ...formData, careerDirection: 'Software Engineering' })}
              >
                <Ionicons 
                  name={formData.careerDirection === 'Software Engineering' ? "checkmark-circle" : "ellipse-outline"} 
                  size={22} 
                  color={formData.careerDirection === 'Software Engineering' ? colors.primary : colors.gray400} 
                  style={styles.checkIcon}
                />
                <Text style={formData.careerDirection === 'Software Engineering' ? styles.careerTextSelected : styles.careerText}>
                  Software Engineering
                </Text>
              </TouchableOpacity>
              
                <TouchableOpacity
                style={[styles.careerOption, formData.careerDirection === 'Data Science / AI' && styles.careerOptionSelected]}
                onPress={() => setFormData({ ...formData, careerDirection: 'Data Science / AI' })}
              >
                <Ionicons 
                  name={formData.careerDirection === 'Data Science / AI' ? "checkmark-circle" : "ellipse-outline"} 
                  size={22} 
                  color={formData.careerDirection === 'Data Science / AI' ? colors.primary : colors.gray400} 
                  style={styles.checkIcon}
                />
                <Text style={formData.careerDirection === 'Data Science / AI' ? styles.careerTextSelected : styles.careerText}>
                  Data Science / AI
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.careerOption, formData.careerDirection === 'Business / Finance' && styles.careerOptionSelected]}
                onPress={() => setFormData({ ...formData, careerDirection: 'Business / Finance' })}
              >
                <Ionicons 
                  name={formData.careerDirection === 'Business / Finance' ? "checkmark-circle" : "ellipse-outline"} 
                  size={22} 
                  color={formData.careerDirection === 'Business / Finance' ? colors.primary : colors.gray400} 
                  style={styles.checkIcon}
                />
                <Text style={formData.careerDirection === 'Business / Finance' ? styles.careerTextSelected : styles.careerText}>
                  Business / Finance
                  </Text>
                </TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Employment</Text>
            <Text style={styles.sectionSubtitle}>Are you job hunting?</Text>
            
            <SwitchOption
              label="Looking for opportunities"
              value={formData.lookingForEmployment}
              onChange={(value) => setFormData({ ...formData, lookingForEmployment: value })}
              icon="briefcase-outline"
            />
            
            {formData.lookingForEmployment && (
              <View style={styles.eventPreferencesContainer}>
                <Text style={styles.eventPreferencesTitle}>What are you looking for?</Text>
                <Text style={styles.eventPreferencesSubtitle}>Select all that apply</Text>
                
                <EventTypeOption 
                  label="Internships" 
                  checked={formData.employmentPreferences.internships}
                  onToggle={() => setFormData({
                    ...formData,
                    employmentPreferences: {
                      ...formData.employmentPreferences,
                      internships: !formData.employmentPreferences.internships
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Full-time Jobs" 
                  checked={formData.employmentPreferences.fullTimeJobs}
                  onToggle={() => setFormData({
                    ...formData,
                    employmentPreferences: {
                      ...formData.employmentPreferences,
                      fullTimeJobs: !formData.employmentPreferences.fullTimeJobs
                    }
                  })}
                />
                
                {(formData.employmentPreferences.internships || formData.employmentPreferences.fullTimeJobs) && (
                  <View style={styles.infoContainer}>
                    <Ionicons name="information-circle" size={20} color={colors.primary} style={styles.infoIcon} />
                    <Text style={styles.infoText}>
                      We'll connect you with advisors and resources to help with your job or internship search.
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skills</Text>
            <Text style={styles.sectionSubtitle}>What do you want to improve?</Text>

            <SwitchOption
              label="Build new skills"
              value={formData.wantsSkillBuilding}
              onChange={(value) => setFormData({ ...formData, wantsSkillBuilding: value })}
              icon="build-outline"
            />
            
            {formData.wantsSkillBuilding && (
              <View style={styles.eventPreferencesContainer}>
                <Text style={styles.eventPreferencesTitle}>Skills to develop</Text>
                <Text style={styles.eventPreferencesSubtitle}>Choose your interests</Text>
                
                <EventTypeOption 
                  label="Coding Projects" 
                  checked={formData.skillPreferences.codingProjects}
                  onToggle={() => setFormData({
                    ...formData,
                    skillPreferences: {
                      ...formData.skillPreferences,
                      codingProjects: !formData.skillPreferences.codingProjects
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Resume / Interviews" 
                  checked={formData.skillPreferences.resumeInterviews}
                  onToggle={() => setFormData({
                    ...formData,
                    skillPreferences: {
                      ...formData.skillPreferences,
                      resumeInterviews: !formData.skillPreferences.resumeInterviews
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Public Speaking" 
                  checked={formData.skillPreferences.publicSpeaking}
                  onToggle={() => setFormData({
                    ...formData,
                    skillPreferences: {
                      ...formData.skillPreferences,
                      publicSpeaking: !formData.skillPreferences.publicSpeaking
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Research Skills" 
                  checked={formData.skillPreferences.researchSkills}
                  onToggle={() => setFormData({
                    ...formData,
                    skillPreferences: {
                      ...formData.skillPreferences,
                      researchSkills: !formData.skillPreferences.researchSkills
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Leadership" 
                  checked={formData.skillPreferences.leadership}
                  onToggle={() => setFormData({
                    ...formData,
                    skillPreferences: {
                      ...formData.skillPreferences,
                      leadership: !formData.skillPreferences.leadership
                    }
                  })}
                />
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Campus Life</Text>
            <Text style={styles.sectionSubtitle}>Want to get involved?</Text>

            <SwitchOption
              label="Join campus activities"
              value={formData.wantsCampusInvolvement}
              onChange={(value) => setFormData({ ...formData, wantsCampusInvolvement: value })}
              icon="people-outline"
            />
            
            {formData.wantsCampusInvolvement && (
              <View style={styles.eventPreferencesContainer}>
                <Text style={styles.eventPreferencesTitle}>Activities</Text>
                <Text style={styles.eventPreferencesSubtitle}>What would you like to join?</Text>
                
                <EventTypeOption 
                  label="Professional Clubs" 
                  checked={formData.campusInvolvementPreferences.professionalClubs}
                  onToggle={() => setFormData({
                    ...formData,
                    campusInvolvementPreferences: {
                      ...formData.campusInvolvementPreferences,
                      professionalClubs: !formData.campusInvolvementPreferences.professionalClubs
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Cultural Clubs" 
                  checked={formData.campusInvolvementPreferences.culturalClubs}
                  onToggle={() => setFormData({
                    ...formData,
                    campusInvolvementPreferences: {
                      ...formData.campusInvolvementPreferences,
                      culturalClubs: !formData.campusInvolvementPreferences.culturalClubs
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Sports & Fitness Groups" 
                  checked={formData.campusInvolvementPreferences.sportsAndFitness}
                  onToggle={() => setFormData({
                    ...formData,
                    campusInvolvementPreferences: {
                      ...formData.campusInvolvementPreferences,
                      sportsAndFitness: !formData.campusInvolvementPreferences.sportsAndFitness
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Volunteer Opportunities" 
                  checked={formData.campusInvolvementPreferences.volunteerOpportunities}
                  onToggle={() => setFormData({
                    ...formData,
                    campusInvolvementPreferences: {
                      ...formData.campusInvolvementPreferences,
                      volunteerOpportunities: !formData.campusInvolvementPreferences.volunteerOpportunities
                    }
                  })}
                />
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Housing</Text>
            <Text style={styles.sectionSubtitle}>Need help finding a place?</Text>

            <SwitchOption
              label="Looking for housing"
              value={formData.needsHousing}
              onChange={(value) => setFormData({ ...formData, needsHousing: value })}
              icon="home-outline"
            />
            
            {formData.needsHousing && (
              <View style={styles.eventPreferencesContainer}>
                <Text style={styles.eventPreferencesTitle}>Housing options</Text>
                <Text style={styles.eventPreferencesSubtitle}>What are you looking for?</Text>
                
                <EventTypeOption 
                  label="On-campus housing" 
                  checked={formData.housingPreferences.onCampus}
                  onToggle={() => setFormData({
                    ...formData,
                    housingPreferences: {
                      ...formData.housingPreferences,
                      onCampus: !formData.housingPreferences.onCampus
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Off-campus apartment" 
                  checked={formData.housingPreferences.offCampus}
                  onToggle={() => setFormData({
                    ...formData,
                    housingPreferences: {
                      ...formData.housingPreferences,
                      offCampus: !formData.housingPreferences.offCampus
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Looking for roommates" 
                  checked={formData.housingPreferences.roommates}
                  onToggle={() => setFormData({
                    ...formData,
                    housingPreferences: {
                      ...formData.housingPreferences,
                      roommates: !formData.housingPreferences.roommates
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Short-term housing" 
                  checked={formData.housingPreferences.shortTerm}
                  onToggle={() => setFormData({
                    ...formData,
                    housingPreferences: {
                      ...formData.housingPreferences,
                      shortTerm: !formData.housingPreferences.shortTerm
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Long-term lease" 
                  checked={formData.housingPreferences.longTerm}
                  onToggle={() => setFormData({
                    ...formData,
                    housingPreferences: {
                      ...formData.housingPreferences,
                      longTerm: !formData.housingPreferences.longTerm
                    }
                  })}
                />

                <View style={styles.infoContainer}>
                  <Ionicons name="information-circle" size={20} color={colors.primary} style={styles.infoIcon} />
                  <Text style={styles.infoText}>
                    We'll provide resources on housing options and connect you with potential roommates.
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Campus Updates</Text>
            <Text style={styles.sectionSubtitle}>Want to stay informed?</Text>

            <SwitchOption
              label="Send me updates"
              value={formData.wantsTipsAndEvents}
              onChange={(value) => setFormData({ ...formData, wantsTipsAndEvents: value })}
              icon="notifications-outline"
            />
            
            {formData.wantsTipsAndEvents && (
              <View style={styles.eventPreferencesContainer}>
                <Text style={styles.eventPreferencesTitle}>Event types</Text>
                <Text style={styles.eventPreferencesSubtitle}>What interests you?</Text>
                
                <EventTypeOption 
                  label="Free Food Events" 
                  checked={formData.eventPreferences.freeFoodEvents}
                  onToggle={() => setFormData({
                    ...formData,
                    eventPreferences: {
                      ...formData.eventPreferences,
                      freeFoodEvents: !formData.eventPreferences.freeFoodEvents
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Networking Events" 
                  checked={formData.eventPreferences.networkingEvents}
                  onToggle={() => setFormData({
                    ...formData,
                    eventPreferences: {
                      ...formData.eventPreferences,
                      networkingEvents: !formData.eventPreferences.networkingEvents
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Workshops & Training" 
                  checked={formData.eventPreferences.workshopsEvents}
                  onToggle={() => setFormData({
                    ...formData,
                    eventPreferences: {
                      ...formData.eventPreferences,
                      workshopsEvents: !formData.eventPreferences.workshopsEvents
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Social & Entertainment" 
                  checked={formData.eventPreferences.socialEvents}
                  onToggle={() => setFormData({
                    ...formData,
                    eventPreferences: {
                      ...formData.eventPreferences,
                      socialEvents: !formData.eventPreferences.socialEvents
                    }
                  })}
                />
                
                <EventTypeOption 
                  label="Career Fairs" 
                  checked={formData.eventPreferences.careerFairs}
                  onToggle={() => setFormData({
                    ...formData,
                    eventPreferences: {
                      ...formData.eventPreferences,
                      careerFairs: !formData.eventPreferences.careerFairs
                    }
                  })}
              />
            </View>
          )}
          </View>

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
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.gray500,
  },
  headerImage: {
    width: '100%',
    height: 120,
    marginBottom: spacing.lg,
  },
  scrollView: {
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray100,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: spacing.xs,
    color: colors.gray900,
  },
  sectionSubtitle: {
    fontSize: 15,
    color: colors.gray600,
    marginBottom: spacing.md,
  },
  careerOptions: {
    marginBottom: spacing.sm,
  },
  careerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  careerOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
  },
  checkIcon: {
    marginRight: spacing.sm,
  },
  careerText: {
    fontSize: 16,
    color: colors.gray800,
  },
  careerTextSelected: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
  },
  card: {
    flexDirection: 'row',
    padding: spacing.md,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderRadius: 12,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  cardIconContainer: {
    marginRight: spacing.md,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: colors.gray600,
    lineHeight: 20,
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
  eventPreferencesContainer: {
    marginTop: spacing.md,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderRadius: 12,
    padding: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  eventPreferencesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 4,
  },
  eventPreferencesSubtitle: {
    fontSize: 14,
    color: colors.gray600,
    marginBottom: spacing.sm,
  },
  eventTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    marginVertical: 2,
  },
  eventTypeLabel: {
    fontSize: 15,
    color: colors.gray800,
    marginLeft: spacing.xs,
  },
  eventTypeLabelSelected: {
    color: colors.primary,
    fontWeight: '500',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(59, 130, 246, 0.2)',
  },
  infoIcon: {
    marginRight: spacing.xs,
    marginTop: 2,
  },
  infoText: {
    fontSize: 14,
    color: colors.gray700,
    flex: 1,
    lineHeight: 20,
  },
});
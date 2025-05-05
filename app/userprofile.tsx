import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
  Platform,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { colors, spacing } from '../lib/theme';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

const GRID_ITEMS_PER_ROW = 3;
const GRID_SPACING = 2;
const windowWidth = Dimensions.get('window').width;
const GRID_ITEM_WIDTH = (windowWidth - (GRID_SPACING * (GRID_ITEMS_PER_ROW + 1))) / GRID_ITEMS_PER_ROW;

interface Profile {
  displayName: string;
  bio: string;
  location: string;
  profilePicture: string;
  major: string;
  graduationYear: string;
  interests: string[];
  photos: string[];
  connections: number;
}

const DEFAULT_PROFILE: Profile = {
  displayName: '',
  bio: 'Computer Science student. Passionate about mobile development and AI.',
  location: 'San Jose, CA',
  profilePicture: '',
  major: '',
  graduationYear: '',
  interests: ['Mobile Development', 'Artificial Intelligence', 'Web Development', 'Cloud Computing'],
  photos: [],
  connections: 0
};

export default function UserProfile() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    requestPermissions();
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      // First try to get profile from Firestore if user is logged in
      const userId = await AsyncStorage.getItem('currentUserId');
      if (userId) {
        const userDocRef = doc(db, 'users', userId);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          // Map Firestore user data to our Profile type
          const userProfile: Profile = {
            displayName: userData.name || '',
            bio: userData.bio || 'Computer Science student. Passionate about mobile development and AI.',
            location: userData.country || 'San Jose, CA',
            profilePicture: userData.profilePicture || '',
            major: userData.major || (userData.studentInfo?.major || ''),
            graduationYear: userData.graduationYear || (userData.studentInfo?.graduationYear || ''),
            interests: userData.interests || [],
            photos: userData.photos || [],
            connections: userData.connections || 0
          };
          setProfile(userProfile);
          setEditedProfile(userProfile);
          console.log('Profile loaded from Firestore');
          setLoading(false);
          return;
        }
      }
      
      // Fallback to AsyncStorage if Firestore fails or user is not logged in
      const savedProfile = await AsyncStorage.getItem('userProfile');
      if (savedProfile) {
        const parsedProfile = JSON.parse(savedProfile);
        setProfile(parsedProfile);
        setEditedProfile(parsedProfile);
      }
      
      // Last resort, check if we have studentInfo in AsyncStorage
      const studentInfoStr = await AsyncStorage.getItem('studentInfo');
      if (studentInfoStr) {
        const studentInfo = JSON.parse(studentInfoStr);
        // Update profile with studentInfo data
        setProfile(prev => ({
          ...prev,
          displayName: studentInfo.name || prev.displayName,
          major: studentInfo.major || prev.major,
          interests: studentInfo.interests || prev.interests
        }));
        setEditedProfile(prev => ({
          ...prev,
          displayName: studentInfo.name || prev.displayName,
          major: studentInfo.major || prev.major,
          interests: studentInfo.interests || prev.interests
        }));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please grant access to your photo library to upload photos.',
        [{ text: 'OK' }]
      );
    }
  };

  const handlePickImage = async (isProfilePicture = false) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: isProfilePicture ? [1, 1] : [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        if (isProfilePicture) {
          setProfile(prev => ({
            ...prev,
            profilePicture: result.assets[0].uri
          }));
        } else {
          setProfile(prev => ({
            ...prev,
            photos: [...prev.photos, result.assets[0].uri]
          }));
        }
      }
    } catch (error) {
      Alert.alert(
        'Error',
        'There was an error selecting your image. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleEditProfile = () => {
    if (isEditing) {
      // Save changes
      setProfile(editedProfile);
      setIsEditing(false);
    } else {
      setEditedProfile(profile);
      setIsEditing(true);
    }
  };

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await loadProfile();
    setRefreshing(false);
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Stack.Screen 
          options={{
            title: profile.displayName,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.gray50 },
          }} 
        />
        
        <View style={styles.content}>
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.profileImageContainer}
              onPress={() => handlePickImage(true)}
            >
              {profile.profilePicture ? (
                <Image 
                  source={{ uri: profile.profilePicture }} 
                  style={styles.profileImage}
                />
              ) : (
                <View style={[styles.profileImage, styles.noProfileImage]}>
                  <Ionicons name="person" size={40} color={colors.gray600} />
                </View>
              )}
              <View style={styles.editOverlay}>
                <Ionicons name="camera" size={20} color={colors.white} />
              </View>
            </TouchableOpacity>

            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{profile.photos.length}</Text>
                <Text style={styles.statLabel}>Posts</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{profile.connections}</Text>
                <Text style={styles.statLabel}>Connections</Text>
              </View>
            </View>
          </View>

          <View style={styles.bioSection}>
            {isEditing ? (
              <>
                <TextInput
                  style={[styles.displayName, styles.input]}
                  value={editedProfile.displayName}
                  onChangeText={(text) => setEditedProfile(prev => ({ ...prev, displayName: text }))}
                />
                <TextInput
                  style={[styles.majorYear, styles.input]}
                  value={`${editedProfile.major} '${editedProfile.graduationYear}`}
                  onChangeText={(text) => {
                    const [major, year] = text.split("'");
                    setEditedProfile(prev => ({
                      ...prev,
                      major: major.trim(),
                      graduationYear: year?.trim() || prev.graduationYear
                    }));
                  }}
                />
                <TextInput
                  style={[styles.location, styles.input]}
                  value={editedProfile.location}
                  onChangeText={(text) => setEditedProfile(prev => ({ ...prev, location: text }))}
                />
                <TextInput
                  style={[styles.bio, styles.input]}
                  value={editedProfile.bio}
                  multiline
                  onChangeText={(text) => setEditedProfile(prev => ({ ...prev, bio: text }))}
                />
              </>
            ) : (
              <>
                <Text style={styles.displayName}>{profile.displayName}</Text>
                <Text style={styles.majorYear}>{profile.major} '{profile.graduationYear}</Text>
                <Text style={styles.location}>{profile.location}</Text>
                <Text style={styles.bio}>{profile.bio}</Text>
              </>
            )}
            
            <View style={styles.interestsContainer}>
              {profile.interests.map((interest, index) => (
                <View key={index} style={styles.interestTag}>
                  <Text style={styles.interestText}>{interest}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.photosSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Photos</Text>
              <TouchableOpacity onPress={() => handlePickImage(false)}>
                <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {profile.photos.length > 0 ? (
              <FlatList
                data={profile.photos}
                numColumns={GRID_ITEMS_PER_ROW}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <Image
                    source={{ uri: item }}
                    style={styles.gridImage}
                  />
                )}
                keyExtractor={(item, index) => index.toString()}
              />
            ) : (
              <View style={styles.emptyPhotosContainer}>
                <Ionicons name="images-outline" size={48} color={colors.gray600} />
                <Text style={styles.emptyPhotosText}>No photos yet</Text>
              </View>
            )}
          </View>

          <View style={styles.editSection}>
            <TouchableOpacity 
              style={[styles.editButton, isEditing && styles.saveButton]} 
              onPress={handleEditProfile}
            >
              <Ionicons name={isEditing ? "checkmark" : "pencil"} size={20} color={colors.white} />
              <Text style={styles.editButtonText}>
                {isEditing ? 'Save Profile' : 'Edit Profile'}
              </Text>
            </TouchableOpacity>
          </View>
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
    paddingTop: Platform.OS === 'ios' ? spacing.xl : spacing.lg,
  },
  header: {
    flexDirection: 'row',
    padding: spacing.lg,
    alignItems: 'center',
  },
  profileImageContainer: {
    position: 'relative',
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  noProfileImage: {
    backgroundColor: colors.gray200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.gray900,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray600,
  },
  bioSection: {
    padding: spacing.lg,
  },
  displayName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.gray900,
    marginBottom: spacing.sm,
  },
  majorYear: {
    fontSize: 16,
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  location: {
    fontSize: 14,
    color: colors.gray600,
    marginBottom: spacing.sm,
  },
  bio: {
    fontSize: 14,
    color: colors.gray800,
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: 8,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.white,
  },
  interestsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm,
  },
  interestTag: {
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 16,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
  },
  interestText: {
    fontSize: 12,
    color: colors.gray600,
  },
  photosSection: {
    padding: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.gray900,
  },
  gridImage: {
    width: GRID_ITEM_WIDTH,
    height: GRID_ITEM_WIDTH,
    marginBottom: GRID_SPACING,
    marginRight: GRID_SPACING,
  },
  emptyPhotosContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    backgroundColor: colors.gray100,
    borderRadius: 8,
  },
  emptyPhotosText: {
    marginTop: spacing.sm,
    color: colors.gray600,
    fontSize: 14,
  },
  editSection: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  editButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    borderRadius: 8,
    gap: spacing.xs,
  },
  saveButton: {
    backgroundColor: colors.success,
  },
  editButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
}); 
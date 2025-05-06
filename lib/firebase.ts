import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  updateDoc, 
  doc, 
  setDoc, 
  getDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  orderBy,
  Timestamp,
  deleteDoc,
  limit,
  documentId,
  increment
} from 'firebase/firestore';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFunctions } from 'firebase/functions';
import { 
  UserProfile, 
  StudentStage, 
  ChecklistItem, 
  ProfileCompletion, 
  CHECKLIST_ITEMS 
} from '../types/profile';
import { Club, Nudge, NUDGE_TRIGGERS } from '../types/dashboard';
import { TimelineEvent } from '../types/timeline';
import { Mentor, MentorRequest, MentorMatch } from '../types/mentor';
import { DiscoveryItem, DiscoverySection, DiscoveryPreferences } from '../types/discovery';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC02jvmEnBuJzpsKPUAJdkWHV5tnDDwhgY",
  authDomain: "bridge-app-d3a59.firebaseapp.com",
  projectId: "bridge-app-d3a59",
  storageBucket: "bridge-app-d3a59.firebasestorage.app",
  messagingSenderId: "37327431767",
  appId: "1:37327431767:web:5c2574e9ce0e92a2741b12",
  measurementId: "G-JL81CG0HXP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Auth with manual persistence
console.log('Initializing Firebase Auth with manual persistence');
const auth = getAuth(app);

// Set up auth state listener to ensure persistence via AsyncStorage
onAuthStateChanged(auth, async (user) => {
  if (user) {
    console.log('Firebase Auth state changed: User is signed in', user.uid);
    
    // Manually store auth data in AsyncStorage for persistence
    try {
      await AsyncStorage.setItem('currentUserId', user.uid);
      await AsyncStorage.setItem('userData', JSON.stringify({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName
      }));
      console.log('✅ User data stored in AsyncStorage for persistence');
      
      // Also store auth tokens if available (helps with persistence)
      try {
        const token = await user.getIdToken();
        await AsyncStorage.setItem('authToken', token);
        console.log('Auth token stored in AsyncStorage');
      } catch (tokenError) {
        console.warn('Could not store auth token:', tokenError);
      }
    } catch (error) {
      console.error('Error storing user data in AsyncStorage:', error);
    }
  } else {
    console.log('Firebase Auth state changed: No user is signed in');
    
    // When user signs out, check if we should clear AsyncStorage
    // If this is an intentional sign out (not just a Firebase auth state reset)
    try {
      const shouldClearStorage = await AsyncStorage.getItem('shouldClearAuthStorageOnSignOut');
      const rememberedUser = await AsyncStorage.getItem('rememberMe');
      const persistenceType = await AsyncStorage.getItem('authPersistence');
      
      console.log('Auth state changed to null with Remember Me:', rememberedUser, 
                  'Persistence:', persistenceType, 
                  'Should clear:', shouldClearStorage);
      
      if (shouldClearStorage === 'true') {
        // Clear user data from AsyncStorage
        await AsyncStorage.removeItem('currentUserId');
        await AsyncStorage.removeItem('userData');
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('shouldClearAuthStorageOnSignOut');
        console.log('User data cleared from AsyncStorage on sign out');
      } else if (rememberedUser === 'true' && persistenceType === 'PERSISTENT') {
        // If Remember Me is enabled, keep the user data for faster sign-in next time
        console.log('Firebase auth state is null but keeping user data for Remember Me');
      } else {
        console.log('Firebase auth state is null but keeping AsyncStorage data for offline use');
      }
    } catch (error) {
      console.error('Error handling AsyncStorage on sign out:', error);
    }
  }
});

// Export auth
export { auth };

// Initialize storage
export const storage = getStorage(app);

// Initialize functions 
export const functions = getFunctions(app);

// Collection references
const usersRef = collection(db, 'users');
const postsRef = collection(db, 'posts');
const clubsRef = collection(db, 'clubs');
const nudgesRef = collection(db, 'nudges');
const timelineEventsRef = (userId: string) => collection(db, 'users', userId, 'timelineEvents');
const mentorRequestsRef = (userId: string) => collection(db, 'users', userId, 'mentorRequests');
const mentorsRef = collection(db, 'mentors');

// User profile functions
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (userDoc.exists()) {
      return userDoc.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
};

export const updateUserProfile = async (
  userId: string,
  updates: Partial<UserProfile>
) => {
  try {
    await updateDoc(doc(db, 'users', userId), updates);
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

export const initializeUserProfile = async (
  userId: string,
  email: string,
  name: string
) => {
  try {
    console.log('Initializing user profile with userId:', userId);
    
    // Check if CHECKLIST_ITEMS is properly defined
    let initialProfileCompletion: ProfileCompletion = {};
    
  try {
    // Convert checklist items array to object format
      initialProfileCompletion = {
      APPLYING: Object.fromEntries(
          (CHECKLIST_ITEMS.APPLYING || []).map((item: ChecklistItem) => [item.id, { ...item }])
      ),
      ADMITTED: Object.fromEntries(
          (CHECKLIST_ITEMS.ADMITTED || []).map((item: ChecklistItem) => [item.id, { ...item }])
      ),
      STUDYING: Object.fromEntries(
          (CHECKLIST_ITEMS.STUDYING || []).map((item: ChecklistItem) => [item.id, { ...item }])
      )
    };
    } catch (checklistError) {
      console.error('Error processing CHECKLIST_ITEMS:', checklistError);
      // Provide a fallback empty structure
      initialProfileCompletion = {
        APPLYING: {},
        ADMITTED: {},
        STUDYING: {},
        CPT: {}
      };
    }

    // Get student info from AsyncStorage to populate the user profile
    let degreeType: 'UG' | 'MS' = 'UG'; // Set a variable but we'll actually determine it from studentInfo
    let major = '';
    let college = '';
    let department = '';
    let interests: string[] = [];
    
    try {
      const studentInfoStr = await AsyncStorage.getItem('studentInfo');
      if (studentInfoStr) {
        const studentInfo = JSON.parse(studentInfoStr);
        
        // Map degree level correctly based on student info
        if (studentInfo.degreeLevel) {
          if (studentInfo.degreeLevel === 'undergraduate') {
            degreeType = 'UG';
          } else if (studentInfo.degreeLevel === 'graduate') {
            degreeType = 'MS';
          }
          // We don't have a PhD option in the app
        }
        
        // Get other fields from studentInfo
        major = studentInfo.major || '';
        college = studentInfo.college || '';
        department = studentInfo.department || '';
        interests = studentInfo.interests || [];
        
        // Use the name from studentInfo if available
        if (studentInfo.name) {
          name = studentInfo.name;
        }
      } else {
        // If no studentInfo, check if we have applying quiz data with degreeType
        const applyingPrefsStr = await AsyncStorage.getItem('applyingPreferences');
        if (applyingPrefsStr) {
          const applyingPrefs = JSON.parse(applyingPrefsStr);
          if (applyingPrefs.degreeType) {
            // This should already be in the correct format (UG or MS)
            degreeType = applyingPrefs.degreeType;
          }
        }
      }
    } catch (error) {
      console.error('Error getting student info from AsyncStorage:', error);
    }

    // Get the user's stage from AsyncStorage if it exists
    let userStage: StudentStage = 'APPLYING'; // Default stage
    try {
      const savedStage = await AsyncStorage.getItem('selectedStage');
      console.log('Found stage in AsyncStorage during profile initialization:', savedStage);
      
      if (savedStage === 'ADMITTED' || savedStage === 'STUDYING' || savedStage === 'CPT') {
        userStage = savedStage as StudentStage;
      }
    } catch (error) {
      console.error('Error checking for saved stage in AsyncStorage:', error);
    }

    const userProfile: UserProfile = {
      id: userId,
      email,
      name,
      major,
      interests,
      stage: userStage, // Use the stage from AsyncStorage or default
      profileCompletion: initialProfileCompletion,
      college: college,
      department: department,
      preferences: {
        degreeType,
        discovery: {
          showBridgeBuddy: true,
          showStudentOrgs: true
        }
      }
    };
    
    try {
      // Add the original studentInfo object if it exists
      const studentInfoStr = await AsyncStorage.getItem('studentInfo');
      if (studentInfoStr) {
        const studentInfo = JSON.parse(studentInfoStr);
        userProfile.studentInfo = studentInfo;
      }
    } catch (error) {
      console.error('Error adding studentInfo to user profile:', error);
    }
    
    console.log('About to save user profile to Firestore with stage:', userStage);
    await setDoc(doc(db, 'users', userId), userProfile);
    console.log('User profile saved to Firestore successfully');
    return userProfile;
  } catch (error) {
    console.error('Error initializing user profile:', error);
    throw error;
  }
};

// Types
export interface Comment {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  timestamp: Timestamp;
  likes?: string[]; // Array of user IDs who liked the comment
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  timestamp: any;
  likes: string[];
  comments: Comment[];
  category?: 'General' | 'Introduce Yourself' | 'SJSU';
}

// Post functions
export const createPost = async (post: Omit<Post, 'id' | 'timestamp' | 'likes' | 'comments'>) => {
  return addDoc(postsRef, {
    ...post,
    timestamp: serverTimestamp(),
    likes: [],
    comments: []
  });
};

export const getPosts = async () => {
  const q = query(postsRef, orderBy('timestamp', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Post[];
};

export const toggleLike = async (postId: string, userId: string) => {
  const postRef = doc(db, 'posts', postId);
  const post = (await getDocs(query(collection(db, 'posts')))).docs
    .find(doc => doc.id === postId);
  
  if (post?.data().likes.includes(userId)) {
    await updateDoc(postRef, {
      likes: arrayRemove(userId)
    });
  } else {
    await updateDoc(postRef, {
      likes: arrayUnion(userId)
    });
  }
};

export const addComment = async (
  postId: string,
  comment: Omit<Comment, 'id' | 'timestamp'>
) => {
  const postRef = doc(db, 'posts', postId);
  const newComment = {
    ...comment,
    id: Math.random().toString(36).substr(2, 9),
    timestamp: Timestamp.now()
  };
  
  await updateDoc(postRef, {
    comments: arrayUnion(newComment)
  });
  
  return newComment;
};

export const toggleCommentLike = async (postId: string, commentId: string, userId: string) => {
  try {
    const postRef = doc(db, 'posts', postId);
    const postDoc = await getDoc(postRef);
    
    if (!postDoc.exists()) {
      throw new Error('Post not found');
    }

    const post = postDoc.data() as Post;
    const commentIndex = post.comments.findIndex(c => c.id === commentId);
    
    if (commentIndex === -1) {
      throw new Error('Comment not found');
    }

    const comment = post.comments[commentIndex];
    const likes = comment.likes || [];
    const userLikeIndex = likes.indexOf(userId);

    if (userLikeIndex === -1) {
      likes.push(userId);
    } else {
      likes.splice(userLikeIndex, 1);
    }

    post.comments[commentIndex] = {
      ...comment,
      likes
    };

    await updateDoc(postRef, { comments: post.comments });
  } catch (error) {
    console.error('Error toggling comment like:', error);
    throw error;
  }
};

export const deleteComment = async (postId: string, commentId: string) => {
  try {
    const postRef = doc(db, 'posts', postId);
    const postDoc = await getDoc(postRef);
    
    if (!postDoc.exists()) {
      throw new Error('Post not found');
    }

    const post = postDoc.data() as Post;
    const updatedComments = post.comments.filter(c => c.id !== commentId);

    await updateDoc(postRef, { comments: updatedComments });
  } catch (error) {
    console.error('Error deleting comment:', error);
    throw error;
  }
};

export const getPost = async (postId: string): Promise<Post | null> => {
  try {
    const postDoc = await getDoc(doc(db, 'posts', postId));
    if (!postDoc.exists()) {
      return null;
    }
    return { id: postDoc.id, ...postDoc.data() } as Post;
  } catch (error) {
    console.error('Error fetching post:', error);
    throw error;
  }
};

export const deletePost = async (postId: string) => {
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    console.error('Error deleting post:', error);
    throw error;
  }
};

// Club functions
export const getClubs = async (): Promise<Club[]> => {
  try {
    const snapshot = await getDocs(clubsRef);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Club[];
  } catch (error) {
    console.error('Error getting clubs:', error);
    throw error;
  }
};

export const getRecommendedClubs = async (userInterests: string[]): Promise<Club[]> => {
  try {
    const clubs = await getClubs();
    return clubs.filter(club =>
      club.categories.some(category =>
        userInterests.includes(category.toLowerCase())
      )
    );
  } catch (error) {
    console.error('Error getting recommended clubs:', error);
    throw error;
  }
};

// Nudge functions
export const getNudges = async (): Promise<Nudge[]> => {
  try {
    const snapshot = await getDocs(nudgesRef);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Nudge[];
  } catch (error) {
    console.error('Error getting nudges:', error);
    throw error;
  }
};

export const getRelevantNudges = async (userProfile: UserProfile): Promise<Nudge[]> => {
  try {
    const allNudges = await getNudges();
    return allNudges.filter(nudge => {
      // Check if nudge is relevant for user's stage
      if (nudge.stage !== userProfile.stage) return false;

      // Check if trigger condition is met
      const triggerFn = NUDGE_TRIGGERS[nudge.trigger];
      return triggerFn ? triggerFn(userProfile) : false;
    });
  } catch (error) {
    console.error('Error getting relevant nudges:', error);
    throw error;
  }
};

// Timeline functions
export const addTimelineEvent = async (userId: string, event: Omit<TimelineEvent, 'id' | 'timestamp'>) => {
  try {
    const docRef = await addDoc(timelineEventsRef(userId), {
      ...event,
      timestamp: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding timeline event:', error);
    throw error;
  }
};

export const getTimelineEvents = async (userId: string, category?: string): Promise<TimelineEvent[]> => {
  try {
    let q;
    if (category) {
      // If filtering by category, first get all events for that category
      q = query(
        timelineEventsRef(userId),
        where('category', '==', category)
      );
    } else {
      // If no category filter, just order by timestamp
      q = query(
        timelineEventsRef(userId),
        orderBy('timestamp', 'desc')
      );
    }
    
    const snapshot = await getDocs(q);
    const events = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as TimelineEvent));

    // If we're filtering by category, sort the results in memory
    // This is a temporary solution until the index is created
    if (category) {
      events.sort((a, b) => b.timestamp.seconds - a.timestamp.seconds);
    }

    return events;
  } catch (error) {
    console.error('Error getting timeline events:', error);
    // Check if it's an indexing error
    if (error instanceof Error && error.message.includes('index')) {
      console.log('Please create the required Firestore index. Using fallback query...');
      // Fallback: Get all events and filter/sort in memory
      try {
        const allEvents = await getDocs(timelineEventsRef(userId));
        const events = allEvents.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as TimelineEvent));

        return events
          .filter(event => !category || event.category === category)
          .sort((a, b) => b.timestamp.seconds - a.timestamp.seconds);
      } catch (fallbackError) {
        console.error('Fallback query failed:', fallbackError);
        throw fallbackError;
      }
    }
    throw error;
  }
};

// Mentor functions
export const getMentors = async (): Promise<Mentor[]> => {
  try {
    const snapshot = await getDocs(mentorsRef);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Mentor));
  } catch (error) {
    console.error('Error getting mentors:', error);
    throw error;
  }
};

export const getSuggestedMentors = async (userProfile: UserProfile): Promise<MentorMatch[]> => {
  try {
    const mentors = await getMentors();
    return mentors
      .map(mentor => {
        const commonalities = {
          major: mentor.major.toLowerCase() === userProfile.major?.toLowerCase(),
          country: mentor.country.toLowerCase() === userProfile.country?.toLowerCase(),
          goals: mentor.careerGoals.filter(goal => 
            userProfile.careerGoals?.includes(goal.toLowerCase())
          )
        };
        
        const matchScore = (
          (commonalities.major ? 3 : 0) +
          (commonalities.country ? 2 : 0) +
          (commonalities.goals.length * 1)
        );

        return {
          mentor,
          matchScore,
          commonalities
        };
      })
      .filter(match => match.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 3);
  } catch (error) {
    console.error('Error getting suggested mentors:', error);
    throw error;
  }
};

export const requestMentor = async (
  studentId: string,
  mentorId: string,
  message?: string
): Promise<string> => {
  try {
    const docRef = await addDoc(mentorRequestsRef(studentId), {
      mentorId,
      studentId,
      status: 'pending',
      message,
      timestamp: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error requesting mentor:', error);
    throw error;
  }
};

export const getMentorRequests = async (userId: string): Promise<MentorRequest[]> => {
  try {
    const snapshot = await getDocs(mentorRequestsRef(userId));
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as MentorRequest));
  } catch (error) {
    console.error('Error getting mentor requests:', error);
    throw error;
  }
};

// Stage progression function
export const checkAndUpdateStage = async (userId: string, userProfile: UserProfile): Promise<boolean> => {
  try {
    const currentStage = userProfile.stage;
    const stageChecklist = userProfile.profileCompletion?.[currentStage];
    
    if (!stageChecklist) return false;
    
    const allTasksComplete = Object.values(stageChecklist)
      .every(item => item.completed);
    
    if (allTasksComplete) {
      let nextStage: StudentStage;
      switch (currentStage) {
        case 'APPLYING':
          nextStage = 'ADMITTED';
          break;
        case 'ADMITTED':
          nextStage = 'STUDYING';
          break;
        case 'STUDYING':
          nextStage = 'CPT';
          break;
        case 'CPT':
          // CPT is the final stage
          return false;
        default:
          return false;
      }
      
      // Update user stage
      await updateUserProfile(userId, { stage: nextStage });
      
      // Add timeline event
      await addTimelineEvent(userId, {
        type: 'stage_change',
        title: `Advanced to ${nextStage} Stage! 🎉`,
        description: `Congratulations! You've completed all tasks in the ${currentStage} stage.`,
        category: 'General',
        metadata: {
          fromStage: currentStage,
          toStage: nextStage
        }
      });
      
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('Error checking and updating stage:', error);
    throw error;
  }
};

// Discovery functions
export const getDiscoveryItems = async (category: string, itemLimit = 10): Promise<DiscoveryItem[]> => {
  try {
    const itemsRef = collection(db, 'discovery', category, 'items');
    const q = query(itemsRef, orderBy('rating', 'desc'), limit(itemLimit));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      console.log(`No discovery items found for category: ${category}`);
      return [];
    }
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as DiscoveryItem));
  } catch (error) {
    console.error(`Error getting discovery items for ${category}:`, error);
    return [];
  }
};

export const getAllDiscoveryCategories = async (): Promise<string[]> => {
  try {
    const categoryRef = collection(db, 'discovery');
    const snapshot = await getDocs(categoryRef);
    
    if (snapshot.empty) {
      console.log('No discovery categories found');
      return [];
    }
    
    return snapshot.docs.map(doc => doc.id);
  } catch (error) {
    console.error('Error getting discovery categories:', error);
    return [];
  }
};

export const getDiscoverySection = async (categoryId: string, itemLimit = 5): Promise<DiscoverySection | null> => {
  try {
    // Get the category document to retrieve metadata
    const categoryDoc = await getDoc(doc(db, 'discovery', categoryId));
    
    if (!categoryDoc.exists()) {
      console.log(`Category not found: ${categoryId}`);
      return null;
    }
    
    const categoryData = categoryDoc.data();
    
    // Get items for this category
    const items = await getDiscoveryItems(categoryId, itemLimit);
    
    return {
      id: categoryId,
      title: categoryData.title || categoryId,
      icon: categoryData.icon || 'help-circle-outline',
      items
    };
  } catch (error) {
    console.error(`Error getting discovery section for ${categoryId}:`, error);
    return null;
  }
};

export const getDiscoverySections = async (categories: string[] = []): Promise<DiscoverySection[]> => {
  try {
    // If no categories specified, get all categories
    let categoriesToFetch = categories;
    if (categories.length === 0) {
      categoriesToFetch = await getAllDiscoveryCategories();
    }
    
    const sections: DiscoverySection[] = [];
    
    // Fetch each category
    for (const category of categoriesToFetch) {
      const section = await getDiscoverySection(category);
      if (section && section.items.length > 0) {
        sections.push(section);
      }
    }
    
    return sections;
  } catch (error) {
    console.error('Error getting discovery sections:', error);
    return [];
  }
};

export const getUserDiscoveryPreferences = async (userId: string): Promise<DiscoveryPreferences | null> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    
    if (!userDoc.exists()) {
      console.log(`User not found: ${userId}`);
      return null;
    }
    
    const userData = userDoc.data() as UserProfile;
    
    // Create a safe default discovery preferences object that matches the DiscoveryPreferences interface
    const defaultPrefs: DiscoveryPreferences = {
      favorites: [],
      dietary: [],
      grocery: [],
      restaurant: [],
      housing: [],
      favoriteCategories: []
    };
    
    // If user has no preferences at all, return the default
    if (!userData.preferences) {
      return defaultPrefs;
    }
    
    // Return a safe object that matches the DiscoveryPreferences interface
    return {
      ...defaultPrefs,
      // Include any existing properties from UserPreferences that match DiscoveryPreferences
      favorites: userData.preferences.favorites || [],
      dietary: userData.preferences.dietary || [],
      grocery: userData.preferences.grocery || [],
      restaurant: userData.preferences.restaurant || [],
      housing: userData.preferences.housing || [],
      favoriteCategories: userData.preferences.favoriteCategories || []
    };
  } catch (error) {
    console.error('Error getting user discovery preferences:', error);
    return null;
  }
};

export const updateUserDiscoveryPreferences = async (
  userId: string, 
  preferences: DiscoveryPreferences
): Promise<void> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    
    if (!userDoc.exists()) {
      throw new Error(`User not found: ${userId}`);
    }
    
    const userData = userDoc.data() as UserProfile;
    
    // Update preferences
    await updateDoc(doc(db, 'users', userId), {
      'preferences.discovery': {
        ...userData.preferences?.discovery,
        ...preferences
      }
    });
  } catch (error) {
    console.error('Error updating user discovery preferences:', error);
    throw error;
  }
};

export const markDiscoveryItemAsFavorite = async (userId: string, itemId: string): Promise<void> => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      'preferences.discovery.favorites': arrayUnion(itemId)
    });
  } catch (error) {
    console.error('Error marking discovery item as favorite:', error);
    throw error;
  }
};

export const removeDiscoveryItemFromFavorites = async (userId: string, itemId: string): Promise<void> => {
  try {
    await updateDoc(doc(db, 'users', userId), {
      'preferences.discovery.favorites': arrayRemove(itemId)
    });
  } catch (error) {
    console.error('Error removing discovery item from favorites:', error);
    throw error;
  }
};

export const getUserFavoriteDiscoveryItems = async (userId: string): Promise<DiscoveryItem[]> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    
    if (!userDoc.exists()) {
      console.log(`User not found: ${userId}`);
      return [];
    }
    
    const userData = userDoc.data() as UserProfile;
    
    // Safely access the favorites array
    const favorites = userData.preferences?.favorites || [];
    
    if (favorites.length === 0) {
      return [];
    }
    
    // For each favorite, we need to find its category first, then get the item
    const items: DiscoveryItem[] = [];
    
    // Get all discovery categories
    const categories = await getAllDiscoveryCategories();
    
    // For each category, check if items exist
    for (const category of categories) {
      // This could be optimized with a more direct query if we stored category with the favorite ID
      const itemsRef = collection(db, 'discovery', category, 'items');
      
      // Query in batches of 10 IDs at a time (Firestore limit)
      const batchSize = 10;
      for (let i = 0; i < favorites.length; i += batchSize) {
        const batch = favorites.slice(i, i + batchSize);
        const q = query(itemsRef, where(documentId(), 'in', batch));
        const snapshot = await getDocs(q);
        
        snapshot.forEach(doc => {
          items.push({
            id: doc.id,
            ...doc.data(),
          } as DiscoveryItem);
        });
      }
    }
    
    return items;
  } catch (error) {
    console.error('Error getting user favorite discovery items:', error);
    return [];
  }
};

// ML Data Collection Functions

/**
 * Logs user activity for ML training purposes
 * @param userId The user ID
 * @param activityType The type of activity (e.g., 'quiz_completed', 'checklist_item', 'chat')
 * @param data The activity data to log
 */
export const logUserActivity = async (
  userId: string, 
  activityType: 'quiz_response' | 'checklist_item' | 'chat' | 'page_view' | 'feature_use',
  data: any
): Promise<void> => {
  try {
    if (!userId) {
      console.error('Cannot log activity: No user ID provided');
      return;
    }

    // Create the activity log entry
    const activityLog = {
      userId,
      activityType,
      data,
      timestamp: serverTimestamp()
    };

    // Store in user-specific activity collection
    const userActivityRef = collection(db, 'users', userId, 'activity_logs');
    await addDoc(userActivityRef, activityLog);
    
    // Also update relevant counters in the user profile
    const userRef = doc(db, 'users', userId);
    
    // Different updates based on activity type
    switch(activityType) {
      case 'quiz_response':
        await updateDoc(userRef, {
          [`quizResponses.${data.quizId}`]: data.response,
          lastQuizTimestamp: serverTimestamp()
        });
        break;
      case 'checklist_item':
        await updateDoc(userRef, {
          [`checklistActivity.${data.itemId}`]: {
            status: data.completed ? 'completed' : 'incomplete',
            timestamp: serverTimestamp()
          }
        });
        break;
      case 'page_view':
        // Update page view statistics
        await updateDoc(userRef, {
          [`appUsageStats.pageViews.${data.page}`]: increment(1),
          lastActive: serverTimestamp()
        });
        break;
      case 'feature_use':
        // Track feature usage
        await updateDoc(userRef, {
          'appUsageStats.featuresUsed': arrayUnion(data.feature),
          lastActive: serverTimestamp()
        });
        break;
    }

    console.log(`Activity logged successfully for user ${userId}: ${activityType}`);
  } catch (error) {
    console.error('Error logging user activity:', error);
  }
};

/**
 * Retrieves all activity logs for a specific user
 * @param userId The user ID to get activity logs for
 * @returns Array of activity logs
 */
export const getUserActivityLogs = async (userId: string): Promise<any[]> => {
  try {
    const activityRef = collection(db, 'users', userId, 'activity_logs');
    const q = query(activityRef, orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting user activity logs:', error);
    return [];
  }
};

/**
 * Check if there is a remembered user in AsyncStorage
 * This helps handle cases where the app is restarted and Firebase might not
 * have initialized the user yet, but we have stored credentials
 */
export const checkForRememberedUser = async () => {
  try {
    // Check if Remember Me is enabled
    const rememberedUser = await AsyncStorage.getItem('rememberMe');
    
    if (rememberedUser === 'true') {
      // Check for stored user data
      const currentUserId = await AsyncStorage.getItem('currentUserId');
      const userDataStr = await AsyncStorage.getItem('userData');
      const authToken = await AsyncStorage.getItem('authToken');
      const persistenceType = await AsyncStorage.getItem('authPersistence');
      
      if (currentUserId && userDataStr) {
        try {
          const userData = JSON.parse(userDataStr);
          console.log('Found remembered user:', userData.email);
          
          // Check Firestore for the user's current stage
          try {
            console.log('Verifying user stage in Firestore for remembered user');
            const userDocRef = doc(db, 'users', currentUserId);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists()) {
              const firestoreUserData = userDoc.data() as UserProfile;
              const stageFromFirestore = firestoreUserData.stage;
              console.log('Stage from Firestore for remembered user:', stageFromFirestore);
              
              // Update AsyncStorage with the current stage from Firestore
              if (stageFromFirestore) {
                await AsyncStorage.setItem('selectedStage', stageFromFirestore);
                console.log('Updated AsyncStorage with current stage from Firestore:', stageFromFirestore);
                
                // Set appropriate flags based on the stage
                if (stageFromFirestore === 'APPLYING') {
                  await AsyncStorage.setItem('applyingQuizCompleted', 'true');
                }
                
                if (stageFromFirestore === 'ADMITTED' || stageFromFirestore === 'STUDYING' || stageFromFirestore === 'CPT') {
                  await AsyncStorage.setItem('admittedQuizCompleted', 'true');
                }
                
                if (stageFromFirestore === 'STUDYING' || stageFromFirestore === 'CPT') {
                  await AsyncStorage.setItem('studyingQuizCompleted', 'true');
                }
              }
            }
          } catch (firestoreError) {
            console.error('Error checking Firestore for remembered user stage:', firestoreError);
          }
          
          return {
            userId: currentUserId,
            userData,
            authToken,
            persistenceType,
            isRemembered: true
          };
        } catch (error) {
          console.error('Error parsing remembered user data:', error);
        }
      }
    }
    
    // No remembered user or Remember Me is disabled
    return {
      userId: null,
      userData: null,
      authToken: null,
      persistenceType: null,
      isRemembered: false
    };
  } catch (error) {
    console.error('Error checking for remembered user:', error);
    return {
      userId: null,
      userData: null,
      authToken: null,
      persistenceType: null,
      isRemembered: false,
      error
    };
  }
};

export default app; 
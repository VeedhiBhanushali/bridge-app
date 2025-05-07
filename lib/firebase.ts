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
  category: 'Introduce Yourself' | 'SJSU' | 'General';
  timestamp: Timestamp;
  likes: string[];
  comments: Comment[];
  imageUrl?: string;
  postType?: 'professional' | 'non-professional';
}

// Post functions
export const createPost = async (postData: {
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  category: 'Introduce Yourself' | 'SJSU' | 'General';
  imageUrl?: string;
  postType?: 'professional' | 'non-professional';
}): Promise<string> => {
  try {
    const timestamp = serverTimestamp();
    const newPostRef = await addDoc(collection(db, 'posts'), {
      ...postData,
      timestamp,
      likes: [],
      comments: []
    });
    return newPostRef.id;
  } catch (error) {
    console.error('Error creating post:', error);
    throw error;
  }
};

export const getPosts = async () => {
  const q = query(postsRef, orderBy('timestamp', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Post[];
};

export const toggleLike = async (postId: string, userId: string): Promise<string[]> => {
  try {
    // Input validation
    if (!postId || !userId) {
      console.error('toggleLike error: Missing required parameters', { postId, userId });
      throw new Error('Missing required parameters');
    }

    console.log(`toggleLike: Processing request for post ${postId} from user ${userId}`);
    
    // Get the post document reference
    const postRef = doc(db, 'posts', postId);
    
    // Get the current post data
    const postDoc = await getDoc(postRef);
    
    if (!postDoc.exists()) {
      console.error(`toggleLike error: Post ${postId} not found`);
      throw new Error('Post not found');
    }
    
    const postData = postDoc.data();
    const likes = postData.likes || [];
    
    console.log(`toggleLike: Current likes count: ${likes.length}, checking if user ${userId} is included`);
    
    // Check if user already liked the post
    const userLiked = likes.includes(userId);
    console.log(`toggleLike: User has ${userLiked ? 'already liked' : 'not liked'} this post`);
    
    let updatedLikes;
    
    if (userLiked) {
      // User already liked the post, so remove their like
      console.log(`toggleLike: Removing like for user ${userId}`);
      await updateDoc(postRef, {
        likes: arrayRemove(userId)
      });
      
      // Return the updated likes array (without the user's ID)
      updatedLikes = likes.filter((id: string) => id !== userId);
    } else {
      // User hasn't liked the post, so add their like
      console.log(`toggleLike: Adding like for user ${userId}`);
      await updateDoc(postRef, {
        likes: arrayUnion(userId)
      });
      
      // Log this activity for recommendations
      await logUserActivity(userId, 'post_like', {
        postId: postId,
        category: postData.category,
        action: 'like',
        timestamp: new Date()
      });
      
      // Return the updated likes array (with the user's ID added)
      updatedLikes = [...likes, userId];
    }
    
    console.log(`toggleLike: Operation successful, new likes count: ${updatedLikes.length}`);
    return updatedLikes;
  } catch (error) {
    console.error('Error toggling like on post:', error);
    // Re-throw to allow the UI to handle the error
    throw error;
  }
};

export const addComment = async (
  postId: string,
  comment: Omit<Comment, 'id' | 'timestamp'>
) => {
  try {
    const postRef = doc(db, 'posts', postId);
    const postDoc = await getDoc(postRef);
    
    if (!postDoc.exists()) {
      throw new Error('Post not found');
    }
    
    const postData = postDoc.data();
    const newComment = {
      ...comment,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Timestamp.now()
    };
    
    await updateDoc(postRef, {
      comments: arrayUnion(newComment)
    });
    
    // Log this activity for recommendations
    await logUserActivity(comment.authorId, 'post_comment', {
      postId: postId,
      commentId: newComment.id,
      category: postData.category,
      action: 'comment',
      timestamp: new Date()
    });
    
    return newComment;
  } catch (error) {
    console.error('Error adding comment:', error);
    throw error;
  }
};

export const toggleCommentLike = async (postId: string, commentId: string, userId: string): Promise<string[]> => {
  try {
    // Input validation
    if (!postId || !commentId || !userId) {
      console.error('toggleCommentLike error: Missing required parameters', { postId, commentId, userId });
      throw new Error('Missing required parameters');
    }

    console.log(`toggleCommentLike: Processing request for comment ${commentId} on post ${postId} from user ${userId}`);
    
    const postRef = doc(db, 'posts', postId);
    const postDoc = await getDoc(postRef);
    
    if (!postDoc.exists()) {
      console.error(`toggleCommentLike error: Post ${postId} not found`);
      throw new Error('Post not found');
    }

    const post = postDoc.data() as Post;
    const commentIndex = post.comments.findIndex(c => c.id === commentId);
    
    if (commentIndex === -1) {
      console.error(`toggleCommentLike error: Comment ${commentId} not found in post ${postId}`);
      throw new Error('Comment not found');
    }

    const comment = post.comments[commentIndex];
    const likes = comment.likes || [];
    
    console.log(`toggleCommentLike: Current likes count: ${likes.length}, checking if user ${userId} is included`);
    
    const userLiked = likes.includes(userId);
    console.log(`toggleCommentLike: User has ${userLiked ? 'already liked' : 'not liked'} this comment`);

    // Create a new likes array based on whether the user has already liked the comment
    const updatedLikes = userLiked
      ? likes.filter((id: string) => id !== userId)
      : [...likes, userId];

    console.log(`toggleCommentLike: ${userLiked ? 'Removing' : 'Adding'} like for user ${userId}`);
    
    // Update the comment with the new likes array
    post.comments[commentIndex] = {
      ...comment,
      likes: updatedLikes
    };

    // Update the post document in Firestore
    await updateDoc(postRef, { comments: post.comments });
    
    console.log(`toggleCommentLike: Operation successful, new likes count: ${updatedLikes.length}`);
    
    // Return the updated likes array
    return updatedLikes;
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
  activityType: 'quiz_response' | 'checklist_item' | 'chat' | 'page_view' | 'feature_use' | 'post_like' | 'post_comment' | 'post_view',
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
      case 'post_like':
        // Track post likes for recommendation
        await updateDoc(userRef, {
          'postActivity.likes': arrayUnion(data.postId),
          'postActivity.categories': arrayUnion(data.category),
          'postActivity.lastInteraction': serverTimestamp()
        });
        break;
      case 'post_comment':
        // Track post comments for recommendation
        await updateDoc(userRef, {
          'postActivity.comments': arrayUnion(data.postId),
          'postActivity.categories': arrayUnion(data.category),
          'postActivity.lastInteraction': serverTimestamp()
        });
        break;
      case 'post_view':
        // Track post views for recommendation
        await updateDoc(userRef, {
          'postActivity.views': arrayUnion(data.postId),
          'postActivity.lastInteraction': serverTimestamp()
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

/**
 * Gets post recommendations for a user based on their activity and interests,
 * using a weighted scoring algorithm for personalization
 * @param userId The user ID to get recommendations for
 * @param limit The maximum number of recommendations to return
 * @returns Array of recommended posts with personalized ranking
 */
export const getRecommendedPosts = async (userId: string, limit: number = 5): Promise<Post[]> => {
  try {
    if (!userId) {
      console.error('Cannot get recommendations: No user ID provided');
      return [];
    }
    
    // Use cached recommendations if available in the last 5 minutes
    const cacheKey = `user_recommendations_${userId}`;
    try {
      const cachedData = await AsyncStorage.getItem(cacheKey);
      if (cachedData) {
        const { recommendations, timestamp } = JSON.parse(cachedData);
        const cacheAge = Date.now() - timestamp;
        const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds
        
        if (cacheAge < CACHE_TTL) {
          const cacheAgeSeconds = Math.floor(cacheAge / 1000);
          console.log(`Using cached recommendations for user ${userId}, age: ${cacheAgeSeconds}s`);
          return recommendations;
        }
      }
    } catch (cacheError) {
      // Continue if cache read fails
      console.log('Cache miss or error, generating fresh recommendations');
    }
    
    // Get user profile to check interests and activity
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      console.error(`User ${userId} not found`);
      return [];
    }
    
    const userData = userDoc.data();
    const userInterests = userData.interests || [];
    const userMajor = userData.major || '';
    const userQuizResponses = userData.quizResponses || {};
    const userPostActivity = userData.postActivity || {};
    const likedPosts = userPostActivity.likes || [];
    const commentedPosts = userPostActivity.comments || [];
    const viewedPosts = userPostActivity.views || [];
    const interactedCategories = userPostActivity.categories || [];
    
    // Get all posts - we'll manually score and sort them
    // This approach gives us more flexibility than complex queries
    // In the future, consider pagination or query limits if post count grows very large
    const q = query(postsRef, orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    const posts = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }) as Post)
      .slice(0, 100); // Limit to latest 100 posts in memory for scalability
    
    // Get current timestamp for recency calculations
    const now = Date.now();
    
    // Score each post based on multiple factors
    const scoredPosts = posts.map(post => {
      // Skip posts the user has already created
      if (post.authorId === userId) {
        return { post, score: -1 }; // Negative score will filter these out
      }
      
      // Base score starts at zero
      let score = 0;
      
      // === RECENCY FACTOR (25% weight) ===
      // Posts from the last 24 hours get highest score, decreasing over time
      const postTime = post.timestamp.toDate().getTime();
      const ageInHours = (now - postTime) / (1000 * 60 * 60);
      
      if (ageInHours < 24) {
        score += 25; // Last 24 hours (max score)
      } else if (ageInHours < 72) {
        score += 18; // Last 3 days
      } else if (ageInHours < 168) {
        score += 10; // Last week
      } else {
        score += 5; // Older posts
      }
      
      // === ENGAGEMENT FACTOR (30% weight) ===
      // More likes and comments mean higher quality content
      const likeCount = post.likes?.length || 0;
      const commentCount = post.comments?.length || 0;
      
      // Scale engagement: 0-5 likes = 5 points, 5-10 = 10 points, 10-20 = 15 points, 20+ = 20 points
      if (likeCount >= 20) score += 15;
      else if (likeCount >= 10) score += 12;
      else if (likeCount >= 5) score += 8;
      else if (likeCount > 0) score += 4;
      
      // Comments are weighted slightly more as they represent deeper engagement
      if (commentCount >= 15) score += 15;
      else if (commentCount >= 8) score += 12;
      else if (commentCount >= 3) score += 8;
      else if (commentCount > 0) score += 4;
      
      // === IMAGE FACTOR (15% weight) ===
      // Prioritize posts with images
      if (post.imageUrl) {
        score += 15; // Significant boost for posts with images
      }
      
      // === PERSONALIZATION FACTOR (30% weight) ===
      // Check if post category matches user interests or interaction history
      if (post.category && interactedCategories.includes(post.category)) {
        score += 15; // User has interacted with this category before
      }
      
      if (post.category && userInterests.some((interest: string) => 
          typeof interest === 'string' && 
          typeof post.category === 'string' && 
          interest.toLowerCase() === post.category.toLowerCase()
      )) {
        score += 15; // Post category matches user interests
      }
      
      // Check if post content contains user's major (with safe type checking)
      if (userMajor && post.title && post.content && typeof userMajor === 'string') {
        const userMajorLower = userMajor.toLowerCase();
        const postTitleLower = typeof post.title === 'string' ? post.title.toLowerCase() : '';
        const postContentLower = typeof post.content === 'string' ? post.content.toLowerCase() : '';
        
        if (postTitleLower.includes(userMajorLower) || postContentLower.includes(userMajorLower)) {
          score += 10; // Post is relevant to user's major
        }
      }
      
      // Add scores for posts that match user's quiz preferences (with type checking)
      if (userQuizResponses.preferredTopics) {
        const preferredTopics = userQuizResponses.preferredTopics;
        if (Array.isArray(preferredTopics) && post.title && post.content) {
          const postTitleLower = typeof post.title === 'string' ? post.title.toLowerCase() : '';
          const postContentLower = typeof post.content === 'string' ? post.content.toLowerCase() : '';
          
          for (const topic of preferredTopics) {
            if (typeof topic === 'string') {
              const topicLower = topic.toLowerCase();
              if (postTitleLower.includes(topicLower) || postContentLower.includes(topicLower)) {
                score += 5; // Post matches a preferred topic from quiz
                break;
              }
            }
          }
        }
      }
      
      // Check if user has already interacted with this post
      if (likedPosts.includes(post.id)) {
        score = -1; // Skip posts user has already liked
      } else if (commentedPosts.includes(post.id)) {
        score = -1; // Skip posts user has already commented on
      } else if (viewedPosts.includes(post.id)) {
        score -= 10; // Reduce score for posts user has already viewed (but still might show)
      }
      
      return { post, score };
    });
    
    // Filter out posts with negative scores and sort by score (highest first)
    const recommendations = scoredPosts
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.post);
    
    // If we don't have enough recommendations, add some recent posts
    if (recommendations.length < limit) {
      const recentPosts = posts
        .filter(post => 
          post.authorId !== userId && 
          !recommendations.some(r => r.id === post.id) &&
          !likedPosts.includes(post.id) &&
          !commentedPosts.includes(post.id)
        )
        .slice(0, limit - recommendations.length);
      
      recommendations.push(...recentPosts);
    }
    
    // Cache recommendations for future use
    try {
      await AsyncStorage.setItem(cacheKey, JSON.stringify({
        recommendations,
        timestamp: Date.now()
      }));
    } catch (cacheError) {
      console.error('Error caching recommendations:', cacheError);
    }
    
    console.log(`Generated ${recommendations.length} personalized recommendations for user ${userId}`);
    return recommendations;
  } catch (error) {
    console.error('Error getting recommended posts:', error);
    return [];
  }
};

/**
 * Creates several test posts with varying attributes for testing the recommendation algorithm
 * @returns Array of created post IDs
 */
export const createTestPosts = async (): Promise<string[]> => {
  try {
    const postIds: string[] = [];
    
    // Test post 1: Recent post about computer science
    const post1Id = await createPost({
      authorId: "test_author_1",
      authorName: "Test CS Professor",
      title: "Computer Science Career Paths in 2023",
      content: "Looking to start a career in Computer Science? Here are the top 5 paths to consider in 2023: AI/ML Engineering, Cybersecurity, Full-stack Development, Data Science, and DevOps.",
      category: "General"
    });
    postIds.push(post1Id);
    
    // Test post 2: Recent post about student life
    const post2Id = await createPost({
      authorId: "test_author_2",
      authorName: "Campus Guide",
      title: "Finding the Perfect Student Housing Near SJSU",
      content: "Housing can make or break your university experience. Here are some tips for finding affordable and convenient housing options near San Jose State University campus.",
      category: "SJSU"
    });
    postIds.push(post2Id);
    
    // Test post 3: Older post with many likes
    const post3Id = await createPost({
      authorId: "test_author_3",
      authorName: "International Student Advisor",
      title: "Introduction: New to the United States",
      content: "As an international student arriving in the US for the first time, there are many cultural differences and challenges you might face. Here's a comprehensive guide to help you adjust.",
      category: "Introduce Yourself"
    });
    postIds.push(post3Id);
    
    // Add likes to the third post to make it seem popular
    for (let i = 1; i <= 25; i++) {
      const testUserId = `test_user_${i}`;
      await updateDoc(doc(db, 'posts', post3Id), {
        likes: arrayUnion(testUserId)
      });
    }
    
    // Test post 4: Recent post about engineering
    const post4Id = await createPost({
      authorId: "test_author_4",
      authorName: "Engineering Faculty",
      title: "Latest Trends in Mechanical Engineering",
      content: "The field of Mechanical Engineering is evolving rapidly with new technologies. Learn about the latest trends including sustainable design, robotics integration, and advanced materials.",
      category: "General"
    });
    postIds.push(post4Id);
    
    // Add some likes and comments to the fourth post
    for (let i = 1; i <= 8; i++) {
      const testUserId = `test_user_${i}`;
      await updateDoc(doc(db, 'posts', post4Id), {
        likes: arrayUnion(testUserId)
      });
      
      if (i <= 5) {
        // Add test comments
        const newComment = {
          id: `test_comment_${i}`,
          text: `This is really helpful information for engineering students! Comment ${i}`,
          authorId: testUserId,
          authorName: `Test User ${i}`,
          timestamp: Timestamp.now()
        };
        
        await updateDoc(doc(db, 'posts', post4Id), {
          comments: arrayUnion(newComment)
        });
      }
    }
    
    console.log(`Created ${postIds.length} test posts with varying attributes`);
    return postIds;
  } catch (error) {
    console.error('Error creating test posts:', error);
    return [];
  }
};

/**
 * Updates a user's post view history by tracking when they view a post
 * @param userId The user ID
 * @param postId The post ID that was viewed
 */
export const trackPostView = async (userId: string, postId: string): Promise<void> => {
  try {
    if (!userId || !postId) return;
    
    const postRef = doc(db, 'posts', postId);
    const postDoc = await getDoc(postRef);
    
    if (!postDoc.exists()) return;
    
    const postData = postDoc.data();
    
    // Log the view activity
    await logUserActivity(userId, 'post_view', {
      postId,
      category: postData.category,
      action: 'view',
      timestamp: new Date()
    });
    
  } catch (error) {
    console.error('Error tracking post view:', error);
  }
};

/**
 * Gets trending posts with image prioritization for better feed display
 * Designed for scalability with growing user and post data
 * @param options Configuration options for trending algorithm 
 * @returns Array of trending posts
 */
export const getTrendingPosts = async (options: {
  limit?: number;
  excludePostIds?: string[];
  prioritizeImages?: boolean;
  timeWindow?: 'day' | 'week' | 'month' | 'all';
} = {}): Promise<Post[]> => {
  try {
    const {
      limit = 10,
      excludePostIds = [],
      prioritizeImages = true,
      timeWindow = 'week'
    } = options;
    
    // Calculate the timestamp for filtering by time window
    const now = Timestamp.now();
    let timeFilter = now;
    
    switch (timeWindow) {
      case 'day':
        timeFilter = Timestamp.fromDate(new Date(Date.now() - 24 * 60 * 60 * 1000));
        break;
      case 'week':
        timeFilter = Timestamp.fromDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
        break;
      case 'month':
        timeFilter = Timestamp.fromDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
        break;
      case 'all':
        // No filter, get all posts
        break;
    }
    
    // For scalability, create two separate queries
    // 1. Get posts with images (prioritized if requested)
    // 2. Get posts without images
    // Then combine and sort based on engagement
    
    // Base query filters by time window if specified
    let baseQuery;
    if (timeWindow !== 'all') {
      baseQuery = query(
        postsRef,
        where('timestamp', '>=', timeFilter),
        orderBy('timestamp', 'desc')
      );
    } else {
      baseQuery = query(postsRef, orderBy('timestamp', 'desc'));
    }
    
    // Execute the query to get all potential posts
    const snapshot = await getDocs(baseQuery);
    const posts = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }) as Post)
      .filter(post => !excludePostIds.includes(post.id))
      .slice(0, Math.min(100, limit * 2)); // Get more posts than needed to allow for filtering, but limit for scalability
    
    // Calculate trending score for each post
    const scoredPosts = posts.map(post => {
      // Engagement metrics
      const likeCount = post.likes?.length || 0;
      const commentCount = post.comments?.length || 0;
      
      // Base engagement score
      let engagementScore = likeCount * 2 + commentCount * 3;
      
      // Recency boost: newer posts get a boost to counter the advantage of older posts
      // that have had more time to accumulate engagement
      const postAge = (now.toMillis() - post.timestamp.toMillis()) / (1000 * 60 * 60); // hours
      let recencyMultiplier = 1.0;
      
      if (postAge < 24) {
        recencyMultiplier = 1.5; // 50% boost for posts less than 24 hours old
      } else if (postAge < 72) {
        recencyMultiplier = 1.3; // 30% boost for posts 1-3 days old
      }
      
      // Apply recency boost
      let trendingScore = engagementScore * recencyMultiplier;
      
      // Image boost if enabled
      if (prioritizeImages && post.imageUrl) {
        trendingScore *= 1.25; // 25% boost for posts with images
      }
      
      return { post, trendingScore };
    });
    
    // Sort by trending score and take the top posts
    let result = scoredPosts
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, limit)
      .map(item => item.post);
    
    // If prioritizeImages is true and we have image posts, ensure at least 40% of results have images 
    // This ensures a visually appealing feed
    if (prioritizeImages) {
      const postsWithImages = result.filter(post => post.imageUrl);
      const postsWithoutImages = result.filter(post => !post.imageUrl);
      
      // If we don't have enough image posts in the result
      if (postsWithImages.length < Math.ceil(limit * 0.4)) {
        // Find additional image posts that weren't included in the top trending
        const additionalImagePosts = posts
          .filter(post => 
            post.imageUrl && 
            !result.some(r => r.id === post.id) &&
            !excludePostIds.includes(post.id)
          )
          .sort((a, b) => {
            // Sort by engagement for these additional posts
            const aEngagement = (a.likes?.length || 0) + (a.comments?.length || 0);
            const bEngagement = (b.likes?.length || 0) + (b.comments?.length || 0);
            return bEngagement - aEngagement;
          })
          .slice(0, Math.ceil(limit * 0.4) - postsWithImages.length);
        
        if (additionalImagePosts.length > 0) {
          // Remove some non-image posts to make room for additional image posts
          const postsToKeep = postsWithoutImages.slice(
            0, 
            Math.min(limit - postsWithImages.length - additionalImagePosts.length, postsWithoutImages.length)
          );
          
          // Reconstruct the result with a good mix of image and non-image posts
          result = [...postsWithImages, ...additionalImagePosts, ...postsToKeep];
        }
      }
    }
    
    console.log(`Generated ${result.length} trending posts (${result.filter(p => p.imageUrl).length} with images)`);
    return result;
    
  } catch (error) {
    console.error('Error getting trending posts:', error);
    return [];
  }
};

// Export default must be the last line
export default app; 
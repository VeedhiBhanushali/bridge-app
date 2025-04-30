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
  documentId
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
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

// Initialize Firebase Auth
export const auth = getAuth(app);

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
    // Convert checklist items array to object format
    const initialProfileCompletion: ProfileCompletion = {
      APPLYING: Object.fromEntries(
        CHECKLIST_ITEMS.APPLYING.map((item: ChecklistItem) => [item.id, { ...item }])
      ),
      ADMITTED: Object.fromEntries(
        CHECKLIST_ITEMS.ADMITTED.map((item: ChecklistItem) => [item.id, { ...item }])
      ),
      STUDYING: Object.fromEntries(
        CHECKLIST_ITEMS.STUDYING.map((item: ChecklistItem) => [item.id, { ...item }])
      )
    };

    const userProfile: UserProfile = {
      id: userId,
      email,
      name,
      stage: 'APPLYING',
      profileCompletion: initialProfileCompletion
    };
    
    await setDoc(doc(db, 'users', userId), userProfile);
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
    
    // Check if user has discovery preferences
    return userData.preferences?.discovery || null;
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
    const favorites = userData.preferences?.discovery?.favorites || [];
    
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

export default app; 
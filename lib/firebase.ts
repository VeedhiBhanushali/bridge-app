import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  arrayUnion, 
  arrayRemove,
  serverTimestamp,
  query,
  orderBy,
  Timestamp,
  getDoc,
  setDoc,
  where,
  deleteDoc
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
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

// Your web app's Firebase configuration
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
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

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

export { auth, db, storage }; 
import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  FlatList, 
  TextInput, 
  Modal, 
  ActivityIndicator,
  Image,
  useWindowDimensions,
  Alert,
  ScrollView,
  Platform,
  SafeAreaView
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth';
import { Post, getPosts, createPost, toggleLike, addComment, toggleCommentLike, deleteComment, getPost, deletePost, getRecommendedPosts, trackPostView, createTestPosts, getTrendingPosts } from '../lib/firebase';
import { Timestamp } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../lib/theme';
import { Menu, MenuTrigger, MenuOptions, MenuOption } from 'react-native-popup-menu';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface DiscussionItem {
  id: string;
  category: 'Introduce Yourself' | 'SJSU' | 'General';
  title: string;
  content: string;
  comments: number;
  timestamp: Date | Timestamp;
}

interface EventItem {
  id: string;
  title: string;
  date: string;
  image: any; // Using any for now as it's a require() import
}

const FEATURED_DISCUSSIONS: DiscussionItem[] = [
  {
    id: 'intro',
    category: 'Introduce Yourself',
    title: 'Welcome, international students!',
    content: 'Say hello and share a bit about yourself',
    comments: 24,
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
  },
  {
    id: 'housing',
    category: 'SJSU',
    title: 'Residence halls on campus',
    content: 'Does anyone have advice on choosing where to live?',
    comments: 12,
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000) // 1 day ago
  }
];

const UPCOMING_EVENTS: EventItem[] = [
  {
    id: 'meetup',
    title: 'Local Restaurant Meetup',
    date: 'Friday, April 7 at 6:00 PM',
    image: require('../assets/images/restaurant.jpg')
  }
];

export default function Feed() {
  // Get both user and additional authState info from useAuth
  const { user, hasStoredUser, storedUserId, userProfile, isFirebaseLoaded } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [newComment, setNewComment] = useState('');
  const [filter, setFilter] = useState<'all' | 'General' | 'Introduce Yourself' | 'SJSU'>('all');
  const [newPostCategory, setNewPostCategory] = useState<'Introduce Yourself' | 'SJSU' | 'General'>('General');
  const [effectiveUserId, setEffectiveUserId] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [recommendedPosts, setRecommendedPosts] = useState<Post[]>([]);
  const [generatingTestPosts, setGeneratingTestPosts] = useState(false);
  const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [newPostType, setNewPostType] = useState<'professional' | 'non-professional'>(
    newPostCategory === 'Introduce Yourself' ? 'non-professional' : 'professional'
  );

  const filters = [
    { id: 'all' as const, label: 'All posts' },
    { id: 'General' as const, label: 'General' },
    { id: 'Introduce Yourself' as const, label: 'Introduce Yourself' },
    { id: 'SJSU' as const, label: 'SJSU' }
  ];

  // Wait for auth to be ready and determine effective user ID
  useEffect(() => {
    const checkAuth = async () => {
      console.log('Feed: Checking authentication state', {
        user: user?.uid || 'none',
        storedUserId: storedUserId || 'none',
        isFirebaseLoaded,
        hasStoredUser,
      });
      
      // Set effective user ID
      const userId = user?.uid || storedUserId || await AsyncStorage.getItem('currentUserId') || null;
      console.log('Feed: Effective user ID:', userId || 'none');
      setEffectiveUserId(userId);
      
      // Set auth ready to indicate we've checked
      setAuthReady(true);
    };
    
    checkAuth();
  }, [user, storedUserId, hasStoredUser, isFirebaseLoaded]);

  useEffect(() => {
    loadPosts();
  }, [filter]);

  // Load recommended posts when the component mounts or user ID changes
  useEffect(() => {
    if (effectiveUserId) {
      loadRecommendedPosts();
    }
  }, [effectiveUserId]);

  // Track when a user views a post
  useEffect(() => {
    if (selectedPost && effectiveUserId) {
      trackPostView(effectiveUserId, selectedPost.id);
    }
  }, [selectedPost, effectiveUserId]);

  // New useEffect hook to load trending posts
  useEffect(() => {
    loadTrendingPosts();
  }, []);

  // Update postType when category changes
  useEffect(() => {
    setNewPostType(newPostCategory === 'Introduce Yourself' ? 'non-professional' : 'professional');
  }, [newPostCategory]);

  const loadPosts = async () => {
    try {
      console.log('Loading posts, auth state:', effectiveUserId ? 'Authenticated' : 'Not authenticated');
      const fetchedPosts = await getPosts();
      let filteredPosts = [...fetchedPosts];

      switch (filter) {
        case 'Introduce Yourself':
          filteredPosts = filteredPosts.filter(post => post.category === 'Introduce Yourself');
          break;
        case 'SJSU':
          filteredPosts = filteredPosts.filter(post => post.category === 'SJSU');
          break;
        case 'General':
          filteredPosts = filteredPosts.filter(post => post.category === 'General' || !post.category);
          break;
        default:
          // Show all posts in the main feed
          break;
      }

      setPosts(filteredPosts);
      console.log(`Loaded ${filteredPosts.length} posts for category: ${filter}`);
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Function to pick an image from the library
  const pickImage = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Sorry, we need camera roll permissions to upload images.');
        return;
      }
      
      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'There was an error selecting the image.');
    }
  };

  // Function to remove the selected image
  const removeImage = () => {
    setImage(null);
  };

  // Function to upload image to Firebase Storage
  const uploadImage = async (uri: string): Promise<string> => {
    setUploadingImage(true);
    try {
      const storage = getStorage();
      const filename = `posts/${effectiveUserId}/${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      
      // Convert image to blob
      const response = await fetch(uri);
      const blob = await response.blob();
      
      // Upload to Firebase Storage
      await uploadBytes(storageRef, blob);
      
      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    } finally {
      setUploadingImage(false);
    }
  };

  // Update handleCreatePost to include image upload
  const handleCreatePost = async () => {
    if (!effectiveUserId) {
      console.log('No user ID available. Auth state:', { user: !!user, effectiveUserId });
      Alert.alert('Authentication Required', 'Please sign in to create posts.');
      return;
    }

    try {
      setLoading(true);
      
      // Get user display name
      let authorName = user?.displayName || 'Anonymous';
      let authorEmail = user?.email || '';
      
      // If no Firebase user, try to get from AsyncStorage
      if (!user && effectiveUserId) {
        try {
          const userDataStr = await AsyncStorage.getItem('userData');
          if (userDataStr) {
            const userData = JSON.parse(userDataStr);
            authorName = userData.displayName || 'Anonymous';
            authorEmail = userData.email || '';
          }
        } catch (error) {
          console.error('Error getting user data from AsyncStorage:', error);
        }
      }
      
      let imageUrl = null;
      
      // Upload image if one is selected
      if (image) {
        try {
          imageUrl = await uploadImage(image);
          console.log('Image uploaded successfully:', imageUrl);
        } catch (error) {
          console.error('Error uploading image:', error);
          Alert.alert('Upload Error', 'Failed to upload image. Your post will be created without an image.');
        }
      }

      // Create post
      await createPost({
        authorId: effectiveUserId,
        authorName,
        title: newPostTitle,
        content: newPostContent,
        category: newPostCategory,
        ...(imageUrl && { imageUrl }),
        postType: newPostType,
      });

      // Reset form and close modal
      setNewPostTitle('');
      setNewPostContent('');
      setNewPostCategory('General');
      setNewPostType('professional');
      setImage(null);
      setCreateModalVisible(false);
      
      // Refresh posts
      loadPosts();
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (post: Post) => {
    try {
      // More robust check for authentication
      console.log('Like attempt - Auth state:', effectiveUserId ? `User ${effectiveUserId} authenticated` : 'No user');
      
      if (!effectiveUserId) {
        console.warn('Like failed - No authenticated user found');
        Alert.alert(
          'Sign In Required',
          'Please sign in to like posts',
          [{ text: 'OK' }]
        );
        return;
      }

      console.log(`Processing like for post ${post.id} by user ${effectiveUserId}`);

      // Check if the likes array exists
      const currentLikes = post.likes || [];
      const userLiked = currentLikes.includes(effectiveUserId);
      console.log(`Current like status: ${userLiked ? 'User has liked' : 'User has not liked'} this post`);

      // Update UI optimistically - Immediately show the like state change
      const updatedPosts = posts.map(p => {
        if (p.id === post.id) {
          return {
            ...p,
            likes: userLiked 
              ? p.likes.filter(id => id !== effectiveUserId) 
              : [...(p.likes || []), effectiveUserId]
          };
        }
        return p;
      });
      setPosts(updatedPosts);

      // Call the server to update the like
      console.log('Sending like update to server...');
      const updatedLikes = await toggleLike(post.id, effectiveUserId);
      console.log('Server responded with updated likes:', updatedLikes);
      
      // Update the UI with the server response to ensure consistency
      const finalPosts = posts.map(p => {
        if (p.id === post.id) {
          return {
            ...p,
            likes: updatedLikes
          };
        }
        return p;
      });
      setPosts(finalPosts);
      
    } catch (error) {
      console.error('Error toggling like:', error);
      // Show error message to user
      Alert.alert(
        'Error',
        'Failed to update like. Please try again.',
        [{ text: 'OK' }]
      );
      // Revert optimistic update by reloading posts
      loadPosts();
    }
  };

  const handleComment = async () => {
    if (!effectiveUserId || !selectedPost) return;
    
    try {
      // Get user display name from firebase or AsyncStorage
      let displayName = '';
      let email = '';
      
      if (user) {
        displayName = user.displayName || '';
        email = user.email || '';
      } else {
        // Try to get displayName from AsyncStorage
        try {
          const userDataStr = await AsyncStorage.getItem('userData');
          if (userDataStr) {
            const userData = JSON.parse(userDataStr);
            displayName = userData.displayName || '';
            email = userData.email || '';
          }
        } catch (error) {
          console.error('Error getting user data from AsyncStorage:', error);
        }
      }

      await addComment(selectedPost.id, {
        text: newComment,
        authorId: effectiveUserId,
        authorName: displayName || email || 'Anonymous',
      });
      
      setNewComment('');
      setCommentModalVisible(false);
      loadPosts();
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    try {
      // More robust check for authentication
      console.log('Comment like attempt - Auth state:', effectiveUserId ? `User ${effectiveUserId} authenticated` : 'No user');
      
      if (!effectiveUserId || !selectedPost) {
        console.warn('Comment like failed - No authenticated user or no selected post');
        
        if (!effectiveUserId) {
          Alert.alert(
            'Sign In Required',
            'Please sign in to like comments',
            [{ text: 'OK' }]
          );
        }
        return;
      }
      
      console.log(`Processing like for comment ${commentId} on post ${selectedPost.id} by user ${effectiveUserId}`);
      
      // First, update UI optimistically
      const updatedComments = selectedPost.comments.map(comment => {
        if (comment.id === commentId) {
          const likes = comment.likes || [];
          const userLiked = likes.includes(effectiveUserId);
          console.log(`Current comment like status: ${userLiked ? 'User has liked' : 'User has not liked'} this comment`);
          
          // Create updated likes array
          const updatedLikes = userLiked
            ? likes.filter(id => id !== effectiveUserId)
            : [...likes, effectiveUserId];
          
          return {
            ...comment,
            likes: updatedLikes
          };
        }
        return comment;
      });
      
      // Update the UI immediately
      setSelectedPost({
        ...selectedPost,
        comments: updatedComments
      });
      
      // Call API to update the like
      console.log('Sending comment like update to server...');
      const updatedLikes = await toggleCommentLike(selectedPost.id, commentId, effectiveUserId);
      console.log('Server responded with updated comment likes:', updatedLikes);
      
      // Update UI with server response to ensure consistency
      const finalComments = selectedPost.comments.map(comment => {
        if (comment.id === commentId) {
          return {
            ...comment,
            likes: updatedLikes
          };
        }
        return comment;
      });
      
      setSelectedPost({
        ...selectedPost,
        comments: finalComments
      });
    } catch (error) {
      console.error('Error liking comment:', error);
      Alert.alert('Error', 'Failed to like comment. Please try again.');
      
      // If there's an error, get fresh data
      if (selectedPost) {
        try {
          const updatedPost = await getPost(selectedPost.id);
          if (updatedPost) {
            setSelectedPost(updatedPost);
          }
        } catch (refreshError) {
          console.error('Error refreshing post data:', refreshError);
        }
      }
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!effectiveUserId || !selectedPost) return;
    
    try {
      await deleteComment(selectedPost.id, commentId);
      // Refresh the post to get updated comments
      const updatedPost = await getPost(selectedPost.id);
      setSelectedPost(updatedPost);
    } catch (error) {
      console.error('Error deleting comment:', error);
      Alert.alert('Error', 'Failed to delete comment. Please try again.');
    }
  };

  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return '';

    let date: Date;
    if (typeof timestamp.toDate === 'function') {
      date = timestamp.toDate();
    } else if (typeof timestamp === 'string' || typeof timestamp === 'number') {
      date = new Date(timestamp);
    } else if (timestamp.seconds) {
      // Firestore Timestamp-like object
      date = new Date(timestamp.seconds * 1000);
    } else {
      return '';
    }

    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  const renderDiscussionCard = ({ item }: { item: DiscussionItem | Post }) => {
    // Get comment count based on post type
    const getCommentCount = (item: DiscussionItem | Post) => {
      if ('comments' in item && Array.isArray(item.comments)) {
        return (item as Post).comments.length;
      }
      return (item as DiscussionItem).comments;
    };

    // Check if item is a Post (has authorId)
    const isPost = 'authorId' in item;
    // Check if the post is liked by the current user
    const isLiked = isPost && (item as Post).likes?.includes(effectiveUserId || '');

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardCategory}>{item.category}</Text>
          {/* Show delete button if user is the author */}
          {isPost && (item as Post).authorId === effectiveUserId && (
            <TouchableOpacity 
              onPress={() => {
                Alert.alert(
                  'Delete Post',
                  'Are you sure you want to delete this post?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { 
                      text: 'Delete', 
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await deletePost(item.id);
                          loadPosts();
                        } catch (error) {
                          console.error('Error deleting post:', error);
                          Alert.alert('Error', 'Failed to delete post');
                        }
                      }
                    }
                  ]
                );
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>
        
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardContent}>{item.content}</Text>
        
        {/* Display image if exists */}
        {isPost && (item as Post).imageUrl && (
          <Image 
            source={{ uri: (item as Post).imageUrl }} 
            style={styles.postImage}
            resizeMode="cover"
          />
        )}
        
        <View style={styles.cardFooter}>
          {isPost ? (
            <>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => handleLike(item as Post)}
              >
                <Ionicons 
                  name={isLiked ? "heart" : "heart-outline"} 
                  size={20} 
                  color={isLiked ? "#ff3b30" : "#666"} 
                />
                <Text 
                  style={[
                    styles.actionText,
                    isLiked && styles.likedActionText
                  ]}
                >
                  {(item as Post).likes?.length || 0}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => {
                  if (isPost) {
                    setSelectedPost(item as Post);
                  }
                }}
              >
                <Ionicons name="chatbubble-outline" size={20} color="#666" />
                <Text style={styles.actionText}>{getCommentCount(item)}</Text>
              </TouchableOpacity>
              
              <Text style={styles.timestamp}>
                {formatTimestamp((item as Post).timestamp as Timestamp)}
              </Text>
            </>
          ) : (
            <Text style={styles.timestamp}>
              {item.timestamp instanceof Date 
                ? `${Math.floor((Date.now() - item.timestamp.getTime()) / (1000 * 60 * 60 * 24))}d ago`
                : formatTimestamp(item.timestamp as Timestamp)}
            </Text>
          )}
        </View>
      </View>
    );
  };

  const renderEventCard = ({ item }: { item: EventItem }) => (
    <View style={styles.eventCard}>
      <View style={styles.eventContent}>
        <Text style={styles.eventTitle}>{item.title}</Text>
        <Text style={styles.eventDate}>{item.date}</Text>
      </View>
      <Image source={item.image} style={styles.eventImage} />
    </View>
  );

  // Function to load recommended posts
  const loadRecommendedPosts = async () => {
    if (!effectiveUserId) return;
    
    try {
      console.log('Loading personalized recommendations');
      const recommendations = await getRecommendedPosts(effectiveUserId, 3);
      setRecommendedPosts(recommendations);
    } catch (error) {
      console.error('Error loading recommended posts:', error);
    }
  };

  // Function to generate test posts
  const handleCreateTestPosts = async () => {
    try {
      setGeneratingTestPosts(true);
      console.log('Creating test posts...');
      const postIds = await createTestPosts();
      console.log(`Created ${postIds.length} test posts`);
      
      // Refresh the feed and recommendations
      await loadPosts();
      await loadRecommendedPosts();
      
      Alert.alert(
        'Test Posts Created',
        `Successfully created ${postIds.length} test posts with varying attributes for testing the recommendation algorithm.`
      );
    } catch (error) {
      console.error('Error creating test posts:', error);
      Alert.alert('Error', 'Failed to create test posts');
    } finally {
      setGeneratingTestPosts(false);
    }
  };

  // Add a function to load trending posts
  const loadTrendingPosts = async () => {
    try {
      setTrendingLoading(true);
      console.log('Loading trending posts...');
      const posts = await getTrendingPosts({
        limit: 5,
        prioritizeImages: true,
        timeWindow: 'week'
      });
      setTrendingPosts(posts);
    } catch (error) {
      console.error('Error loading trending posts:', error);
    } finally {
      setTrendingLoading(false);
    }
  };

  if (!authReady || loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Community</Text>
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

      <View style={styles.filtersContainer}>
        {filters.map(f => (
          <TouchableOpacity
            key={f.id}
            style={[
              styles.filterButton,
              filter === f.id && styles.filterButtonActive
            ]}
            onPress={() => setFilter(f.id as typeof filter)}
          >
            <Text style={[
              styles.filterText,
              filter === f.id && styles.filterTextActive
            ]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
        
        {/* Add dev tools button for testing */}
        {__DEV__ && (
          <TouchableOpacity
            style={[styles.filterButton, { marginLeft: 'auto' }]}
            onPress={() => {
              Alert.alert(
                'Developer Tools',
                'Choose an action:',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Generate Test Posts', 
                    onPress: handleCreateTestPosts 
                  },
                  { 
                    text: 'Refresh Recommendations', 
                    onPress: loadRecommendedPosts 
                  }
                ]
              );
            }}
          >
            <Text style={styles.filterText}>Dev Tools</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <FlatList
        data={
          filter === 'all' 
            ? [
                ...FEATURED_DISCUSSIONS, 
                ...posts.filter(post => 
                  // Don't show posts that are already in trending or recommendations in the main list
                  !(recommendedPosts.some(rec => rec.id === post.id) || 
                    trendingPosts.some(trend => trend.id === post.id))
                )
              ] 
            : [
                ...(filter === 'Introduce Yourself' ? [FEATURED_DISCUSSIONS[0]] : 
                  filter === 'SJSU' ? [FEATURED_DISCUSSIONS[1]] : 
                  []),
                ...posts // posts is already filtered by category in loadPosts()
              ]
        }
        renderItem={renderDiscussionCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.contentContainer}
        ListHeaderComponent={() => (
          <>
            {/* Only show in 'all' tab */}
            {filter === 'all' && (
              <>
                {/* If there are both trending and recommended posts, show a tabbed section */}
                {(recommendedPosts.length > 0 || trendingPosts.length > 0) && (
                  <View style={styles.sectionContainer}>
                    <Text style={styles.sectionHeading}>Personalized Feed</Text>
                    
                    {/* Recommended Posts */}
                    {effectiveUserId && recommendedPosts.length > 0 && (
                      <View style={styles.subsectionContainer}>
                        <Text style={styles.subsectionHeading}>Recommended For You</Text>
                        {recommendedPosts.slice(0, 3).map(post => (
                          <View key={`rec_${post.id}`} style={styles.recommendedCard}>
                            {renderDiscussionCard({ item: post })}
                          </View>
                        ))}
                        {recommendedPosts.length > 3 && (
                          <TouchableOpacity style={styles.seeMoreButton}>
                            <Text style={styles.seeMoreText}>See more recommendations</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}

                    {/* Trending Posts - Only show if we have some */}
                    {!trendingLoading && trendingPosts.length > 0 && (
                      <View style={styles.subsectionContainer}>
                        <Text style={styles.subsectionHeading}>Trending This Week</Text>
                        {trendingPosts
                          .filter(post => !recommendedPosts.some(rec => rec.id === post.id))
                          .slice(0, 3)
                          .map(post => (
                            <View key={`trend_${post.id}`} style={styles.recommendedCard}>
                              {renderDiscussionCard({ item: post })}
                            </View>
                          ))}
                      </View>
                    )}
                  </View>
                )}

                {/* Featured Discussions header */}
                <View style={styles.sectionContainer}>
                  <View style={styles.sectionHeaderContainer}>
                    <Text style={styles.sectionHeading}>All Posts</Text>
                    <TouchableOpacity onPress={loadPosts}>
                      <Ionicons name="refresh-outline" size={20} color="#007AFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </>
        )}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No posts in this category yet.</Text>
            <Text style={styles.emptyStateSubtext}>Be the first to start a discussion!</Text>
          </View>
        )}
        ListFooterComponent={() => (
          filter === 'all' ? (
            <View>
              <Text style={styles.sectionHeading}>Upcoming Events</Text>
              {UPCOMING_EVENTS.map(event => (
                <View key={event.id}>
                  {renderEventCard({ item: event })}
                </View>
              ))}
              {generatingTestPosts && (
                <View style={[styles.centered, { padding: 20 }]}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={{ marginTop: 10 }}>Generating test posts...</Text>
                </View>
              )}
            </View>
          ) : null
        )}
        refreshing={loading}
        onRefresh={() => {
          loadPosts();
          if (effectiveUserId) {
            loadRecommendedPosts();
          }
          loadTrendingPosts();
        }}
      />

      {/* Comment Modal */}
      <Modal
        visible={!!selectedPost}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedPost(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Comments</Text>
              <TouchableOpacity onPress={() => setSelectedPost(null)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            
            {/* Post Content */}
            {selectedPost && (
              <View style={styles.postContent}>
                <Text style={styles.postText}>{selectedPost.content}</Text>
                <Text style={styles.postAuthor}>Posted by {selectedPost.authorName}</Text>
              </View>
            )}

            {/* Comments List */}
            <ScrollView style={styles.commentsList}>
              {selectedPost?.comments && selectedPost.comments.length > 0 ? (
                selectedPost.comments.map((comment) => (
                  <View key={comment.id} style={styles.commentItem}>
                    <View style={styles.commentHeader}>
                      <Text style={styles.commentAuthor}>{comment.authorName}</Text>
                      <Text style={styles.commentTime}>
                        {formatTimestamp(comment.timestamp)}
                      </Text>
                    </View>
                    <Text style={styles.commentText}>{comment.text}</Text>
                    <View style={styles.commentActions}>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleLikeComment(comment.id)}
                      >
                        {(() => {
                          const isCommentLiked = comment.likes?.includes(effectiveUserId || '');
                          return (
                            <>
                              <Ionicons
                                name={isCommentLiked ? "heart" : "heart-outline"}
                                size={20}
                                color={isCommentLiked ? "#ff3b30" : "#666"}
                              />
                              <Text style={[
                                styles.actionText,
                                isCommentLiked && styles.likedActionText
                              ]}>
                                {comment.likes?.length || 0}
                              </Text>
                            </>
                          );
                        })()}
                      </TouchableOpacity>
                      {comment.authorId === effectiveUserId && (
                        <TouchableOpacity
                          style={styles.actionButton}
                          onPress={() => handleDeleteComment(comment.id)}
                        >
                          <Ionicons name="trash-outline" size={20} color="#666" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No comments yet.</Text>
                  <Text style={styles.emptyStateSubtext}>Be the first to comment!</Text>
                </View>
              )}
            </ScrollView>

            {/* Comment Input */}
            <View style={styles.commentInputContainer}>
              <TextInput
                style={styles.commentInput}
                value={newComment}
                onChangeText={setNewComment}
                placeholder="Write a comment..."
                multiline
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  !newComment.trim() && styles.sendButtonDisabled
                ]}
                onPress={handleComment}
                disabled={!newComment.trim()}
              >
                <Ionicons
                  name="send"
                  size={20}
                  color={newComment.trim() ? "#FFFFFF" : "#ccc"}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Post Modal */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Post</Text>
              <TouchableOpacity onPress={() => {
                setCreateModalVisible(false);
                setImage(null);
              }}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.categorySelector}>
              {['Introduce Yourself', 'SJSU', 'General'].map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryButton,
                    newPostCategory === category && styles.categoryButtonActive
                  ]}
                  onPress={() => setNewPostCategory(category as typeof newPostCategory)}
                >
                  <Text style={[
                    styles.categoryButtonText,
                    newPostCategory === category && styles.categoryButtonTextActive
                  ]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ flexDirection: 'row', marginBottom: 12 }}>
              <TouchableOpacity
                style={[styles.categoryButton, newPostType === 'professional' && styles.categoryButtonActive]}
                onPress={() => setNewPostType('professional')}
              >
                <Text style={[styles.categoryButtonText, newPostType === 'professional' && styles.categoryButtonTextActive]}>Professional</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.categoryButton, newPostType === 'non-professional' && styles.categoryButtonActive]}
                onPress={() => setNewPostType('non-professional')}
              >
                <Text style={[styles.categoryButtonText, newPostType === 'non-professional' && styles.categoryButtonTextActive]}>Non-Professional</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              placeholder="Title"
              value={newPostTitle}
              onChangeText={setNewPostTitle}
            />
            <TextInput
              style={[styles.input, styles.contentInput]}
              placeholder="Share your thoughts..."
              value={newPostContent}
              onChangeText={setNewPostContent}
              multiline
            />

            {/* Image picker button */}
            <View style={styles.imagePickerContainer}>
              {!image ? (
                <TouchableOpacity 
                  style={styles.imagePickerButton} 
                  onPress={pickImage}
                >
                  <Ionicons name="image-outline" size={24} color="#666" />
                  <Text style={styles.imagePickerText}>Add Image</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.selectedImageContainer}>
                  <Image source={{ uri: image }} style={styles.selectedImage} />
                  <TouchableOpacity 
                    style={styles.removeImageButton}
                    onPress={removeImage}
                  >
                    <Ionicons name="close-circle" size={24} color="#ff3b30" />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity 
              style={[
                styles.submitButton,
                (!newPostTitle || !newPostContent || uploadingImage) && styles.submitButtonDisabled
              ]}
              onPress={handleCreatePost}
              disabled={!newPostTitle || !newPostContent || uploadingImage}
            >
              {uploadingImage ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>Post</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <TouchableOpacity 
        style={styles.createPostButton}
        onPress={() => {
          if (!effectiveUserId) {
            Alert.alert(
              'Sign In Required',
              'Please sign in to create posts',
              [{ text: 'OK', onPress: () => router.push('/login') }]
            );
            return;
          }
          
          setNewPostCategory(filter === 'all' ? 'General' : filter);
          setCreateModalVisible(true);
        }}
      >
        <Ionicons name="add" size={24} color="#FFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === 'ios' ? spacing.xxl : spacing.xxl,
    paddingBottom: spacing.sm,
    backgroundColor: 'transparent',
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
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
    paddingTop:30,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF',
  },
  filterButtonActive: {
    backgroundColor: '#000',
  },
  filterText: {
    fontSize: 15,
    color: '#000',
  },
  filterTextActive: {
    color: '#fff',
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardCategory: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  cardContent: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
  },
  likedActionText: {
    color: '#ff3b30',
  },
  timestamp: {
    fontSize: 15,
    color: '#666',
  },
  sectionContainer: {
    marginVertical: 10,
  },
  sectionHeading: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  eventCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventContent: {
    flex: 1,
    marginRight: 16,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  eventDate: {
    fontSize: 15,
    color: '#666',
  },
  eventImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  contentInput: {
    height: 120,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  createPostButton: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  categorySelector: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
  },
  categoryButtonActive: {
    backgroundColor: '#007AFF',
  },
  categoryButtonText: {
    fontSize: 14,
    color: '#666',
  },
  categoryButtonTextActive: {
    color: '#fff',
  },
  selectedPostContent: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  selectedPostTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  selectedPostText: {
    fontSize: 16,
    color: '#444',
  },
  commentsList: {
    maxHeight: '50%',
  },
  commentItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentAuthor: {
    fontWeight: '600',
    fontSize: 14,
  },
  commentTime: {
    fontSize: 12,
    color: '#666',
  },
  commentText: {
    fontSize: 14,
    marginBottom: 8,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  postContent: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  postText: {
    fontSize: 16,
    marginBottom: 8,
  },
  postAuthor: {
    fontSize: 12,
    color: '#666',
  },
  commentInputContainer: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentInput: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 40,
    maxHeight: 100,
    marginBottom: 8,
    flex: 1,
  },
  sendButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 10,
    width: 40,
    height: 40,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#E0E0E0',
  },
  emptyState: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  deleteOption: {
    color: '#ff3b30',
    fontSize: 14,
  },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginVertical: 8,
  },
  imagePickerContainer: {
    marginVertical: 10,
    alignItems: 'center',
  },
  imagePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    borderStyle: 'dashed',
  },
  imagePickerText: {
    marginLeft: 8,
    color: '#666',
  },
  selectedImageContainer: {
    position: 'relative',
    width: '100%',
  },
  selectedImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 12,
  },
  recommendedSection: {
    marginBottom: 24,
  },
  sectionHeaderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  recommendedCard: {
    marginBottom: 8,
  },
  scrollView: {
    flex: 1,
  },
  horizontalList: {
    flexGrow: 0,
    height: 280,
    marginBottom: 10,
  },
  subsectionContainer: {
    marginBottom: 10,
  },
  subsectionHeading: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  seeMoreButton: {
    alignItems: 'center',
  },
  seeMoreText: {
    color: '#007AFF',
    fontSize: 14,
  },
}); 
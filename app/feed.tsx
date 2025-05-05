import React, { useState, useEffect } from 'react';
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
import { Post, getPosts, createPost, toggleLike, addComment, toggleCommentLike, deleteComment, getPost, deletePost } from '../lib/firebase';
import { Timestamp } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../lib/theme';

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
  const { user } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [newComment, setNewComment] = useState('');
  const [filter, setFilter] = useState<'all' | 'General' | 'Introduce Yourself' | 'SJSU'>('all');
  const [newPostCategory, setNewPostCategory] = useState<'Introduce Yourself' | 'SJSU' | 'General'>('General');

  const filters = [
    { id: 'all' as const, label: 'All posts' },
    { id: 'General' as const, label: 'General' },
    { id: 'Introduce Yourself' as const, label: 'Introduce Yourself' },
    { id: 'SJSU' as const, label: 'SJSU' }
  ];

  useEffect(() => {
    loadPosts();
  }, [filter]);

  const loadPosts = async () => {
    try {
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
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    
    try {
      await createPost({
        authorId: user.uid,
        authorName: user.displayName || user.email || 'Anonymous',
        title: newPostTitle,
        content: newPostContent,
        category: newPostCategory,
      });
      
      setNewPostTitle('');
      setNewPostContent('');
      setNewPostCategory('General');
      setCreateModalVisible(false);
      loadPosts();
    } catch (error) {
      console.error('Error creating post:', error);
    }
  };

  const handleLike = async (post: Post) => {
    try {
      if (user) {
        await toggleLike(post.id, user.uid);
      }
      // Even if no user, we'll still update the UI optimistically
      const updatedPosts = posts.map(p => {
        if (p.id === post.id) {
          const likes = p.likes || [];
          const userLiked = user && likes.includes(user.uid);
          return {
            ...p,
            likes: userLiked ? 
              likes.filter(id => id !== user.uid) : 
              user ? [...likes, user.uid] : likes
          };
        }
        return p;
      });
      setPosts(updatedPosts);
      
      // Only refresh from server if we have a user
      if (user) {
        loadPosts();
      }
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleComment = async () => {
    if (!user || !selectedPost) return;
    
    try {
      // Only allow commenting on actual posts, not featured discussions
      if (!('comments' in selectedPost && Array.isArray(selectedPost.comments))) {
        console.error('Cannot comment on featured discussions');
        setCommentModalVisible(false);
        return;
      }

      await addComment(selectedPost.id, {
        text: newComment,
        authorId: user.uid,
        authorName: user.displayName || user.email || 'Anonymous',
      });
      
      setNewComment('');
      setCommentModalVisible(false);
      loadPosts();
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!user) return;
    try {
      await toggleCommentLike(selectedPost!.id, commentId, user.uid);
      // Refresh the post to get updated comments
      const updatedPost = await getPost(selectedPost!.id);
      setSelectedPost(updatedPost);
    } catch (error) {
      console.error('Error liking comment:', error);
      Alert.alert('Error', 'Failed to like comment. Please try again.');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteComment(selectedPost!.id, commentId);
      // Refresh the post to get updated comments
      const updatedPost = await getPost(selectedPost!.id);
      setSelectedPost(updatedPost);
    } catch (error) {
      console.error('Error deleting comment:', error);
      Alert.alert('Error', 'Failed to delete comment. Please try again.');
    }
  };

  const formatTimestamp = (timestamp: Timestamp) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const date = timestamp.toDate();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  const renderDiscussionCard = ({ item }: { item: DiscussionItem | Post }) => {
    // Helper function to get comment count
    const getCommentCount = (item: DiscussionItem | Post) => {
      if ('comments' in item && Array.isArray(item.comments)) {
        return item.comments.length;
      }
      if ('comments' in item && typeof item.comments === 'number') {
        return item.comments;
      }
      return 0;
    };

    const isActualPost = 'comments' in item && Array.isArray(item.comments);
    const isPostOwner = isActualPost && user?.uid === (item as Post).authorId;

    return (
      <TouchableOpacity 
        style={styles.discussionCard}
        onPress={() => {
          if (isActualPost) {
            setSelectedPost(item as Post);
            setCommentModalVisible(true);
          } else {
            // For featured discussions, filter posts by category
            setFilter(item.category as typeof filter);
          }
        }}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardCategory}>{item.category || 'General'}</Text>
          {isPostOwner && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                Alert.alert(
                  'Delete Post',
                  'Are you sure you want to delete this post?',
                  [
                    {
                      text: 'Cancel',
                      style: 'cancel',
                    },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await deletePost((item as Post).id);
                          loadPosts();
                        } catch (error) {
                          console.error('Error deleting post:', error);
                          Alert.alert('Error', 'Failed to delete post. Please try again.');
                        }
                      },
                    },
                  ]
                );
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#ff4444" />
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardContent} numberOfLines={2}>
          {item.content}
        </Text>
        <View style={styles.cardFooter}>
          <View style={styles.cardActions}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={(e) => {
                e.stopPropagation();
                if (isActualPost) {
                  handleLike(item as Post);
                }
              }}
            >
              <Ionicons 
                name={isActualPost && user && (item as Post).likes?.includes(user.uid) ? "heart" : "heart-outline"} 
                size={24} 
                color={isActualPost && user && (item as Post).likes?.includes(user.uid) ? "#ff4444" : "#666"} 
              />
              <Text style={[
                styles.actionText,
                isActualPost && user && (item as Post).likes?.includes(user.uid) && styles.actionTextLiked
              ]}>
                {isActualPost ? (item as Post).likes?.length || 0 : 0}
              </Text>
            </TouchableOpacity>
            <View style={styles.commentCount}>
              <Ionicons name="chatbubble-outline" size={20} color="#666" />
              <Text style={styles.commentCountText}>
                {getCommentCount(item)} Comments
              </Text>
            </View>
          </View>
          <Text style={styles.timestamp}>
            {item.timestamp instanceof Date 
              ? `${Math.floor((Date.now() - item.timestamp.getTime()) / (1000 * 60 * 60 * 24))}d ago`
              : formatTimestamp(item.timestamp)}
          </Text>
        </View>
      </TouchableOpacity>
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

  if (loading) {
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
      </View>
      
      <FlatList
        data={[
          ...(filter === 'all' ? FEATURED_DISCUSSIONS : 
            filter === 'Introduce Yourself' ? [FEATURED_DISCUSSIONS[0]] :
            filter === 'SJSU' ? [FEATURED_DISCUSSIONS[1]] : 
            []),
          ...(filter !== 'all' ? posts : [])  // Only show posts in their respective sections
        ] as Array<DiscussionItem | Post>}
        renderItem={renderDiscussionCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.contentContainer}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No posts in this category yet.</Text>
            <Text style={styles.emptyStateSubtext}>Be the first to start a discussion!</Text>
          </View>
        )}
        ListFooterComponent={() => (
          filter === 'all' ? (
            <View>
              <Text style={styles.sectionTitle}>Upcoming Events</Text>
              {UPCOMING_EVENTS.map(event => (
                <View key={event.id}>
                  {renderEventCard({ item: event })}
                </View>
              ))}
            </View>
          ) : null
        )}
        refreshing={loading}
        onRefresh={loadPosts}
      />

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
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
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

            <TouchableOpacity 
              style={[
                styles.submitButton,
                (!newPostTitle || !newPostContent) && styles.submitButtonDisabled
              ]}
              onPress={handleCreatePost}
              disabled={!newPostTitle || !newPostContent}
            >
              <Text style={styles.submitButtonText}>Post</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
              {selectedPost?.comments.map((comment) => (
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
                      <Ionicons
                        name={comment.likes?.includes(user?.uid || '') ? "heart" : "heart-outline"}
                        size={20}
                        color={comment.likes?.includes(user?.uid || '') ? "#ff4444" : "#666"}
                      />
                      <Text style={styles.actionText}>
                        {comment.likes?.length || 0}
                      </Text>
                    </TouchableOpacity>
                    {comment.authorId === user?.uid && (
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleDeleteComment(comment.id)}
                      >
                        <Ionicons name="trash-outline" size={20} color="#666" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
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
                style={styles.sendButton}
                onPress={handleComment}
                disabled={!newComment.trim()}
              >
                <Ionicons
                  name="send"
                  size={24}
                  color={newComment.trim() ? colors.primary : "#ccc"}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <TouchableOpacity 
        style={styles.createPostButton}
        onPress={() => {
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
  discussionCard: {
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
  cardActions: {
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
  actionTextLiked: {
    color: '#ff4444',
  },
  commentCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  commentCountText: {
    fontSize: 15,
    color: '#666',
  },
  timestamp: {
    fontSize: 15,
    color: '#666',
  },
  sectionTitle: {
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
    padding: 8,
    alignItems: 'center',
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
}); 
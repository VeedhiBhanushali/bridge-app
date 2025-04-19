import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  Alert
} from 'react-native';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';

interface MentorMatch {
  mentor: {
    id: string;
    name: string;
    role: string;
    company: string;
    bio: string;
    imageUrl?: string;
    expertise: string[];
  };
  commonalities: {
    major: boolean;
    country: boolean;
    goals: string[];
  };
}

// Mock data until Firebase functions are implemented
const MOCK_MENTORS: MentorMatch[] = [
  {
    mentor: {
      id: '1',
      name: 'Sarah Chen',
      role: 'Software Engineer',
      company: 'Google',
      bio: 'Passionate about helping students navigate their tech careers. Experienced in full-stack development and machine learning.',
      expertise: ['Web Development', 'Machine Learning', 'Career Guidance'],
    },
    commonalities: {
      major: true,
      country: true,
      goals: ['Tech Career', 'Leadership'],
    },
  },
  {
    mentor: {
      id: '2',
      name: 'Michael Rodriguez',
      role: 'Product Manager',
      company: 'Meta',
      bio: 'Former international student turned PM. Love mentoring students and sharing insights about product development.',
      expertise: ['Product Strategy', 'UX Design', 'Career Transitions'],
    },
    commonalities: {
      major: false,
      country: true,
      goals: ['Product Management', 'Entrepreneurship'],
    },
  },
];

const MentorsScreen = () => {
  const { user } = useAuth();
  const [mentors, setMentors] = useState<MentorMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMentors = async () => {
    if (!user) return;
    try {
      setLoading(true);
      // TODO: Replace with actual Firebase function once implemented
      // const userProfile = await getUserProfile(user.uid);
      // const suggestedMentors = await getSuggestedMentors(userProfile);
      
      // Using mock data for now
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
      setMentors(MOCK_MENTORS);
      setError(null);
    } catch (err) {
      setError('Failed to load mentors');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMentors();
  }, [user]);

  const handleRequestMentor = async (mentorId: string) => {
    if (!user) return;
    try {
      // TODO: Replace with actual Firebase function once implemented
      // await requestMentor(user.uid, mentorId);
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay
      Alert.alert(
        'Request Sent!',
        'Your mentor request has been sent. You will be notified when they respond.',
        [{ text: 'OK' }]
      );
    } catch (err) {
      Alert.alert('Error', 'Failed to send mentor request. Please try again.');
      console.error(err);
    }
  };

  const renderMatchDetail = (label: string, value: boolean | string[]) => (
    <View style={styles.matchDetail}>
      <Ionicons
        name={typeof value === 'boolean' ? (value ? 'checkmark' : 'close') : 'star'}
        size={16}
        color={typeof value === 'boolean' ? (value ? '#4caf50' : '#f44336') : '#ffc107'}
      />
      <Text style={styles.matchDetailText}>
        {label}: {typeof value === 'boolean' ? '' : value.join(', ')}
      </Text>
    </View>
  );

  const renderMentor = ({ item }: { item: MentorMatch }) => (
    <View style={styles.mentorCard}>
      <View style={styles.mentorHeader}>
        {item.mentor.imageUrl ? (
          <Image
            source={{ uri: item.mentor.imageUrl }}
            style={styles.mentorImage}
          />
        ) : (
          <View style={[styles.mentorImage, styles.placeholderImage]}>
            <Ionicons name="person" size={30} color="#999" />
          </View>
        )}
        <View style={styles.mentorInfo}>
          <Text style={styles.mentorName}>{item.mentor.name}</Text>
          <Text style={styles.mentorRole}>
            {item.mentor.role} at {item.mentor.company}
          </Text>
        </View>
      </View>

      <Text style={styles.mentorBio}>{item.mentor.bio}</Text>

      <View style={styles.matchSection}>
        <Text style={styles.sectionTitle}>Match Details</Text>
        {renderMatchDetail('Same Major', item.commonalities.major)}
        {renderMatchDetail('Same Country', item.commonalities.country)}
        {renderMatchDetail('Shared Goals', item.commonalities.goals)}
      </View>

      <View style={styles.expertise}>
        <Text style={styles.sectionTitle}>Expertise</Text>
        <View style={styles.tagContainer}>
          {item.mentor.expertise.map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={styles.requestButton}
        onPress={() => handleRequestMentor(item.mentor.id)}
      >
        <Text style={styles.requestButtonText}>Request to Connect</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadMentors}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={mentors}
        renderItem={renderMentor}
        keyExtractor={(item) => item.mentor.id}
        contentContainerStyle={styles.mentorsList}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              No mentor matches found. Try updating your profile with more information!
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mentorsList: {
    padding: 16,
  },
  mentorCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mentorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  mentorImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  mentorInfo: {
    flex: 1,
  },
  mentorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  mentorRole: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  mentorBio: {
    fontSize: 14,
    color: '#444',
    lineHeight: 20,
    marginBottom: 16,
  },
  matchSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  matchDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  matchDetailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  expertise: {
    marginBottom: 16,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: {
    fontSize: 12,
    color: '#666',
  },
  requestButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  requestButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  emptyState: {
    padding: 24,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  errorText: {
    color: '#e53935',
    fontSize: 16,
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  placeholderImage: {
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default MentorsScreen; 
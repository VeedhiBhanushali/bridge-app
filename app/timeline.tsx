import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl
} from 'react-native';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import { Timestamp } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  type: 'nudge' | 'task' | 'chat' | 'stage_change';
  category?: string;
  timestamp: Timestamp;
}

// Mock data for timeline events
const MOCK_EVENTS: TimelineEvent[] = [
  {
    id: '1',
    title: 'Complete Your Profile',
    description: 'Add your skills and experience to help us match you with opportunities.',
    type: 'task',
    category: 'General',
    timestamp: Timestamp.fromDate(new Date())
  },
  {
    id: '2',
    title: 'CPT Application Window',
    description: 'The window for CPT applications is now open. Start preparing your documents.',
    type: 'nudge',
    category: 'CPT',
    timestamp: Timestamp.fromDate(new Date(Date.now() - 24 * 60 * 60 * 1000))
  }
];

const CATEGORIES = ['All', 'CPT', 'Visa', 'Bri Tips', 'General'];

const TimelineScreen = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<TimelineEvent[]>(MOCK_EVENTS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [error, setError] = useState<string | null>(null);

  const loadEvents = async () => {
    if (!user) return;
    try {
      setLoading(true);
      // Filter events based on selected category
      const filteredEvents = selectedCategory === 'All' 
        ? MOCK_EVENTS 
        : MOCK_EVENTS.filter(event => event.category === selectedCategory);
      setEvents(filteredEvents);
      setError(null);
    } catch (err) {
      setError('Failed to load timeline events');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEvents();
    setRefreshing(false);
  };

  useEffect(() => {
    loadEvents();
  }, [user, selectedCategory]);

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'nudge':
        return 'notifications';
      case 'task':
        return 'checkbox';
      case 'chat':
        return 'chatbubbles';
      case 'stage_change':
        return 'arrow-forward-circle';
      default:
        return 'information-circle';
    }
  };

  const renderEvent = ({ item }: { item: TimelineEvent }) => (
    <View style={styles.eventCard}>
      <View style={styles.eventHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name={getEventIcon(item.type)} size={24} color="#007AFF" />
        </View>
        <View style={styles.eventHeaderText}>
          <Text style={styles.eventTitle}>{item.title}</Text>
          <Text style={styles.timestamp}>
            {item.timestamp.toDate().toLocaleDateString()}
          </Text>
        </View>
      </View>
      <Text style={styles.description}>{item.description}</Text>
      {item.category && (
        <View style={styles.categoryTag}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
      )}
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
        <TouchableOpacity style={styles.retryButton} onPress={loadEvents}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.categoryFilter}>
        <FlatList
          horizontal
          data={CATEGORIES}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.categoryButton,
                selectedCategory === item && styles.selectedCategory,
              ]}
              onPress={() => setSelectedCategory(item)}
            >
              <Text
                style={[
                  styles.categoryButtonText,
                  selectedCategory === item && styles.selectedCategoryText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
        />
      </View>

      <FlatList
        data={events}
        renderItem={renderEvent}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.eventsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No events to display</Text>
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
  categoryFilter: {
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  selectedCategory: {
    backgroundColor: '#007AFF',
  },
  categoryButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  selectedCategoryText: {
    color: '#fff',
  },
  eventsList: {
    padding: 16,
  },
  eventCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f8ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  eventHeaderText: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  timestamp: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  description: {
    fontSize: 14,
    color: '#444',
    lineHeight: 20,
  },
  categoryTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  categoryText: {
    fontSize: 12,
    color: '#666',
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
});

export default TimelineScreen; 
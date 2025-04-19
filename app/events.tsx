import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  RefreshControl
} from 'react-native';
import { useAuth } from '../lib/auth';
import { colors, spacing } from '../lib/theme';
import { Ionicons } from '@expo/vector-icons';

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  company: string;
  companyLogo: any;
  type: 'tech_talk' | 'recruitment' | 'workshop' | 'networking';
}

const MOCK_EVENTS: Event[] = [
  {
    id: '1',
    title: 'Google Tech Talk',
    date: 'Apr 22',
    time: '4:00 PM',
    location: 'Engineering Building 189',
    description: 'Join us for an exciting tech talk about Cloud Computing and Machine Learning.',
    company: 'Google',
    companyLogo: require('../assets/images/google.jpeg'),
    type: 'tech_talk'
  },
  {
    id: '2',
    title: 'Meta Recruitment',
    date: 'Apr 24',
    time: '1:00 PM',
    location: 'Student Union',
    description: 'Learn about career opportunities at Meta and network with recruiters.',
    company: 'Meta',
    companyLogo: require('../assets/images/meta.jpeg'),
    type: 'recruitment'
  }
];

const EventsScreen = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>(MOCK_EVENTS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    // TODO: Implement real data fetching
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const renderEvent = ({ item }: { item: Event }) => (
    <TouchableOpacity style={styles.eventCard}>
      <View style={styles.eventHeader}>
        <Image 
          source={item.companyLogo}
          style={styles.companyLogo}
        />
        <View style={styles.eventInfo}>
          <Text style={styles.eventTitle}>{item.title}</Text>
          <Text style={styles.eventCompany}>{item.company}</Text>
        </View>
      </View>
      
      <Text style={styles.eventDescription}>{item.description}</Text>
      
      <View style={styles.eventDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={16} color={colors.gray500} />
          <Text style={styles.detailText}>{item.date} • {item.time}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="location-outline" size={16} color={colors.gray500} />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.registerButton}>
        <Text style={styles.registerButtonText}>Register</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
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
            <Text style={styles.emptyStateText}>No upcoming events</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventsList: {
    padding: spacing.lg,
  },
  eventCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  companyLogo: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: spacing.md,
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 2,
  },
  eventCompany: {
    fontSize: 14,
    color: colors.gray500,
  },
  eventDescription: {
    fontSize: 14,
    color: colors.gray700,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  eventDetails: {
    marginBottom: spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  detailText: {
    fontSize: 14,
    color: colors.gray500,
    marginLeft: spacing.xs,
  },
  registerButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    alignItems: 'center',
  },
  registerButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '500',
  },
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: colors.gray500,
    textAlign: 'center',
  },
});

export default EventsScreen; 
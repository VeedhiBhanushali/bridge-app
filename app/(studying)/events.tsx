import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
  ActivityIndicator,
  Platform,
  FlatList,
  Linking,
  Alert,
  Modal,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors, spacing } from '@/lib/theme';
import Text from '@/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, orderBy, getDocs, Timestamp, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useFocusEffect } from 'expo-router';
import EventImage from '@/components/ui/EventImage';

// Event types interface
interface Event {
  id: string;
  title: string;
  date: Timestamp;
  type: 'Technical' | 'Social' | 'Cultural' | 'Fun';
  description: string;
  imageUrl: string;
  location: string;
  externalLink?: string;
  tags?: string[];
}

// Filter type
type FilterType = 'All' | 'Technical' | 'Social' | 'Cultural' | 'Fun';

// Categories for grouping events
type EventCategory = 'Today' | 'This Week' | 'Next Week' | 'Upcoming';

// Filters for event types
const FILTERS: FilterType[] = ['All', 'Technical', 'Social', 'Cultural', 'Fun'];

// Function to get filter icon
const getFilterIcon = (filter: FilterType) => {
  switch (filter) {
    case 'Technical':
      return 'code-outline';
    case 'Social':
      return 'people-outline';
    case 'Cultural':
      return 'planet-outline';
    case 'Fun':
      return 'game-controller-outline';
    default:
      return 'apps-outline';
  }
};

export default function EventsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const eventId = params.eventId as string;
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<Record<EventCategory, Event[]>>({
    'Today': [],
    'This Week': [],
    'Next Week': [],
    'Upcoming': []
  });
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Fetch events from Firestore
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const eventsRef = collection(db, 'events');
      const q = query(eventsRef, orderBy('date', 'asc'));
      const querySnapshot = await getDocs(q);
      
      const fetchedEvents: Event[] = [];
      querySnapshot.forEach((doc) => {
        fetchedEvents.push({ 
          id: doc.id, 
          ...doc.data() 
        } as Event);
      });
      
      setEvents(fetchedEvents);
      applyFilter(fetchedEvents, activeFilter);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  // Refresh events when screen is focused
  useFocusEffect(
    useCallback(() => {
      fetchEvents();
    }, [fetchEvents])
  );

  // Filter events by type and categorize them by date
  const applyFilter = (eventsToFilter: Event[], filter: FilterType) => {
    const filtered = filter === 'All' 
      ? eventsToFilter 
      : eventsToFilter.filter(event => event.type === filter);
    
    // Get date boundaries using UTC to avoid timezone issues
    const now = new Date();
    
    // Create UTC dates for consistent comparison
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
    const oneWeekFromNow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 7));
    const twoWeeksFromNow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 14));
    
    // Categorize events by date
    const categorized: Record<EventCategory, Event[]> = {
      'Today': [],
      'This Week': [],
      'Next Week': [],
      'Upcoming': []
    };
    
    filtered.forEach(event => {
      // Convert to Date but preserve UTC values
      const eventDate = event.date.toDate();
      const eventDateUTC = new Date(Date.UTC(
        eventDate.getUTCFullYear(),
        eventDate.getUTCMonth(),
        eventDate.getUTCDate()
      ));
      
      // Check if event is today
      if (eventDateUTC >= today && eventDateUTC < tomorrow) {
        categorized['Today'].push(event);
      }
      // Check if within this week (but not today)
      else if (eventDateUTC >= tomorrow && eventDateUTC < oneWeekFromNow) {
        categorized['This Week'].push(event);
      } 
      // Check if within next week
      else if (eventDateUTC >= oneWeekFromNow && eventDateUTC < twoWeeksFromNow) {
        categorized['Next Week'].push(event);
      } 
      // Check if further in the future
      else if (eventDateUTC >= twoWeeksFromNow) {
        categorized['Upcoming'].push(event);
      }
    });
    
    setFilteredEvents(categorized);
  };

  // Handle filter selection
  const handleFilterSelect = (filter: FilterType) => {
    setActiveFilter(filter);
    applyFilter(events, filter);
  };

  // Format event date for display
  const formatEventDate = (timestamp: Timestamp) => {
    // Get the date and apply timezone offset to prevent date shift
    const date = timestamp.toDate();
    
    // Use toLocaleDateString with explicit UTC timezone handling
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric',
      timeZone: 'UTC' // Force UTC to avoid timezone shifts
    });
  };

  // Format event time for display
  const formatEventTime = (timestamp: Timestamp) => {
    const date = timestamp.toDate();
    
    // Use toLocaleTimeString with explicit UTC timezone handling
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true,
      timeZone: 'UTC' // Force UTC to avoid timezone shifts
    });
  };

  // Handle opening external links
  const openExternalLink = useCallback((url: string) => {
    Linking.canOpenURL(url).then(supported => {
      if (supported) {
        Linking.openURL(url);
      } else {
        console.log("Cannot open URL: " + url);
        Alert.alert("Error", "Cannot open this link");
      }
    });
  }, []);

  // Render event card
  const renderEventCard = (item: Event) => (
    <TouchableOpacity 
      style={styles.eventCard}
      onPress={() => {
        setSelectedEvent(item);
        setModalVisible(true);
      }}
    >
      <EventImage 
        imageUrl={item.imageUrl}
        title={item.title}
        style={styles.eventImage}
        resizeMode="cover"
      />
      <View style={styles.eventCardContent}>
        <View style={styles.eventTypeBadge}>
          <Ionicons name={getFilterIcon(item.type)} size={14} color={colors.white} />
          <Text style={styles.eventTypeText}>{item.type}</Text>
        </View>
        <Text style={styles.eventTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.eventDateTime}>
          {formatEventDate(item.date)} • {formatEventTime(item.date)}
        </Text>
        <Text style={styles.eventLocation} numberOfLines={1}>
          <Ionicons name="location-outline" size={14} color={colors.gray500} /> {item.location}
        </Text>
        <TouchableOpacity 
          style={styles.learnMoreButton}
          onPress={() => {
            setSelectedEvent(item);
            setModalVisible(true);
          }}
        >
          <Text style={styles.learnMoreText}>Learn More</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  // Render section of events
  const renderEventSection = (title: EventCategory, data: Event[]) => {
    if (data.length === 0) return null;
    
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <FlatList
          data={data}
          renderItem={({ item }) => renderEventCard(item)}
          keyExtractor={item => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.eventsList}
        />
      </View>
    );
  };

  // Open the selected event modal when eventId param is provided
  useEffect(() => {
    if (eventId && events.length > 0) {
      const eventToShow = events.find(event => event.id === eventId);
      if (eventToShow) {
        setSelectedEvent(eventToShow);
        setModalVisible(true);
      }
    }
  }, [eventId, events]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Events</Text>
      </View>
      
      {/* Filter Pills */}
      <View style={styles.filtersContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterPill,
                activeFilter === filter && styles.activeFilterPill
              ]}
              onPress={() => handleFilterSelect(filter)}
            >
              <Ionicons 
                name={getFilterIcon(filter)} 
                size={16} 
                color={activeFilter === filter ? colors.white : colors.primary} 
              />
              <Text 
                style={[
                  styles.filterText,
                  activeFilter === filter && styles.activeFilterText
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {renderEventSection('Today', filteredEvents['Today'])}
          {renderEventSection('This Week', filteredEvents['This Week'])}
          {renderEventSection('Next Week', filteredEvents['Next Week'])}
          {renderEventSection('Upcoming', filteredEvents['Upcoming'])}
          
          {Object.values(filteredEvents).every(section => section.length === 0) && (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={64} color={colors.gray300} />
              <Text style={styles.emptyStateTitle}>No Events Found</Text>
              <Text style={styles.emptyStateText}>
                There are no {activeFilter !== 'All' ? activeFilter.toLowerCase() : ''} events scheduled.
                Check back later or try a different filter.
              </Text>
            </View>
          )}
          
          {/* Add spacer at the bottom */}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}
      
      {/* Event Detail Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => {
          setModalVisible(false);
          setSelectedEvent(null);
          router.replace('/(studying)/events');
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedEvent && (
              <>
                <View style={styles.modalHeader}>
                  <TouchableOpacity 
                    style={styles.closeButton}
                    onPress={() => {
                      setModalVisible(false);
                      setSelectedEvent(null);
                      router.replace('/(studying)/events');
                    }}
                  >
                    <Ionicons name="close" size={24} color={colors.gray900} />
                  </TouchableOpacity>
                </View>
                
                <ScrollView style={styles.modalScrollContent}>
                  <EventImage 
                    imageUrl={selectedEvent.imageUrl}
                    title={selectedEvent.title}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />
                  
                  <View style={styles.modalBody}>
                    <View style={styles.eventTypeBadge}>
                      <Ionicons name={getFilterIcon(selectedEvent.type)} size={14} color={colors.white} />
                      <Text style={styles.eventTypeText}>{selectedEvent.type}</Text>
                    </View>
                    
                    <Text style={styles.modalTitle}>{selectedEvent.title}</Text>
                    
                    <View style={styles.modalInfoRow}>
                      <Ionicons name="calendar-outline" size={18} color={colors.gray700} />
                      <Text style={styles.modalInfoText}>
                        {formatEventDate(selectedEvent.date)} at {formatEventTime(selectedEvent.date)}
                      </Text>
                    </View>
                    
                    <View style={styles.modalInfoRow}>
                      <Ionicons name="location-outline" size={18} color={colors.gray700} />
                      <Text style={styles.modalInfoText}>
                        {selectedEvent.location}
                      </Text>
                    </View>
                    
                    <View style={styles.divider} />
                    
                    <Text style={styles.modalSectionTitle}>About This Event</Text>
                    <Text style={styles.modalDescription}>
                      {selectedEvent.description}
                    </Text>
                    
                    {selectedEvent.tags && selectedEvent.tags.length > 0 && (
                      <View style={styles.tagsContainer}>
                        {selectedEvent.tags.map((tag, index) => (
                          <View key={index} style={styles.tagPill}>
                            <Text style={styles.tagText}>#{tag}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    
                    {selectedEvent.externalLink && (
                      <TouchableOpacity 
                        style={styles.externalLinkButton}
                        onPress={() => openExternalLink(selectedEvent.externalLink || '')}
                      >
                        <Text style={styles.externalLinkText}>Visit Event Page</Text>
                        <Ionicons name="open-outline" size={16} color={colors.white} />
                      </TouchableOpacity>
                    )}
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Platform.OS === 'ios' ? spacing.sm : spacing.xl,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    backgroundColor: colors.white,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
  },
  filtersContainer: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    backgroundColor: colors.white,
  },
  filters: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
    gap: spacing.xs,
  },
  activeFilterPill: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  activeFilterText: {
    color: colors.white,
  },
  content: {
    flex: 1,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  eventsList: {
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
  },
  eventCard: {
    width: 280,
    backgroundColor: colors.white,
    borderRadius: 16,
    marginRight: spacing.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  eventImage: {
    width: '100%',
    height: 150,
    backgroundColor: colors.gray100,
  },
  eventCardContent: {
    padding: spacing.md,
  },
  eventTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: spacing.xs,
    gap: 4,
  },
  eventTypeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '500',
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 4,
  },
  eventDateTime: {
    fontSize: 14,
    color: colors.gray500,
    marginBottom: 4,
  },
  eventLocation: {
    fontSize: 14,
    color: colors.gray500,
    marginBottom: spacing.sm,
  },
  learnMoreButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
  },
  learnMoreText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    padding: spacing.xl * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    fontSize: 16,
    color: colors.gray500,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '90%',
    width: '100%',
  },
  modalHeader: {
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  closeButton: {
    padding: spacing.xs,
  },
  modalScrollContent: {
    flex: 1,
  },
  modalImage: {
    width: '100%',
    height: 250,
  },
  modalBody: {
    padding: spacing.lg,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gray900,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  modalInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  modalInfoText: {
    fontSize: 16,
    color: colors.gray700,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: colors.gray200,
    marginVertical: spacing.lg,
  },
  modalSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.sm,
  },
  modalDescription: {
    fontSize: 16,
    color: colors.gray700,
    lineHeight: 24,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  tagPill: {
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 14,
    color: colors.gray700,
  },
  externalLinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 12,
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  externalLinkText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
  },
}); 
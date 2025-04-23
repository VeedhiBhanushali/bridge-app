import { useState, useEffect, useCallback } from 'react';
import { collection, query, orderBy, getDocs, Timestamp, where, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Event interface
export interface Event {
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

interface UseEventsOptions {
  limit?: number;
  type?: Event['type'] | 'All';
  upcoming?: boolean;
}

/**
 * Custom hook to fetch events from Firestore
 */
export function useEvents(options: UseEventsOptions = {}) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const eventsRef = collection(db, 'events');
      let eventsQuery = query(eventsRef, orderBy('date', 'asc'));
      
      // Add type filter if specified
      if (options.type && options.type !== 'All') {
        eventsQuery = query(eventsQuery, where('type', '==', options.type));
      }
      
      // Filter to only upcoming events
      if (options.upcoming) {
        const now = Timestamp.now();
        eventsQuery = query(eventsQuery, where('date', '>=', now));
      }
      
      // Add limit if specified
      if (options.limit) {
        eventsQuery = query(eventsQuery, limit(options.limit));
      }
      
      const querySnapshot = await getDocs(eventsQuery);
      
      const fetchedEvents: Event[] = [];
      querySnapshot.forEach((doc) => {
        fetchedEvents.push({ 
          id: doc.id, 
          ...doc.data() 
        } as Event);
      });
      
      setEvents(fetchedEvents);
    } catch (err) {
      console.error('Error fetching events:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch events'));
    } finally {
      setLoading(false);
    }
  }, [options.limit, options.type, options.upcoming]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const refresh = useCallback(() => {
    return fetchEvents();
  }, [fetchEvents]);

  return {
    events,
    loading,
    error,
    refresh
  };
}

/**
 * Format event date for display
 */
export function formatEventDate(timestamp: Timestamp) {
  const date = timestamp.toDate();
  return date.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  });
}

/**
 * Format event time for display
 */
export function formatEventTime(timestamp: Timestamp) {
  const date = timestamp.toDate();
  return date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  });
} 
import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, getDocs, orderBy, where, limit as limitQuery, Timestamp, QuerySnapshot, DocumentData } from 'firebase/firestore';

export type EventType = 'Technical' | 'Social' | 'Cultural' | 'Fun' | 'All';

export interface Event {
  id: string;
  title: string;
  description: string;
  date: Timestamp;
  location: string;
  type: EventType;
  host: string;
  image?: string;
}

interface UseEventsProps {
  limit?: number;
  upcoming?: boolean;
  type?: EventType | '';
}

/**
 * Custom hook to fetch events from Firestore
 */
export function useEvents({ limit = 50, upcoming = false, type = '' as EventType | '' }: UseEventsProps = {}) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        
        // Create a base query without the type filter
        const eventsRef = collection(db, 'events');
        let eventsQuery;
        
        if (upcoming) {
          // Only filter by date in the Firestore query without additional filters
          // This avoids the indexing issue
          eventsQuery = query(
            eventsRef,
            orderBy('date', 'asc')
          );
        } else {
          eventsQuery = query(eventsRef, orderBy('date', 'asc'));
        }
        
        const snapshot = await getDocs(eventsQuery);
        
        let fetchedEvents = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Event[];
        
        // Filter by date in JavaScript if upcoming is true
        if (upcoming) {
          const now = new Date();
          fetchedEvents = fetchedEvents.filter(event => 
            event.date && event.date.toDate() >= now
          );
        }
        
        // Filter by type in JavaScript if a type was specified and not 'All'
        if (type && type !== 'All') {
          fetchedEvents = fetchedEvents.filter(event => 
            event.type && event.type.toLowerCase() === type.toLowerCase()
          );
        }
        
        // Limit events after filtering
        fetchedEvents = fetchedEvents.slice(0, limit);
        
        setEvents(fetchedEvents);
      } catch (err) {
        console.error('Error fetching events:', err);
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [limit, upcoming, type]);

  return { events, loading, error };
}

// Helper functions for formatting
export function formatEventDate(date: Timestamp): string {
  const eventDate = date.toDate();
  return eventDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatEventTime(date: Timestamp): string {
  const eventDate = date.toDate();
  return eventDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
} 
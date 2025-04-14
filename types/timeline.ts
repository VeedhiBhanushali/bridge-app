import { Timestamp } from 'firebase/firestore';

export type TimelineEventType = 'nudge' | 'task' | 'chat' | 'stage_change';

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description: string;
  timestamp: Timestamp;
  category?: 'CPT' | 'Visa' | 'Bri Tips' | 'General';
  metadata?: {
    nudgeId?: string;
    taskId?: string;
    chatId?: string;
    fromStage?: string;
    toStage?: string;
  };
}

export interface TimelineState {
  events: TimelineEvent[];
  loading: boolean;
  error: string | null;
  selectedCategory: string | null;
} 
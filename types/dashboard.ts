import { UserProfile } from './profile';

export interface Club {
  id: string;
  name: string;
  categories: string[];
  tags: string[];
  description: string;
  imageUrl?: string;
}

export interface Resource {
  id: string;
  title: string;
  summary: string;
  url: string;
  category?: string;
  imageUrl?: string;
}

export interface ActionItem {
  id: string;
  title: string;
  note: string;
  action: string;
  priority: 'high' | 'medium' | 'low';
}

export interface DashboardData {
  progress: {
    stage: string;
    completed: number;
    total: number;
    percentage: number;
  };
  actionItems: ActionItem[];
  clubs: Club[];
  resources: Resource[];
}

export interface Nudge {
  id: string;
  text: string;
  stage: string;
  trigger: string;
  priority?: 'low' | 'medium' | 'high';
  icon?: string;
  action?: {
    text: string;
    route: string;
  };
}

export type NudgeTrigger = (profile: UserProfile) => boolean;

export const NUDGE_TRIGGERS: Record<string, NudgeTrigger> = {
  'resume-incomplete': (profile) => !profile?.profileCompletion?.APPLYING?.resume,
  'linkedin-incomplete': (profile) => !profile?.profileCompletion?.APPLYING?.linkedin,
  'github-incomplete': (profile) => !profile?.profileCompletion?.APPLYING?.github,
  'portfolio-incomplete': (profile) => !profile?.profileCompletion?.APPLYING?.portfolio,
  'visa-incomplete': (profile) => !profile?.profileCompletion?.ADMITTED?.visa,
  'i20-incomplete': (profile) => !profile?.profileCompletion?.ADMITTED?.i20,
  'sevis-incomplete': (profile) => !profile?.profileCompletion?.ADMITTED?.sevis,
  'housing-incomplete': (profile) => !profile?.profileCompletion?.ADMITTED?.housing,
  'bank-incomplete': (profile) => !profile?.profileCompletion?.ADMITTED?.bankAccount,
  'ssn-incomplete': (profile) => !profile?.profileCompletion?.STUDYING?.ssn,
};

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
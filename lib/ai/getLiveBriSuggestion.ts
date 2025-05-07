import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile } from '@/types/profile';
import { getBriPrompt } from './getBriPrompt';

const SUGGESTION_KEY = 'briSuggestion';
const SUGGESTION_TIMESTAMP_KEY = 'briSuggestionTimestamp';
const SUGGESTION_TEMPLATES = [
  (user: UserProfile) => `Ask Bri for tips on finding housing!`,
  (user: UserProfile) => `Need roommate advice? Bri can help!`,
  (user: UserProfile) => `Not sure what to do next? Ask Bri!`,
  (user: UserProfile) => `Curious about campus life? Chat with Bri!`,
  (user: UserProfile) => `Ask Bri for time management hacks!`,
  (user: UserProfile) => `Want to meet new friends? Bri has ideas!`,
  (user: UserProfile) => `Stuck on your checklist? Bri can guide you!`,
  (user: UserProfile) => `Ask Bri about student discounts!`,
  (user: UserProfile) => `Need help with your visa? Bri's got you!`,
  (user: UserProfile) => `Ask Bri for a quick campus tour!`,
];

function generateQuestion(suggestion: string): string {
  // Simple keyword-based question generator
  const lower = suggestion.toLowerCase();
  if (lower.includes('housing')) return 'Need help finding a place?';
  if (lower.includes('roommate')) return 'Looking for a roommate?';
  if (lower.includes('visa')) return 'Want to get your visa sorted?';
  if (lower.includes('campus')) return 'Want to explore campus life?';
  if (lower.includes('discount')) return 'Want to save some money?';
  if (lower.includes('checklist')) return 'Want to check your progress?';
  if (lower.includes('friends')) return 'Want to meet new people?';
  if (lower.includes('tour')) return 'Want a quick campus tour?';
  if (lower.includes('time management')) return 'Want to boost your productivity?';
  // Fallback generic question
  return 'Want to know more?';
}

function pickPersonalizedSuggestion(user: UserProfile): string {
  // Example: prioritize based on incomplete tasks or random fallback
  const prompt = getBriPrompt(user);
  // If prompt mentions housing, pick housing template, etc.
  if (prompt.toLowerCase().includes('housing')) {
    return `Ask Bri for tips on finding housing!`;
  }
  if (prompt.toLowerCase().includes('roommate')) {
    return `Need roommate advice? Bri can help!`;
  }
  if (prompt.toLowerCase().includes('visa')) {
    return `Need help with your visa? Bri's got you!`;
  }
  if (prompt.toLowerCase().includes('discord')) {
    return `Want to meet new friends? Bri has ideas!`;
  }
  // Otherwise, pick a random template
  const idx = Math.floor(Math.random() * SUGGESTION_TEMPLATES.length);
  return SUGGESTION_TEMPLATES[idx](user);
}

export async function getLiveBriSuggestion(user: UserProfile): Promise<string> {
  try {
    const [cached, timestamp] = await Promise.all([
      AsyncStorage.getItem(SUGGESTION_KEY),
      AsyncStorage.getItem(SUGGESTION_TIMESTAMP_KEY),
    ]);
    const now = Date.now();
    if (cached && timestamp && now - parseInt(timestamp, 10) < 24 * 60 * 60 * 1000) {
      return cached;
    }
    // Generate new suggestion
    const suggestion = pickPersonalizedSuggestion(user);
    const question = generateQuestion(suggestion);
    const twoLiner = `${suggestion}\n${question}`;
    await AsyncStorage.setItem(SUGGESTION_KEY, twoLiner);
    await AsyncStorage.setItem(SUGGESTION_TIMESTAMP_KEY, now.toString());
    return twoLiner;
  } catch (e) {
    // Fallback: just generate
    const suggestion = pickPersonalizedSuggestion(user);
    const question = generateQuestion(suggestion);
    return `${suggestion}\n${question}`;
  }
} 
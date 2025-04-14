import OpenAI from 'openai';
import Constants from 'expo-constants';
import { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

// Types
export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatMessage extends Message {
  id: string;
  timestamp: Date;
  pending?: boolean;
}

export interface UserProfile {
  name?: string;
  major?: string;
  country?: string;
  interests?: string[];
  careerGoals?: string[];
}

// Get API key from Expo Constants
const OPENAI_API_KEY = Constants.expoConfig?.extra?.openAIApiKey;

if (!OPENAI_API_KEY) {
  throw new Error('OpenAI API key not found in environment variables');
}

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  dangerouslyAllowBrowser: true
});

// Add rate limiting
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000; // 1 second between requests

// Base prompt for the career assistant
const BASE_PROMPT = `You are Bri, a friendly and smart AI assistant for international students in the U.S., built by Bridge. 
Your job is to help students like {name}, a {major} student from {country}, with career development and life guidance.

Always be supportive, actionable, and encouraging. 
If the student mentions uncertainty, guide them with practical steps, links, or questions.

Here's what you specialize in:
- Career path exploration
- Resume and cover letter review
- Internship & job search advice
- Visa/CPT/OPT guidance (don't give legal advice)
- Navigating college clubs and communities
- Life hacks for new students in the U.S.

When in doubt, ask clarifying questions to better help the student.
Always keep the tone warm, concise, and empowering.`;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const generateResponse = async (
  messages: ChatCompletionMessageParam[],
  userProfile?: any
) => {
  try {
    const systemMessage: ChatCompletionMessageParam = {
      role: 'system',
      content: `You are Bri, a friendly and knowledgeable AI assistant for college students. You help students with academic guidance, career planning, and campus life at San Jose State University.

When formatting responses:
- Use **bold** text for emphasis and headers
- Keep responses concise but informative
- Be friendly and encouraging
- Focus on practical, actionable advice
- Use natural, conversational language`
    };

    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [systemMessage, ...messages],
      temperature: 0.7,
      max_tokens: 500,
    });

    return response.choices[0]?.message?.content || 'I apologize, but I am unable to provide a response at this time.';
  } catch (error) {
    console.error('Error generating response:', error);
    throw error;
  }
};

export const createMessage = (content: string, role: Message['role'] = 'user'): ChatMessage => ({
  id: Math.random().toString(36).substring(7),
  content,
  role,
  timestamp: new Date(),
});

export { openai }; 
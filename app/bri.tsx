import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Image,
  SafeAreaView,
  useWindowDimensions
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth';
import { ChatMessage, createMessage, generateResponse } from '../lib/openai';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../lib/theme';

const FEATURES = [
  {
    id: '1',
    icon: 'school',
    title: 'Academic Guidance',
    description: 'Get help with course selection and study strategies'
  },
  {
    id: '2',
    icon: 'briefcase',
    title: 'Career Planning',
    description: 'Explore career paths and internship opportunities'
  },
  {
    id: '3',
    icon: 'document-text',
    title: 'Resume Help',
    description: 'Get feedback on your resume and cover letters'
  },
  {
    id: '4',
    icon: 'people',
    title: 'Campus Life',
    description: 'Learn about student organizations and events'
  }
];

const QUICK_ASKS = [
  {
    title: 'How do I apply for CPT?',
    prompt: 'Can you guide me through the CPT application process at SJSU?',
    icon: 'card'
  },
  {
    title: 'What makes a good SOP?',
    prompt: 'What are the key elements of a strong Statement of Purpose for internship applications?',
    icon: 'document-text'
  },
  {
    title: 'Resume tips for international students',
    prompt: 'What are some resume writing tips specifically for international students?',
    icon: 'briefcase'
  }
];

interface BriAssistantProps {
  initialMessage?: string;
}

export default function BriAssistant({ initialMessage }: BriAssistantProps = {}) {
  const { user } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [showChat, setShowChat] = useState(initialMessage ? true : false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const [userProfile, setUserProfile] = useState<{
    major?: string;
    interests?: string[];
    careerGoals?: string[];
  }>({});
  const initialMessageProcessed = useRef(false);

  useEffect(() => {
    if (user) {
      loadUserProfile();
    }
  }, [user]);

  // Handle initial message if provided
  useEffect(() => {
    if (initialMessage && !initialMessageProcessed.current && showChat) {
      initialMessageProcessed.current = true;
      
      // Add Bri's initial message
      const assistantMessage = createMessage(initialMessage, 'assistant');
      setMessages([assistantMessage]);
    }
  }, [initialMessage, showChat]);

  const loadUserProfile = async () => {
    if (!user) return;
    
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        setUserProfile(userDoc.data() as typeof userProfile);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;

    try {
      setIsLoading(true);
      setError(null);

      // Add user message
      const userMessage = createMessage(inputText.trim());
      setMessages(prev => [...prev, userMessage]);
      setInputText('');

      // Create pending assistant message
      const pendingMessage = createMessage('...', 'assistant');
      pendingMessage.pending = true;
      setMessages(prev => [...prev, pendingMessage]);

      // Get response from OpenAI
      const response = await generateResponse(
        messages.concat(userMessage).map(({ role, content }) => ({ role, content })),
        userProfile
      );

      // Replace pending message with actual response
      setMessages(prev => 
        prev.map(msg => 
          msg.id === pendingMessage.id
            ? { ...pendingMessage, content: response, pending: false }
            : msg
        )
      );
    } catch (error) {
      console.error('Error in handleSend:', error);
      setError(error instanceof Error ? error.message : 'Failed to get response');
      // Remove pending message if there was an error
      setMessages(prev => prev.filter(msg => !msg.pending));
    } finally {
      setIsLoading(false);
    }
  };

  const formatMessageText = (text: string) => {
    if (!text) return null;
    
    // Split the text by double asterisks
    const parts = text.split('**');
    
    return parts.map((part, index) => {
      // Even indices (0, 2, 4...) are normal text, odd indices (1, 3, 5...) are bold
      return (
        <Text
          key={index}
          style={[
            styles.messageText,
            index % 2 === 1 && styles.boldText, // Apply bold style to odd indices
          ]}
        >
          {part}
        </Text>
      );
    });
  };

  if (!showChat) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.welcomeContainer}>
          <Image 
            source={require('../assets/images/bri-avatar.png')}
            style={styles.welcomeAvatar}
          />
          <Text style={styles.welcomeTitle}>Meet Bri</Text>
          <Text style={styles.welcomeSubtitle}>
            Your personal AI assistant for navigating college life and career planning
          </Text>
        </View>

        <View style={styles.featuresGrid}>
          {FEATURES.map(feature => (
            <View key={feature.id} style={styles.featureCard}>
              <View style={styles.featureIconContainer}>
                <Ionicons name={feature.icon as any} size={24} color={colors.primary} />
              </View>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDescription} numberOfLines={2}>{feature.description}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity 
          style={styles.startChatButton}
          onPress={() => setShowChat(true)}
        >
          <Text style={styles.startChatButtonText}>Start Chat</Text>
          <Ionicons name="chatbubble" size={20} color={colors.white} />
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => setShowChat(false)}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Image 
            source={require('../assets/images/bri-avatar.png')}
            style={styles.avatar}
          />
          <View>
            <Text style={styles.headerTitle}>Bri</Text>
            <Text style={styles.headerSubtitle}>AI Assistant</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 && (
          <View style={styles.quickAsksContainer}>
            <Text style={styles.quickAsksTitle}>Quick Questions</Text>
            {QUICK_ASKS.map((ask, index) => (
              <TouchableOpacity
                key={index}
                style={styles.quickAskButton}
                onPress={() => {
                  setInputText(ask.prompt);
                  handleSend();
                }}
              >
                <View style={styles.quickAskIcon}>
                  <Ionicons name={ask.icon as any} size={20} color={colors.primary} />
                </View>
                <Text style={styles.quickAskText}>{ask.title}</Text>
                <Ionicons name="chevron-forward" size={20} color={colors.gray600} />
              </TouchableOpacity>
            ))}
          </View>
        )}
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageContainer,
              message.role === 'user' ? styles.userMessage : styles.assistantMessage,
            ]}
          >
            {message.role === 'assistant' && !message.pending && (
              <Image
                source={require('../assets/images/bri-avatar.png')}
                style={styles.messageAvatar}
              />
            )}
            <View style={[
              styles.messageBubble,
              message.role === 'user' ? styles.userBubble : styles.assistantBubble
            ]}>
              <Text style={[
                styles.messageText,
                message.role === 'user' ? styles.userMessageText : styles.assistantMessageText
              ]}>
                {message.pending ? 'Thinking...' : formatMessageText(message.content)}
              </Text>
            </View>
          </View>
        ))}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Message Bri..."
            placeholderTextColor={colors.textLight}
            multiline
            maxLength={500}
            editable={!isLoading}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={isLoading || !inputText.trim()}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Ionicons name="send" size={20} color={colors.white} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  backButton: {
    marginRight: spacing.sm,
    padding: spacing.xs,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: spacing.sm,
    resizeMode: 'cover',
  } as const,
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.gray600,
  },
  welcomeContainer: {
    marginTop: 60,
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    margin: spacing.md,
    ...shadows.sm,
  },
  welcomeAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: spacing.md,
    resizeMode: 'cover',
  } as const,
  welcomeTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: colors.gray600,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.md,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.sm,
    gap: spacing.sm,
  },
  featureCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    ...shadows.sm,
  },
  featureIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  featureTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  featureDescription: {
    fontSize: 14,
    color: colors.gray600,
    lineHeight: 18,
  },
  startChatButton: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  startChatButtonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '600',
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  messagesContent: {
    padding: spacing.md,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    maxWidth: '85%',
  },
  messageAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: spacing.xs,
    alignSelf: 'flex-end',
    resizeMode: 'cover',
  } as const,
  messageBubble: {
    borderRadius: 20,
    padding: spacing.md,
    paddingVertical: spacing.sm,
    maxWidth: '100%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
  },
  userBubble: {
    backgroundColor: colors.primary,
  },
  assistantBubble: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  boldText: {
    fontWeight: '700',
  },
  userMessageText: {
    color: colors.white,
  },
  assistantMessageText: {
    color: colors.gray900,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  input: {
    flex: 1,
    backgroundColor: colors.gray50,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    maxHeight: 100,
    marginRight: spacing.sm,
    color: colors.gray900,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: colors.gray300,
  },
  errorContainer: {
    padding: spacing.md,
    backgroundColor: colors.error,
    borderRadius: borderRadius.md,
    marginVertical: spacing.sm,
  },
  errorText: {
    color: colors.white,
    fontSize: 14,
  },
  quickAsksContainer: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    margin: spacing.md,
    ...shadows.sm,
  },
  quickAsksTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.md,
  },
  quickAskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray50,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  quickAskIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  quickAskText: {
    flex: 1,
    fontSize: 16,
    color: colors.gray900,
  },
}); 
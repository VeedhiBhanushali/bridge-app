import React, { useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  SafeAreaView
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import BriAssistant from '../bri';
import { colors } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile } from '@/types/profile';
import { getBriPrompt } from '@/lib/ai/getBriPrompt';

export default function AdmittedBri() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const [suggestion, setSuggestion] = useState("");
  const [loading, setLoading] = useState(true);

  // Get message from URL parameters or generate a new one
  useEffect(() => {
    const initMessage = params.initialMessage as string;
    
    if (initMessage) {
      // We have a message from URL params
      setSuggestion(decodeURIComponent(initMessage));
      setLoading(false);
    } else {
      // Fetch user profile to get personalized suggestion
      fetchUserProfile();
    }
  }, [params]);

  const fetchUserProfile = async () => {
    if (!user) return;
    
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const profile = userDoc.data() as UserProfile;
        
        // Get personalized suggestion
        const prompt = getBriPrompt(profile);
        setSuggestion(prompt);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Pass the suggestion as initialMessage to BriAssistant */}
      <BriAssistant initialMessage={suggestion} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  }
}); 
 
 
 
 
 
 
 
 
 
 
 
 
import { Stack } from 'expo-router';

export default function QuizLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="stage" />
      <Stack.Screen name="applying-questions" />
      <Stack.Screen name="admitted-questions" />
      <Stack.Screen name="studying-questions" />
    </Stack>
  );
} 
 
 
 
 
 
 
 
 
 
 
 
 
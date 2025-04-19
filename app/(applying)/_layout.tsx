import { Stack } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/lib/theme';

export default function ApplyingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.white },
      }}
    />
  );
} 
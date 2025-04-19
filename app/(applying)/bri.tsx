import React from 'react';
import { View, StyleSheet, SafeAreaView, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import BriAssistant from '../bri';
import { colors, spacing } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import Text from '@/components/ui/Text';

export default function ApplyingBri() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <BriAssistant />
      </View>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push("/(applying)")}
        >
          <Ionicons name="home-outline" size={24} color={colors.gray400} />
          <Text style={styles.navTextInactive}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => router.push("/(applying)/timeline")}
        >
          <Ionicons name="time-outline" size={24} color={colors.gray400} />
          <Text style={styles.navTextInactive}>Timeline</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.navItem}
        >
          <Ionicons name="chatbubble" size={24} color={colors.primary} />
          <Text style={styles.navText}>Bri</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  content: {
    flex: 1,
    backgroundColor: colors.white,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
    backgroundColor: colors.white,
    paddingBottom: Platform.OS === 'ios' ? spacing.md : spacing.sm,
  },
  navItem: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  navText: {
    fontSize: 12,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  navTextInactive: {
    fontSize: 12,
    color: colors.gray400,
    marginTop: spacing.xs,
  },
}); 
 
 
 
 
 
 
 
 
 
 
 
 
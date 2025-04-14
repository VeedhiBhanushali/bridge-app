import { Tabs } from 'expo-router';
import { AuthProvider } from '../lib/auth';
import { Ionicons } from '@expo/vector-icons';

export default function RootLayout() {
  return (
    <AuthProvider>
      <Tabs screenOptions={{
        tabBarActiveTintColor: '#000000',
        tabBarInactiveTintColor: '#8E8E93',
        headerShown: true,
        tabBarStyle: {
          height: 85,
          paddingBottom: 35,
          paddingTop: 8,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0.5,
          borderTopColor: '#E5E5E5',
        },
        tabBarItemStyle: {
          padding: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home-outline" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="feed"
          options={{
            title: 'Feed',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="people-outline" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="discover"
          options={{
            title: 'Discover',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="compass-outline" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="career"
          options={{
            title: 'Career',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="briefcase-outline" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="bri"
          options={{
            title: 'Bri',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="chatbubbles-outline" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person-outline" size={24} color={color} />
            ),
          }}
        />

        {/* Hidden routes - completely hidden from tab bar */}
        <Tabs.Screen
          name="(auth)"
          options={{
            href: null,
            headerShown: false
          }}
        />
        <Tabs.Screen
          name="login"
          options={{
            href: null,
            headerShown: false
          }}
        />
        <Tabs.Screen
          name="onboarding"
          options={{
            href: null,
            headerShown: false
          }}
        />
        <Tabs.Screen
          name="mentors"
          options={{
            href: null,
            headerShown: true,
            title: 'Mentors'
          }}
        />
        <Tabs.Screen
          name="timeline"
          options={{
            href: null,
            headerShown: true,
            title: 'Timeline'
          }}
        />
      </Tabs>
    </AuthProvider>
  );
}

// Handle errors that occur during route generation
export function ErrorBoundary({ error }: { error: Error }) {
  return (
    <Tabs>
      <Tabs.Screen
        name="error"
        options={{
          tabBarButton: () => null,
          headerShown: false
        }}
      />
    </Tabs>
  );
} 
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

export default function ResetScreen() {
  const router = useRouter();
  const [isResetting, setIsResetting] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(current => [...current, message]);
  };

  const handleReset = async () => {
    setIsResetting(true);
    addLog('Starting reset process...');

    try {
      // Clear AsyncStorage
      addLog('Clearing AsyncStorage...');
      await AsyncStorage.clear();
      addLog('AsyncStorage cleared successfully');

      // Sign out from Firebase
      addLog('Signing out from Firebase...');
      await signOut(auth);
      addLog('Firebase sign-out successful');

      // Record that reset is complete
      setResetComplete(true);
      addLog('Reset process completed successfully');
    } catch (error) {
      addLog(`Error during reset: ${error}`);
    } finally {
      setIsResetting(false);
    }
  };

  const goToLogin = () => {
    router.push('/login');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reset App Data</Text>
      <Text style={styles.description}>
        This will clear all locally stored data and sign you out.
        Use this if you're experiencing issues with login or profile data.
      </Text>

      {!resetComplete ? (
        <TouchableOpacity 
          style={styles.resetButton} 
          onPress={handleReset}
          disabled={isResetting}
        >
          {isResetting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Reset App Data</Text>
          )}
        </TouchableOpacity>
      ) : (
        <TouchableOpacity 
          style={styles.loginButton} 
          onPress={goToLogin}
        >
          <Text style={styles.buttonText}>Go to Login</Text>
        </TouchableOpacity>
      )}

      {logs.length > 0 && (
        <View style={styles.logContainer}>
          <Text style={styles.logTitle}>Process Log:</Text>
          {logs.map((log, index) => (
            <Text key={index} style={styles.logText}>{log}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#666',
  },
  resetButton: {
    backgroundColor: '#E53935',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    width: '80%',
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    width: '80%',
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logContainer: {
    marginTop: 30,
    width: '100%',
    padding: 15,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    maxHeight: 200,
  },
  logTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  logText: {
    fontSize: 14,
    marginBottom: 5,
    color: '#333',
  }
}); 
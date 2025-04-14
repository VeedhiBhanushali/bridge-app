import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { StudentStage, ChecklistItem, CHECKLIST_ITEMS, UserProfile } from '../types/profile';

interface Props {
  userId: string;
  userProfile: UserProfile;
  onProfileUpdate: (profile: Partial<UserProfile>) => void;
}

export default function ProfileTracker({ userId, userProfile, onProfileUpdate }: Props) {
  const [loading, setLoading] = useState(false);
  const [currentStage, setCurrentStage] = useState<StudentStage>(userProfile.stage || 'APPLYING');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);

  useEffect(() => {
    // Initialize checklist from user profile or default items
    const items = CHECKLIST_ITEMS[currentStage].map(item => ({
      ...item,
      completed: userProfile.profileCompletion?.[currentStage]?.[item.id]?.completed || false
    }));
    setChecklist(items);
  }, [currentStage, userProfile]);

  const calculateProgress = () => {
    if (checklist.length === 0) return 0;
    const completed = checklist.filter(item => item.completed).length;
    return Math.round((completed / checklist.length) * 100);
  };

  const handleStageChange = async (newStage: StudentStage) => {
    try {
      setLoading(true);
      await updateDoc(doc(db, 'users', userId), {
        stage: newStage
      });
      setCurrentStage(newStage);
      onProfileUpdate({ stage: newStage });
    } catch (error) {
      console.error('Error updating stage:', error);
      Alert.alert('Error', 'Failed to update stage. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskToggle = async (taskId: string) => {
    try {
      setLoading(true);
      const updatedChecklist = checklist.map(item =>
        item.id === taskId ? { ...item, completed: !item.completed } : item
      );
      setChecklist(updatedChecklist);

      // Update Firestore with the correct structure
      const taskItem = checklist.find(item => item.id === taskId);
      if (!taskItem) return;

      const updates = {
        [`profileCompletion.${currentStage}`]: {
          ...userProfile.profileCompletion?.[currentStage],
          [taskId]: {
            ...taskItem,
            completed: !taskItem.completed
          }
        }
      };
      
      await updateDoc(doc(db, 'users', userId), updates);

      // Check if all tasks are completed
      const allCompleted = updatedChecklist.every(item => item.completed);
      if (allCompleted) {
        const nextStages: Record<StudentStage, StudentStage> = {
          APPLYING: 'ADMITTED',
          ADMITTED: 'STUDYING',
          STUDYING: 'STUDYING'
        };
        
        Alert.alert(
          'Stage Completed! 🎉',
          'Would you like to move to the next stage?',
          [
            {
              text: 'Not yet',
              style: 'cancel'
            },
            {
              text: 'Yes, proceed',
              onPress: () => handleStageChange(nextStages[currentStage])
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error updating task:', error);
      Alert.alert('Error', 'Failed to update task. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.stageSelector}>
        {(['APPLYING', 'ADMITTED', 'STUDYING', 'CPT'] as StudentStage[]).map((stage) => (
          <TouchableOpacity
            key={stage}
            style={[
              styles.stageButton,
              currentStage === stage && styles.activeStage
            ]}
            onPress={() => handleStageChange(stage)}
            disabled={loading}
          >
            <Text style={[
              styles.stageText,
              currentStage === stage && styles.activeStageText
            ]}>
              {stage === 'CPT' ? 'CPT' : stage.charAt(0) + stage.slice(1).toLowerCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.progressContainer}>
        <Text style={styles.progressText}>Progress: {calculateProgress()}%</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${calculateProgress()}%` }]} />
        </View>
      </View>

      <ScrollView style={styles.checklistContainer}>
        {checklist.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.checklistItem}
            onPress={() => handleTaskToggle(item.id)}
            disabled={loading}
          >
            <View style={styles.checkboxContainer}>
              <View style={[styles.checkbox, item.completed && styles.checkboxChecked]}>
                {item.completed && <Ionicons name="checkmark" size={18} color="#fff" />}
              </View>
            </View>
            <View style={styles.itemContent}>
              <Text style={styles.itemTitle}>{item.name}</Text>
              <Text style={styles.itemDescription}>{item.description}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007AFF" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  stageSelector: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e1e1',
  },
  stageButton: {
    flex: 1,
    padding: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeStage: {
    backgroundColor: '#007AFF',
  },
  stageText: {
    fontSize: 14,
    color: '#666',
  },
  activeStageText: {
    color: '#fff',
    fontWeight: '600',
  },
  progressContainer: {
    padding: 15,
    backgroundColor: '#fff',
  },
  progressText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  checklistContainer: {
    flex: 1,
    padding: 15,
  },
  checklistItem: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  checkboxContainer: {
    marginRight: 15,
    justifyContent: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#007AFF',
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
}); 
import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Platform } from 'react-native';
import Text from '@/components/ui/Text';
import { colors, spacing } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const APPLICATION_STEPS = [
  {
    id: 'research',
    title: "Research Universities",
    description: "Create a list of target schools and their requirements",
    completed: true,
    tasks: [
      { text: "Research university rankings", completed: true },
      { text: "Check admission requirements", completed: true },
      { text: "Review program curriculum", completed: true },
    ]
  },
  {
    id: 'tests',
    title: "Test Preparation",
    description: "Study and schedule required tests (GRE, TOEFL, etc.)",
    completed: false,
    inProgress: true,
    tasks: [
      { text: "Register for GRE", completed: true },
      { text: "Complete GRE practice tests", completed: false },
      { text: "Schedule TOEFL exam", completed: false },
    ]
  },
  {
    id: 'documents',
    title: "Application Documents",
    description: "Prepare SOP, recommendations, and transcripts",
    completed: false,
    tasks: [
      { text: "Write personal statement", completed: false },
      { text: "Request recommendation letters", completed: false },
      { text: "Order official transcripts", completed: false },
    ]
  },
  {
    id: 'financial',
    title: "Financial Planning",
    description: "Research costs and funding options",
    completed: false,
    tasks: [
      { text: "Calculate total costs", completed: false },
      { text: "Research scholarships", completed: false },
      { text: "Prepare financial documents", completed: false },
    ]
  },
  {
    id: 'visa',
    title: "Visa Process",
    description: "Understand and prepare for visa requirements",
    completed: false,
    tasks: [
      { text: "Research visa requirements", completed: false },
      { text: "Gather required documents", completed: false },
      { text: "Schedule visa interview", completed: false },
    ]
  }
];

export default function Timeline() {
  const router = useRouter();
  const { user } = useAuth();
  const [expandedStep, setExpandedStep] = useState<string | null>('tests');
  const [steps, setSteps] = useState(APPLICATION_STEPS);

  const toggleStep = (stepId: string) => {
    setExpandedStep(expandedStep === stepId ? null : stepId);
  };

  const toggleTask = (stepId: string, taskIndex: number) => {
    setSteps(currentSteps => {
      const newSteps = [...currentSteps];
      const stepIndex = newSteps.findIndex(step => step.id === stepId);
      if (stepIndex === -1) return currentSteps;

      // Create a new step object with the updated task
      const step = { ...newSteps[stepIndex] };
      const tasks = [...step.tasks];
      tasks[taskIndex] = { ...tasks[taskIndex], completed: !tasks[taskIndex].completed };
      
      // Update the step's completed status
      const allTasksCompleted = tasks.every(task => task.completed);
      step.completed = allTasksCompleted;
      step.inProgress = !allTasksCompleted && tasks.some(task => task.completed);
      
      // Update the tasks and the step
      step.tasks = tasks;
      newSteps[stepIndex] = step;
      
      return newSteps;
    });
  };

  return (
    <View style={styles.outerContainer}>
      <SafeAreaView style={styles.container}>
        {/* Header Section */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Timeline</Text>
          <Text style={styles.headerSubtitle}>Track your application progress</Text>
        </View>

        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            {steps.map((step, index) => (
              <View key={step.id} style={styles.stepContainer}>
                {/* Connection Line */}
                {index > 0 && (
                  <View style={[
                    styles.connectionLine,
                    step.completed && styles.completedLine,
                    step.inProgress && styles.inProgressLine
                  ]} />
                )}
                
                {/* Step Card */}
                <TouchableOpacity
                  style={[
                    styles.stepCard,
                    expandedStep === step.id && styles.expandedCard
                  ]}
                  onPress={() => toggleStep(step.id)}
                >
                  <View style={styles.stepHeader}>
                    <View style={[
                      styles.stepIconContainer,
                      step.completed && styles.completedIcon,
                      step.inProgress && styles.inProgressIcon
                    ]}>
                      {step.completed ? (
                        <Ionicons name="checkmark" size={20} color={colors.white} />
                      ) : (
                        <View style={[
                          styles.stepDot,
                          step.inProgress && styles.inProgressDot
                        ]} />
                      )}
                    </View>
                    <View style={styles.stepTitleContainer}>
                      <Text variant="subtitle1" style={styles.stepTitle}>{step.title}</Text>
                      <Text variant="body2" color="textSecondary">{step.description}</Text>
                    </View>
                    <Ionicons
                      name={expandedStep === step.id ? "chevron-up" : "chevron-down"}
                      size={24}
                      color={colors.gray400}
                    />
                  </View>

                  {/* Expanded Content */}
                  {expandedStep === step.id && (
                    <View style={styles.taskList}>
                      {step.tasks.map((task, taskIndex) => (
                        <View key={taskIndex} style={styles.taskItem}>
                          <TouchableOpacity 
                            style={styles.checkbox}
                            onPress={() => toggleTask(step.id, taskIndex)}
                          >
                            {task.completed && (
                              <Ionicons name="checkmark" size={16} color={colors.primary} />
                            )}
                          </TouchableOpacity>
                          <Text
                            variant="body2"
                            color={task.completed ? "textSecondary" : "textPrimary"}
                            style={[
                              styles.taskText,
                              task.completed && styles.completedTaskText
                            ]}
                          >
                            {task.text}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>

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
            <Ionicons name="time" size={24} color={colors.primary} />
            <Text style={styles.navText}>Timeline</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.navItem}
            onPress={() => router.push("/(applying)/bri")}
          >
            <Ionicons name="chatbubble-outline" size={24} color={colors.gray400} />
            <Text style={styles.navTextInactive}>Bri</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: colors.white,
  },
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F0F8FF', // Light blue background for content area
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: 16,
    color: colors.gray500,
  },
  content: {
    padding: spacing.lg,
    backgroundColor: '#F0F8FF',
  },
  stepContainer: {
    marginBottom: spacing.lg,
    position: 'relative',
  },
  connectionLine: {
    position: 'absolute',
    left: 24,
    top: -spacing.lg,
    width: 2,
    height: spacing.lg,
    backgroundColor: colors.gray200,
    zIndex: 1,
  },
  completedLine: {
    backgroundColor: colors.primary,
  },
  inProgressLine: {
    backgroundColor: colors.primary,
    opacity: 0.5,
  },
  stepCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: colors.gray900,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  expandedCard: {
    padding: spacing.lg,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.gray200,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  completedIcon: {
    backgroundColor: colors.primary,
  },
  inProgressIcon: {
    backgroundColor: colors.primary + '40',
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.gray400,
  },
  inProgressDot: {
    backgroundColor: colors.primary,
  },
  stepTitleContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  stepTitle: {
    marginBottom: 2,
  },
  taskList: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    marginRight: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskText: {
    flex: 1,
  },
  completedTaskText: {
    textDecorationLine: 'line-through',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
    backgroundColor: colors.white,
  },
  navItem: {
    alignItems: 'center',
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
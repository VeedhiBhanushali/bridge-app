import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  RefreshControl,
  TextInput
} from 'react-native';
import { useAuth } from '../lib/auth';
import { colors, spacing } from '../lib/theme';
import { Ionicons } from '@expo/vector-icons';

interface Job {
  id: string;
  title: string;
  company: string;
  companyLogo: any;
  location: string;
  type: 'Full-time' | 'Internship' | 'Part-time';
  posted: string;
  description: string;
  requirements: string[];
}

const MOCK_JOBS: Job[] = [
  {
    id: '1',
    title: 'Software Engineer Intern',
    company: 'Google',
    companyLogo: require('../assets/images/google.jpeg'),
    location: 'Mountain View, CA',
    type: 'Internship',
    posted: '2 days ago',
    description: 'Join our team as a Software Engineer Intern and work on cutting-edge technology projects.',
    requirements: [
      'Currently pursuing a BS/MS in Computer Science or related field',
      'Strong programming skills in one or more languages',
      'Experience with web technologies and databases'
    ]
  },
  {
    id: '2',
    title: 'Product Design Intern',
    company: 'Meta',
    companyLogo: require('../assets/images/meta.jpeg'),
    location: 'Menlo Park, CA',
    type: 'Internship',
    posted: '1 week ago',
    description: 'Design the future of social interaction as a Product Design Intern at Meta.',
    requirements: [
      'Pursuing a degree in Design, HCI, or related field',
      'Strong portfolio demonstrating UI/UX skills',
      'Experience with design tools like Figma'
    ]
  }
];

const JobsScreen = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>(MOCK_JOBS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const onRefresh = async () => {
    setRefreshing(true);
    // TODO: Implement real data fetching
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const renderJob = ({ item }: { item: Job }) => (
    <TouchableOpacity style={styles.jobCard}>
      <View style={styles.jobHeader}>
        <Image 
          source={item.companyLogo}
          style={styles.companyLogo}
        />
        <View style={styles.jobInfo}>
          <Text style={styles.jobTitle}>{item.title}</Text>
          <Text style={styles.companyName}>{item.company}</Text>
        </View>
      </View>

      <Text style={styles.jobDescription}>{item.description}</Text>

      <View style={styles.jobDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="location-outline" size={16} color={colors.gray500} />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={16} color={colors.gray500} />
          <Text style={styles.detailText}>Posted {item.posted}</Text>
        </View>
      </View>

      <View style={styles.requirementsSection}>
        <Text style={styles.requirementsTitle}>Requirements</Text>
        {item.requirements.map((req, index) => (
          <View key={index} style={styles.requirementItem}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.primary} />
            <Text style={styles.requirementText}>{req}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.applyButton}>
        <Text style={styles.applyButtonText}>Apply Now</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.gray500} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search jobs..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={jobs}
        renderItem={renderJob}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.jobsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No jobs found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    margin: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
  jobsList: {
    padding: spacing.lg,
  },
  jobCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  jobHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  companyLogo: {
    width: 48,
    height: 48,
    borderRadius: 8,
    marginRight: spacing.md,
  },
  jobInfo: {
    flex: 1,
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 2,
  },
  companyName: {
    fontSize: 14,
    color: colors.gray500,
  },
  jobDescription: {
    fontSize: 14,
    color: colors.gray700,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  jobDetails: {
    marginBottom: spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  detailText: {
    fontSize: 14,
    color: colors.gray500,
    marginLeft: spacing.xs,
  },
  requirementsSection: {
    marginBottom: spacing.md,
  },
  requirementsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: spacing.sm,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  requirementText: {
    fontSize: 14,
    color: colors.gray700,
    marginLeft: spacing.xs,
    flex: 1,
  },
  applyButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '500',
  },
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: colors.gray500,
    textAlign: 'center',
  },
});

export default JobsScreen; 
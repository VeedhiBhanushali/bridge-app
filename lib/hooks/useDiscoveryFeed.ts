import { useState, useEffect, useMemo } from 'react';
import { UserProfile } from '@/types/profile';
import { DiscoveryItem, DiscoverySection, DISCOVERY_SECTIONS } from '@/types/discovery';
import { 
  getDiscoverySections, 
  getUserDiscoveryPreferences,
  getUserFavoriteDiscoveryItems
} from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface UseDiscoveryFeedOptions {
  maxSections?: number;
  itemsPerSection?: number;
  categories?: string[];
}

interface UseDiscoveryFeedResult {
  sections: DiscoverySection[];
  favorites: DiscoveryItem[];
  loading: boolean;
  error: Error | null;
  refreshData: () => Promise<void>;
}

export function useDiscoveryFeed(
  userProfile: UserProfile | null,
  options: UseDiscoveryFeedOptions = {}
): UseDiscoveryFeedResult {
  const [sections, setSections] = useState<DiscoverySection[]>([]);
  const [favorites, setFavorites] = useState<DiscoveryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const { maxSections = 10, itemsPerSection = 5, categories = [] } = options;

  // Calculate user's dietary and preference tags
  const userTags = useMemo(() => {
    if (!userProfile?.preferences?.discovery) return [];
    
    const tags: string[] = [];
    
    // Combine all preference tags
    if (userProfile.preferences.discovery.dietary) {
      tags.push(...userProfile.preferences.discovery.dietary);
    }
    
    if (userProfile.preferences.discovery.grocery) {
      tags.push(...userProfile.preferences.discovery.grocery);
    }
    
    if (userProfile.preferences.discovery.restaurant) {
      tags.push(...userProfile.preferences.discovery.restaurant);
    }
    
    if (userProfile.preferences.discovery.housing) {
      tags.push(...userProfile.preferences.discovery.housing);
    }
    
    return tags.map(tag => tag.toLowerCase());
  }, [userProfile]);

  // Function to calculate relevancy score based on user tags and preferences
  const getRelevancyScore = (item: DiscoveryItem): number => {
    if (!userProfile || !item.tags || userTags.length === 0) return 0;
    
    // Calculate how many tags match the user's preferences
    const matchingTags = item.tags.filter(tag => 
      userTags.includes(tag.toLowerCase())
    );
    
    // Base score is the number of matching tags
    let score = matchingTags.length;
    
    // Boost score if it's in user's favorite categories
    const isFavoriteCategory = userProfile.preferences?.discovery?.favoriteCategories?.includes(item.type);
    if (isFavoriteCategory) {
      score += 2;
    }
    
    // Boost score if it's a favorite item
    const isFavorite = userProfile.preferences?.discovery?.favorites?.includes(item.id);
    if (isFavorite) {
      score += 3;
    }
    
    return score;
  };

  // Sort and boost relevant items based on user preferences
  const personalizeItems = (sections: DiscoverySection[]): DiscoverySection[] => {
    if (!userProfile || !userTags.length) return sections;
    
    return sections.map(section => {
      // Enhanced deep copy
      const sectionCopy = { ...section, items: [...section.items] };
      
      // Calculate relevancy scores for each item
      sectionCopy.items = sectionCopy.items.map(item => ({
        ...item,
        relevancyScore: getRelevancyScore(item)
      }));
      
      // Sort items - first by relevancy score, then by rating
      sectionCopy.items.sort((a, b) => {
        const aScore = (a as any).relevancyScore || 0;
        const bScore = (b as any).relevancyScore || 0;
        
        // If relevancy scores differ, sort by that
        if (bScore !== aScore) {
          return bScore - aScore;
        }
        
        // Otherwise sort by rating
        return (b.rating || 0) - (a.rating || 0);
      });
      
      return sectionCopy;
    });
  };

  // Fetch discovery data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get user's favorite categories if exists
      let categoriesToFetch = categories;
      
      if (userProfile && !categories.length) {
        const favoriteCategories = userProfile.preferences?.discovery?.favoriteCategories;
        
        if (favoriteCategories && favoriteCategories.length > 0) {
          // Prioritize favorite categories but include some default ones if needed
          categoriesToFetch = favoriteCategories;
        } else {
          // If no favorite categories, use default ones
          categoriesToFetch = ['grocery', 'restaurant', 'essentials', 'housing', 'bank', 'transportation', 'sim-cards'];
        }
      } else if (categories.length > 0) {
        // Use provided categories
      } else {
        // Ensure we have at least some default categories
        categoriesToFetch = ['grocery', 'restaurant', 'essentials', 'housing', 'bank', 'transportation', 'sim-cards'];
      }
      
      // Fetch sections from Firestore
      let discoveryData: DiscoverySection[] = [];
      
      try {
        const icons = {
          grocery: 'cart-outline',
          restaurant: 'restaurant-outline',
          essentials: 'basket-outline',
          housing: 'home-outline',
          bank: 'card-outline',
          transportation: 'bus-outline',
          'sim-cards': 'phone-portrait-outline'
        };

        const promises = categoriesToFetch.map(async (category) => {
          try {
            const snapshot = await getDocs(collection(db, 'discovery', category, 'items'));
            const items: DiscoveryItem[] = [];

            snapshot.forEach(doc => {
              const data = doc.data() as Omit<DiscoveryItem, 'id'>;
              items.push({
                id: doc.id,
                name: data.name,
                description: data.description,
                mapLink: data.mapLink || '',
                address: data.address || '',
                distance: data.distance,
                rating: data.rating,
                tags: data.tags,
                type: category as any, // Type assertion to handle type mismatch
                imageUrl: data.imageUrl
              });
            });

            if (items.length === 0) {
              return null; // Skip empty categories
            }

            // Personalize: match user quiz preferences to tags if userProfile exists
            const preferredTags = userProfile ? getUserPreferredTags(userProfile) : [];
            
            const sorted = items.sort((a, b) => {
              // First sort by tag match score
              const aScore = a.tags?.filter(tag => preferredTags.includes(tag)).length || 0;
              const bScore = b.tags?.filter(tag => preferredTags.includes(tag)).length || 0;
              
              if (bScore !== aScore) {
                return bScore - aScore; // Higher match first
              }
              
              // If same score, sort by rating
              const aRating = a.rating || 0;
              const bRating = b.rating || 0;
              return bRating - aRating;
            });

            return {
              id: category,
              title: capitalize(category),
              icon: icons[category as keyof typeof icons] || 'help-circle-outline',
              items: sorted
            };
          } catch (error) {
            console.error(`Error fetching ${category} items:`, error);
            return null;
          }
        });

        const resolved = await Promise.all(promises);
        // Filter out null sections (empty or error)
        const validSections = resolved.filter(section => section !== null) as DiscoverySection[];
        discoveryData = validSections;
      } catch (err) {
        console.error('Error in useDiscoveryFeed:', err);
        // Fallback to static data
        discoveryData = [...DISCOVERY_SECTIONS];
      }
      
      // Limit the number of sections and items per section
      let limitedSections = discoveryData
        .slice(0, maxSections)
        .map(section => ({
          ...section,
          items: section.items.slice(0, itemsPerSection)
        }));
      
      // Apply personalization
      const personalizedSections = personalizeItems(limitedSections);
      setSections(personalizedSections);
      
      // Fetch favorites if user is logged in
      if (userProfile?.id) {
        try {
          const userFavorites = await getUserFavoriteDiscoveryItems(userProfile.id);
          setFavorites(userFavorites);
        } catch (favError) {
          console.error('Error fetching favorites:', favError);
          setFavorites([]);
        }
      }
    } catch (err) {
      console.error('Error in useDiscoveryFeed:', err);
      setError(err instanceof Error ? err : new Error('Unknown error in useDiscoveryFeed'));
      
      // Fallback to static data
      setSections([...DISCOVERY_SECTIONS]);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchData();
  }, [userProfile?.id, JSON.stringify(userTags), JSON.stringify(categories)]);

  return {
    sections,
    favorites,
    loading,
    error,
    refreshData: fetchData
  };
}

function getUserPreferredTags(user: UserProfile): string[] {
  const tags: string[] = [];
  
  if (!user.preferences) {
    return tags;
  }
  
  // Map user preferences to tags based on the quiz preferences → tags mapping
  
  // 1. Dietary preferences
  if (user.preferences.discovery?.dietary) {
    // Direct mapping for vegetarian
    if (user.preferences.discovery.dietary.some(diet => diet.toLowerCase().includes('vegetarian'))) {
      tags.push('vegetarian');
    }
    
    // Map other dietary preferences if they exist
    user.preferences.discovery.dietary.forEach(diet => {
      tags.push(diet.toLowerCase());
    });
  } else if ((user.preferences as any).dietary) {
    // Legacy support for older user profile structure
    const food = (user.preferences as any).dietary || "";
    if (typeof food === 'string' && food.toLowerCase().includes("vegetarian")) {
      tags.push("vegetarian");
    }
  }
  
  // 2. Grocery preferences
  if (user.preferences.discovery?.grocery) {
    // Direct mapping for Indian
    if (user.preferences.discovery.grocery.some(style => style.toLowerCase().includes('indian'))) {
      tags.push('indian');
    }
    
    // Map other grocery preferences
    user.preferences.discovery.grocery.forEach(style => {
      tags.push(style.toLowerCase());
    });
  } else if ((user.preferences as any).grocery) {
    // Legacy support
    const grocery = (user.preferences as any).grocery || "";
    if (typeof grocery === 'string' && grocery.toLowerCase().includes("indian")) {
      tags.push("indian");
    }
  }
  
  // 3. Budget preferences
  if (user.preferences.discovery?.restaurant) {
    // Check for budget-related preferences
    if (user.preferences.discovery.restaurant.some(pref => 
      ['budget', 'affordable', 'cheap', 'inexpensive'].includes(pref.toLowerCase())
    )) {
      tags.push('budget', 'student-friendly');
    }
  } else if ((user.preferences as any).budget) {
    // Legacy support
    const budget = (user.preferences as any).budget;
    if (budget === "Low" || budget === "Medium") {
      tags.push("budget", "student-friendly");
    }
  }
  
  // 4. Cultural curiosity
  if (user.preferences.discovery?.housing) {
    // Map housing preferences that might indicate cultural curiosity
    const culturalTerms = ['cultural', 'international', 'diverse'];
    if (user.preferences.discovery.housing.some(pref => 
      culturalTerms.some(term => pref.toLowerCase().includes(term))
    )) {
      tags.push('cultural', 'creative');
    }
  } else if ((user.preferences as any).cultural) {
    // Legacy support
    if ((user.preferences as any).cultural === "High") {
      tags.push("cultural", "creative");
    }
  }
  
  return [...new Set(tags)]; // Remove duplicates
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).replace(/-/g, ' ');
} 
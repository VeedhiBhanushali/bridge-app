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

  // Update the personalizeItems function to handle all cuisine types and price preferences
  const personalizeItems = (sections: DiscoverySection[]): DiscoverySection[] => {
    if (!userProfile) {
      console.log('DEBUG - Personalization skipped: No user profile');
      return sections;
    }
    
    // Get user preferred tags once to avoid recalculating for each section
    const preferredTags = getUserPreferredTags(userProfile);
    console.log('DEBUG - Personalization preferredTags:', preferredTags);

    // Check if we have specific filtering criteria
    // 1. Cuisine preferences
    const wantsIndian = preferredTags.includes('indian');
    const wantsMexican = preferredTags.includes('mexican');
    const wantsAsian = preferredTags.includes('asian');
    const wantsItalian = preferredTags.includes('italian');
    const wantsMiddleEastern = preferredTags.includes('middle-eastern');
    
    // 2. Dietary preferences
    const wantsVegetarian = preferredTags.includes('vegetarian');
    const wantsVegan = preferredTags.includes('vegan');
    const wantsHalal = preferredTags.includes('halal');
    
    // 3. Budget preferences
    const wantsBudget = preferredTags.includes('budget');
    const wantsPremium = preferredTags.includes('premium');
    const wantsMidRange = preferredTags.includes('mid-range');
    
    // 4. Location and quality preferences
    const wantsNearCampus = preferredTags.includes('campus') || preferredTags.includes('near-campus');
    const wantsHighlyRated = preferredTags.includes('high-rated');
    
    // Log all the criteria for debugging
    console.log('DEBUG - Filtering criteria:', {
      cuisine: {
        indian: wantsIndian,
        mexican: wantsMexican,
        asian: wantsAsian,
        italian: wantsItalian,
        middleEastern: wantsMiddleEastern
      },
      dietary: {
        vegetarian: wantsVegetarian,
        vegan: wantsVegan,
        halal: wantsHalal
      },
      budget: {
        budget: wantsBudget,
        midRange: wantsMidRange,
        premium: wantsPremium
      },
      location: { nearCampus: wantsNearCampus },
      quality: { highlyRated: wantsHighlyRated }
    });
    
    // Track items that match all criteria across all sections
    let totalItemsMatchingAllCriteria = 0;
    
    return sections.map(section => {
      // Enhanced deep copy
      const sectionCopy = { ...section, items: [...section.items] };
      
      // If there are no preferred tags or sections is empty, just return the section as is
      if (!preferredTags.length || !sectionCopy.items.length) {
        console.log(`DEBUG - Section ${section.id}: No personalization applied (no prefs or empty section)`);
        return sectionCopy;
      }

      console.log(`DEBUG - Processing section ${section.id} with ${section.items.length} items`);
      let sectionItemsMatchingAllCriteria = 0;

      // Filter and score items based on matching criteria
      sectionCopy.items = sectionCopy.items.map(item => {
        const itemTags = item.tags?.map(t => t.toLowerCase()) || [];
        
        // Calculate how many tags match the user's preferences
        const matchingTags = itemTags.filter(tag => 
          preferredTags.includes(tag.toLowerCase())
        );
        
        // Advanced scoring based on specific criteria
        let score = matchingTags.length;
        
        // Calculate specific criterion matches for cuisine
        const isIndian = itemTags.some(tag => tag === 'indian' || tag === 'south-asian');
        const isMexican = itemTags.some(tag => tag === 'mexican' || tag === 'latin');
        const isAsian = itemTags.some(tag => tag === 'asian' || tag === 'chinese' || tag === 'japanese' || tag === 'korean' || tag === 'thai');
        const isItalian = itemTags.some(tag => tag === 'italian' || tag === 'pizza' || tag === 'pasta');
        const isMiddleEastern = itemTags.some(tag => tag === 'middle-eastern' || tag === 'mediterranean' || tag === 'halal');
        
        // Calculate dietary matches
        const isVegetarian = itemTags.some(tag => tag === 'vegetarian' || tag === 'vegan-options');
        const isVegan = itemTags.some(tag => tag === 'vegan');
        const isHalal = itemTags.some(tag => tag === 'halal');
        
        // Calculate budget matches
        const isBudget = itemTags.some(tag => tag === 'budget' || tag === 'student-friendly' || tag === 'affordable');
        const isMidRange = itemTags.some(tag => tag === 'mid-range' || tag === 'moderate');
        const isPremium = itemTags.some(tag => tag === 'premium' || tag === 'high-end' || tag === 'organic');
        
        // Parse distance to determine if near campus
        const isNearCampus = item.distance === 'On Campus' || 
                            (item.distance && 
                              (item.distance.toLowerCase().includes('campus') || 
                               (parseFloat(item.distance) <= 1.0 && item.distance.includes('mi')))) ||
                            itemTags.some(tag => tag === 'campus' || tag === 'near-campus');
        
        // Check if highly rated
        const isHighlyRated = item.rating && item.rating >= 4.5;
        
        // Boost score for each matching cuisine type
        if (isIndian && wantsIndian) score += 3;
        if (isMexican && wantsMexican) score += 3;
        if (isAsian && wantsAsian) score += 3;
        if (isItalian && wantsItalian) score += 3;
        if (isMiddleEastern && wantsMiddleEastern) score += 3;
        
        // Boost score for dietary preferences
        if (isVegetarian && wantsVegetarian) score += 3;
        if (isVegan && wantsVegan) score += 3;
        if (isHalal && wantsHalal) score += 3;
        
        // Boost score for matching budget preferences
        if (isBudget && wantsBudget) score += 2;
        if (isMidRange && wantsMidRange) score += 2;
        if (isPremium && wantsPremium) score += 2;
        
        // Boost score for location and quality
        if (isNearCampus && wantsNearCampus) score += 2;
        if (isHighlyRated && wantsHighlyRated) score += 2;
        
        // Calculate if the item matches all requested criteria
        const matchesAllCriteria = 
          // Cuisine criteria - match any cuisine the user wants
          ((wantsIndian && isIndian) || (wantsMexican && isMexican) || 
           (wantsAsian && isAsian) || (wantsItalian && isItalian) || 
           (wantsMiddleEastern && isMiddleEastern) || 
           (!wantsIndian && !wantsMexican && !wantsAsian && !wantsItalian && !wantsMiddleEastern)) &&
          
          // Dietary criteria
          (!wantsVegetarian || isVegetarian) &&
          (!wantsVegan || isVegan) &&
          (!wantsHalal || isHalal) &&
          
          // Budget criteria - match the specific budget preference
          ((wantsBudget && isBudget) || (wantsMidRange && isMidRange) || 
           (wantsPremium && isPremium) || (!wantsBudget && !wantsMidRange && !wantsPremium)) &&
          
          // Location and quality
          (!wantsNearCampus || isNearCampus) &&
          (!wantsHighlyRated || isHighlyRated);
        
        // Special flag for matching ALL the exact criteria the user selected
        const matchesAllSelectedCriteria = 
          ((!wantsIndian || isIndian) && (!wantsMexican || isMexican) && 
          (!wantsAsian || isAsian) && (!wantsItalian || isItalian) && 
          (!wantsMiddleEastern || isMiddleEastern)) &&
          (!wantsVegetarian || isVegetarian) &&
          (!wantsVegan || isVegan) &&
          (!wantsHalal || isHalal) &&
          ((!wantsBudget || isBudget) && (!wantsMidRange || isMidRange) && 
          (!wantsPremium || isPremium)) &&
          (!wantsNearCampus || isNearCampus) &&
          (!wantsHighlyRated || isHighlyRated);
        
        // Boost score significantly if the item matches all selected criteria
        if (matchesAllSelectedCriteria) {
          score += 10;
        }
        
        // Boost score if this is a favorite category
        const isFavoriteCategory = userProfile.preferences?.discovery?.favoriteCategories?.includes(item.type);
        if (isFavoriteCategory) score += 2;
        
        // Boost score if it's a favorite item
        const isFavorite = userProfile.preferences?.discovery?.favorites?.includes(item.id);
        if (isFavorite) score += 3;
        
        // Debug this item's scoring if it matches criteria
        if (matchesAllCriteria) {
          sectionItemsMatchingAllCriteria++;
          console.log(`DEBUG - Item matching criteria: ${item.name}, Score: ${score}, Tags: ${itemTags.join(', ')}`);
        }
        
        // Enhanced for debugging
        return {
          ...item,
          relevancyScore: score,
          matchesAllCriteria: matchesAllCriteria,
          matchesAllSelectedCriteria: matchesAllSelectedCriteria,
          _debug: { 
            cuisine: { isIndian, isMexican, isAsian, isItalian, isMiddleEastern },
            dietary: { isVegetarian, isVegan, isHalal },
            budget: { isBudget, isMidRange, isPremium },
            location: { isNearCampus },
            quality: { isHighlyRated },
            matchingTagsCount: matchingTags.length 
          }
        };
      });
      
      // First sort by matching all selected criteria, then all criteria, then by relevancy score
      sectionCopy.items.sort((a, b) => {
        // Put items matching all selected criteria first
        if ((a as any).matchesAllSelectedCriteria && !(b as any).matchesAllSelectedCriteria) return -1;
        if (!(a as any).matchesAllSelectedCriteria && (b as any).matchesAllSelectedCriteria) return 1;
        
        // Then put items matching all required criteria
        if ((a as any).matchesAllCriteria && !(b as any).matchesAllCriteria) return -1;
        if (!(a as any).matchesAllCriteria && (b as any).matchesAllCriteria) return 1;
        
        // Then sort by relevancy score
        const aScore = (a as any).relevancyScore || 0;
        const bScore = (b as any).relevancyScore || 0;
        
        if (bScore !== aScore) {
          return bScore - aScore;
        }
        
        // Otherwise sort by rating
        return (b.rating || 0) - (a.rating || 0);
      });
      
      console.log(`DEBUG - Section ${section.id}: Found ${sectionItemsMatchingAllCriteria} items matching criteria`);
      totalItemsMatchingAllCriteria += sectionItemsMatchingAllCriteria;
      
      // Debug top items after sorting
      if (sectionCopy.items.length > 0) {
        const topItem = sectionCopy.items[0];
        console.log(`DEBUG - Top item for ${section.id}: ${topItem.name}, Score: ${(topItem as any).relevancyScore}, Rating: ${topItem.rating}`);
      }
      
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
      
      // Debug user profile and preferences
      console.log('DEBUG - User profile in useDiscoveryFeed:', userProfile?.id);
      console.log('DEBUG - User discovery prefs:', userProfile?.preferences?.discovery);
      
      if (userProfile && !categories.length) {
        const favoriteCategories = userProfile.preferences?.discovery?.favoriteCategories;
        
        if (favoriteCategories && favoriteCategories.length > 0) {
          // Prioritize favorite categories but include some default ones if needed
          categoriesToFetch = favoriteCategories;
          console.log('DEBUG - Using favorite categories:', categoriesToFetch);
        } else {
          // If no favorite categories, use default ones
          categoriesToFetch = ['grocery', 'restaurant', 'essentials', 'housing', 'bank', 'transportation', 'sim-cards'];
          console.log('DEBUG - Using default categories:', categoriesToFetch);
        }
      } else if (categories.length > 0) {
        // Use provided categories
        console.log('DEBUG - Using provided categories:', categories);
      } else {
        // Ensure we have at least some default categories
        categoriesToFetch = ['grocery', 'restaurant', 'essentials', 'housing', 'bank', 'transportation', 'sim-cards'];
        console.log('DEBUG - Using fallback default categories:', categoriesToFetch);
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
      // Debug before personalization
      console.log('DEBUG - Before personalization, sections count:', limitedSections.length);
      if (limitedSections.length > 0 && limitedSections[0].items.length > 0) {
        console.log('DEBUG - First section items count:', limitedSections[0].items.length);
        console.log('DEBUG - First item example:', limitedSections[0].items[0].name);
      }
      
      // Debug user preferred tags
      const debugPreferredTags = userProfile ? getUserPreferredTags(userProfile) : [];
      console.log('DEBUG - User preferred tags:', debugPreferredTags);
      
      const personalizedSections = personalizeItems(limitedSections);
      
      // Debug after personalization
      console.log('DEBUG - After personalization, sections count:', personalizedSections.length);
      if (personalizedSections.length > 0 && personalizedSections[0].items.length > 0) {
        console.log('DEBUG - First section items count:', personalizedSections[0].items.length);
        console.log('DEBUG - First item example:', personalizedSections[0].items[0].name);
        
        // Check if any items have matchesAllCriteria flag set
        const allCriteriaItems = personalizedSections.flatMap(s => 
          s.items.filter(i => (i as any).matchesAllCriteria)
        );
        console.log('DEBUG - Items matching all criteria count:', allCriteriaItems.length);
        if (allCriteriaItems.length > 0) {
          console.log('DEBUG - All criteria match examples:', allCriteriaItems.map(i => i.name));
        }
      }
      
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

function getUserPreferredTags(user: UserProfile, debug: boolean = false): string[] {
  if (!user || !user.preferences) {
    return [];
  }

  const tags: string[] = [];
  
  // Helper function to add tag with debugging
  const addTag = (tag: string, source: string) => {
    if (!tag) return;
    
    const lowerTag = tag.toLowerCase().trim();
    if (lowerTag && !tags.includes(lowerTag)) {
      tags.push(lowerTag);
      if (debug) console.log(`Added tag: ${lowerTag} (from ${source})`);
    }
  };
  
  // Process dietary preferences
  if (user.preferences.discovery?.dietary) {
    const dietary = user.preferences.discovery.dietary;
    if (Array.isArray(dietary)) {
      dietary.forEach(diet => {
        if (diet) addTag(diet, 'dietary');
        
        // Add related tags for certain dietary preferences
        if (diet?.toLowerCase().includes('vegetarian')) {
          addTag('vegetarian', 'dietary inferred');
          addTag('vegan-options', 'dietary inferred');
        }
        if (diet?.toLowerCase().includes('vegan')) {
          addTag('vegan', 'dietary inferred');
        }
        if (diet?.toLowerCase().includes('halal')) {
          addTag('halal', 'dietary inferred');
          addTag('middle-eastern', 'dietary inferred');
        }
      });
    }
  }
  
  // Process grocery preferences
  if (user.preferences.discovery?.grocery) {
    const grocery = user.preferences.discovery.grocery;
    if (Array.isArray(grocery)) {
      grocery.forEach(item => {
        if (item) addTag(item, 'grocery');
        
        // Add related tags for cuisine preferences
        const lowerItem = item?.toLowerCase();
        if (lowerItem?.includes('indian')) {
          addTag('indian', 'grocery inferred');
          addTag('south-asian', 'grocery inferred');
        }
        if (lowerItem?.includes('asian')) {
          addTag('asian', 'grocery inferred');
          addTag('chinese', 'grocery inferred');
          addTag('japanese', 'grocery inferred');
        }
        if (lowerItem?.includes('mexican')) {
          addTag('mexican', 'grocery inferred');
          addTag('latin', 'grocery inferred');
        }
        if (lowerItem?.includes('italian')) {
          addTag('italian', 'grocery inferred');
          addTag('pasta', 'grocery inferred');
        }
        if (lowerItem?.includes('middle-eastern')) {
          addTag('middle-eastern', 'grocery inferred');
          addTag('mediterranean', 'grocery inferred');
        }
      });
    }
  }
  
  // Process restaurant preferences (same as grocery if not specified)
  if (user.preferences.discovery?.restaurant) {
    const restaurant = user.preferences.discovery.restaurant;
    if (Array.isArray(restaurant)) {
      restaurant.forEach(item => {
        if (item) addTag(item, 'restaurant');
      });
    }
  }
  
  // Process budget preference
  if (user.preferences.discovery?.budget) {
    const budget = user.preferences.discovery.budget;
    
    // Handle string or array of strings
    const processBudget = (budgetValue: string) => {
      const lowerBudget = budgetValue.toLowerCase();
      
      if (['budget', 'affordable', 'cheap', 'inexpensive'].some(term => lowerBudget.includes(term))) {
        addTag('budget', 'budget pref');
        addTag('affordable', 'budget pref');
        addTag('student-friendly', 'budget pref');
      } else if (['mid-range', 'moderate', 'average'].some(term => lowerBudget.includes(term))) {
        addTag('mid-range', 'budget pref');
      } else if (['premium', 'high-end', 'expensive', 'luxury'].some(term => lowerBudget.includes(term))) {
        addTag('premium', 'budget pref');
        addTag('high-end', 'budget pref');
      }
    };
    
    if (typeof budget === 'string') {
      processBudget(budget);
    } else if (Array.isArray(budget)) {
      budget.forEach(item => {
        if (typeof item === 'string') processBudget(item);
      });
    }
  }
  
  // Process location preference
  if (user.preferences.discovery?.location) {
    const location = user.preferences.discovery.location;
    
    // Handle string or array of strings
    const processLocation = (locationValue: string) => {
      const lowerLocation = locationValue.toLowerCase();
      
      if (['campus', 'near campus', 'on campus', 'walking distance'].some(term => lowerLocation.includes(term))) {
        addTag('campus', 'location pref');
        addTag('near-campus', 'location pref');
      }
    };
    
    if (typeof location === 'string') {
      processLocation(location);
    } else if (Array.isArray(location)) {
      location.forEach(item => {
        if (typeof item === 'string') processLocation(item);
      });
    }
  }
  
  // Process quality preference
  if (user.preferences.discovery?.quality) {
    const quality = user.preferences.discovery.quality;
    
    // Handle string or array of strings
    const processQuality = (qualityValue: string) => {
      const lowerQuality = qualityValue.toLowerCase();
      
      if (['high', 'best', 'top', 'quality', 'highly rated', 'highly-rated', '4.5'].some(term => lowerQuality.includes(term))) {
        addTag('high-rated', 'quality pref');
      }
    };
    
    if (typeof quality === 'string') {
      processQuality(quality);
    } else if (Array.isArray(quality)) {
      quality.forEach(item => {
        if (typeof item === 'string') processQuality(item);
      });
    }
  }
  
  return [...new Set(tags)]; // Remove any duplicates
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).replace(/-/g, ' ');
} 
 
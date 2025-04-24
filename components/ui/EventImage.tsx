import React from 'react';
import { Image, ImageProps, ImageSourcePropType } from 'react-native';
import { EventType } from '@/lib/hooks/useEvents';

// Default event image
const DEFAULT_IMAGE = require('@/assets/images/event-placeholder.jpg');

// Type-based default images
const TYPE_IMAGES: Record<EventType, ImageSourcePropType> = {
  'Technical': require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg'),
  'Social': require('@/assets/images/events/event-game-day.jpg'),
  'Cultural': require('@/assets/images/events/event-banquet.jpg'),
  'Fun': require('@/assets/images/events/event-game-dev-workshop.jpg'),
  'All': DEFAULT_IMAGE
};

// Image mapping for events based on the title
const getImageForTitle = (title: string, type?: EventType): ImageSourcePropType => {
  // Convert to lowercase for case-insensitive matching
  const titleLower = title.toLowerCase();
  
  try {
    // Specific title-based mapping
    if (titleLower.includes('project management')) {
      return require('@/assets/images/events/event-case-competition-workshop.jpg');
    } 
    else if (titleLower.includes('responsible') || titleLower.includes('computing paths')) {
      return require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg');
    }
    else if (titleLower.includes('quickbites') || titleLower.includes('creative spaces')) {
      return require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg');
    }
    else if (titleLower.includes('game dev') || titleLower.includes('game workshop')) {
      return require('@/assets/images/events/event-game-dev-workshop.jpg');
    }
    else if (titleLower.includes('game day')) {
      return require('@/assets/images/events/event-game-day.jpg');
    }
    else if (titleLower.includes('banquet')) {
      return require('@/assets/images/events/event-banquet.jpg');
    }
    else if (titleLower.includes('case competition')) {
      return require('@/assets/images/events/event-case-competition-workshop.jpg');
    }
    else if (titleLower.includes('picnic') || titleLower.includes('rcc social')) {
      return require('@/assets/images/events/event-game-day.jpg');
    } 
    else if (titleLower.includes('spartan') || titleLower.includes('admitted')) {
      return require('@/assets/images/events/event-game-day.jpg');
    } 
    else if (titleLower.includes('bonfire') || titleLower.includes('beach') || titleLower.includes('sce')) {
      return require('@/assets/images/events/event-banquet.jpg');
    } 
    else if ((titleLower.includes('ai') && titleLower.includes('art')) || titleLower.includes('creativity')) {
      return require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg');
    }
    
    // If no specific title match, try to match by event type
    if (type && type in TYPE_IMAGES) {
      return TYPE_IMAGES[type];
    }
    
    // Any other event without a specific image
    return DEFAULT_IMAGE;
  } catch (error) {
    console.error(`Error loading image for "${title}":`, error);
    return DEFAULT_IMAGE;
  }
};

interface EventImageProps extends Omit<ImageProps, 'source'> {
  imageUrl?: string;
  title?: string;
  type?: EventType;
}

/**
 * Component that handles loading images for events
 */
const EventImage: React.FC<EventImageProps> = ({ imageUrl, title, type, ...props }) => {
  // Determine the source for the image
  const getImageSource = (): ImageSourcePropType => {
    // First priority: Use custom image URL if provided
    if (imageUrl) {
      if (imageUrl.startsWith('http')) {
        return { uri: imageUrl };
      } else if (imageUrl.startsWith('require(')) {
        // Handle dynamic requires (not recommended but handled as fallback)
        try {
          return eval(imageUrl);
        } catch (e) {
          console.error('Failed to evaluate image require:', e);
        }
      }
    }
    
    // Second priority: Match by title if available
    if (title) {
      const imgByTitle = getImageForTitle(title, type);
      if (imgByTitle !== DEFAULT_IMAGE) {
        return imgByTitle;
      }
    }
    
    // Third priority: Use type-based image
    if (type && type in TYPE_IMAGES) {
      return TYPE_IMAGES[type];
    }
    
    // Fallback: Use default image
    return DEFAULT_IMAGE;
  };
  
  return <Image source={getImageSource()} {...props} />;
};

export default EventImage; 
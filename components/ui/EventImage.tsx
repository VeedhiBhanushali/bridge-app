import React from 'react';
import { Image, ImageProps, ImageSourcePropType } from 'react-native';

// Default event image
const DEFAULT_IMAGE = require('@/assets/images/event-placeholder.jpg');

// Image mapping for events based on the title
const getImageForTitle = (title: string): ImageSourcePropType => {
  // Convert to lowercase for case-insensitive matching
  const titleLower = title.toLowerCase();
  
  console.log(`Trying to find image for event: "${title}"`);
  
  // Map event titles to image requires - using includes to handle partial matches
  try {
    // Project Management events
    if (titleLower.includes('project management')) {
      return require('@/assets/images/events/event-case-competition-workshop.jpg');
    } 
    // "Exploring responsible computing paths" event
    else if (titleLower.includes('responsible') || titleLower.includes('computing paths')) {
      return require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg');
    }
    // "QuickBites: AI in Creative Spaces" event
    else if (titleLower.includes('quickbites') || titleLower.includes('creative spaces')) {
      return require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg');
    }
    // "Game Dev Workshop" event
    else if (titleLower.includes('game dev') || titleLower.includes('game workshop')) {
      return require('@/assets/images/events/event-game-dev-workshop.jpg');
    }
    // "Game Day" events 
    else if (titleLower.includes('game day')) {
      return require('@/assets/images/events/event-game-day.jpg');
    }
    // "Banquet" events
    else if (titleLower.includes('banquet')) {
      return require('@/assets/images/events/event-banquet.jpg');
    }
    // "Case Competition Workshop" event
    else if (titleLower.includes('case competition')) {
      return require('@/assets/images/events/event-case-competition-workshop.jpg');
    }
    // RCC Picnic Social event
    else if (titleLower.includes('picnic') || titleLower.includes('rcc social')) {
      return require('@/assets/images/events/event-game-day.jpg');
    } 
    // Admitted Spartan Day event
    else if (titleLower.includes('spartan') || titleLower.includes('admitted')) {
      return require('@/assets/images/events/event-game-day.jpg');
    } 
    // Beach bonfire event
    else if (titleLower.includes('bonfire') || titleLower.includes('beach') || titleLower.includes('sce')) {
      return require('@/assets/images/events/event-banquet.jpg');
    } 
    // AI in Art and Creativity event
    else if ((titleLower.includes('ai') && titleLower.includes('art')) || titleLower.includes('creativity')) {
      return require('@/assets/images/events/event-exploring-responsible-computing-careers.jpg');
    }
    // Any other event without a specific image
    else {
      console.log(`No specific image found for "${title}", using default`);
      return DEFAULT_IMAGE;
    }
  } catch (error) {
    console.error(`Error loading image for "${title}":`, error);
    return DEFAULT_IMAGE;
  }
};

interface EventImageProps extends Omit<ImageProps, 'source'> {
  imageUrl?: string;
  title?: string;
}

/**
 * Component that handles loading images for events
 */
const EventImage: React.FC<EventImageProps> = ({ imageUrl, title, ...props }) => {
  // Determine the source for the image
  const getImageSource = (): ImageSourcePropType => {
    // Try to match by title first if we have it
    if (title) {
      try {
        const imgByTitle = getImageForTitle(title);
        console.log(`Image source for "${title}":`, imgByTitle !== DEFAULT_IMAGE ? "Found custom image" : "Using default");
        
        if (imgByTitle !== DEFAULT_IMAGE) {
          return imgByTitle;
        }
      } catch (error) {
        console.error(`Error in title matching for "${title}":`, error);
      }
    }
    
    // No image URL provided, use default
    if (!imageUrl) {
      return DEFAULT_IMAGE;
    }
    
    // Handle remote URLs
    if (imageUrl.startsWith('http')) {
      return { uri: imageUrl };
    }
    
    // Use default for any other case
    return DEFAULT_IMAGE;
  };
  
  return <Image source={getImageSource()} {...props} />;
};

export default EventImage; 
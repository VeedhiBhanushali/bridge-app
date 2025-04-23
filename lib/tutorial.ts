import AsyncStorage from '@react-native-async-storage/async-storage';

export type TutorialType = 
  | 'APPLYING' 
  | 'ADMITTED' 
  | 'ADMITTED_YOUR_PATH'
  | 'STUDYING';

export const TUTORIAL_KEYS = {
  APPLYING: 'tutorial_completed_applying',
  ADMITTED: 'tutorial_completed_admitted',
  ADMITTED_YOUR_PATH: 'tutorial_completed_admitted_your_path',
  STUDYING: 'tutorial_completed_studying',
} as const;

/**
 * Get the tutorial completion status from AsyncStorage
 * @param tutorialKey The tutorial key to check
 * @returns Promise<boolean> Whether the tutorial has been completed
 */
export const getTutorialStatus = async (tutorialKey: TutorialType): Promise<boolean> => {
  try {
    const status = await AsyncStorage.getItem(TUTORIAL_KEYS[tutorialKey]);
    return status === 'true';
  } catch (error) {
    console.error(`Error getting tutorial status for ${tutorialKey}:`, error);
    return false;
  }
};

/**
 * Set the tutorial as completed in AsyncStorage
 * @param tutorialKey The tutorial key to mark as completed
 * @returns Promise<void>
 */
export const setTutorialCompleted = async (tutorialKey: TutorialType): Promise<void> => {
  try {
    await AsyncStorage.setItem(TUTORIAL_KEYS[tutorialKey], 'true');
  } catch (error) {
    console.error(`Error setting tutorial completed for ${tutorialKey}:`, error);
  }
}; 
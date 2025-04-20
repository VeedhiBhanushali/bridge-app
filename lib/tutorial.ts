import AsyncStorage from '@react-native-async-storage/async-storage';

export const TUTORIAL_KEYS = {
  APPLYING: 'tutorial_completed_applying',
  ADMITTED: 'tutorial_completed_admitted',
  ADMITTED_YOUR_PATH: 'tutorial_completed_admitted_your_path',
  STUDYING: 'tutorial_completed_studying',
} as const;

export type TutorialType = keyof typeof TUTORIAL_KEYS;

export const getTutorialStatus = async (type: TutorialType): Promise<boolean> => {
  try {
    const status = await AsyncStorage.getItem(TUTORIAL_KEYS[type]);
    return status === 'true';
  } catch (error) {
    console.error('Error getting tutorial status:', error);
    return false;
  }
};

export const setTutorialCompleted = async (type: TutorialType): Promise<void> => {
  try {
    await AsyncStorage.setItem(TUTORIAL_KEYS[type], 'true');
  } catch (error) {
    console.error('Error setting tutorial status:', error);
  }
}; 
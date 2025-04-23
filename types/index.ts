import { StyleProp, ViewStyle, TextStyle } from 'react-native';

export interface TutorialStep {
  title: string;
  description: string;
  image?: any;
}

export interface ProgressBarProps {
  progress: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  unfilledColor?: string;
  borderColor?: string;
  width?: number;
  height?: number;
  showPercentage?: boolean;
  caption?: string;
}

export interface CardProps {
  title: string;
  description: string;
  icon?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export interface ButtonProps {
  title: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
}

export interface TabBarIconProps {
  color: string;
  size?: number;
} 
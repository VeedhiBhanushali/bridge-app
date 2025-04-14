import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  StyleProp,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewProps,
} from 'react-native';
import { colors, shadows, borderRadius, spacing } from '../../lib/theme';

type CardBaseProps = {
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: keyof typeof spacing;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

type CardTouchableProps = CardBaseProps & TouchableOpacityProps & {
  onPress: () => void;
};

type CardViewProps = CardBaseProps & ViewProps & {
  onPress?: never;
};

type CardProps = CardTouchableProps | CardViewProps;

export default function Card({
  variant = 'default',
  padding = 'md',
  style,
  children,
  onPress,
  ...props
}: CardProps) {
  const getCardStyle = (): StyleProp<ViewStyle> => {
    const baseStyle = {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
      padding: spacing[padding],
    };

    const variantStyle = {
      default: {
        ...shadows.sm,
      },
      elevated: {
        ...shadows.lg,
      },
      outlined: {
        borderWidth: 1,
        borderColor: colors.gray200,
      },
    }[variant];

    return [baseStyle, variantStyle, style];
  };

  if (onPress) {
    return (
      <TouchableOpacity
        {...(props as TouchableOpacityProps)}
        style={getCardStyle()}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View {...(props as ViewProps)} style={getCardStyle()}>
      {children}
    </View>
  );
} 
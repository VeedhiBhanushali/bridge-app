import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  TouchableOpacityProps,
  StyleProp,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, commonStyles } from '../../lib/theme';

interface ButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'small' | 'medium' | 'large';
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

export default function Button({
  variant = 'primary',
  size = 'medium',
  icon,
  iconPosition = 'left',
  loading = false,
  fullWidth = false,
  style,
  textStyle,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const getButtonStyle = (): StyleProp<ViewStyle> => {
    const baseStyle = commonStyles.button[variant];
    const sizeStyle = styles[`button_${size}`];
    const widthStyle = fullWidth ? { width: '100%' as const } : {};
    const disabledStyle = disabled || loading ? { opacity: 0.6 } : {};

    return [baseStyle, sizeStyle, widthStyle, disabledStyle, style];
  };

  const getTextStyle = (): StyleProp<TextStyle> => {
    const baseStyle = commonStyles.buttonText[variant];
    const sizeStyle = styles[`text_${size}`];
    return [baseStyle, sizeStyle, textStyle];
  };

  const iconSize = {
    small: 16,
    medium: 20,
    large: 24,
  }[size];

  const iconColor = variant === 'outline' ? colors.primary : colors.white;

  const renderIcon = () => {
    if (!icon) return null;
    return (
      <Ionicons
        name={icon}
        size={iconSize}
        color={iconColor}
        style={[
          iconPosition === 'left' ? styles.iconLeft : styles.iconRight,
          styles[`icon_${size}`],
        ]}
      />
    );
  };

  return (
    <TouchableOpacity
      {...props}
      style={getButtonStyle()}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? colors.primary : colors.white} />
      ) : (
        <>
          {iconPosition === 'left' && renderIcon()}
          <Text style={getTextStyle()}>{children}</Text>
          {iconPosition === 'right' && renderIcon()}
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button_small: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  button_medium: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
  button_large: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
  },
  text_small: {
    fontSize: typography.sizes.sm,
  },
  text_medium: {
    fontSize: typography.sizes.md,
  },
  text_large: {
    fontSize: typography.sizes.lg,
  },
  iconLeft: {
    marginRight: spacing.xs,
  },
  iconRight: {
    marginLeft: spacing.xs,
  },
  icon_small: {
    marginHorizontal: spacing.xs / 2,
  },
  icon_medium: {
    marginHorizontal: spacing.xs,
  },
  icon_large: {
    marginHorizontal: spacing.sm,
  },
}); 
import React from 'react';
import {
  Text as RNText,
  TextStyle,
  StyleProp,
  TextProps as RNTextProps,
} from 'react-native';
import { colors, typography } from '../../lib/theme';

type TextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'subtitle1'
  | 'subtitle2'
  | 'body1'
  | 'body2'
  | 'caption'
  | 'button'
  | 'overline';

type FontWeight = '400' | '500' | '600' | '700';

interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: keyof typeof colors;
  weight?: FontWeight;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

const getVariantStyles = (variant: TextVariant): TextStyle => {
  const styles: Record<TextVariant, TextStyle> = {
    h1: {
      fontSize: typography.sizes.xxxl,
      lineHeight: typography.sizes.xxxl * typography.lineHeights.tight,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    h2: {
      fontSize: typography.sizes.xxl,
      lineHeight: typography.sizes.xxl * typography.lineHeights.tight,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    h3: {
      fontSize: typography.sizes.xl,
      lineHeight: typography.sizes.xl * typography.lineHeights.tight,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    h4: {
      fontSize: typography.sizes.lg,
      lineHeight: typography.sizes.lg * typography.lineHeights.tight,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    subtitle1: {
      fontSize: typography.sizes.lg,
      lineHeight: typography.sizes.lg * typography.lineHeights.normal,
      fontWeight: '500',
      color: colors.textSecondary,
    },
    subtitle2: {
      fontSize: typography.sizes.md,
      lineHeight: typography.sizes.md * typography.lineHeights.normal,
      fontWeight: '500',
      color: colors.textSecondary,
    },
    body1: {
      fontSize: typography.sizes.md,
      lineHeight: typography.sizes.md * typography.lineHeights.normal,
      fontWeight: '400',
      color: colors.textPrimary,
    },
    body2: {
      fontSize: typography.sizes.sm,
      lineHeight: typography.sizes.sm * typography.lineHeights.normal,
      fontWeight: '400',
      color: colors.textPrimary,
    },
    caption: {
      fontSize: typography.sizes.xs,
      lineHeight: typography.sizes.xs * typography.lineHeights.normal,
      fontWeight: '400',
      color: colors.textTertiary,
    },
    button: {
      fontSize: typography.sizes.md,
      lineHeight: typography.sizes.md * typography.lineHeights.tight,
      fontWeight: '600',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    overline: {
      fontSize: typography.sizes.xs,
      lineHeight: typography.sizes.xs * typography.lineHeights.normal,
      fontWeight: '500',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: colors.textTertiary,
    },
  };

  return styles[variant];
};

export default function Text({
  variant = 'body1',
  color,
  weight,
  align,
  style,
  children,
  ...props
}: TextProps) {
  const textStyle: StyleProp<TextStyle> = [
    getVariantStyles(variant),
    color && { color: colors[color] },
    weight && { fontWeight: weight },
    align && { textAlign: align },
    style,
  ];

  return (
    <RNText {...props} style={textStyle}>
      {children}
    </RNText>
  );
} 
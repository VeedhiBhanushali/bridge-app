import React from 'react';
import { Text as RNText, TextStyle, TextProps as RNTextProps } from 'react-native';
import { colors } from '@/lib/theme';

interface TextProps extends RNTextProps {
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'caption';
  color?: string;
}

const variantStyles: Record<NonNullable<TextProps['variant']>, TextStyle> = {
  h1: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
  },
  h2: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  body: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  caption: {
    fontSize: 14,
    color: colors.textSecondary,
  },
};

export function Text({ variant = 'body', style, color, ...props }: TextProps) {
  return (
    <RNText
      style={[
        variantStyles[variant],
        color ? { color } : null,
        style,
      ]}
      {...props}
    />
  );
} 
 
 
 
 
 
 
 
 
 
 
 
 
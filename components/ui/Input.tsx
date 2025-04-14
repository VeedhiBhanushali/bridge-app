import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TextInputProps,
  StyleProp,
  ViewStyle,
  TextStyle,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../lib/theme';
import Text from './Text';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helper?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  secure?: boolean;
}

export default function Input({
  label,
  error,
  helper,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  inputStyle,
  secure,
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isSecureVisible, setIsSecureVisible] = useState(!secure);

  const getContainerStyle = (): StyleProp<ViewStyle> => {
    return [
      styles.container,
      containerStyle,
    ];
  };

  const getInputContainerStyle = (): StyleProp<ViewStyle> => {
    const dynamicStyles: StyleProp<ViewStyle>[] = [styles.inputContainer];
    
    if (isFocused) {
      dynamicStyles.push(styles.inputContainerFocused);
    }
    
    if (error) {
      dynamicStyles.push(styles.inputContainerError);
    }

    return dynamicStyles;
  };

  const getInputStyle = (): StyleProp<TextStyle> => {
    const dynamicStyles: StyleProp<TextStyle>[] = [styles.input];
    
    if (leftIcon) {
      dynamicStyles.push(styles.inputWithLeftIcon);
    }
    
    if (rightIcon) {
      dynamicStyles.push(styles.inputWithRightIcon);
    }

    if (inputStyle) {
      dynamicStyles.push(inputStyle);
    }

    return dynamicStyles;
  };

  const handleSecurePress = () => {
    setIsSecureVisible(!isSecureVisible);
  };

  return (
    <View style={getContainerStyle()}>
      {label && (
        <Text
          variant="subtitle2"
          color={error ? 'error' : 'textSecondary'}
          style={styles.label}
        >
          {label}
        </Text>
      )}

      <View style={getInputContainerStyle()}>
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={20}
            color={error ? colors.error : colors.textTertiary}
            style={styles.leftIcon}
          />
        )}

        <TextInput
          {...props}
          style={getInputStyle()}
          placeholderTextColor={colors.textTertiary}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          secureTextEntry={secure && !isSecureVisible}
        />

        {(rightIcon || secure) && (
          <TouchableOpacity
            onPress={secure ? handleSecurePress : onRightIconPress}
            style={styles.rightIcon}
          >
            <Ionicons
              name={secure ? (isSecureVisible ? 'eye-off' : 'eye') : rightIcon!}
              size={20}
              color={colors.textTertiary}
            />
          </TouchableOpacity>
        )}
      </View>

      {(error || helper) && (
        <Text
          variant="caption"
          color={error ? 'error' : 'textTertiary'}
          style={styles.helperText}
        >
          {error || helper}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray50,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.md,
    minHeight: 48,
  },
  inputContainerFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  inputContainerError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  inputWithLeftIcon: {
    paddingLeft: spacing.xs,
  },
  inputWithRightIcon: {
    paddingRight: spacing.xs,
  },
  leftIcon: {
    marginLeft: spacing.md,
  },
  rightIcon: {
    padding: spacing.sm,
    marginRight: spacing.xs,
  },
  helperText: {
    marginTop: spacing.xs,
  },
}); 
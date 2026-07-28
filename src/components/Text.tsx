import React from 'react';
import { Text as RNText, TextProps as RNTextProps } from 'react-native';
import { colors, typography } from '../theme';

type Variant = keyof typeof typography;

export interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: string;
}

/** The only Text component the app should use, so type scale stays consistent. */
export function Text({ variant = 'body', color = colors.textPrimary, style, ...rest }: TextProps) {
  return <RNText style={[typography[variant], { color }, style]} {...rest} />;
}

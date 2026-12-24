import React, { useContext } from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextInputProps, type TextProps, type TextStyle } from 'react-native';
import { TextScaleContext } from './theme';

/** The size chosen in the app's settings, on top of the device's own text size. */
function useScaled(style: TextProps['style']): TextStyle {
  const scale = useContext(TextScaleContext);
  const flat = StyleSheet.flatten(style) ?? {};
  return { ...flat, ...flat.fontSize && { fontSize: flat.fontSize * scale }, ...flat.lineHeight && { lineHeight: flat.lineHeight * scale } };
}
export function Text({ style, ...props }: TextProps & { ref?: React.Ref<React.ComponentRef<typeof NativeText>> }) {
  return <NativeText {...props} style={useScaled(style)} />;
}
export function TextInput({ style, ...props }: TextInputProps) {
  return <NativeTextInput {...props} style={useScaled(style)} />;
}

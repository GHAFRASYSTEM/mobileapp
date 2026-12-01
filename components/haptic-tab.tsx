import type { ComponentProps, ReactNode } from 'react';
import { PlatformPressable } from 'expo-router/react-navigation';
import * as Haptics from 'expo-haptics';

// expo-router (SDK 58+) bundles its own React Navigation, so props come from it
type TabButtonProps = ComponentProps<typeof PlatformPressable>;

export function HapticTab(props: TabButtonProps): ReactNode {
  return (
    <PlatformPressable
      {...props}
      onPressIn={(ev) => {
        if (process.env.EXPO_OS === 'ios') {
          // Soft haptic feedback when pressing down on a tab
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        props.onPressIn?.(ev);
      }}
    />
  );
}

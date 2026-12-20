import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { C } from '@/constants/theme';

const SIZE = 82;
const RING_WIDTH = 4;
const SPIN_MS = 900;

interface ShutterButtonProps {
  disabled: boolean;
  /** True from the tap until the shot is saved; spins the ring. */
  isSaving: boolean;
  onPress: () => void;
}

/** Arc that circles the shutter while a shot is saved; a still arc when reduce-motion is on. */
function SavingRing() {
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    turn.value = withRepeat(withTiming(1, { duration: SPIN_MS, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [reduceMotion, turn]);

  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  return <Animated.View testID="saving-ring" pointerEvents="none" style={[styles.savingRing, spin]} />;
}

export function ShutterButton({ disabled, isSaving, onPress }: ShutterButtonProps) {
  function handlePress() {
    // Feedback only: a phone that can't vibrate must still take the photo.
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch((error) =>
      console.error('Could not play the shutter haptic', error)
    );
    onPress();
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Take photo"
      accessibilityState={{ disabled, busy: isSaving }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.shutter,
        // While saving, only the centre dims so the ring stays bright.
        disabled && !isSaving && styles.disabled,
        pressed && styles.pressed,
      ]}
      onPress={handlePress}>
      <View style={[styles.inner, isSaving && styles.innerSaving]} />
      {isSaving && <SavingRing />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shutter: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: RING_WIDTH,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 5,
  },
  disabled: { opacity: 0.4 },
  pressed: { transform: [{ scale: 0.94 }] },
  inner: { width: '100%', height: '100%', borderRadius: 40, backgroundColor: C.white },
  innerSaving: { opacity: 0.4, transform: [{ scale: 0.9 }] },
  // Offset by the border width so the arc sits exactly on the shutter's own ring.
  savingRing: {
    position: 'absolute',
    top: -RING_WIDTH,
    left: -RING_WIDTH,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: RING_WIDTH,
    borderColor: 'transparent',
    borderTopColor: C.white,
  },
});

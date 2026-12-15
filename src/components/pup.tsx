import { tr } from '@/lib/i18n';
import { Image } from 'expo-image';
import { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';

import { Colors } from '@/constants/theme';

/** The paws stay on the edge of the card while the head moves. */
export function Pup({ size = 108, cheers = 0 }: { size?: number; cheers?: number }) {
  const reduced = useReducedMotion();
  const tilt = useSharedValue(0);
  const blink = useSharedValue(1);
  const bounce = useSharedValue(0);
  const burst = useSharedValue(1);

  useEffect(() => {
    if (reduced) return;
    tilt.value = withRepeat(withDelay(3200, withSequence(
      withTiming(8, { duration: 450 }), withDelay(850, withTiming(0, { duration: 510 }))
    )), -1);
    blink.value = withRepeat(withDelay(2700, withSequence(
      withTiming(0.06, { duration: 80 }), withTiming(1, { duration: 100 })
    )), -1);
    return () => {
      cancelAnimation(tilt);
      cancelAnimation(blink);
    };
  }, [blink, reduced, tilt]);

  const cheer = useCallback(() => {
    if (reduced) return;
    bounce.set(withSequence(
      withTiming(4, { duration: 100 }), withTiming(-13, { duration: 195 }),
      withTiming(2, { duration: 185 }), withTiming(0, { duration: 130 })
    ));
    burst.set(0);
    burst.set(withTiming(1, { duration: 780 }));
  }, [bounce, burst, reduced]);

  useEffect(() => {
    if (cheers) cheer();
  }, [cheers, cheer]);

  const head = useAnimatedStyle(() => ({
    transform: [{ translateY: bounce.value }, { rotate: `${tilt.value + bounce.value * 0.7}deg` }],
  }));
  const eyes = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));
  const hearts = useAnimatedStyle(() => ({
    opacity: 1 - burst.value,
    transform: [{ translateY: -28 * burst.value }, { scale: 0.6 + burst.value }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr("Pet Pup")}
      disabled={reduced}
      onPress={cheer}
      style={{ width: size, height: size * 126 / 154 }}>
      <Animated.View style={[StyleSheet.absoluteFill, head]}>
        <Image source={require('../../assets/plotpup/head.png')} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, eyes]}>
          <Image source={require('../../assets/plotpup/eyes.png')} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </Animated.View>
      <Image source={require('../../assets/plotpup/paws.png')} style={StyleSheet.absoluteFill} />
      <Animated.Text accessible={false} style={[styles.hearts, hearts]}>♥  ♥</Animated.Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hearts: { position: 'absolute', top: 10, left: 0, right: 0, textAlign: 'center', fontSize: 21, color: Colors.accent },
});

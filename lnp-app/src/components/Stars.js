import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Dimensions, Easing } from 'react-native';

const { width: W, height: H } = Dimensions.get('window');

function Star({ delay, size, x, y, duration }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: Math.random() * 0.6 + 0.3, duration: duration, delay, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.1, duration: duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[styles.star, {
      width: size, height: size, borderRadius: size / 2,
      left: x, top: y, opacity,
      backgroundColor: size > 2 ? '#c8d8ff' : '#fff',
    }]} />
  );
}

export default function Stars() {
  const stars = useRef(
    Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * W,
      y: Math.random() * H,
      size: Math.random() * 2.5 + 0.5,
      delay: Math.random() * 3000,
      duration: 1500 + Math.random() * 3000,
    }))
  ).current;

  return (
    <View style={styles.container} pointerEvents="none">
      {stars.map(s => <Star key={s.id} {...s} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
  },
  star: {
    position: 'absolute',
  },
});

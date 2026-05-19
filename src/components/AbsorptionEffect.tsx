import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface AbsorptionEffectProps {
  x: number;
  y: number;
  onComplete: () => void;
}

export const AbsorptionEffect: React.FC<AbsorptionEffectProps> = ({ x, y, onComplete }) => {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 2,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onComplete();
    });
  }, []);

  return (
    <Animated.View 
      style={[
        styles.container, 
        { 
          left: x - 50, 
          top: y - 50,
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        }
      ]}
    >
      <Svg width={100} height={100}>
        {/* Absorption burst rings */}
        <Circle cx={50} cy={50} r={20} fill="none" stroke="#FF6B00" strokeWidth={3} />
        <Circle cx={50} cy={50} r={35} fill="none" stroke="#9B59B6" strokeWidth={2} />
        <Circle cx={50} cy={50} r={48} fill="none" stroke="#3498DB" strokeWidth={1} />
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 50,
  },
});

export default AbsorptionEffect;
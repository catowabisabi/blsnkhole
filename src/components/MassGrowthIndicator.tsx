import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Text } from 'react-native';

interface MassGrowthProps {
  mass: number;
  x: number;
  y: number;
}

export const MassGrowthIndicator: React.FC<MassGrowthProps> = ({ mass, x, y }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.5)).current;
  const prevMassRef = useRef(mass);
  const [showIndicator, setShowIndicator] = useState(false);
  const [growthAmount, setGrowthAmount] = useState(0);
  const [indicatorKey, setIndicatorKey] = useState(0);
  
  // Import useState at the top
  const [_, setState] = React.useState(0);

  useEffect(() => {
    if (mass > prevMassRef.current) {
      const growth = Math.floor(mass - prevMassRef.current);
      setGrowthAmount(growth);
      setShowIndicator(true);
      setIndicatorKey(prev => prev + 1);
      
      // Reset and play animation
      opacity.setValue(1);
      translateY.setValue(0);
      scale.setValue(0.5);
      
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 1.5,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -50,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setShowIndicator(false);
      });
    }
    prevMassRef.current = mass;
  }, [mass]);

  if (!showIndicator) return null;

  return (
    <Animated.View 
      key={indicatorKey}
      style={[
        styles.container, 
        { 
          left: x - 40, 
          top: y - 30,
          opacity,
          transform: [{ translateY }, { scale }],
        }
      ]}
    >
      <Text style={styles.growthText}>+{growthAmount}</Text>
      <Text style={styles.labelText}>MASS</Text>
    </Animated.View>
  );
};

// Need to add useState import
import { useState } from 'react';

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    backgroundColor: 'rgba(155, 89, 182, 0.8)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    zIndex: 200,
  },
  growthText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  labelText: {
    color: '#E0B0FF',
    fontSize: 10,
    fontWeight: '600',
  },
});

export default MassGrowthIndicator;
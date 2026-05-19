import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

interface BlackHoleProps {
  x: number;
  y: number;
  radius: number;
  pullRadius: number;
}

export const BlackHole: React.FC<BlackHoleProps> = ({ x, y, radius, pullRadius }) => {
  // Event horizon visual effect - the darker center
  const eventHorizonRadius = radius * 0.6;
  // Accretion disk - outer glowing ring
  const accretionRadius = radius * 1.2;
  // Gravitational lensing effect - subtle outer ring
  const lensingRadius = radius * 1.5;

  return (
    <View style={[styles.container, { left: x - lensingRadius, top: y - lensingRadius }]}>
      <Svg width={lensingRadius * 2} height={lensingRadius * 2}>
        <Defs>
          {/* Event horizon gradient - pure black center */}
          <RadialGradient id="eventHorizon" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#000000" stopOpacity="1" />
            <Stop offset="70%" stopColor="#0a0a0a" stopOpacity="1" />
            <Stop offset="100%" stopColor="#1a1a1a" stopOpacity="0" />
          </RadialGradient>
          
          {/* Accretion disk gradient - orange/purple glow */}
          <RadialGradient id="accretionDisk" cx="50%" cy="50%" r="50%">
            <Stop offset="40%" stopColor="transparent" stopOpacity="0" />
            <Stop offset="60%" stopColor="#FF6B00" stopOpacity="0.3" />
            <Stop offset="75%" stopColor="#9B59B6" stopOpacity="0.5" />
            <Stop offset="90%" stopColor="#3498DB" stopOpacity="0.2" />
            <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>

          {/* Gravitational lensing effect */}
          <RadialGradient id="lensing" cx="50%" cy="50%" r="50%">
            <Stop offset="50%" stopColor="transparent" stopOpacity="0" />
            <Stop offset="70%" stopColor="#8E44AD" stopOpacity="0.15" />
            <Stop offset="85%" stopColor="#3498DB" stopOpacity="0.1" />
            <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Outer gravitational lensing ring */}
        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={lensingRadius * 0.85}
          fill="url(#lensing)"
        />

        {/* Accretion disk glow */}
        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={accretionRadius * 0.9}
          fill="url(#accretionDisk)"
        />

        {/* Event horizon - the black center */}
        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={eventHorizonRadius}
          fill="url(#eventHorizon)"
        />

        {/* Inner bright ring at event horizon edge */}
        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={eventHorizonRadius}
          fill="none"
          stroke="#FF6B00"
          strokeWidth={2}
          opacity={0.6}
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
  },
});

export default BlackHole;
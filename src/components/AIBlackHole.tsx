import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

export type AIBehavior = 'idle' | 'hunting' | 'fleeing';

interface AIBlackHoleProps {
  id: string;
  x: number;
  y: number;
  radius: number;
  behavior: AIBehavior;
}

export const AIBlackHole: React.FC<AIBlackHoleProps> = ({
  id,
  x,
  y,
  radius,
  behavior,
}) => {
  const eventHorizonRadius = radius * 0.6;
  const accretionRadius = radius * 1.2;
  const lensingRadius = radius * 1.5;

  const getAccretionColor = () => {
    switch (behavior) {
      case 'hunting':
        return { start: '#FF4444', mid: '#FF6B6B', end: '#FF8E8E' };
      case 'fleeing':
        return { start: '#00BFFF', mid: '#87CEEB', end: '#B0E0E6' };
      default:
        return { start: '#FF6B00', mid: '#9B59B6', end: '#3498DB' };
    }
  };

  const colors = getAccretionColor();

  return (
    <View style={[styles.container, { left: x - lensingRadius, top: y - lensingRadius }]}>
      <Svg width={lensingRadius * 2} height={lensingRadius * 2}>
        <Defs>
          <RadialGradient id={`eventHorizonAI_${id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#000000" stopOpacity="1" />
            <Stop offset="70%" stopColor="#0a0a0a" stopOpacity="1" />
            <Stop offset="100%" stopColor="#1a1a1a" stopOpacity="0" />
          </RadialGradient>
          
          <RadialGradient id={`accretionDiskAI_${id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="40%" stopColor="transparent" stopOpacity="0" />
            <Stop offset="60%" stopColor={colors.start} stopOpacity="0.4" />
            <Stop offset="75%" stopColor={colors.mid} stopOpacity="0.6" />
            <Stop offset="90%" stopColor={colors.end} stopOpacity="0.3" />
            <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id={`lensingAI_${id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="50%" stopColor="transparent" stopOpacity="0" />
            <Stop offset="70%" stopColor="#8E44AD" stopOpacity="0.2" />
            <Stop offset="85%" stopColor="#3498DB" stopOpacity="0.15" />
            <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={lensingRadius * 0.85}
          fill={`url(#lensingAI_${id})`}
        />

        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={accretionRadius * 0.9}
          fill={`url(#accretionDiskAI_${id})`}
        />

        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={eventHorizonRadius}
          fill={`url(#eventHorizonAI_${id})`}
        />

        <Circle
          cx={lensingRadius}
          cy={lensingRadius}
          r={eventHorizonRadius}
          fill="none"
          stroke={colors.mid}
          strokeWidth={2}
          opacity={0.8}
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

export default AIBlackHole;

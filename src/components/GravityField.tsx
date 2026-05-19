import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

interface GravityFieldProps {
  x: number;
  y: number;
  radius: number;
  isActive: boolean;
}

export const GravityField: React.FC<GravityFieldProps> = ({ x, y, radius, isActive }) => {
  if (!isActive) return null;

  return (
    <View style={[styles.container, { left: x - radius, top: y - radius }]}>
      <Svg width={radius * 2} height={radius * 2}>
        <Defs>
          <RadialGradient id="gravityField" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.3" />
            <Stop offset="50%" stopColor="#9B59B6" stopOpacity="0.15" />
            <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        
        {/* Gravity field indicator */}
        <Circle
          cx={radius}
          cy={radius}
          r={radius}
          fill="url(#gravityField)"
        />
        
        {/* Direction lines to center */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, index) => {
          const rad = (angle * Math.PI) / 180;
          const innerRadius = radius * 0.3;
          const outerRadius = radius * 0.9;
          const x1 = radius + Math.cos(rad) * innerRadius;
          const y1 = radius + Math.sin(rad) * innerRadius;
          const x2 = radius + Math.cos(rad) * outerRadius;
          const y2 = radius + Math.sin(rad) * outerRadius;
          
          return (
            <Circle
              key={index}
              cx={x2}
              cy={y2}
              r={3}
              fill="#9B59B6"
              opacity={0.5}
            />
          );
        })}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: -1,
  },
});

export default GravityField;
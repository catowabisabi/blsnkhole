import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { AbsorbableObject } from '../types';
import { getObjectColor } from '../utils/objectFactory';

interface AbsorbableObjectProps {
  object: AbsorbableObject;
}

export const AbsorbableObjectComponent: React.FC<AbsorbableObjectProps> = ({ object }) => {
  const color = getObjectColor(object.type);
  
  // Add glow effect based on object type
  const glowOpacity = object.type === 'star' ? 0.5 : 0.3;
  const glowRadius = object.radius * 1.5;

  return (
    <View style={[styles.container, { left: object.x - glowRadius, top: object.y - glowRadius }]}>
      <Svg width={glowRadius * 2} height={glowRadius * 2}>
        {/* Glow effect */}
        {object.type === 'star' && (
          <Circle
            cx={glowRadius}
            cy={glowRadius}
            r={object.radius * 1.3}
            fill={color}
            opacity={glowOpacity}
          />
        )}
        
        {/* Main object */}
        <Circle
          cx={glowRadius}
          cy={glowRadius}
          r={object.radius}
          fill={color}
        />
        
        {/* Inner highlight for depth */}
        <Circle
          cx={glowRadius - object.radius * 0.3}
          cy={glowRadius - object.radius * 0.3}
          r={object.radius * 0.3}
          fill="#FFFFFF"
          opacity={0.3}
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

export default AbsorbableObjectComponent;
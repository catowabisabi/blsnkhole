import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Dimensions, TouchableWithoutFeedback, Text } from 'react-native';
import { BlackHole } from './BlackHole';
import { GravityField } from './GravityField';
import { AbsorbableObjectComponent } from './AbsorbableObject';
import { AbsorptionEffect } from './AbsorptionEffect';
import { BlackHole as BlackHoleType, AbsorbableObject } from '../types';
import { 
  applyGravityToObjects, 
  shouldAbsorb, 
  calculatePullRadius,
  calculateRadius
} from '../engine/physics';
import { spawnInitialObjects } from '../utils/objectFactory';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const INITIAL_MASS = 100;
const INITIAL_RADIUS = calculateRadius(INITIAL_MASS);
const INITIAL_PULL_RADIUS = calculatePullRadius(INITIAL_MASS);

interface AbsorptionEvent {
  id: string;
  x: number;
  y: number;
}

export const Game: React.FC = () => {
  const [blackHole, setBlackHole] = useState<BlackHoleType>({
    id: 'player',
    x: SCREEN_WIDTH / 2,
    y: SCREEN_HEIGHT / 2,
    radius: INITIAL_RADIUS,
    mass: INITIAL_MASS,
    pullRadius: INITIAL_PULL_RADIUS,
    type: 'blackhole',
    isPlayer: true,
  });
  
  const [objects, setObjects] = useState<AbsorbableObject[]>([]);
  const [score, setScore] = useState(0);
  const [touchActive, setTouchActive] = useState(false);
  const [absorptionEffects, setAbsorptionEffects] = useState<AbsorptionEvent[]>([]);
  
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const touchPosRef = useRef<{ x: number; y: number }>({ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });
  const blackHoleRef = useRef(blackHole);
  const scoreRef = useRef(score);

  // Keep refs in sync with state
  useEffect(() => {
    blackHoleRef.current = blackHole;
  }, [blackHole]);
  
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  // Initialize objects on mount
  useEffect(() => {
    const initialObjects = spawnInitialObjects(
      SCREEN_WIDTH, 
      SCREEN_HEIGHT, 
      SCREEN_WIDTH / 2, 
      SCREEN_HEIGHT / 2,
      25
    );
    setObjects(initialObjects);
  }, []);

  // Handle absorption effect completion
  const handleAbsorptionComplete = useCallback((id: string) => {
    setAbsorptionEffects(prev => prev.filter(e => e.id !== id));
  }, []);

  // Game loop using requestAnimationFrame
  const gameLoop = useCallback((timestamp: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = timestamp;
    const deltaTime = Math.min(timestamp - lastTimeRef.current, 50); // Cap delta time
    lastTimeRef.current = timestamp;

    const currentBlackHole = blackHoleRef.current;

    // Update black hole position based on touch
    if (touchActive) {
      const dx = touchPosRef.current.x - currentBlackHole.x;
      const dy = touchPosRef.current.y - currentBlackHole.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist > 5) {
        const speed = 0.003;
        setBlackHole(prev => ({
          ...prev,
          x: prev.x + (dx / dist) * speed * deltaTime,
          y: prev.y + (dy / dist) * speed * deltaTime,
        }));
      }
    }

    // Update objects (gravity pull)
    setObjects(prevObjects => {
      let updatedObjects = applyGravityToObjects(currentBlackHole, prevObjects);
      
      // Check for absorption (collision detection)
      const toAbsorb: string[] = [];
      const absorbedObjects: AbsorbableObject[] = [];
      
      updatedObjects = updatedObjects.filter(obj => {
        if (shouldAbsorb(currentBlackHole, obj)) {
          toAbsorb.push(obj.id);
          absorbedObjects.push(obj);
          return false;
        }
        return true;
      });

      // If objects were absorbed
      if (toAbsorb.length > 0) {
        // Create absorption effects at the positions of absorbed objects
        const events: AbsorptionEvent[] = absorbedObjects.map(obj => ({
          id: `abs_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          x: obj.x,
          y: obj.y,
        }));
        setAbsorptionEffects(prev => [...prev, ...events]);
        
        // Calculate score and mass increase
        const absorbedValue = absorbedObjects.reduce((sum, obj) => sum + obj.value, 0);
        const absorbedMass = absorbedObjects.reduce((sum, obj) => sum + obj.mass, 0);
        
        // Use functional update to ensure we have the latest score
        setScore(prev => prev + absorbedValue * 10);
        
        setBlackHole(prev => {
          const newMass = prev.mass + absorbedMass * 5;
          return {
            ...prev,
            mass: newMass,
            radius: calculateRadius(newMass),
            pullRadius: calculatePullRadius(newMass),
          };
        });

        // Spawn new objects to replace absorbed ones
        const newObjects = spawnInitialObjects(
          SCREEN_WIDTH,
          SCREEN_HEIGHT,
          currentBlackHole.x,
          currentBlackHole.y,
          toAbsorb.length
        );
        updatedObjects = [...updatedObjects, ...newObjects];
      }

      return updatedObjects;
    });

    animationRef.current = requestAnimationFrame(gameLoop);
  }, [touchActive]);

  // Start game loop
  useEffect(() => {
    animationRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameLoop]);

  // Touch handlers
  const handleTouchStart = (event: any) => {
    setTouchActive(true);
    const { pageX, pageY } = event.nativeEvent;
    touchPosRef.current = { x: pageX, y: pageY };
  };

  const handleTouchMove = (event: any) => {
    const { pageX, pageY } = event.nativeEvent;
    touchPosRef.current = { x: pageX, y: pageY };
  };

  const handleTouchEnd = () => {
    setTouchActive(false);
  };

  return (
    <View style={styles.container}>
      {/* Score and mass display */}
      <View style={styles.hud}>
        <View style={styles.hudItem}>
          <Text style={styles.hudLabel}>Score</Text>
          <Text style={styles.hudValue}>{score}</Text>
        </View>
        <View style={styles.hudItem}>
          <Text style={styles.hudLabel}>Mass</Text>
          <Text style={styles.hudValue}>{Math.floor(blackHole.mass)}</Text>
        </View>
        <View style={styles.hudItem}>
          <Text style={styles.hudLabel}>Objects</Text>
          <Text style={styles.hudValue}>{objects.length}</Text>
        </View>
      </View>

      <View 
        style={styles.gameArea}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouchStart}
        onResponderMove={handleTouchMove}
        onResponderRelease={handleTouchEnd}
      >
        {/* Gravity field indicator */}
        <GravityField 
          x={blackHole.x}
          y={blackHole.y}
          radius={blackHole.pullRadius}
          isActive={touchActive}
        />

        {/* Render black hole */}
        <BlackHole 
          x={blackHole.x}
          y={blackHole.y}
          radius={blackHole.radius}
          pullRadius={blackHole.pullRadius}
        />

        {/* Render absorbable objects */}
        {objects.map(obj => (
          <AbsorbableObjectComponent key={obj.id} object={obj} />
        ))}
        
        {/* Absorption effects */}
        {absorptionEffects.map(effect => (
          <AbsorptionEffect 
            key={effect.id}
            x={effect.x}
            y={effect.y}
            onComplete={() => handleAbsorptionComplete(effect.id)}
          />
        ))}
      </View>

      {/* Touch hint */}
      {!touchActive && objects.length > 0 && (
        <View style={styles.touchHint}>
          <Text style={styles.touchHintText}>Touch and drag to move the black hole</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  gameArea: {
    flex: 1,
  },
  hud: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 100,
  },
  hudItem: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    alignItems: 'center',
    minWidth: 80,
  },
  hudLabel: {
    color: '#9B59B6',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  hudValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  touchHint: {
    position: 'absolute',
    bottom: 100,
    left: 40,
    right: 40,
    backgroundColor: 'rgba(155, 89, 182, 0.3)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
    alignItems: 'center',
  },
  touchHintText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
});

export default Game;
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Dimensions, TouchableWithoutFeedback } from 'react-native';
import { BlackHole } from './BlackHole';
import { AbsorbableObjectComponent } from './AbsorbableObject';
import { BlackHole as BlackHoleType, AbsorbableObject } from '../types';
import { 
  applyGravityToObjects, 
  shouldAbsorb, 
  calculateAbsorbedMass,
  calculatePullRadius,
  calculateRadius 
} from '../engine/physics';
import { spawnInitialObjects } from '../utils/objectFactory';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const INITIAL_MASS = 100;
const INITIAL_RADIUS = calculateRadius(INITIAL_MASS);
const INITIAL_PULL_RADIUS = calculatePullRadius(INITIAL_MASS);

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
  
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const touchActiveRef = useRef<boolean>(false);
  const touchPosRef = useRef<{ x: number; y: number }>({ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });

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

  // Game loop using requestAnimationFrame
  const gameLoop = useCallback((timestamp: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = timestamp;
    const deltaTime = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    // Update black hole position based on touch (gravity pull direction)
    if (touchActiveRef.current) {
      setBlackHole(prev => {
        const dx = touchPosRef.current.x - prev.x;
        const dy = touchPosRef.current.y - prev.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Only move if touch is away from center
        if (dist > 10) {
          const speed = 0.05;
          return {
            ...prev,
            x: prev.x + (dx / dist) * speed * deltaTime * 0.1,
            y: prev.y + (dy / dist) * speed * deltaTime * 0.1,
          };
        }
        return prev;
      });
    }

    // Update objects (gravity pull)
    setObjects(prevObjects => {
      let updatedObjects = applyGravityToObjects(blackHole, prevObjects);
      
      // Check for absorption
      const toAbsorb: string[] = [];
      updatedObjects = updatedObjects.filter(obj => {
        if (shouldAbsorb(blackHole, obj)) {
          toAbsorb.push(obj.id);
          return false;
        }
        return true;
      });

      // If objects were absorbed, update score and black hole mass
      if (toAbsorb.length > 0) {
        const absorbedValue = toAbsorb.reduce((sum, id) => {
          const obj = prevObjects.find(o => o.id === id);
          return sum + (obj?.value || 0);
        }, 0);
        
        setScore(prev => prev + absorbedValue * 10);
        
        setBlackHole(prev => {
          const newMass = calculateAbsorbedMass(prev, { value: absorbedValue } as any);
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
          blackHole.x,
          blackHole.y,
          toAbsorb.length
        );
        updatedObjects = [...updatedObjects, ...newObjects];
      }

      return updatedObjects;
    });

    animationRef.current = requestAnimationFrame(gameLoop);
  }, [blackHole]);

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
    touchActiveRef.current = true;
    const { locationX, locationY } = event.nativeEvent;
    touchPosRef.current = { x: locationX, y: locationY };
  };

  const handleTouchMove = (event: any) => {
    const { locationX, locationY } = event.nativeEvent;
    touchPosRef.current = { x: locationX, y: locationY };
  };

  const handleTouchEnd = () => {
    touchActiveRef.current = false;
  };

  return (
    <View style={styles.container}>
      {/* Score display */}
      <View style={styles.scoreContainer}>
        <View style={styles.scoreText}>
          <Animated.Text style={styles.scoreLabel}>Score: {score}</Animated.Text>
        </View>
        <View style={styles.massText}>
          <Animated.Text style={styles.scoreLabel}>Mass: {Math.floor(blackHole.mass)}</Animated.Text>
        </View>
      </View>

      <TouchableWithoutFeedback
        onPressIn={handleTouchStart}
        onPressOut={handleTouchEnd}
        onPress={handleTouchStart}
      >
        <View 
          style={styles.gameArea}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={handleTouchStart}
          onResponderMove={handleTouchMove}
          onResponderRelease={handleTouchEnd}
        >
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
        </View>
      </TouchableWithoutFeedback>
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
  scoreContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 100,
  },
  scoreText: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  massText: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  scoreLabel: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default Game;
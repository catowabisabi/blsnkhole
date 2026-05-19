import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Dimensions, TouchableWithoutFeedback, Text, TouchableOpacity } from 'react-native';
import { BlackHole } from './BlackHole';
import { AIBlackHole } from './AIBlackHole';
import { GravityField } from './GravityField';
import { AbsorbableObjectComponent } from './AbsorbableObject';
import { AbsorptionEffect } from './AbsorptionEffect';
import { BlackHole as BlackHoleType, AbsorbableObject, AIBlackHole, AIBehavior } from '../types';
import { 
  applyGravityToObjects, 
  shouldAbsorb,
  shouldAbsorbBlackHole,
  calculatePullRadius,
  calculateRadius,
  distance
} from '../engine/physics';
import { spawnInitialObjects } from '../utils/objectFactory';
import { LEVEL_CONFIGS, getLevelConfig, LevelConfig } from '../types';
import { saveProgress, loadProgress, resetProgress, PlayerProgress } from '../utils/storage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const INITIAL_MASS = 100;
const INITIAL_RADIUS = calculateRadius(INITIAL_MASS);
const INITIAL_PULL_RADIUS = calculatePullRadius(INITIAL_MASS);
const AI_COUNT = 3;
const AI_INITIAL_MASS_RANGE = { min: 80, max: 150 };

interface AbsorptionEvent {
  id: string;
  x: number;
  y: number;
}

const generateId = () => `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const createAIBlackHole = (index: number): AIBlackHole => {
  // Spawn AI black holes at edges of screen
  const edge = index % 4;
  let x: number, y: number;
  
  switch (edge) {
    case 0: // Top
      x = Math.random() * SCREEN_WIDTH;
      y = 50 + Math.random() * 100;
      break;
    case 1: // Right
      x = SCREEN_WIDTH - 50 - Math.random() * 100;
      y = Math.random() * SCREEN_HEIGHT;
      break;
    case 2: // Bottom
      x = Math.random() * SCREEN_WIDTH;
      y = SCREEN_HEIGHT - 50 - Math.random() * 100;
      break;
    default: // Left
      x = 50 + Math.random() * 100;
      y = Math.random() * SCREEN_HEIGHT;
      break;
  }
  
  const mass = AI_INITIAL_MASS_RANGE.min + Math.random() * (AI_INITIAL_MASS_RANGE.max - AI_INITIAL_MASS_RANGE.min);
  
  return {
    id: generateId(),
    x,
    y,
    radius: calculateRadius(mass),
    mass,
    pullRadius: calculatePullRadius(mass),
    type: 'blackhole',
    isPlayer: false,
    behavior: 'idle',
    targetObjectId: undefined,
    velocityX: 0,
    velocityY: 0,
  };
};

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
  
  const [aiBlackHoles, setAiBlackHoles] = useState<AIBlackHole[]>([]);
  const [objects, setObjects] = useState<AbsorbableObject[]>([]);
  const [score, setScore] = useState(0);
  const [touchActive, setTouchActive] = useState(false);
  const [absorptionEffects, setAbsorptionEffects] = useState<AbsorptionEvent[]>([]);
  const [isGameOver, setIsGameOver] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);
  const [objectsAbsorbed, setObjectsAbsorbed] = useState(0);
  const [upgrades, setUpgrades] = useState({ mass: 0, pullRadius: 0, speed: 0 });
  const [showResetButton, setShowResetButton] = useState(false);
  
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const touchPosRef = useRef<{ x: number; y: number }>({ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 });
  const blackHoleRef = useRef(blackHole);
  const aiBlackHolesRef = useRef<AIBlackHole[]>(aiBlackHoles);
  const objectsRef = useRef<AbsorbableObject[]>(objects);
  const scoreRef = useRef(score);
  const highScoreRef = useRef(highScore);
  const levelRef = useRef(level);
  const xpRef = useRef(xp);
  const upgradesRef = useRef(upgrades);

  // Keep refs in sync with state
  useEffect(() => {
    blackHoleRef.current = blackHole;
  }, [blackHole]);
  
  useEffect(() => {
    aiBlackHolesRef.current = aiBlackHoles;
  }, [aiBlackHoles]);
  
  useEffect(() => {
    objectsRef.current = objects;
  }, [objects]);
  
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    xpRef.current = xp;
  }, [xp]);

  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  useEffect(() => {
    upgradesRef.current = upgrades;
  }, [upgrades]);

  // Initialize objects on mount
  useEffect(() => {
    // Load saved progress
    const loadSavedProgress = async () => {
      try {
        const saved = await loadProgress();
        setHighScore(saved.highScore);
        setLevel(saved.level);
        setUpgrades(saved.upgrades);
        
        // Apply upgrades to initial mass
        const upgradeBonus = saved.upgrades.mass * 10;
        if (upgradeBonus > 0) {
          const newMass = INITIAL_MASS + upgradeBonus;
          setBlackHole(prev => ({
            ...prev,
            mass: newMass,
            radius: calculateRadius(newMass),
            pullRadius: calculatePullRadius(newMass),
          }));
        }
      } catch (e) {
        console.error('Failed to load progress:', e);
      }
    };
    
    loadSavedProgress();

    const initialObjects = spawnInitialObjects(
      SCREEN_WIDTH, 
      SCREEN_HEIGHT, 
      SCREEN_WIDTH / 2, 
      SCREEN_HEIGHT / 2,
      25
    );
    setObjects(initialObjects);
    
    // Spawn AI black holes
    const aiHoles = Array.from({ length: AI_COUNT }, (_, i) => createAIBlackHole(i));
    setAiBlackHoles(aiHoles);
  }, []);

  // Handle absorption effect completion
  const handleAbsorptionComplete = useCallback((id: string) => {
    setAbsorptionEffects(prev => prev.filter(e => e.id !== id));
  }, []);

  // Update AI behavior based on surroundings
  const updateAIBehavior = useCallback((ai: AIBlackHole, player: BlackHoleType, allObjects: AbsorbableObject[], allAI: AIBlackHole[]): AIBlackHole => {
    const distToPlayer = distance(ai.x, ai.y, player.x, player.y);
    const playerCanAbsorbAI = player.mass > ai.mass * 1.2;
    const aiCanAbsorbPlayer = ai.mass > player.mass * 1.2;
    
    // Find nearest food (absorbable object)
    let nearestFood: AbsorbableObject | null = null;
    let nearestFoodDist = Infinity;
    
    for (const obj of allObjects) {
      const d = distance(ai.x, ai.y, obj.x, obj.y);
      if (d < nearestFoodDist && d < ai.pullRadius * 3) {
        nearestFoodDist = d;
        nearestFood = obj;
      }
    }
    
    // Check for bigger AI black holes (potential threats)
    let nearestThreat: AIBlackHole | null = null;
    let nearestThreatDist = Infinity;
    
    for (const otherAI of allAI) {
      if (otherAI.id === ai.id) continue;
      if (otherAI.mass > ai.mass * 1.2) {
        const d = distance(ai.x, ai.y, otherAI.x, otherAI.y);
        if (d < nearestThreatDist) {
          nearestThreatDist = d;
          nearestThreat = otherAI;
        }
      }
    }
    
    let newBehavior: AIBehavior = 'idle';
    let targetObjectId: string | undefined;
    
    // Priority: Flee from bigger black holes first
    if (playerCanAbsorbAI && distToPlayer < ai.pullRadius * 4) {
      newBehavior = 'fleeing';
    } else if (nearestThreat && nearestThreatDist < ai.pullRadius * 4) {
      newBehavior = 'fleeing';
    } else if (aiCanAbsorbPlayer && distToPlayer < ai.pullRadius * 5) {
      newBehavior = 'hunting';
      targetObjectId = player.id;
    } else if (nearestFood) {
      newBehavior = 'hunting';
      targetObjectId = nearestFood.id;
    }
    
    return {
      ...ai,
      behavior: newBehavior,
      targetObjectId,
    };
  }, []);

  // Move AI based on behavior
  const moveAI = useCallback((ai: AIBlackHole, player: BlackHoleType, allObjects: AbsorbableObject[], allAI: AIBlackHole[], deltaTime: number): AIBlackHole => {
    let dx = 0;
    let dy = 0;
    const speed = 0.002;
    
    switch (ai.behavior) {
      case 'hunting': {
        // Hunt player or food
        if (ai.targetObjectId === player.id) {
          dx = player.x - ai.x;
          dy = player.y - ai.y;
        } else {
          const target = allObjects.find(o => o.id === ai.targetObjectId);
          if (target) {
            dx = target.x - ai.x;
            dy = target.y - ai.y;
          } else {
            // Wander randomly
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
          }
        }
        break;
      }
      case 'fleeing': {
        // Flee from player
        dx = ai.x - player.x;
        dy = ai.y - player.y;
        break;
      }
      default: {
        // Idle - gentle random movement
        dx = Math.random() - 0.5;
        dy = Math.random() - 0.5;
        break;
      }
    }
    
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 0.1) {
      const newX = ai.x + (dx / dist) * speed * deltaTime;
      const newY = ai.y + (dy / dist) * speed * deltaTime;
      
      // Keep AI within bounds
      const clampedX = Math.max(ai.radius, Math.min(SCREEN_WIDTH - ai.radius, newX));
      const clampedY = Math.max(ai.radius, Math.min(SCREEN_HEIGHT - ai.radius, newY));
      
      return {
        ...ai,
        x: clampedX,
        y: clampedY,
      };
    }
    
    return ai;
  }, []);

  // Game loop using requestAnimationFrame
  const gameLoop = useCallback((timestamp: number) => {
    if (isGameOver) return;
    
    if (!lastTimeRef.current) lastTimeRef.current = timestamp;
    const deltaTime = Math.min(timestamp - lastTimeRef.current, 50);
    lastTimeRef.current = timestamp;

    const currentBlackHole = blackHoleRef.current;
    const currentAI = aiBlackHolesRef.current;
    const currentObjects = objectsRef.current;

    // Update player black hole position based on touch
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

    // Update AI black holes
    setAiBlackHoles(prevAI => {
      return prevAI.map(ai => {
        // Update behavior
        let updatedAI = updateAIBehavior(ai, currentBlackHole, currentObjects, prevAI);
        // Move
        updatedAI = moveAI(updatedAI, currentBlackHole, currentObjects, prevAI, deltaTime);
        return updatedAI;
      });
    });

    // Update objects (gravity pull from player)
    setObjects(prevObjects => {
      let updatedObjects = applyGravityToObjects(currentBlackHole, prevObjects);
      
      // Also apply gravity from AI black holes
      for (const ai of currentAI) {
        updatedObjects = applyGravityToObjects(ai as unknown as BlackHoleType, updatedObjects);
      }
      
      // Check for absorption by player
      const toAbsorbPlayer: string[] = [];
      const absorbedByPlayer: AbsorbableObject[] = [];
      
      updatedObjects = updatedObjects.filter(obj => {
        if (shouldAbsorb(currentBlackHole, obj)) {
          toAbsorbPlayer.push(obj.id);
          absorbedByPlayer.push(obj);
          return false;
        }
        return true;
      });

      // Check for absorption by AI
      const toAbsorbAI: { aiId: string; objId: string }[] = [];
      
      for (const ai of currentAI) {
        updatedObjects = updatedObjects.filter(obj => {
          if (shouldAbsorb(ai as unknown as BlackHoleType, obj)) {
            toAbsorbAI.push({ aiId: ai.id, objId: obj.id });
            return false;
          }
          return true;
        });
      }

      // Handle player absorbing objects
      if (toAbsorbPlayer.length > 0) {
        const events: AbsorptionEvent[] = absorbedByPlayer.map(obj => ({
          id: `abs_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          x: obj.x,
          y: obj.y,
        }));
        setAbsorptionEffects(prev => [...prev, ...events]);
        
        const absorbedValue = absorbedByPlayer.reduce((sum, obj) => sum + obj.value, 0);
        const absorbedMass = absorbedByPlayer.reduce((sum, obj) => sum + obj.mass, 0);
        
        setScore(prev => prev + absorbedValue * 10);
        
        // XP gain for absorbing objects
        const xpGained = absorbedValue * 5;
        setXp(prev => {
          let newXp = prev + xpGained;
          let newLevel = levelRef.current;
          
          // Check for level up
          const currentLevelConfig = getLevelConfig(newLevel);
          const nextLevelConfig = getLevelConfig(newLevel + 1);
          
          if (nextLevelConfig && newXp >= nextLevelConfig.xpRequired) {
            newLevel = Math.min(newLevel + 1, LEVEL_CONFIGS.length);
            setLevel(newLevel);
            
            // Spawn more objects based on level config
            const levelConfig = getLevelConfig(newLevel);
            const extraObjects = Math.floor(levelConfig.objectsToAbsorb * 0.5);
            if (extraObjects > 0) {
              const moreObjects = spawnInitialObjects(
                SCREEN_WIDTH,
                SCREEN_HEIGHT,
                currentBlackHole.x,
                currentBlackHole.y,
                extraObjects
              );
              updatedObjects = [...updatedObjects, ...moreObjects];
            }
          }
          
          return newXp;
        });
        
        setObjectsAbsorbed(prev => prev + toAbsorbPlayer.length);
        
        setBlackHole(prev => {
          const newMass = prev.mass + absorbedMass * 5;
          return {
            ...prev,
            mass: newMass,
            radius: calculateRadius(newMass),
            pullRadius: calculatePullRadius(newMass),
          };
        });

        const newObjects = spawnInitialObjects(
          SCREEN_WIDTH,
          SCREEN_HEIGHT,
          currentBlackHole.x,
          currentBlackHole.y,
          toAbsorbPlayer.length
        );
        updatedObjects = [...updatedObjects, ...newObjects];
      }

      return updatedObjects;
    });

    // Check AI absorption (AI absorbs objects)
    setAiBlackHoles(prevAI => {
      return prevAI.map(ai => {
        let absorbedCount = toAbsorbAI.filter(t => t.aiId === ai.id).length;
        if (absorbedCount > 0) {
          const absorbedMass = absorbedCount * 10;
          const newMass = ai.mass + absorbedMass;
          return {
            ...ai,
            mass: newMass,
            radius: calculateRadius(newMass),
            pullRadius: calculatePullRadius(newMass),
          };
        }
        return ai;
      });
    });

    // Check black hole vs black hole absorption
    setAiBlackHoles(prevAI => {
      let playerMass = blackHoleRef.current.mass;
      const result = prevAI.filter(ai => {
        const dist = distance(ai.x, ai.y, blackHoleRef.current.x, blackHoleRef.current.y);
        
        // Player can absorb AI
        if (playerMass > ai.mass * 1.2 && dist < blackHoleRef.current.radius * 2) {
          setScore(prev => prev + Math.floor(ai.mass * 2));
          setBlackHole(prev => {
            const newMass = prev.mass + ai.mass * 0.5;
            return {
              ...prev,
              mass: newMass,
              radius: calculateRadius(newMass),
              pullRadius: calculatePullRadius(newMass),
            };
          });
          return false; // Remove AI
        }
        
        // AI can absorb player
        if (ai.mass > playerMass * 1.2 && dist < ai.radius * 2) {
          setIsGameOver(true);
          // Save progress on game over
          const progress: PlayerProgress = {
            level,
            highScore: Math.max(scoreRef.current, highScoreRef.current),
            energy: 100,
            upgrades,
          };
          saveProgress(progress);
          return true;
        }
        
        // AI vs AI absorption
        return true;
      });
      
      // Also check AI vs AI
      for (let i = 0; i < result.length; i++) {
        for (let j = i + 1; j < result.length; j++) {
          const ai1 = result[i];
          const ai2 = result[j];
          if (!ai1 || !ai2) continue;
          
          const dist = distance(ai1.x, ai1.y, ai2.x, ai2.y);
          
          if (ai1.mass > ai2.mass * 1.2 && dist < ai1.radius * 2) {
            // ai1 absorbs ai2
            const newMass = ai1.mass + ai2.mass * 0.5;
            result[i] = {
              ...ai1,
              mass: newMass,
              radius: calculateRadius(newMass),
              pullRadius: calculatePullRadius(newMass),
            };
            result.splice(j, 1);
            j--;
          } else if (ai2.mass > ai1.mass * 1.2 && dist < ai2.radius * 2) {
            // ai2 absorbs ai1
            const newMass = ai2.mass + ai1.mass * 0.5;
            result[j] = {
              ...ai2,
              mass: newMass,
              radius: calculateRadius(newMass),
              pullRadius: calculatePullRadius(newMass),
            };
            result.splice(i, 1);
            i--;
            break;
          }
        }
      }
      
      return result;
    });

    animationRef.current = requestAnimationFrame(gameLoop);
  }, [touchActive, isGameOver, updateAIBehavior, moveAI]);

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

  const handleRestart = () => {
    // Apply saved upgrade bonuses
    const upgradeMassBonus = upgradesRef.current.mass * 10;
    const newMass = INITIAL_MASS + upgradeMassBonus;
    
    setBlackHole({
      id: 'player',
      x: SCREEN_WIDTH / 2,
      y: SCREEN_HEIGHT / 2,
      radius: calculateRadius(newMass),
      mass: newMass,
      pullRadius: calculatePullRadius(newMass),
      type: 'blackhole',
      isPlayer: true,
    });
    
    const aiHoles = Array.from({ length: AI_COUNT }, (_, i) => createAIBlackHole(i));
    setAiBlackHoles(aiHoles);
    
    const initialObjects = spawnInitialObjects(
      SCREEN_WIDTH, 
      SCREEN_HEIGHT, 
      SCREEN_WIDTH / 2, 
      SCREEN_HEIGHT / 2,
      25
    );
    setObjects(initialObjects);
    setScore(0);
    setIsGameOver(false);
    setAbsorptionEffects([]);
    lastTimeRef.current = 0;
  };

  const handleResetProgress = async () => {
    await resetProgress();
    setHighScore(0);
    setLevel(1);
    setUpgrades({ mass: 0, pullRadius: 0, speed: 0 });
    setShowResetButton(false);
    
    // Restart game with fresh stats
    setBlackHole({
      id: 'player',
      x: SCREEN_WIDTH / 2,
      y: SCREEN_HEIGHT / 2,
      radius: INITIAL_RADIUS,
      mass: INITIAL_MASS,
      pullRadius: INITIAL_PULL_RADIUS,
      type: 'blackhole',
      isPlayer: true,
    });
    
    const aiHoles = Array.from({ length: AI_COUNT }, (_, i) => createAIBlackHole(i));
    setAiBlackHoles(aiHoles);
    
    const initialObjects = spawnInitialObjects(
      SCREEN_WIDTH, 
      SCREEN_HEIGHT, 
      SCREEN_WIDTH / 2, 
      SCREEN_HEIGHT / 2,
      25
    );
    setObjects(initialObjects);
    setScore(0);
    setIsGameOver(false);
    setAbsorptionEffects([]);
    lastTimeRef.current = 0;
  };

  return (
    <View style={styles.container}>
      {/* Game Over Screen */}
      {isGameOver && (
        <View style={styles.gameOverOverlay}>
          <View style={styles.gameOverContent}>
            <Text style={styles.gameOverTitle}>GAME OVER</Text>
            <Text style={styles.gameOverScore}>Final Score: {score}</Text>
            {score > highScore && <Text style={styles.newHighScore}>NEW HIGH SCORE!</Text>}
            <TouchableWithoutFeedback onPress={handleRestart}>
              <View style={styles.restartButton}>
                <Text style={styles.restartButtonText}>Play Again</Text>
              </View>
            </TouchableWithoutFeedback>
            {!showResetButton && (
              <TouchableOpacity onPress={() => setShowResetButton(true)} style={styles.resetButton}>
                <Text style={styles.resetButtonText}>Reset Progress</Text>
              </TouchableOpacity>
            )}
            {showResetButton && (
              <View style={styles.resetConfirmContainer}>
                <Text style={styles.resetConfirmText}>Reset all progress?</Text>
                <TouchableOpacity onPress={handleResetProgress} style={styles.resetConfirmYes}>
                  <Text style={styles.resetConfirmYesText}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowResetButton(false)} style={styles.resetConfirmNo}>
                  <Text style={styles.resetConfirmNoText}>No</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}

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
          <Text style={styles.hudLabel}>Enemies</Text>
          <Text style={styles.hudValue}>{aiBlackHoles.length}</Text>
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
        {/* Player gravity field */}
        <GravityField 
          x={blackHole.x}
          y={blackHole.y}
          radius={blackHole.pullRadius}
          isActive={touchActive}
        />

        {/* Render player black hole */}
        <BlackHole 
          x={blackHole.x}
          y={blackHole.y}
          radius={blackHole.radius}
          pullRadius={blackHole.pullRadius}
        />

        {/* Render AI black holes */}
        {aiBlackHoles.map(ai => (
          <AIBlackHole
            key={ai.id}
            id={ai.id}
            x={ai.x}
            y={ai.y}
            radius={ai.radius}
            behavior={ai.behavior}
          />
        ))}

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
      {!touchActive && objects.length > 0 && !isGameOver && (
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
  gameOverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 200,
  },
  gameOverContent: {
    alignItems: 'center',
  },
  gameOverTitle: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FF4444',
    marginBottom: 20,
  },
  gameOverScore: {
    fontSize: 24,
    color: '#FFFFFF',
    marginBottom: 40,
  },
  restartButton: {
    backgroundColor: '#9B59B6',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
  },
  restartButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  newHighScore: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 20,
  },
  resetButton: {
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  resetButtonText: {
    color: '#888888',
    fontSize: 14,
  },
  resetConfirmContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  resetConfirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 10,
  },
  resetConfirmYes: {
    backgroundColor: '#FF4444',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 15,
    marginRight: 10,
  },
  resetConfirmYesText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  resetConfirmNo: {
    backgroundColor: '#555555',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 15,
  },
  resetConfirmNoText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default Game;

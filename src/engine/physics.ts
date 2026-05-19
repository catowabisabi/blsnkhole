import Matter from 'matter-js';
import { BlackHole, AbsorbableObject, Vector2D } from '../types';

// Create the Matter.js engine
export const createEngine = () => {
  return Matter.Engine.create({
    gravity: { x: 0, y: 0, scale: 0.001 },
  });
};

// Calculate distance between two points
export const distance = (x1: number, y1: number, x2: number, y2: number): number => {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
};

// Calculate gravitational pull force
export const calculateGravityPull = (
  blackHole: BlackHole,
  obj: AbsorbableObject
): Vector2D => {
  const dx = blackHole.x - obj.x;
  const dy = blackHole.y - obj.y;
  const dist = Math.max(distance(blackHole.x, blackHole.y, obj.x, obj.y), 1);
  
  // Check if within pull radius
  if (dist > blackHole.pullRadius) {
    return { x: 0, y: 0 };
  }
  
  // Gravitational force proportional to mass and inversely proportional to distance
  const G = 0.0001 * blackHole.mass;
  const force = (G * obj.mass) / (dist * dist);
  
  return {
    x: (dx / dist) * force,
    y: (dy / dist) * force,
  };
};

// Apply gravity pull to all objects in range
export const applyGravityToObjects = (
  blackHole: BlackHole,
  objects: AbsorbableObject[]
): AbsorbableObject[] => {
  return objects.map(obj => {
    const pull = calculateGravityPull(blackHole, obj);
    if (pull.x === 0 && pull.y === 0) {
      return obj;
    }
    return {
      ...obj,
      x: obj.x + pull.x * 16, // Scale by typical delta time
      y: obj.y + pull.y * 16,
    };
  });
};

// Check if object should be absorbed (inside event horizon)
export const shouldAbsorb = (
  blackHole: BlackHole,
  obj: AbsorbableObject
): boolean => {
  const dist = distance(blackHole.x, blackHole.y, obj.x, obj.y);
  const eventHorizonRadius = blackHole.radius * 1.5; // Event horizon is 1.5x the visual radius
  return dist < eventHorizonRadius;
};

// Calculate new black hole mass after absorption
export const calculateAbsorbedMass = (
  blackHole: BlackHole,
  absorbedObject: AbsorbableObject
): number => {
  return blackHole.mass + absorbedObject.value;
};

// Calculate new pull radius based on mass
export const calculatePullRadius = (mass: number): number => {
  return Math.sqrt(mass) * 2;
};

// Calculate new visual radius based on mass
export const calculateRadius = (mass: number): number => {
  return Math.sqrt(mass) * 0.5;
};
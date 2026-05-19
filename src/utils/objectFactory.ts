import { AbsorbableObject } from '../types';

// Object values based on type
const OBJECT_VALUES = {
  star: 10,
  planet: 5,
  asteroid: 2,
};

// Object sizes based on type
const OBJECT_SIZES = {
  star: { minRadius: 15, maxRadius: 25 },
  planet: { minRadius: 10, maxRadius: 18 },
  asteroid: { minRadius: 5, maxRadius: 10 },
};

// Generate a random position within bounds (avoiding center where black hole is)
export const generateRandomPosition = (
  screenWidth: number,
  screenHeight: number,
  centerX: number,
  centerY: number,
  minDistanceFromCenter: number
): { x: number; y: number } => {
  let x: number, y: number, dist: number;
  do {
    x = Math.random() * (screenWidth - 100) + 50;
    y = Math.random() * (screenHeight - 100) + 50;
    dist = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
  } while (dist < minDistanceFromCenter);
  return { x, y };
};

// Create a random absorbable object
export const createRandomObject = (
  screenWidth: number,
  screenHeight: number,
  centerX: number,
  centerY: number
): AbsorbableObject => {
  const types: Array<'star' | 'planet' | 'asteroid'> = ['star', 'planet', 'asteroid'];
  const type = types[Math.floor(Math.random() * types.length)];
  const sizeRange = OBJECT_SIZES[type];
  const radius = Math.random() * (sizeRange.maxRadius - sizeRange.minRadius) + sizeRange.minRadius;
  const pos = generateRandomPosition(screenWidth, screenHeight, centerX, centerY, 150);
  
  return {
    id: `obj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    x: pos.x,
    y: pos.y,
    radius,
    mass: radius * 0.5,
    type,
    value: OBJECT_VALUES[type],
  };
};

// Spawn initial objects for the game
export const spawnInitialObjects = (
  screenWidth: number,
  screenHeight: number,
  centerX: number,
  centerY: number,
  count: number = 20
): AbsorbableObject[] => {
  const objects: AbsorbableObject[] = [];
  for (let i = 0; i < count; i++) {
    objects.push(createRandomObject(screenWidth, screenHeight, centerX, centerY));
  }
  return objects;
};

// Object colors for rendering
export const getObjectColor = (type: 'star' | 'planet' | 'asteroid'): string => {
  switch (type) {
    case 'star':
      return '#FFD700'; // Gold
    case 'planet':
      return '#4A90D9'; // Blue
    case 'asteroid':
      return '#8B7355'; // Brown
    default:
      return '#FFFFFF';
  }
};
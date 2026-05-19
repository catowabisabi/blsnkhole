// Game object types
export interface GameObject {
  id: string;
  x: number;
  y: number;
  radius: number;
  mass: number;
  type: 'star' | 'planet' | 'asteroid' | 'blackhole';
}

export interface BlackHole extends GameObject {
  type: 'blackhole';
  pullRadius: number;
  isPlayer: boolean;
}

export type AIBehavior = 'idle' | 'hunting' | 'fleeing';

export interface AIBlackHole extends GameObject {
  id: string;
  x: number;
  y: number;
  radius: number;
  mass: number;
  pullRadius: number;
  type: 'blackhole';
  isPlayer: false;
  behavior: AIBehavior;
  targetObjectId?: string;
  velocityX: number;
  velocityY: number;
}

export interface AbsorbableObject extends GameObject {
  type: 'star' | 'planet' | 'asteroid';
  value: number;
}

// Physics engine types
export interface Vector2D {
  x: number;
  y: number;
}

// Game state
export interface GameState {
  blackHole: BlackHole;
  aiBlackHoles: AIBlackHole[];
  objects: AbsorbableObject[];
  score: number;
  isPaused: boolean;
  isGameOver: boolean;
}

// Touch/Input
export interface TouchEvent {
  x: number;
  y: number;
  timestamp: number;
}

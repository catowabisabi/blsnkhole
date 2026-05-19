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
  objects: AbsorbableObject[];
  score: number;
  isPaused: boolean;
}

// Touch/Input
export interface TouchEvent {
  x: number;
  y: number;
  timestamp: number;
}
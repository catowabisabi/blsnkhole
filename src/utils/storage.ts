import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  PROGRESS: '@blsnkhole_progress',
};

export interface PlayerProgress {
  level: number;
  highScore: number;
  energy: number;
  upgrades: {
    mass: number;
    pullRadius: number;
    speed: number;
  };
}

const DEFAULT_PROGRESS: PlayerProgress = {
  level: 1,
  highScore: 0,
  energy: 100,
  upgrades: {
    mass: 0,
    pullRadius: 0,
    speed: 0,
  },
};

export const saveProgress = async (progress: PlayerProgress): Promise<void> => {
  try {
    const jsonValue = JSON.stringify(progress);
    await AsyncStorage.setItem(STORAGE_KEYS.PROGRESS, jsonValue);
  } catch (e) {
    console.error('Failed to save progress:', e);
  }
};

export const loadProgress = async (): Promise<PlayerProgress> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (jsonValue != null) {
      return JSON.parse(jsonValue);
    }
    return DEFAULT_PROGRESS;
  } catch (e) {
    console.error('Failed to load progress:', e);
    return DEFAULT_PROGRESS;
  }
};

export const resetProgress = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.PROGRESS);
  } catch (e) {
    console.error('Failed to reset progress:', e);
  }
};

/**
 * API Service para el leaderboard del 2048
 */

import { API_BASE_URL } from './statsApi';

export interface LeaderboardEntry {
  id: number;
  username: string;
  total_score: number;
  best_score: number;
  highest_tile: number;
  games_played: number;
  games_won: number;
}

export interface BestScore {
  id: number;
  score: number;
  highest_tile: number;
  moves_count: number;
  won: boolean;
  created_at: string;
  username: string;
}

export interface UserStats {
  games_played: number;
  total_score: number;
  best_score: number;
  average_score: number;
  highest_tile: number;
  games_won: number;
  total_moves: number;
  average_duration: number;
}

export interface UserStatsResponse {
  stats: UserStats;
  rank: number;
  recentGames: BestScore[];
}

/**
 * Obtener el leaderboard global
 */
export async function getGlobalLeaderboard(
  limit: number = 100,
  offset: number = 0
): Promise<{ leaderboard: LeaderboardEntry[]; total: number }> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/leaderboard2048/global?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Error al obtener el leaderboard');
    }

    return result.data;
  } catch (error) {
    console.error('Error fetching global leaderboard:', error);
    throw error;
  }
}

/**
 * Obtener las mejores puntuaciones individuales
 */
export async function getBestScores(
  limit: number = 50,
  offset: number = 0
): Promise<BestScore[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/leaderboard2048/best-scores?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Error al obtener las mejores puntuaciones');
    }

    return result.data.scores;
  } catch (error) {
    console.error('Error fetching best scores:', error);
    throw error;
  }
}

/**
 * Registrar una nueva puntuación
 */
export async function submitScore(
  playerId: string,
  score: number,
  highestTile: number,
  movesCount: number,
  won: boolean,
  duration: number
): Promise<{ id: number; message: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/leaderboard2048/submit-score`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        playerId,
        score,
        highestTile,
        movesCount,
        won,
        duration,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Error al registrar la puntuación');
    }

    return result.data;
  } catch (error) {
    console.error('Error submitting score:', error);
    throw error;
  }
}

/**
 * Obtener estadísticas de un usuario específico
 */
export async function getUserStats(playerId: string): Promise<UserStatsResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/leaderboard2048/user/${playerId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Error al obtener estadísticas del usuario');
    }

    return result.data;
  } catch (error) {
    console.error('Error fetching user stats:', error);
    throw error;
  }
}

-- ============================================
-- CONFIGURACIÓN SIMPLE DE BASE DE DATOS
-- Chess Stats - Solo tablas (sin stored procedures)
-- ============================================

-- 1. CREAR BASE DE DATOS
CREATE DATABASE IF NOT EXISTS chess_stats 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE chess_stats;

-- ============================================
-- 2. CREAR TABLAS
-- ============================================

-- Tabla: players
CREATE TABLE IF NOT EXISTS players (
    player_id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) UNIQUE,
    password_hash VARCHAR(255),
    avatar_url VARCHAR(255),
    
    -- Estadísticas generales
    total_games INT DEFAULT 0,
    wins INT DEFAULT 0,
    losses INT DEFAULT 0,
    draws INT DEFAULT 0,
    win_rate DECIMAL(5,2) DEFAULT 0.00,
    
    -- Estadísticas PvP
    pvp_games INT DEFAULT 0,
    pvp_wins INT DEFAULT 0,
    pvp_losses INT DEFAULT 0,
    pvp_draws INT DEFAULT 0,
    pvp_win_rate DECIMAL(5,2) DEFAULT 0.00,
    pvp_checkmates INT DEFAULT 0,
    pvp_timeouts INT DEFAULT 0,
    pvp_resignations INT DEFAULT 0,
    
    -- Estadísticas IA
    ai_games INT DEFAULT 0,
    ai_wins INT DEFAULT 0,
    ai_losses INT DEFAULT 0,
    ai_draws INT DEFAULT 0,
    ai_win_rate DECIMAL(5,2) DEFAULT 0.00,
    ai_checkmates INT DEFAULT 0,
    ai_timeouts INT DEFAULT 0,
    ai_resignations INT DEFAULT 0,
    
    -- Tiempo
    total_play_time INT DEFAULT 0,
    average_game_duration INT DEFAULT 0,
    fastest_win INT NULL,
    longest_game INT NULL,
    
    -- Rachas
    current_streak INT DEFAULT 0,
    best_streak INT DEFAULT 0,
    
    -- Rating/ELO
    rating INT DEFAULT 1200,
    peak_rating INT DEFAULT 1200,
    
    -- Metadatos
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_played TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_synced TIMESTAMP NULL,
    country VARCHAR(2),
    
    INDEX idx_rating (rating DESC),
    INDEX idx_username (username),
    INDEX idx_last_played (last_played DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: matches
CREATE TABLE IF NOT EXISTS matches (
    match_id VARCHAR(36) PRIMARY KEY,
    player_id VARCHAR(36) NOT NULL,
    
    -- Información del juego
    mode ENUM('pvp', 'ai') NOT NULL,
    result ENUM('win', 'loss', 'draw') NOT NULL,
    end_reason ENUM('checkmate', 'timeout', 'resignation', 'stalemate', 'draw-agreement', 'insufficient-material') NOT NULL,
    
    -- Detalles de la partida
    player_color ENUM('white', 'black') NOT NULL,
    opponent_name VARCHAR(50),
    opponent_id VARCHAR(36) NULL,
    ai_difficulty TINYINT NULL,
    
    -- Tiempo
    duration INT NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    
    -- Movimientos
    total_moves INT NOT NULL,
    opening_name VARCHAR(100),
    
    -- PGN y FEN
    final_fen TEXT,
    pgn LONGTEXT,
    
    -- Rating
    rating_before INT,
    rating_after INT,
    rating_change INT,
    
    -- Metadatos
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE,
    INDEX idx_player_matches (player_id, end_time DESC),
    INDEX idx_mode (mode),
    INDEX idx_result (result),
    INDEX idx_end_time (end_time DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: leaderboard_cache
CREATE TABLE IF NOT EXISTS leaderboard_cache (
    id INT AUTO_INCREMENT PRIMARY KEY,
    player_id VARCHAR(36) NOT NULL,
    rank_position INT NOT NULL,
    timeframe ENUM('daily', 'weekly', 'monthly', 'all-time') NOT NULL,
    rating INT NOT NULL,
    wins INT NOT NULL,
    total_games INT NOT NULL,
    win_rate DECIMAL(5,2) NOT NULL,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    UNIQUE KEY unique_player_timeframe (player_id, timeframe),
    INDEX idx_rank (timeframe, rank_position),
    INDEX idx_rating (timeframe, rating DESC),
    FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla: sync_log
CREATE TABLE IF NOT EXISTS sync_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    player_id VARCHAR(36) NOT NULL,
    sync_type ENUM('full', 'partial', 'conflict') NOT NULL,
    matches_synced INT DEFAULT 0,
    conflicts_resolved INT DEFAULT 0,
    sync_status ENUM('success', 'partial', 'failed') NOT NULL,
    error_message TEXT NULL,
    sync_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_player_sync (player_id, sync_timestamp DESC),
    FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 3. VERIFICACIÓN
-- ============================================

SELECT '✅ Tablas creadas correctamente' AS Status;
SHOW TABLES;

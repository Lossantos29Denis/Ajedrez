-- ============================================
-- CONFIGURACIÓN COMPLETA DE BASE DE DATOS
-- Chess Stats - Synology NAS MySQL 9.4.0
-- ============================================

-- 1. CREAR BASE DE DATOS
CREATE DATABASE IF NOT EXISTS chess_stats 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE chess_stats;

-- Configuración de sesión para MySQL 9.x
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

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
    total_play_time INT DEFAULT 0, -- en segundos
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
    country VARCHAR(2), -- código de país ISO
    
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
    ai_difficulty TINYINT NULL, -- 1-5
    
    -- Tiempo
    duration INT NOT NULL, -- en segundos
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
-- 3. STORED PROCEDURES (MySQL 9.x compatible)
-- ============================================

-- Drop procedures si existen
DROP PROCEDURE IF EXISTS sp_update_player_stats;
DROP PROCEDURE IF EXISTS sp_rebuild_leaderboard;

DELIMITER $$

CREATE PROCEDURE sp_update_player_stats(
    IN p_player_id VARCHAR(36),
    IN p_mode VARCHAR(10),
    IN p_result VARCHAR(10),
    IN p_duration INT,
    IN p_end_reason VARCHAR(50)
)
BEGIN
    DECLARE current_wins INT DEFAULT 0;
    DECLARE current_games INT DEFAULT 0;
    DECLARE pvp_current_games INT DEFAULT 0;
    DECLARE ai_current_games INT DEFAULT 0;
    
    -- Actualizar totales generales
    UPDATE players SET
        total_games = total_games + 1,
        wins = wins + CASE WHEN p_result = 'win' THEN 1 ELSE 0 END,
        losses = losses + CASE WHEN p_result = 'loss' THEN 1 ELSE 0 END,
        draws = draws + CASE WHEN p_result = 'draw' THEN 1 ELSE 0 END,
        total_play_time = total_play_time + p_duration,
        last_played = CURRENT_TIMESTAMP
    WHERE player_id = p_player_id;
    
    -- Actualizar stats por modo
    IF p_mode = 'pvp' THEN
        UPDATE players SET
            pvp_games = pvp_games + 1,
            pvp_wins = pvp_wins + CASE WHEN p_result = 'win' THEN 1 ELSE 0 END,
            pvp_losses = pvp_losses + CASE WHEN p_result = 'loss' THEN 1 ELSE 0 END,
            pvp_draws = pvp_draws + CASE WHEN p_result = 'draw' THEN 1 ELSE 0 END,
            pvp_checkmates = pvp_checkmates + CASE WHEN p_end_reason = 'checkmate' AND p_result = 'win' THEN 1 ELSE 0 END,
            pvp_timeouts = pvp_timeouts + CASE WHEN p_end_reason = 'timeout' THEN 1 ELSE 0 END,
            pvp_resignations = pvp_resignations + CASE WHEN p_end_reason = 'resignation' THEN 1 ELSE 0 END
        WHERE player_id = p_player_id;
        
        SELECT pvp_wins, pvp_games INTO current_wins, pvp_current_games
        FROM players WHERE player_id = p_player_id;
        
        UPDATE players SET
            pvp_win_rate = CASE WHEN pvp_current_games > 0 THEN (current_wins / pvp_current_games) * 100 ELSE 0 END
        WHERE player_id = p_player_id;
    ELSE
        UPDATE players SET
            ai_games = ai_games + 1,
            ai_wins = ai_wins + CASE WHEN p_result = 'win' THEN 1 ELSE 0 END,
            ai_losses = ai_losses + CASE WHEN p_result = 'loss' THEN 1 ELSE 0 END,
            ai_draws = ai_draws + CASE WHEN p_result = 'draw' THEN 1 ELSE 0 END,
            ai_checkmates = ai_checkmates + CASE WHEN p_end_reason = 'checkmate' AND p_result = 'win' THEN 1 ELSE 0 END,
            ai_timeouts = ai_timeouts + CASE WHEN p_end_reason = 'timeout' THEN 1 ELSE 0 END,
            ai_resignations = ai_resignations + CASE WHEN p_end_reason = 'resignation' THEN 1 ELSE 0 END
        WHERE player_id = p_player_id;
        
        SELECT ai_wins, ai_games INTO current_wins, ai_current_games
        FROM players WHERE player_id = p_player_id;
        
        UPDATE players SET
            ai_win_rate = CASE WHEN ai_current_games > 0 THEN (current_wins / ai_current_games) * 100 ELSE 0 END
        WHERE player_id = p_player_id;
    END IF;
    
    -- Recalcular win rate general
    SELECT wins, total_games INTO current_wins, current_games
    FROM players WHERE player_id = p_player_id;
    
    UPDATE players SET
        win_rate = CASE WHEN current_games > 0 THEN (current_wins / current_games) * 100 ELSE 0 END,
        average_game_duration = CASE WHEN total_games > 0 THEN total_play_time / total_games ELSE 0 END
    WHERE player_id = p_player_id;
    
    -- Actualizar racha
    IF p_result = 'win' THEN
        UPDATE players SET
            current_streak = current_streak + 1,
            best_streak = GREATEST(best_streak, current_streak + 1)
        WHERE player_id = p_player_id;
    ELSE
        UPDATE players SET current_streak = 0
        WHERE player_id = p_player_id;
    END IF;
    
    -- Actualizar fastest_win y longest_game
    IF p_result = 'win' THEN
        UPDATE players SET
            fastest_win = CASE
                WHEN fastest_win IS NULL OR p_duration < fastest_win THEN p_duration
                ELSE fastest_win
            END
        WHERE player_id = p_player_id;
    END IF;
    
    UPDATE players SET
        longest_game = CASE
            WHEN longest_game IS NULL OR p_duration > longest_game THEN p_duration
            ELSE longest_game
        END
    WHERE player_id = p_player_id;
END$$

DELIMITER ;

DELIMITER $$

CREATE PROCEDURE sp_rebuild_leaderboard(IN p_timeframe VARCHAR(20))
BEGIN
    DECLARE v_cutoff_date DATETIME;
    
    -- Determinar fecha de corte
    CASE p_timeframe
        WHEN 'daily' THEN SET v_cutoff_date = DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY);
        WHEN 'weekly' THEN SET v_cutoff_date = DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 WEEK);
        WHEN 'monthly' THEN SET v_cutoff_date = DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 MONTH);
        ELSE SET v_cutoff_date = '1970-01-01 00:00:00';
    END CASE;
    
    -- Limpiar cache anterior
    DELETE FROM leaderboard_cache WHERE timeframe = p_timeframe;
    
    -- Insertar nuevo ranking usando ROW_NUMBER() (MySQL 8.0+)
    INSERT INTO leaderboard_cache (player_id, rank_position, timeframe, rating, wins, total_games, win_rate)
    SELECT 
        player_id,
        ROW_NUMBER() OVER (ORDER BY rating DESC, win_rate DESC) AS rank_position,
        p_timeframe,
        rating,
        wins,
        total_games,
        win_rate
    FROM players
    WHERE last_played >= v_cutoff_date AND total_games > 0
    LIMIT 1000;
END$$

DELIMITER ;

-- ============================================
-- 4. VERIFICACIÓN
-- ============================================

-- Mostrar tablas creadas
SHOW TABLES;

-- Mostrar stored procedures
SHOW PROCEDURE STATUS WHERE Db = 'chess_stats';

SELECT '✅ Base de datos chess_stats configurada correctamente!' AS Status;

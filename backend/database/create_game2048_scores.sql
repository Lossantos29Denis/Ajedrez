-- ============================================
-- Tabla de puntuaciones del juego 2048
-- ============================================

-- Crear tabla de puntuaciones de 2048
CREATE TABLE IF NOT EXISTS game2048_scores (
    id INT PRIMARY KEY AUTO_INCREMENT,
    player_id VARCHAR(36) NOT NULL,
    score INT NOT NULL DEFAULT 0,
    highest_tile INT NOT NULL DEFAULT 0,
    moves_count INT NOT NULL DEFAULT 0,
    won TINYINT(1) NOT NULL DEFAULT 0,
    duration INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE,
    
    INDEX idx_player_id (player_id),
    INDEX idx_score (score DESC),
    INDEX idx_highest_tile (highest_tile DESC),
    INDEX idx_created_at (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Datos de prueba (opcional)
-- ============================================

-- INSERT INTO game2048_scores (player_id, score, highest_tile, moves_count, won, duration)
-- VALUES 
--   ('player-uuid-1', 15420, 2048, 245, 1, 1200),
--   ('player-uuid-1', 8760, 1024, 180, 0, 900),
--   ('player-uuid-2', 22340, 2048, 310, 1, 1500),
--   ('player-uuid-2', 12890, 1024, 220, 0, 1100);

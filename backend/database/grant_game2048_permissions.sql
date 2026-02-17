-- ============================================
-- Otorgar permisos sobre game2048_scores al usuario chess_api
-- ============================================

USE chess_stats;

-- Permisos completos sobre la tabla game2048_scores
GRANT SELECT, INSERT, UPDATE, DELETE ON chess_stats.game2048_scores TO 'chess_api'@'%';

-- Aplicar cambios
FLUSH PRIVILEGES;

-- Verificar permisos
SHOW GRANTS FOR 'chess_api'@'%';

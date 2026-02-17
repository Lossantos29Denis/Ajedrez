-- ============================================
-- PERMISOS PARA USUARIO chess_api
-- ============================================
-- Este usuario se usa en el backend para todas las operaciones de escritura/lectura
-- Reemplaza 'YOUR_APP_HOST' por la IP del servidor backend o '%' temporalmente
-- Reemplaza 'TuPasswordSegura2025' por una contraseña fuerte

-- Eliminar usuario si existe (para recrear)
DROP USER IF EXISTS 'chess_api'@'%';

-- Crear usuario
CREATE USER 'chess_api'@'%' IDENTIFIED BY 'TuPasswordSegura2025';

-- ============================================
-- PERMISOS NECESARIOS
-- ============================================

-- 1. SELECT - Para leer datos
--    Necesario para:
--    - Verificar si jugadores existen
--    - Obtener estadísticas
--    - Leer leaderboard
--    - Consultar historial de partidas
GRANT SELECT ON chess_stats.players TO 'chess_api'@'%';
GRANT SELECT ON chess_stats.matches TO 'chess_api'@'%';
GRANT SELECT ON chess_stats.leaderboard_cache TO 'chess_api'@'%';
GRANT SELECT ON chess_stats.sync_log TO 'chess_api'@'%';

-- 2. INSERT - Para crear registros nuevos
--    Necesario para:
--    - Registrar nuevos jugadores
--    - Guardar nuevas partidas
--    - Insertar en leaderboard_cache
--    - Registrar logs de sincronización
GRANT INSERT ON chess_stats.players TO 'chess_api'@'%';
GRANT INSERT ON chess_stats.matches TO 'chess_api'@'%';
GRANT INSERT ON chess_stats.leaderboard_cache TO 'chess_api'@'%';
GRANT INSERT ON chess_stats.sync_log TO 'chess_api'@'%';

-- 3. UPDATE - Para actualizar estadísticas
--    Necesario para:
--    - Actualizar stats de jugadores después de cada partida
--    - Actualizar timestamps (last_synced, last_played)
--    - Actualizar ratings/elo
--    - Modificar cache del leaderboard
GRANT UPDATE ON chess_stats.players TO 'chess_api'@'%';
GRANT UPDATE ON chess_stats.matches TO 'chess_api'@'%';
GRANT UPDATE ON chess_stats.leaderboard_cache TO 'chess_api'@'%';
GRANT UPDATE ON chess_stats.sync_log TO 'chess_api'@'%';

-- 4. DELETE - Para limpiar cache y datos antiguos
--    Necesario para:
--    - Reconstruir leaderboard_cache (limpia antes de insertar)
--    - Eliminar jugadores (CASCADE elimina sus partidas/logs)
--    - Limpiar logs antiguos de sincronización
GRANT DELETE ON chess_stats.players TO 'chess_api'@'%';
GRANT DELETE ON chess_stats.matches TO 'chess_api'@'%';
GRANT DELETE ON chess_stats.leaderboard_cache TO 'chess_api'@'%';
GRANT DELETE ON chess_stats.sync_log TO 'chess_api'@'%';

-- 5. EXECUTE - Para ejecutar stored procedures
--    Necesario para:
--    - CALL sp_update_player_stats() - actualiza stats después de cada partida
--    - CALL sp_rebuild_leaderboard() - reconstruye el ranking
GRANT EXECUTE ON PROCEDURE chess_stats.sp_update_player_stats TO 'chess_api'@'%';
GRANT EXECUTE ON PROCEDURE chess_stats.sp_rebuild_leaderboard TO 'chess_api'@'%';

-- Aplicar cambios
FLUSH PRIVILEGES;

-- ============================================
-- VERIFICAR PERMISOS
-- ============================================
SHOW GRANTS FOR 'chess_api'@'%';

-- ============================================
-- RESUMEN DE PERMISOS
-- ============================================
-- chess_api tiene acceso COMPLETO (SELECT, INSERT, UPDATE, DELETE, EXECUTE)
-- sobre todas las tablas y stored procedures de chess_stats.
--
-- Este usuario NO tiene permisos para:
-- - CREATE/DROP DATABASE
-- - CREATE/DROP TABLE
-- - ALTER TABLE
-- - CREATE/DROP PROCEDURE
-- - GRANT (no puede dar permisos a otros usuarios)
-- - Acceder a otras bases de datos del sistema
--
-- Para operaciones de solo lectura (endpoints públicos), usa 'chess_reader'
-- que tiene SOLO SELECT sobre vistas públicas (más seguro).

-- 🔧 FIX: Dar permisos EXECUTE al usuario chess_api
-- 
-- ERROR: execute command denied to user 'chess_api'@'%' for routine 'chess_stats.sp_rebuild_leaderboard'
-- 
-- SOLUCIÓN: Ejecutar este script como root/admin en MySQL

USE chess_stats;

-- Dar permisos EXECUTE sobre todos los stored procedures
GRANT EXECUTE ON chess_stats.* TO 'chess_api'@'%';

-- Aplicar cambios
FLUSH PRIVILEGES;

-- ✅ Verificar permisos
SHOW GRANTS FOR 'chess_api'@'%';

-- Deberías ver:
-- GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON `chess_stats`.* TO `chess_api`@`%`

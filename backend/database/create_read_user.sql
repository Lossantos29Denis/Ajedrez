-- create_read_user.sql
-- Script para crear una vista pública y un usuario read-only (chess_reader)
-- Reemplaza YOUR_APP_HOST por la IP/host de la app (o '%' si temporalmente)
-- Reemplaza R3ader!Chess2025 por una contraseña segura que elijas

-- DROP USER si ya existe (opcional)
DROP USER IF EXISTS 'chess_reader'@'YOUR_APP_HOST';

-- Crear vista pública con columnas no sensibles
CREATE OR REPLACE VIEW chess_stats.public_players AS
SELECT
  player_id,
  username,
  avatar_url,
  rating,
  peak_rating,
  wins,
  total_games,
  win_rate,
  last_played,
  created_at
FROM chess_stats.players;

-- Crear el usuario read-only
CREATE USER 'chess_reader'@'YOUR_APP_HOST' IDENTIFIED BY 'R3ader!Chess2025';

-- Otorgar permisos SELECT sobre la vista y la tabla leaderboard_cache
GRANT SELECT ON chess_stats.public_players TO 'chess_reader'@'YOUR_APP_HOST';
GRANT SELECT ON chess_stats.leaderboard_cache TO 'chess_reader'@'YOUR_APP_HOST';

FLUSH PRIVILEGES;

-- Nota: Si quieres restringir columnas adicionales, crea vistas con las columnas exactas
-- y concede SELECT solamente a las vistas.

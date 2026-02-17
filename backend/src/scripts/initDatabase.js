/**
 * Script para inicializar la base de datos MySQL
 * Crea todas las tablas y stored procedures necesarios
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

const initDatabase = async () => {
  let connection;

  try {
    // Conectar sin especificar base de datos
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
    });

    console.log('✅ Connected to MySQL server');

    // Crear base de datos si no existe
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'chess_stats'}`);
    console.log(`✅ Database '${process.env.DB_NAME || 'chess_stats'}' created or already exists`);

    // Usar la base de datos
    await connection.query(`USE ${process.env.DB_NAME || 'chess_stats'}`);

    // ============================================
    // CREAR TABLAS
    // ============================================

    // Tabla: players
    console.log('Creating table: players...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS players (
        player_id VARCHAR(36) PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) UNIQUE,
        password_hash VARCHAR(255),
        avatar_url VARCHAR(255),
        
        total_games INT DEFAULT 0,
        wins INT DEFAULT 0,
        losses INT DEFAULT 0,
        draws INT DEFAULT 0,
        win_rate DECIMAL(5,2) DEFAULT 0.00,
        
        pvp_games INT DEFAULT 0,
        pvp_wins INT DEFAULT 0,
        pvp_losses INT DEFAULT 0,
        pvp_draws INT DEFAULT 0,
        pvp_win_rate DECIMAL(5,2) DEFAULT 0.00,
        pvp_checkmates INT DEFAULT 0,
        pvp_timeouts INT DEFAULT 0,
        pvp_resignations INT DEFAULT 0,
        
        ai_games INT DEFAULT 0,
        ai_wins INT DEFAULT 0,
        ai_losses INT DEFAULT 0,
        ai_draws INT DEFAULT 0,
        ai_win_rate DECIMAL(5,2) DEFAULT 0.00,
        ai_checkmates INT DEFAULT 0,
        ai_timeouts INT DEFAULT 0,
        ai_resignations INT DEFAULT 0,
        
        total_play_time INT DEFAULT 0,
        average_game_duration INT DEFAULT 0,
        fastest_win INT NULL,
        longest_game INT NULL,
        
        current_streak INT DEFAULT 0,
        best_streak INT DEFAULT 0,
        
        rating INT DEFAULT 1200,
        peak_rating INT DEFAULT 1200,
        
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_played TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        last_synced TIMESTAMP NULL,
        country VARCHAR(2),
        
        INDEX idx_rating (rating DESC),
        INDEX idx_username (username),
        INDEX idx_last_played (last_played DESC)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ Table players created');

    // Tabla: matches
    console.log('Creating table: matches...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS matches (
        match_id VARCHAR(36) PRIMARY KEY,
        player_id VARCHAR(36) NOT NULL,
        
        mode ENUM('pvp', 'ai') NOT NULL,
        result ENUM('win', 'loss', 'draw') NOT NULL,
        end_reason ENUM('checkmate', 'timeout', 'resignation', 'stalemate', 'draw-agreement', 'insufficient-material') NOT NULL,
        
        player_color ENUM('white', 'black') NOT NULL,
        opponent_name VARCHAR(50),
        opponent_id VARCHAR(36) NULL,
        ai_difficulty TINYINT NULL,
        
        duration INT NOT NULL,
        start_time TIMESTAMP NOT NULL,
        end_time TIMESTAMP NOT NULL,
        
        total_moves INT NOT NULL,
        opening_name VARCHAR(100),
        
        final_fen TEXT,
        pgn LONGTEXT,
        
        rating_before INT,
        rating_after INT,
        rating_change INT,
        
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        
        FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE,
        INDEX idx_player_matches (player_id, end_time DESC),
        INDEX idx_mode (mode),
        INDEX idx_result (result),
        INDEX idx_end_time (end_time DESC)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ Table matches created');

    // Tabla: leaderboard_cache
    console.log('Creating table: leaderboard_cache...');
    await connection.query(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ Table leaderboard_cache created');

    // Tabla: sync_log
    console.log('Creating table: sync_log...');
    await connection.query(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('✅ Table sync_log created');

    // ============================================
    // STORED PROCEDURES
    // ============================================

    // Drop procedures si existen
    await connection.query('DROP PROCEDURE IF EXISTS sp_update_player_stats');
    await connection.query('DROP PROCEDURE IF EXISTS sp_rebuild_leaderboard');

    console.log('Creating stored procedure: sp_update_player_stats...');
    await connection.query(`
      CREATE PROCEDURE sp_update_player_stats(
        IN p_player_id VARCHAR(36),
        IN p_mode ENUM('pvp', 'ai'),
        IN p_result ENUM('win', 'loss', 'draw'),
        IN p_duration INT,
        IN p_end_reason VARCHAR(50)
      )
      BEGIN
        DECLARE current_wins INT;
        DECLARE current_games INT;
        DECLARE pvp_current_games INT;
        DECLARE ai_current_games INT;
        
        -- Actualizar totales generales
        UPDATE players SET
          total_games = total_games + 1,
          wins = wins + IF(p_result = 'win', 1, 0),
          losses = losses + IF(p_result = 'loss', 1, 0),
          draws = draws + IF(p_result = 'draw', 1, 0),
          total_play_time = total_play_time + p_duration,
          last_played = NOW()
        WHERE player_id = p_player_id;
        
        -- Actualizar stats por modo
        IF p_mode = 'pvp' THEN
          UPDATE players SET
            pvp_games = pvp_games + 1,
            pvp_wins = pvp_wins + IF(p_result = 'win', 1, 0),
            pvp_losses = pvp_losses + IF(p_result = 'loss', 1, 0),
            pvp_draws = pvp_draws + IF(p_result = 'draw', 1, 0),
            pvp_checkmates = pvp_checkmates + IF(p_end_reason = 'checkmate' AND p_result = 'win', 1, 0),
            pvp_timeouts = pvp_timeouts + IF(p_end_reason = 'timeout', 1, 0),
            pvp_resignations = pvp_resignations + IF(p_end_reason = 'resignation', 1, 0)
          WHERE player_id = p_player_id;
          
          SELECT pvp_wins, pvp_games INTO current_wins, pvp_current_games
          FROM players WHERE player_id = p_player_id;
          
          UPDATE players SET
            pvp_win_rate = IF(pvp_current_games > 0, (current_wins / pvp_current_games) * 100, 0)
          WHERE player_id = p_player_id;
        ELSE
          UPDATE players SET
            ai_games = ai_games + 1,
            ai_wins = ai_wins + IF(p_result = 'win', 1, 0),
            ai_losses = ai_losses + IF(p_result = 'loss', 1, 0),
            ai_draws = ai_draws + IF(p_result = 'draw', 1, 0),
            ai_checkmates = ai_checkmates + IF(p_end_reason = 'checkmate' AND p_result = 'win', 1, 0),
            ai_timeouts = ai_timeouts + IF(p_end_reason = 'timeout', 1, 0),
            ai_resignations = ai_resignations + IF(p_end_reason = 'resignation', 1, 0)
          WHERE player_id = p_player_id;
          
          SELECT ai_wins, ai_games INTO current_wins, ai_current_games
          FROM players WHERE player_id = p_player_id;
          
          UPDATE players SET
            ai_win_rate = IF(ai_current_games > 0, (current_wins / ai_current_games) * 100, 0)
          WHERE player_id = p_player_id;
        END IF;
        
        -- Recalcular win rate general
        SELECT wins, total_games INTO current_wins, current_games
        FROM players WHERE player_id = p_player_id;
        
        UPDATE players SET
          win_rate = IF(current_games > 0, (current_wins / current_games) * 100, 0),
          average_game_duration = IF(total_games > 0, total_play_time / total_games, 0)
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
      END
    `);
    console.log('✅ Stored procedure sp_update_player_stats created');

    console.log('Creating stored procedure: sp_rebuild_leaderboard...');
    await connection.query(`
      CREATE PROCEDURE sp_rebuild_leaderboard(IN p_timeframe ENUM('daily', 'weekly', 'monthly', 'all-time'))
      BEGIN
        DECLARE v_cutoff_date DATETIME;
        
        CASE p_timeframe
          WHEN 'daily' THEN SET v_cutoff_date = DATE_SUB(NOW(), INTERVAL 1 DAY);
          WHEN 'weekly' THEN SET v_cutoff_date = DATE_SUB(NOW(), INTERVAL 1 WEEK);
          WHEN 'monthly' THEN SET v_cutoff_date = DATE_SUB(NOW(), INTERVAL 1 MONTH);
          ELSE SET v_cutoff_date = '1970-01-01';
        END CASE;
        
        DELETE FROM leaderboard_cache WHERE timeframe = p_timeframe;
        
        SET @rank := 0;
        INSERT INTO leaderboard_cache (player_id, rank_position, timeframe, rating, wins, total_games, win_rate)
        SELECT 
          player_id,
          @rank := @rank + 1 AS rank_position,
          p_timeframe,
          rating,
          wins,
          total_games,
          win_rate
        FROM players
        WHERE last_played >= v_cutoff_date AND total_games > 0
        ORDER BY rating DESC, win_rate DESC
        LIMIT 1000;
      END
    `);
    console.log('✅ Stored procedure sp_rebuild_leaderboard created');

    console.log('\n✅ Database initialization completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Copy .env.example to .env and configure your database credentials');
    console.log('2. Run: npm run seed (optional - add test data)');
    console.log('3. Run: npm start (start the API server)');

  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// Ejecutar si se llama directamente
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = initDatabase;

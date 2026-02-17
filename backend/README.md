# Chess Stats Backend API

Backend del sistema de estadísticas para la aplicación de ajedrez. Construido con Node.js, Express y MySQL.

## 🚀 Características

- ✅ Sincronización de estadísticas entre dispositivo móvil y servidor
- ✅ Gestión de partidas individuales (PvP y vs IA)
- ✅ Leaderboard global con cache
- ✅ Stored procedures para optimización
- ✅ Rate limiting y seguridad
- ✅ Validación de datos con Joi
- ✅ Arquitectura offline-first

## 📋 Requisitos

- Node.js >= 14.x
- MySQL >= 8.0
- npm o yarn

## 🔧 Instalación

### 1. Clonar e instalar dependencias

```bash
cd backend
npm install
```

### 2. Configurar variables de entorno

Crea un archivo `.env` basado en `.env.example`:

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_password_aqui
DB_NAME=chess_stats

# Security
JWT_SECRET=tu_secret_key_muy_segura_aqui

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS
ALLOWED_ORIGINS=http://localhost:19000,http://localhost:19006

# Logging
LOG_LEVEL=debug
```

### 3. Crear base de datos y tablas

```bash
npm run init-db
```

Esto creará:
- Base de datos `chess_stats`
- 4 tablas: `players`, `matches`, `leaderboard_cache`, `sync_log`
- 2 stored procedures: `sp_update_player_stats`, `sp_rebuild_leaderboard`

### 4. Iniciar servidor

**Desarrollo (con auto-reload):**
```bash
npm run dev
```

**Producción:**
```bash
npm start
```

El servidor estará disponible en `http://localhost:3000`

## 📊 Base de Datos

### Tablas

#### `players`
Almacena información y estadísticas de jugadores.

```sql
- player_id (UUID, PK)
- username, email, password_hash
- total_games, wins, losses, draws, win_rate
- pvp_games, pvp_wins, pvp_losses, pvp_draws, pvp_win_rate
- pvp_checkmates, pvp_timeouts, pvp_resignations
- ai_games, ai_wins, ai_losses, ai_draws, ai_win_rate
- ai_checkmates, ai_timeouts, ai_resignations
- total_play_time, average_game_duration
- fastest_win, longest_game
- current_streak, best_streak
- rating, peak_rating
- created_at, last_played, last_synced
```

#### `matches`
Registra todas las partidas jugadas.

```sql
- match_id (UUID, PK)
- player_id (FK → players)
- mode (pvp|ai)
- result (win|loss|draw)
- end_reason (checkmate|timeout|resignation|...)
- player_color (white|black)
- opponent_name, opponent_id, ai_difficulty
- duration, start_time, end_time
- total_moves, opening_name
- final_fen, pgn
- rating_before, rating_after, rating_change
```

#### `leaderboard_cache`
Cache de rankings para optimizar consultas.

```sql
- id (INT, PK)
- player_id (FK → players)
- rank_position
- timeframe (daily|weekly|monthly|all-time)
- rating, wins, total_games, win_rate
- last_updated
```

#### `sync_log`
Log de sincronizaciones para auditoría.

```sql
- id (BIGINT, PK)
- player_id (FK → players)
- sync_type (full|partial|conflict)
- matches_synced, conflicts_resolved
- sync_status (success|partial|failed)
- error_message, sync_timestamp
```

### Stored Procedures

#### `sp_update_player_stats`
Actualiza automáticamente todas las estadísticas del jugador cuando se registra una nueva partida.

```sql
CALL sp_update_player_stats(
  'player-uuid',
  'pvp',          -- mode
  'win',          -- result
  1800,           -- duration (segundos)
  'checkmate'     -- end_reason
);
```

#### `sp_rebuild_leaderboard`
Reconstruye el cache del leaderboard para un periodo específico.

```sql
CALL sp_rebuild_leaderboard('all-time');
CALL sp_rebuild_leaderboard('weekly');
```

## 🌐 API Endpoints

### Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-20T10:30:00.000Z",
  "uptime": 3600,
  "environment": "development"
}
```

---

### Sincronizar Estadísticas

```http
POST /api/stats/sync
Content-Type: application/json
```

**Body:**
```json
{
  "playerId": "uuid-del-jugador",
  "stats": {
    "totalGames": 100,
    "wins": 60,
    "losses": 30,
    "draws": 10,
    "rating": 1450,
    ...
  },
  "matches": [
    {
      "matchId": "uuid-partida",
      "mode": "pvp",
      "result": "win",
      "endReason": "checkmate",
      "duration": 1800,
      ...
    }
  ],
  "lastSync": "2024-01-20T10:00:00.000Z"
}
```

**Response:**
```json
{
  "success": true,
  "syncedMatches": 5,
  "conflicts": 0,
  "serverStats": { ... },
  "serverMatches": [ ... ],
  "timestamp": "2024-01-20T10:30:00.000Z"
}
```

---

### Registrar Partida

```http
POST /api/stats/matches
Content-Type: application/json
```

**Body:**
```json
{
  "playerId": "uuid-del-jugador",
  "mode": "ai",
  "result": "win",
  "endReason": "checkmate",
  "playerColor": "white",
  "aiDifficulty": 5,
  "duration": 900,
  "startTime": "2024-01-20T10:00:00.000Z",
  "endTime": "2024-01-20T10:15:00.000Z",
  "totalMoves": 40,
  "pgn": "1. e4 e5 2. Nf3...",
  "finalFEN": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR"
}
```

**Response:**
```json
{
  "success": true,
  "matchId": "uuid-generado",
  "message": "Match recorded successfully"
}
```

---

### Obtener Estadísticas de Jugador

```http
GET /api/stats/:playerId
```

**Response:**
```json
{
  "success": true,
  "stats": {
    "player_id": "uuid",
    "username": "Player123",
    "total_games": 100,
    "wins": 60,
    "rating": 1450,
    ...
  }
}
```

---

### Obtener Historial de Partidas

```http
GET /api/stats/:playerId/matches?limit=50&offset=0&mode=pvp
```

**Query Params:**
- `limit`: Número máximo de partidas (default: 100)
- `offset`: Offset para paginación (default: 0)
- `mode`: Filtrar por modo (pvp|ai, opcional)

**Response:**
```json
{
  "success": true,
  "matches": [ ... ],
  "count": 50
}
```

---

### Obtener Leaderboard

```http
GET /api/leaderboard?timeframe=all-time&limit=100
```

**Query Params:**
- `timeframe`: daily | weekly | monthly | all-time (default: all-time)
- `limit`: Número máximo de jugadores (default: 100)

**Response:**
```json
{
  "success": true,
  "leaderboard": [
    {
      "rank_position": 1,
      "player_id": "uuid",
      "username": "ChampionPlayer",
      "rating": 2100,
      "wins": 450,
      "total_games": 500,
      "win_rate": 90.00,
      "current_streak": 15,
      "best_streak": 25,
      "country": "ES"
    },
    ...
  ],
  "timeframe": "all-time",
  "count": 100,
  "cached": true,
  "updatedAt": "2024-01-20T10:30:00.000Z"
}
```

---

### Reconstruir Leaderboard (Admin)

```http
POST /api/leaderboard/rebuild
Content-Type: application/json
```

**Body:**
```json
{
  "timeframe": "weekly"
}
```

---

### Eliminar Datos de Jugador (GDPR)

```http
DELETE /api/stats/:playerId
```

**Response:**
```json
{
  "success": true,
  "message": "Player data deleted successfully"
}
```

## 🔒 Seguridad

- **Helmet**: Headers de seguridad HTTP
- **CORS**: Configurado con whitelist de origins permitidos
- **Rate Limiting**: 100 requests por IP cada 15 minutos
- **Input Validation**: Joi schemas para validar todos los inputs
- **SQL Injection Protection**: Prepared statements en todas las queries
- **Error Handling**: Mensajes genéricos en producción

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Con coverage
npm run test:coverage
```

## 📦 Scripts Disponibles

```bash
npm start          # Iniciar servidor (producción)
npm run dev        # Iniciar con nodemon (desarrollo)
npm run init-db    # Crear base de datos y tablas
npm run seed       # Poblar con datos de prueba
npm test           # Ejecutar tests
```

## 🐛 Debugging

### Verificar conexión a MySQL

```bash
mysql -u root -p
USE chess_stats;
SHOW TABLES;
```

### Ver logs del servidor

En desarrollo, los logs aparecen en consola con formato detallado.

En producción, usar un log aggregator como Winston o Bunyan.

### Probar endpoints con curl

```bash
# Health check
curl http://localhost:3000/health

# Leaderboard
curl http://localhost:3000/api/leaderboard?timeframe=all-time

# Stats de jugador
curl http://localhost:3000/api/stats/tu-player-uuid
```

## 🚀 Deployment

### Docker (Recomendado)

```bash
# Build image
docker build -t chess-stats-api .

# Run container
docker run -p 3000:3000 --env-file .env chess-stats-api
```

### Manual

1. Configurar MySQL en servidor
2. Copiar archivos y ejecutar `npm install --production`
3. Configurar variables de entorno
4. Ejecutar `npm run init-db`
5. Iniciar con `npm start`

### PM2 (Process Manager)

```bash
npm install -g pm2
pm2 start src/server.js --name chess-api
pm2 save
pm2 startup
```

## 📝 Notas Importantes

1. **Cache del Leaderboard**: Se regenera automáticamente cada 10 minutos o al acceder si está vacío
2. **Sincronización**: La app móvil sincroniza cada 5 minutos automáticamente
3. **Conflictos**: Las partidas duplicadas se detectan por `match_id` UUID
4. **Ratings**: El sistema usa un rating base de 1200 (similar a ELO)
5. **Performance**: Los índices están optimizados para queries frecuentes

## 🤝 Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

MIT

## 👥 Autor

Denis - DAM 2n Año - Mobile And Interfaces

---

**¿Necesitas ayuda?** Abre un issue en GitHub o contacta al equipo de desarrollo.

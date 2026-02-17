# 🔐 Permisos Necesarios para Usuario MySQL

## Permisos Requeridos para el Usuario de la Aplicación

Cuando crees el usuario en tu Synology NAS, debe tener los siguientes permisos **ÚNICAMENTE** sobre la base de datos `chess_stats`:

### ✅ Permisos a Otorgar:

```sql
-- Reemplaza 'tu_usuario' y 'tu_password' con tus valores
CREATE USER 'tu_usuario'@'%' IDENTIFIED BY 'tu_password_seguro';

-- Otorgar permisos sobre la base de datos chess_stats
GRANT SELECT, INSERT, UPDATE, DELETE ON chess_stats.* TO 'tu_usuario'@'%';

-- Permitir ejecutar stored procedures
GRANT EXECUTE ON chess_stats.* TO 'tu_usuario'@'%';

-- Aplicar cambios
FLUSH PRIVILEGES;
```

### 📋 Desglose de Permisos:

| Permiso | Para qué se usa | Necesario |
|---------|----------------|-----------|
| **SELECT** | Leer datos (stats, matches, leaderboard) | ✅ Sí |
| **INSERT** | Crear nuevos jugadores y registrar partidas | ✅ Sí |
| **UPDATE** | Actualizar estadísticas y sincronizar | ✅ Sí |
| **DELETE** | Eliminar datos de jugadores (GDPR) | ✅ Sí |
| **EXECUTE** | Ejecutar stored procedures (sp_update_player_stats, sp_rebuild_leaderboard) | ✅ Sí |

### ❌ Permisos NO Necesarios (no otorgar por seguridad):

- **CREATE** - No necesita crear tablas (ya están creadas)
- **DROP** - No necesita eliminar tablas
- **ALTER** - No necesita modificar estructura
- **INDEX** - No necesita crear índices
- **GRANT** - No necesita dar permisos a otros usuarios
- **SUPER** - No necesita privilegios de administrador

---

## 🛡️ Configuración de Seguridad Recomendada

### Opción 1: Usuario con acceso desde cualquier IP (más flexible)
```sql
CREATE USER 'chess_api'@'%' IDENTIFIED BY 'Password_Seguro_2025!';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON chess_stats.* TO 'chess_api'@'%';
FLUSH PRIVILEGES;
```

### Opción 2: Usuario con acceso solo desde IPs específicas (más seguro)
```sql
-- Si tu backend está en una IP fija (ej: 192.168.1.100)
CREATE USER 'chess_api'@'192.168.1.100' IDENTIFIED BY 'Password_Seguro_2025!';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON chess_stats.* TO 'chess_api'@'192.168.1.100';

-- Si usas desde internet con IP dinámica, usa '%'
FLUSH PRIVILEGES;
```

---

## 🔍 Verificar Permisos

Después de crear el usuario, verifica que tiene los permisos correctos:

```sql
-- Ver permisos del usuario
SHOW GRANTS FOR 'tu_usuario'@'%';
```

Deberías ver algo como:
```
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON `chess_stats`.* TO 'tu_usuario'@'%'
```

---

## 📝 Resumen de Configuración

### Paso 1: Ejecutar setup.sql
1. Abre MySQL Workbench
2. Conecta a `nasdenis.synology.me:3306`
3. Abre el archivo `backend/database/setup.sql`
4. Ejecuta el script completo (crea BD, tablas y procedures)

### Paso 2: Crear usuario
1. Ejecuta uno de los comandos CREATE USER de arriba
2. Reemplaza 'tu_usuario' y 'tu_password' con tus valores
3. Ejecuta FLUSH PRIVILEGES

### Paso 3: Configurar .env en backend
1. Copia `.env.example` a `.env`
2. Configura:
   ```env
   DB_HOST=nasdenis.synology.me
   DB_PORT=3306
   DB_USER=tu_usuario_creado
   DB_PASSWORD=tu_password_creado
   DB_NAME=chess_stats
   ```

### Paso 4: Probar conexión
```bash
cd backend
npm install
npm run dev
```

---

## 🚨 Consideraciones Importantes

### Para Synology NAS:

1. **Abrir Puerto 3306**:
   - Panel de Control → Firewall → Reglas → Crear
   - Permitir TCP puerto 3306 desde tus IPs

2. **Habilitar Acceso Remoto MySQL**:
   - Package Center → MariaDB/MySQL → Configuración
   - Habilitar "TCP/IP networking"
   - Puerto: 3306

3. **Seguridad**:
   - Usa contraseñas fuertes (mínimo 16 caracteres)
   - Considera usar VPN si accedes desde internet
   - Habilita SSL/TLS si es posible
   - Haz backups regulares de la base de datos

4. **Performance**:
   - Configura `max_connections` en MySQL (mínimo 100)
   - Ajusta `innodb_buffer_pool_size` según tu RAM

---

## ✅ Checklist Final

- [ ] Script `setup.sql` ejecutado correctamente
- [ ] Usuario MySQL creado con permisos correctos
- [ ] Puerto 3306 abierto en firewall
- [ ] Acceso remoto MySQL habilitado
- [ ] Archivo `.env` configurado en backend
- [ ] Conexión probada con `npm run dev`
- [ ] Endpoint `/health` responde correctamente

---

**Nota**: Guarda el usuario y password en un lugar seguro. Los necesitarás en el archivo `.env` del backend.

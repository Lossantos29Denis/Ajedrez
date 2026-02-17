# 🚀 Script de Despliegue Automático para Synology NAS (Windows PowerShell)
# Este script automatiza el proceso de despliegue del backend desde Windows

# ==========================================
# CONFIGURACIÓN - AJUSTA ESTOS VALORES
# ==========================================

$SYNOLOGY_HOST = "nasdenis.synology.me"
$SYNOLOGY_USER = "admin"
$DEPLOY_PATH = "/volume1/web/chess-backend"
$APP_NAME = "chess-backend"

# ==========================================
# FUNCIONES DE UTILIDAD
# ==========================================

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Write-Error-Custom {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

function Write-Info {
    param([string]$Message)
    Write-Host "ℹ️  $Message" -ForegroundColor Cyan
}

# ==========================================
# FUNCIONES DE DESPLIEGUE
# ==========================================

function Test-SynologyConnection {
    Write-Info "Verificando conexión con Synology..."
    
    try {
        $result = ssh -o ConnectTimeout=5 "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "echo 'OK'" 2>&1
        if ($result -eq "OK") {
            Write-Success "Conexión establecida con ${SYNOLOGY_HOST}"
            return $true
        }
    }
    catch {
        Write-Error-Custom "No se pudo conectar con ${SYNOLOGY_HOST}"
        Write-Warning "Verifica que SSH esté habilitado en Synology"
        return $false
    }
    
    return $false
}

function New-SynologyDirectories {
    Write-Info "Creando estructura de directorios en Synology..."
    
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" @"
sudo mkdir -p ${DEPLOY_PATH}/{src,logs}
sudo chown -R ${SYNOLOGY_USER}:users ${DEPLOY_PATH}
"@
    
    Write-Success "Directorios creados correctamente"
}

function Send-BackendFiles {
    Write-Info "Preparando archivos para subir..."
    
    # Crear directorio temporal
    $tempDir = "$env:TEMP\chess-backend-deploy"
    if (Test-Path $tempDir) {
        Remove-Item -Recurse -Force $tempDir
    }
    New-Item -ItemType Directory -Path $tempDir | Out-Null
    
    # Copiar archivos necesarios
    Copy-Item -Recurse "src" "$tempDir\src"
    Copy-Item "package.json" "$tempDir\"
    Copy-Item "package-lock.json" "$tempDir\" -ErrorAction SilentlyContinue
    
    # Comprimir
    $zipFile = "$env:TEMP\backend-deploy.zip"
    if (Test-Path $zipFile) {
        Remove-Item $zipFile
    }
    
    Write-Info "Comprimiendo archivos..."
    Compress-Archive -Path "$tempDir\*" -DestinationPath $zipFile
    
    Write-Success "Archivos comprimidos"
    
    # Subir a Synology
    Write-Info "Subiendo archivos a Synology (esto puede tardar)..."
    scp $zipFile "${SYNOLOGY_USER}@${SYNOLOGY_HOST}:${DEPLOY_PATH}/backend-deploy.zip"
    
    # Descomprimir en Synology
    Write-Info "Descomprimiendo archivos en Synology..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" @"
cd ${DEPLOY_PATH}
unzip -o backend-deploy.zip
rm backend-deploy.zip
"@
    
    # Limpiar archivos temporales
    Remove-Item -Recurse -Force $tempDir
    Remove-Item $zipFile
    
    Write-Success "Archivos subidos correctamente"
}

function Install-NodeDependencies {
    Write-Info "Instalando dependencias de Node.js..."
    
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" @"
cd ${DEPLOY_PATH}
npm install --production
"@
    
    Write-Success "Dependencias instaladas"
}

function Test-PM2Installation {
    Write-Info "Verificando PM2..."
    
    $result = ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "which pm2" 2>&1
    
    if ($result -match "pm2") {
        Write-Success "PM2 está instalado"
        return $true
    }
    else {
        Write-Warning "PM2 no está instalado"
        Write-Info "Instalando PM2..."
        
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "sudo npm install -g pm2"
        
        Write-Success "PM2 instalado"
        return $true
    }
}

function New-PM2Config {
    Write-Info "Creando configuración de PM2..."
    
    $pm2Config = @"
module.exports = {
  apps: [{
    name: 'chess-backend',
    script: './src/server.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
"@
    
    # Crear archivo local temporal
    $tempConfig = "$env:TEMP\ecosystem.config.js"
    $pm2Config | Out-File -FilePath $tempConfig -Encoding UTF8
    
    # Subir a Synology
    scp $tempConfig "${SYNOLOGY_USER}@${SYNOLOGY_HOST}:${DEPLOY_PATH}/ecosystem.config.js"
    
    Remove-Item $tempConfig
    
    Write-Success "Configuración PM2 creada"
}

function Start-BackendServer {
    Write-Info "Iniciando servidor con PM2..."
    
    # Verificar si ya está corriendo
    $isRunning = ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 list | grep -q ${APP_NAME}; echo `$?"
    
    if ($isRunning -eq "0") {
        Write-Info "El servidor ya está corriendo. Reiniciando..."
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "cd ${DEPLOY_PATH} && pm2 restart ${APP_NAME}"
    }
    else {
        Write-Info "Iniciando servidor por primera vez..."
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" @"
cd ${DEPLOY_PATH}
pm2 start ecosystem.config.js
pm2 save
pm2 startup
"@
    }
    
    Write-Success "Servidor iniciado"
}

function Test-BackendServer {
    Write-Info "Verificando estado del servidor..."
    Start-Sleep -Seconds 2
    
    # Verificar PM2
    Write-Info "Estado PM2:"
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 list"
    
    # Verificar health endpoint
    Write-Info "Probando endpoint de salud..."
    try {
        $response = Invoke-RestMethod -Uri "http://${SYNOLOGY_HOST}:3000/health" -TimeoutSec 5
        Write-Success "Servidor respondiendo correctamente"
        $response | ConvertTo-Json
    }
    catch {
        Write-Warning "No se pudo conectar al servidor. Verifica los logs:"
        Write-Info "ssh ${SYNOLOGY_USER}@${SYNOLOGY_HOST} 'pm2 logs ${APP_NAME}'"
    }
}

function Show-ServerLogs {
    Write-Info "Mostrando logs del servidor (Ctrl+C para salir)..."
    ssh -t "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 logs ${APP_NAME}"
}

function Show-ServerStatus {
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 list && pm2 info ${APP_NAME}"
}

function Stop-BackendServer {
    Write-Info "Deteniendo servidor..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 stop ${APP_NAME}"
    Write-Success "Servidor detenido"
}

function Start-BackendServerOnly {
    Write-Info "Iniciando servidor..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 start ${APP_NAME}"
    Write-Success "Servidor iniciado"
}

# ==========================================
# FUNCIONES DE MENÚ
# ==========================================

function Invoke-FullDeploy {
    Write-Host ""
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host "🚀 DESPLIEGUE COMPLETO" -ForegroundColor Cyan
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host ""
    
    if (-not (Test-SynologyConnection)) {
        return
    }
    
    New-SynologyDirectories
    Send-BackendFiles
    Install-NodeDependencies
    Test-PM2Installation
    New-PM2Config
    Start-BackendServer
    Test-BackendServer
    
    Write-Host ""
    Write-Success "¡Despliegue completado exitosamente!"
    Write-Host ""
    Write-Host "📝 Próximos pasos:" -ForegroundColor Yellow
    Write-Host "   1. Verifica que el archivo .env esté configurado correctamente"
    Write-Host "   2. Prueba el API: Invoke-RestMethod http://${SYNOLOGY_HOST}:3000/health"
    Write-Host "   3. Ver logs: ssh ${SYNOLOGY_USER}@${SYNOLOGY_HOST} 'pm2 logs ${APP_NAME}'"
    Write-Host ""
}

function Invoke-QuickDeploy {
    Write-Host ""
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host "⚡ DESPLIEGUE RÁPIDO" -ForegroundColor Cyan
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host ""
    
    if (-not (Test-SynologyConnection)) {
        return
    }
    
    Send-BackendFiles
    
    Write-Info "Reiniciando servidor..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "cd ${DEPLOY_PATH} && pm2 restart ${APP_NAME}"
    
    Test-BackendServer
    
    Write-Host ""
    Write-Success "¡Actualización completada!"
}

function Show-Menu {
    Write-Host ""
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host "🚀 Despliegue Chess Backend" -ForegroundColor Yellow
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host "1. Despliegue completo (recomendado para primera vez)"
    Write-Host "2. Solo subir archivos y reiniciar"
    Write-Host "3. Solo reinstalar dependencias"
    Write-Host "4. Ver logs del servidor"
    Write-Host "5. Ver estado del servidor"
    Write-Host "6. Detener servidor"
    Write-Host "7. Iniciar servidor"
    Write-Host "8. Salir"
    Write-Host "==================================" -ForegroundColor Cyan
    Write-Host ""
}

# ==========================================
# MAIN
# ==========================================

# Verificar que estamos en el directorio correcto
if (-not (Test-Path "src/server.js")) {
    Write-Error-Custom "Error: Debes ejecutar este script desde la carpeta backend/"
    Write-Info "cd backend"
    Write-Info ".\deploy-synology.ps1"
    exit 1
}

# Menú principal
while ($true) {
    Show-Menu
    $option = Read-Host "Selecciona una opción"
    
    switch ($option) {
        "1" {
            Invoke-FullDeploy
        }
        "2" {
            Invoke-QuickDeploy
        }
        "3" {
            if (Test-SynologyConnection) {
                Install-NodeDependencies
            }
        }
        "4" {
            if (Test-SynologyConnection) {
                Show-ServerLogs
            }
        }
        "5" {
            if (Test-SynologyConnection) {
                Show-ServerStatus
            }
        }
        "6" {
            if (Test-SynologyConnection) {
                Stop-BackendServer
            }
        }
        "7" {
            if (Test-SynologyConnection) {
                Start-BackendServerOnly
            }
        }
        "8" {
            Write-Info "¡Hasta luego!"
            exit 0
        }
        default {
            Write-Error-Custom "Opción no válida"
        }
    }
    
    Write-Host ""
    Read-Host "Presiona Enter para continuar"
}

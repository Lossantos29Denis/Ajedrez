#!/bin/bash

# 🚀 Script de Despliegue Automático para Synology NAS
# Este script automatiza el proceso de despliegue del backend

set -e  # Salir si hay errores

# ==========================================
# CONFIGURACIÓN - AJUSTA ESTOS VALORES
# ==========================================

SYNOLOGY_HOST="nasdenis.synology.me"
SYNOLOGY_USER="admin"
DEPLOY_PATH="/volume1/web/chess-backend"
APP_NAME="chess-backend"

# ==========================================
# COLORES PARA OUTPUT
# ==========================================

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

echo_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

echo_error() {
    echo -e "${RED}❌ $1${NC}"
}

echo_info() {
    echo -e "ℹ️  $1"
}

# ==========================================
# FUNCIONES
# ==========================================

check_connection() {
    echo_info "Verificando conexión con Synology..."
    if ssh -o ConnectTimeout=5 "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "echo 'Connection OK'" &> /dev/null; then
        echo_success "Conexión establecida con ${SYNOLOGY_HOST}"
        return 0
    else
        echo_error "No se pudo conectar con ${SYNOLOGY_HOST}"
        echo_warning "Verifica que SSH esté habilitado en Synology"
        return 1
    fi
}

create_directories() {
    echo_info "Creando estructura de directorios en Synology..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" << EOF
        sudo mkdir -p ${DEPLOY_PATH}/{src,logs}
        sudo chown -R ${SYNOLOGY_USER}:users ${DEPLOY_PATH}
        echo "Directorios creados"
EOF
    echo_success "Directorios creados correctamente"
}

upload_files() {
    echo_info "Comprimiendo archivos del backend..."
    
    # Crear archivo temporal con archivos a incluir
    tar -czf backend-deploy.tar.gz \
        --exclude='node_modules' \
        --exclude='.git' \
        --exclude='*.log' \
        --exclude='.env' \
        src/ package.json package-lock.json
    
    echo_success "Archivos comprimidos"
    
    echo_info "Subiendo archivos a Synology..."
    scp backend-deploy.tar.gz "${SYNOLOGY_USER}@${SYNOLOGY_HOST}:${DEPLOY_PATH}/"
    
    echo_info "Descomprimiendo archivos en Synology..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" << EOF
        cd ${DEPLOY_PATH}
        tar -xzf backend-deploy.tar.gz
        rm backend-deploy.tar.gz
        echo "Archivos descomprimidos"
EOF
    
    # Limpiar archivo temporal local
    rm backend-deploy.tar.gz
    
    echo_success "Archivos subidos correctamente"
}

install_dependencies() {
    echo_info "Instalando dependencias de Node.js..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" << EOF
        cd ${DEPLOY_PATH}
        npm install --production
EOF
    echo_success "Dependencias instaladas"
}

check_pm2() {
    echo_info "Verificando PM2..."
    if ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "which pm2" &> /dev/null; then
        echo_success "PM2 está instalado"
        return 0
    else
        echo_warning "PM2 no está instalado"
        echo_info "Instalando PM2..."
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "sudo npm install -g pm2"
        echo_success "PM2 instalado"
        return 0
    fi
}

create_pm2_config() {
    echo_info "Creando configuración de PM2..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" << 'EOF'
cat > /volume1/web/chess-backend/ecosystem.config.js << 'EOFINNER'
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
EOFINNER
EOF
    echo_success "Configuración PM2 creada"
}

start_server() {
    echo_info "Iniciando servidor con PM2..."
    
    # Verificar si ya está corriendo
    if ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 list | grep -q ${APP_NAME}"; then
        echo_info "El servidor ya está corriendo. Reiniciando..."
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "cd ${DEPLOY_PATH} && pm2 restart ${APP_NAME}"
    else
        echo_info "Iniciando servidor por primera vez..."
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "cd ${DEPLOY_PATH} && pm2 start ecosystem.config.js"
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 save"
        ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 startup" || true
    fi
    
    echo_success "Servidor iniciado"
}

check_server() {
    echo_info "Verificando estado del servidor..."
    sleep 2
    
    # Verificar PM2
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 list"
    
    # Verificar health endpoint
    echo_info "Probando endpoint de salud..."
    if curl -s "http://${SYNOLOGY_HOST}:3000/health" > /dev/null; then
        echo_success "Servidor respondiendo correctamente"
        curl "http://${SYNOLOGY_HOST}:3000/health"
    else
        echo_warning "No se pudo conectar al servidor. Verifica los logs:"
        echo_info "ssh ${SYNOLOGY_USER}@${SYNOLOGY_HOST} 'pm2 logs ${APP_NAME}'"
    fi
}

# ==========================================
# MENÚ PRINCIPAL
# ==========================================

show_menu() {
    echo ""
    echo "=================================="
    echo "🚀 Despliegue Chess Backend"
    echo "=================================="
    echo "1. Despliegue completo (recomendado para primera vez)"
    echo "2. Solo subir archivos y reiniciar"
    echo "3. Solo reinstalar dependencias"
    echo "4. Ver logs del servidor"
    echo "5. Ver estado del servidor"
    echo "6. Detener servidor"
    echo "7. Iniciar servidor"
    echo "8. Salir"
    echo "=================================="
    echo -n "Selecciona una opción: "
}

full_deploy() {
    echo ""
    echo "=================================="
    echo "🚀 DESPLIEGUE COMPLETO"
    echo "=================================="
    
    check_connection || exit 1
    create_directories
    upload_files
    install_dependencies
    check_pm2
    create_pm2_config
    start_server
    check_server
    
    echo ""
    echo_success "¡Despliegue completado exitosamente!"
    echo ""
    echo "📝 Próximos pasos:"
    echo "   1. Verifica que el archivo .env esté configurado correctamente"
    echo "   2. Prueba el API: curl http://${SYNOLOGY_HOST}:3000/health"
    echo "   3. Ver logs: ssh ${SYNOLOGY_USER}@${SYNOLOGY_HOST} 'pm2 logs ${APP_NAME}'"
    echo ""
}

quick_deploy() {
    echo ""
    echo "=================================="
    echo "⚡ DESPLIEGUE RÁPIDO"
    echo "=================================="
    
    check_connection || exit 1
    upload_files
    
    echo_info "Reiniciando servidor..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "cd ${DEPLOY_PATH} && pm2 restart ${APP_NAME}"
    
    check_server
    
    echo ""
    echo_success "¡Actualización completada!"
}

reinstall_deps() {
    echo_info "Reinstalando dependencias..."
    check_connection || exit 1
    install_dependencies
    echo_success "Dependencias reinstaladas"
}

view_logs() {
    echo_info "Mostrando logs del servidor (Ctrl+C para salir)..."
    ssh -t "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 logs ${APP_NAME}"
}

view_status() {
    check_connection || exit 1
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 list && pm2 info ${APP_NAME}"
}

stop_server() {
    check_connection || exit 1
    echo_info "Deteniendo servidor..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 stop ${APP_NAME}"
    echo_success "Servidor detenido"
}

start_server_only() {
    check_connection || exit 1
    echo_info "Iniciando servidor..."
    ssh "${SYNOLOGY_USER}@${SYNOLOGY_HOST}" "pm2 start ${APP_NAME}"
    echo_success "Servidor iniciado"
}

# ==========================================
# MAIN
# ==========================================

# Si se pasa argumento, ejecutar directamente
if [ $# -eq 1 ]; then
    case $1 in
        full|1)
            full_deploy
            ;;
        quick|2)
            quick_deploy
            ;;
        deps|3)
            reinstall_deps
            ;;
        logs|4)
            view_logs
            ;;
        status|5)
            view_status
            ;;
        stop|6)
            stop_server
            ;;
        start|7)
            start_server_only
            ;;
        *)
            echo_error "Opción no válida"
            exit 1
            ;;
    esac
    exit 0
fi

# Si no hay argumentos, mostrar menú interactivo
while true; do
    show_menu
    read -r option
    
    case $option in
        1)
            full_deploy
            ;;
        2)
            quick_deploy
            ;;
        3)
            reinstall_deps
            ;;
        4)
            view_logs
            ;;
        5)
            view_status
            ;;
        6)
            stop_server
            ;;
        7)
            start_server_only
            ;;
        8)
            echo_info "¡Hasta luego!"
            exit 0
            ;;
        *)
            echo_error "Opción no válida"
            ;;
    esac
    
    echo ""
    read -p "Presiona Enter para continuar..."
done

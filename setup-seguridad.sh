#!/bin/bash

# =======================================================
# SCRIPT DE SEGURIDAD PERIMETRAL - ONPE VEP
# Servidor Central: 192.168.100.15
# =======================================================

echo "🛡️ Aplicando reglas de red en Ubuntu Server..."

# 1. Resetear UFW y denegar todo por defecto
sudo ufw --force reset
sudo ufw default deny incoming
sudo ufw default allow outgoing

# 2. SSH (Puerto 22) - SOLO para Laptop de Mesa y Administradores
echo "🔑 Restringiendo SSH (Puerto 22)..."
sudo ufw allow from 192.168.100.10 to any port 22 proto tcp
sudo ufw allow from 192.168.100.11 to any port 22 proto tcp
sudo ufw allow from 192.168.100.12 to any port 22 proto tcp
sudo ufw allow from 192.168.100.13 to any port 22 proto tcp

# 3. Base de Datos MySQL (Puerto 3306) - SOLO Administradores / DBA
echo "🗄️ Aislando MySQL (Puerto 3306)..."
sudo ufw allow from 192.168.100.11 to any port 3306 proto tcp
sudo ufw allow from 192.168.100.12 to any port 3306 proto tcp
sudo ufw allow from 192.168.100.13 to any port 3306 proto tcp

# 4. Web Frontend (5173) y Backend API (5000)
# Permitir acceso general a la red para que carguen la web y emitan peticiones
echo "🌐 Habilitando accesos Web (5173 y 5000)..."
sudo ufw allow 5173/tcp
sudo ufw allow 5000/tcp

# 5. Activar Firewall
sudo ufw --force enable

echo "=========================================="
echo "✅ FIREWALL CONFIGURADO Y ACTIVO"
echo "=========================================="
sudo ufw status verbose
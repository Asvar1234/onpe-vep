# 🛡️ Guía de Nuevas Funcionalidades e Implementaciones de Seguridad ONPE VEP

Este documento contiene **únicamente** los nuevos cambios y módulos de seguridad implementados en el sistema VEP de la ONPE.

---

## 1. ⏱️ Respaldos Automáticos Periódicos (Cron Scheduler)

### 📌 Descripción
Mecanismo de continuidad operativa que ejecuta hot backups incrementales periódicos en segundo plano sin interrumpir el proceso de votación ni bloquear las consultas de la mesa.

### 🛠️ Implementación Técnica
* **Programador en Segundo Plano (`backend/server.js`):**
  * Temporizador nativo (`setInterval`) en Node.js que genera volcados `.sql` automáticamente según la frecuencia programada.
  * Inyección automática en la tabla `backups` y registro inmutable en `auditoria` bajo la acción `GENERAR_BACKUP_AUTOMATICO`.
* **Endpoints REST de Configuración:**
  * `GET /api/backups/config`: Retorna el estado del programador (activo/inactivo, frecuencia en minutos y timestamp de la próxima ejecución).
  * `POST /api/backups/config`: Permite habilitar/deshabilitar o ajustar el intervalo (15 min en jornada activa, 30 min o 60 min ordinario).
* **Panel de Control del DBA (`frontend/src/pages/seguridad/Backups.jsx`):**
  * Tarjeta interactiva **"⏱️ Respaldos Automáticos Periódicos (Cron Scheduler)"** con indicador dinámico de estado (`🟢 ACTIVO (Cada 15 min)`).

---

## 2. 🔑 Tokens Efímeros Criptográficos JWT (Expiración 3 Minutos)

### 📌 Descripción
Sustitución de la autorización de DNI en texto plano por **Tokens JWT Efímeros (HS256)** firmados digitalmente. Cada credencial de voto tiene un tiempo de vida estricto de **3 minutos (180 segundos)** para evitar la suplantación de identidad o la reutilización de autorizaciones vencidas.

### 🛠️ Implementación Técnica
* **Motor Criptográfico Nativo (`backend/server.js`):**
  * `generateEphemeralToken(payload, 180)`: Emite un token JWT con cabecera `HS256`, cuerpo `{ dni, mesa: 1, exp }` y firma digital HMAC-SHA256 con clave secreta del servidor.
  * `verifyEphemeralToken(token)`: Valida la firma del token y comprueba si `Date.now() < exp`.
* **Flujo de Autorización y Sufragio:**
  1. **Mesa VEP (`POST /api/padron/autorizar`):** Retorna el token JWT generado junto con el tiempo restante.
  2. **Cabina VEP (`GET /api/padron/validar-cabina/:dni`):** Comprueba la firma y la fecha de expiración. Si han transcurrido más de 3 minutos, revoca el token e inhabilita la cédula con la alerta: `"ACCESO DENEGADO: Credencial JWT expirada (Superó el límite de 3 minutos)"`.
  3. **Emisión de Voto (`POST /api/votos/votar`):** Valida la presencia del JWT activo antes de insertar el voto anónimo y lo destruye de la memoria inmediatamente tras su uso.
* **Interfaz de Usuario (`frontend/src/pages/campo/MesaVep.jsx`):**
  * Muestra el token JWT firmado (`eyJhbGci...`) y un **contador regresivo en tiempo real de 3:00 minutos**.

---

## 3. 🛡️ Reglas de Firewall y Seguridad Perimetral (`setup-seguridad.sh` & Middleware)

### 📌 Script de Firewall de Red (`setup-seguridad.sh`)
Script de automatización en bash para configurar el firewall UFW en el servidor central (**192.168.100.15**):

```bash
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
```

### 🔒 Middleware de Aislamiento de Cabina VEP (`IP: 192.168.100.20`)
Middleware en `backend/server.js` que inspecciona la IP de origen del cliente:
* **Si la IP es `192.168.100.20` (Cabina VEP):**
  * **Permitidos:** `GET /api/candidatos`, `GET /api/padron/validar-cabina/:dni` y `POST /api/votos/votar`.
  * **Bloqueados:** Cualquier intento de llamar a otros endpoints es rechazado inmediatamente con `403 Forbidden`:
    `"ACCESO RESTRINGIDO POR SEGURIDAD PERIMETRAL: El terminal Cabina (192.168.100.20) solo tiene permitido interactuar con el módulo de sufragio electrónico."`
  * **Auditoría:** Todo bloqueo genera un registro inmutable en `auditoria` bajo la acción `INTRUSION_CABINA_BLOQUEADA`.

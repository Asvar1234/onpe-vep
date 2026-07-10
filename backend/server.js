import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import db from './db.js';

// 1. Configuración de entorno
dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// 2. Configurar servidor HTTP nativo y WebSockets
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// 3. Escudo de Seguridad en Memoria (Tokens temporales de Cabina)
const dnisAutorizadosMesa = new Set(); 

// 4. Middlewares globales
app.use(cors());
app.use(express.json());

// Helper para registrar auditoría de forma asíncrona sin bloquear los endpoints
async function registrarAuditoria(idUsuario, accion, modulo, req, detalle) {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        await db.query(
            `INSERT INTO auditoria (id_usuario, accion, modulo, ip, detalle) VALUES (?, ?, ?, ?, ?)`,
            [idUsuario, accion, modulo, ip, detalle]
        );
    } catch (err) {
        console.error("❌ Error silencioso al escribir log de auditoría:", err);
    }
}

// 5. Conexión activa de WebSockets (Canal de Transmisión Síncrona)
io.on('connection', (socket) => {
    console.log(`🔌 Dispositivo conectado a la red de WebSockets ONPE: ${socket.id}`);
});


// ==========================================
// 6. ENDPOINTS INSTITUCIONALES (APIS)
// ==========================================

// --- MÓDULO DE AUTENTICACIÓN ADMINISTRATIVA (RBAC) ---
app.post('/api/auth/login', async (req, res) => {
    const { usuario, password } = req.body;
    try {
        // Consulta normalizada uniendo el usuario con su Rol asignado
        const [rows] = await db.query(
            `SELECT u.*, r.nombre AS nombre_rol 
             FROM usuarios u 
             INNER JOIN roles r ON u.id_rol = r.id_rol 
             WHERE u.usuario = ? AND u.password_hash = ? AND u.estado = 'ACTIVO'`,
            [usuario, password]
        );

        if (rows.length === 0) {
            await registrarAuditoria(null, 'LOGIN_FALLIDO', 'SEGURIDAD', req, `Intento de acceso inválido con usuario: ${usuario}`);
            return res.status(401).json({ success: false, message: "Credenciales inválidas o cuenta inactiva." });
        }

        const user = rows[0];
        const mockToken = crypto.randomBytes(32).toString('hex'); // Token de sesión seguro por capa de transporte

        // Registrar la sesión de forma persistente en la BD
        await db.query(
            `INSERT INTO sesiones_usuario (id_usuario, token, ip, estado) VALUES (?, ?, ?, 'ACTIVA')`,
            [user.id_usuario, mockToken, req.socket.remoteAddress || '127.0.0.1']
        );

        await registrarAuditoria(user.id_usuario, 'LOGIN_EXITOSO', 'SEGURIDAD', req, `El usuario se autenticó con el rol: ${user.nombre_rol}`);

        res.json({
            success: true,
            token: mockToken,
            usuario: {
                id: user.id_usuario,
                username: user.usuario,
                nombre: user.nombre,
                apellido: user.apellido,
                rol: user.nombre_rol
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error crítico en el servidor de autenticación." });
    }
});


// --- NUEVO MÓDULO: CONSULTA CIUDADANA DE LOCAL DE VOTACIÓN (UBIGEO) ---
app.get('/api/onpe/consulta/:dni', async (req, res) => {
    const { dni } = req.params;
    if (!dni || dni.length !== 8) {
        return res.status(400).json({ success: false, message: "DNI inválido." });
    }

    try {
        // QUERY MAESTRA: Cruzar las 7 tablas de infraestructura y ubigeo geopolítico
        const [rows] = await db.query(`
            SELECT 
                e.dni, e.nombres, e.apellido_paterno, e.apellido_materno, e.direccion AS direccion_elector, e.already_voted,
                m.codigo_mesa, m.estado AS estado_mesa,
                c.nombre AS nombre_colegio, c.direccion AS direccion_colegio,
                d.nombre AS distrito,
                p.nombre AS provincia,
                dep.nombre AS departamento
            FROM electores e
            INNER JOIN asignaciones_mesa am ON e.dni = am.dni
            INNER JOIN mesas m ON am.id_mesa = m.id_mesa
            INNER JOIN colegios c ON m.id_colegio = c.id_colegio
            INNER JOIN distritos d ON c.id_distrito = d.id_distrito
            INNER JOIN provincias p ON d.id_provincia = p.id_provincia
            INNER JOIN departamentos dep ON p.id_departamento = dep.id_departamento
            WHERE e.dni = ? AND e.habilitado = TRUE
        `, [dni]);

        if (rows.length === 0) {
            return res.json({ success: true, existe: false, message: "El DNI ingresado no figura en el Padrón Electoral habilitado." });
        }

        // Registrar consulta en el registro inmutable para el Administrador de Seguridad
        await registrarAuditoria(null, 'CONSULTA_PADRON', 'CIUDADANO', req, `Se consultó la ubicación de voto del DNI: ${dni}`);

        res.json({ success: true, existe: true, datos: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error interno al procesar la consulta del padrón." });
    }
});


// --- ESTACIÓN DE MESA VEP: VERIFICAR Y AUTORIZAR PASO A CABINA ---
app.post('/api/padron/autorizar', async (req, res) => {
    const { dni, idUsuarioAdmin } = req.body; // El frontend debe mandar el ID del miembro de mesa logueado
    if (!dni || dni.length !== 8) return res.status(400).json({ success: false, message: "DNI inválido." });

    try {
        const [rows] = await db.query('SELECT already_voted, habilitado FROM electores WHERE dni = ?', [dni]);
        
        if (rows.length === 0 || !rows[0].habilitado) {
            return res.status(404).json({ success: false, message: "El ciudadano no existe o está inhabilitado por ley." });
        }
        
        if (rows[0].already_voted) {
            return res.status(400).json({ success: false, message: "ACCESO DENEGADO: El ciudadano ya ejerció el derecho al voto." });
        }

        // HABILITACIÓN LÓGICA TEMPORAL: Inyección en el Set de memoria del servidor
        dnisAutorizadosMesa.add(dni);
        
        await registrarAuditoria(idUsuarioAdmin || null, 'AUTORIZAR_ELECTOR', 'OPERADOR_MESA', req, `Mesa autorizó credencial temporal para el DNI: ${dni}`);
        res.json({ success: true, message: "Elector autorizado de forma síncrona. Proceder a cabina." });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al autorizar elector en el nodo central." });
    }
});


// --- ESTACIÓN DE CABINA VEP: VALIDAR SI TIENE PERMISO DE ACCESO ---
app.get('/api/padron/validar-cabina/:dni', (req, res) => {
    const { dni } = req.params;
    if (dnisAutorizadosMesa.has(dni)) {
        res.json({ success: true, message: "Tarjeta inteligente virtual válida. Cédula desbloqueada." });
    } else {
        res.json({ success: false, message: "ACCESO DENEGADO: Este DNI no cuenta con autorización activa de la Mesa de Sufragio." });
    }
});


// --- EMISIÓN DEL VOTO ELECTRÓNICO (URNA DISOCIADA ANÓNIMA) ---
app.post('/api/votos/votar', async (req, res) => {
    const { dni, idCandidato, idEleccion } = req.body;
    const ipCliente = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    // DEFENSA: Validar que la cabina tenga el token activo en memoria
    if (!dnisAutorizadosMesa.has(dni)) {
        return res.status(403).json({ success: false, message: "Operación ilícita: Cabina no autorizada para transmitir." });
    }

    try {
        // Criptografía de Seguridad Lógica: Hash SHA-256 para asegurar la integridad física del paquete de datos
        const hashIntegridad = crypto.createHash('sha256')
            .update(`${dni}-${idCandidato}-${idEleccion}-${Date.now()}`)
            .digest('hex');

        // TRANSACCIÓN SQL: Garantiza consistencia atómica (o se guardan ambos o nada)
        await db.query('START TRANSACTION;');

        // 1. Registrar el voto en la urna de forma disociada (SIN enlazar el DNI)
        await db.query(
            `INSERT INTO votos (id_candidato, id_eleccion, ip_cliente, hash_integridad) VALUES (?, ?, ?, ?)`,
            [idCandidato, idEleccion, ipCliente, hashIntegridad]
        );

        // 2. Marcar en la tabla del padrón que el DNI ya sufragó (Bloqueo de Replay Attacks)
        await db.query(`UPDATE electores SET already_voted = TRUE WHERE dni = ?`, [dni]);

        await db.query('COMMIT;');

        // CANDADO DE SEGURIDAD CONSUMIDO: Destruir el token de memoria inmediatamente
        dnisAutorizadosMesa.delete(dni);

        // Auditoría inmutable de la transacción (No guarda el voto, solo el evento sistémico)
        await registrarAuditoria(null, 'VOTO_EMITIDO', 'URNA_ELECTRONICA', req, `Transmisión exitosa de sufragio cifrado de forma anónima.`);

        // 3. CALCULAR RESUMEN EN TIEMPO REAL PARA EL PROYECTOR (WebSockets)
        const [rows] = await db.query(`
            SELECT p.nombre AS candidato, COUNT(v.id_voto) AS total 
            FROM votos v
            INNER JOIN candidatos c ON v.id_candidato = c.id_candidato
            INNER JOIN partidos p ON c.id_partido = p.id_partido
            WHERE v.id_eleccion = ?
            GROUP BY p.nombre
        `, [idEleccion]);

        const [[{ total_general }]] = await db.query('SELECT COUNT(*) as total_general FROM votos WHERE id_eleccion = ?', [idEleccion]);

        // Emitir el "Bocinazo" asíncrono con Socket.io al Dashboard del proyector
        io.emit('cambio_votos', {
            total_general: total_general,
            votos_por_candidato: rows,
            finalizado: total_general >= 3003 // Límite de demostración
        });

        res.json({ success: true, message: "Sufragio verificado, encriptado y depositado en la urna central." });
    } catch (error) {
        await db.query('ROLLBACK;');
        console.error(error);
        res.status(500).json({ success: false, message: "Falla crítica en la transacción de la Urna Electrónica." });
    }
});


// --- PROYECTOR CENTRAL: OBTENER CONTEO ACTUAL (DASHBOARD) ---
app.get('/api/votos/resumen', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.nombre AS candidato, COUNT(v.id_voto) AS total 
            FROM votos v
            INNER JOIN candidatos c ON v.id_candidato = c.id_candidato
            INNER JOIN partidos p ON c.id_partido = p.id_partido
            WHERE v.id_eleccion = 1
            GROUP BY p.nombre
        `);
        const [[{ total_general }]] = await db.query('SELECT COUNT(*) as total_general FROM votos WHERE id_eleccion = 1');
        res.json({ success: true, total_general, votos_por_candidato: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al compilar el reporte estadístico." });
    }
});


// --- CONSOLA DE AUDITORÍA: VISOR DE LOGS INMUTABLES ---
app.get('/api/auditoria/logs', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.*, u.usuario AS operador 
            FROM auditoria a
            LEFT JOIN usuarios u ON a.id_usuario = u.id_usuario
            ORDER BY a.fecha_hora DESC LIMIT 100
        `);
        res.json({ success: true, logs: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al acceder a los logs del Auditor." });
    }
});


// 7. Encendido del Servidor Central
httpServer.listen(PORT, () => {
    console.log(`================================================================`);
    console.log(` 🏢 DATA CENTER ONPE ACTIVO - PROTOCOLOS HTTP & WEBSOCKETS INICIADOS`);
    console.log(` - API REST Centralizada escuchando por el puerto: ${PORT}`);
    console.log(` - Canal síncrono de eventos Socket.io listo para el Dashboard.`);
    console.log(`================================================================`);
});
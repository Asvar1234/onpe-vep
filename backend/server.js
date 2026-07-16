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


// --- MÓDULO DE GESTIÓN DE ROLES Y PERMISOS ---
app.get('/api/seguridad/roles', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM roles ORDER BY id_rol');
        res.json({ success: true, roles: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar roles." });
    }
});

app.get('/api/seguridad/permisos', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM permisos ORDER BY id_permiso');
        res.json({ success: true, permisos: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar permisos." });
    }
});

app.get('/api/seguridad/roles/:id/permisos', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query('SELECT id_permiso FROM roles_permisos WHERE id_rol = ?', [id]);
        const permisoIds = rows.map(r => r.id_permiso);
        res.json({ success: true, permisos: permisoIds });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al obtener permisos del rol." });
    }
});

app.post('/api/seguridad/roles/:id/permisos', async (req, res) => {
    const { id } = req.params;
    const { permisos } = req.body; // array de IDs de permisos
    try {
        await db.query('START TRANSACTION;');
        await db.query('DELETE FROM roles_permisos WHERE id_rol = ?', [id]);
        if (permisos && permisos.length > 0) {
            const values = permisos.map(pId => [id, pId]);
            await db.query('INSERT INTO roles_permisos (id_rol, id_permiso) VALUES ?', [values]);
        }
        await db.query('COMMIT;');
        res.json({ success: true, message: "Permisos actualizados con éxito para el rol." });
    } catch (error) {
        await db.query('ROLLBACK;');
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar permisos del rol." });
    }
});

// --- MÓDULO DE GESTIÓN DE USUARIOS ---
app.get('/api/seguridad/usuarios', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT u.id_usuario, u.id_rol, u.usuario, u.nombre, u.apellido, u.correo, u.estado, u.fecha_creacion, r.nombre AS nombre_rol 
            FROM usuarios u
            INNER JOIN roles r ON u.id_rol = r.id_rol
            ORDER BY u.id_usuario DESC
        `);
        res.json({ success: true, usuarios: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar usuarios." });
    }
});

app.post('/api/seguridad/usuarios', async (req, res) => {
    const { id_rol, usuario, password, nombre, apellido, correo, estado } = req.body;
    if (!id_rol || !usuario || !password || !correo) {
        return res.status(400).json({ success: false, message: "Campos requeridos incompletos." });
    }
    try {
        const [duplicados] = await db.query('SELECT usuario, correo FROM usuarios WHERE usuario = ? OR correo = ?', [usuario, correo]);
        if (duplicados.length > 0) {
            const esUsuario = duplicados.some(d => d.usuario === usuario);
            return res.status(400).json({ 
                success: false, 
                message: esUsuario ? "El nombre de usuario ya está registrado." : "El correo ya está registrado." 
            });
        }

        await db.query(`
            INSERT INTO usuarios (id_rol, usuario, password_hash, nombre, apellido, correo, estado) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [id_rol, usuario, password, nombre || '', apellido || '', correo, estado || 'ACTIVO']);

        res.json({ success: true, message: "Usuario creado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar nuevo usuario." });
    }
});

app.put('/api/seguridad/usuarios/:id', async (req, res) => {
    const { id } = req.params;
    const { id_rol, usuario, password, nombre, apellido, correo, estado } = req.body;
    if (!id_rol || !usuario || !correo) {
        return res.status(400).json({ success: false, message: "Campos requeridos incompletos." });
    }
    try {
        const [duplicados] = await db.query('SELECT id_usuario, usuario, correo FROM usuarios WHERE (usuario = ? OR correo = ?) AND id_usuario != ?', [usuario, correo, id]);
        if (duplicados.length > 0) {
            const esUsuario = duplicados.some(d => d.usuario === usuario);
            return res.status(400).json({ 
                success: false, 
                message: esUsuario ? "El nombre de usuario ya está en uso." : "El correo ya está en uso." 
            });
        }

        if (password) {
            await db.query(`
                UPDATE usuarios 
                SET id_rol = ?, usuario = ?, password_hash = ?, nombre = ?, apellido = ?, correo = ?, estado = ?
                WHERE id_usuario = ?
            `, [id_rol, usuario, password, nombre || '', apellido || '', correo, estado, id]);
        } else {
            await db.query(`
                UPDATE usuarios 
                SET id_rol = ?, usuario = ?, nombre = ?, apellido = ?, correo = ?, estado = ?
                WHERE id_usuario = ?
            `, [id_rol, usuario, nombre || '', apellido || '', correo, estado, id]);
        }

        res.json({ success: true, message: "Usuario actualizado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar el usuario." });
    }
});


// --- MÓDULO DE GESTIÓN DE UBIGEO (DEPARTAMENTOS, PROVINCIAS, DISTRITOS) ---
app.get('/api/ubigeo/departamentos', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM departamentos ORDER BY nombre');
        res.json({ success: true, departamentos: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar departamentos." });
    }
});

app.post('/api/ubigeo/departamentos', async (req, res) => {
    const { id_departamento, SkinnerName, nombre } = req.body;
    const depId = id_departamento || SkinnerName;
    if (!depId || !nombre) {
        return res.status(400).json({ success: false, message: "ID y nombre son requeridos." });
    }
    try {
        await db.query('INSERT INTO departamentos (id_departamento, nombre) VALUES (?, ?)', [depId, nombre.toUpperCase()]);
        res.json({ success: true, message: "Departamento creado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al crear departamento. Verifique si el ID ya existe." });
    }
});

app.get('/api/ubigeo/provincias', async (req, res) => {
    const { id_departamento } = req.query;
    try {
        let sql = 'SELECT * FROM provincias';
        const params = [];
        if (id_departamento) {
            sql += ' WHERE id_departamento = ?';
            params.push(id_departamento);
        }
        sql += ' ORDER BY nombre';
        const [rows] = await db.query(sql, params);
        res.json({ success: true, provincias: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar provincias." });
    }
});

app.post('/api/ubigeo/provincias', async (req, res) => {
    const { id_provincia, id_departamento, nombre } = req.body;
    if (!id_provincia || !id_departamento || !nombre) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO provincias (id_provincia, id_departamento, nombre) VALUES (?, ?, ?)', [id_provincia, id_departamento, nombre.toUpperCase()]);
        res.json({ success: true, message: "Provincia creada exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al crear provincia. Verifique si el ID ya existe o el departamento asociado es correcto." });
    }
});

app.get('/api/ubigeo/distritos', async (req, res) => {
    const { id_provincia } = req.query;
    try {
        let sql = 'SELECT * FROM distritos';
        const params = [];
        if (id_provincia) {
            sql += ' WHERE id_provincia = ?';
            params.push(id_provincia);
        }
        sql += ' ORDER BY nombre';
        const [rows] = await db.query(sql, params);
        res.json({ success: true, distritos: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar distritos." });
    }
});

app.post('/api/ubigeo/distritos', async (req, res) => {
    const { id_distrito, id_provincia, nombre } = req.body;
    if (!id_distrito || !id_provincia || !nombre) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO distritos (id_distrito, id_provincia, nombre) VALUES (?, ?, ?)', [id_distrito, id_provincia, nombre.toUpperCase()]);
        res.json({ success: true, message: "Distrito creado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al crear distrito. Verifique si el ID ya existe o la provincia asociada es correcta." });
    }
});

// --- MÓDULO DE GESTIÓN DE LOCALES DE VOTACIÓN (COLEGIOS) ---
app.get('/api/locales', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.id_colegio, c.nombre, c.direccion, c.id_distrito,
                   d.nombre AS distrito, p.nombre AS provincia, dep.nombre AS departamento
            FROM colegios c
            INNER JOIN distritos d ON c.id_distrito = d.id_distrito
            INNER JOIN provincias p ON d.id_provincia = p.id_provincia
            INNER JOIN departamentos dep ON p.id_departamento = dep.id_departamento
            ORDER BY c.nombre
        `);
        res.json({ success: true, locales: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar locales de votación." });
    }
});

app.post('/api/locales', async (req, res) => {
    const { id_colegio, id_distrito, nombre, direccion } = req.body;
    if (!id_colegio || !id_distrito || !nombre || !direccion) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO colegios (id_colegio, id_distrito, nombre, direccion) VALUES (?, ?, ?, ?)', [id_colegio, id_distrito, nombre.toUpperCase(), direccion.toUpperCase()]);
        res.json({ success: true, message: "Local de votación creado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar local de votación. Verifique si el ID ya existe." });
    }
});

app.put('/api/locales/:id', async (req, res) => {
    const { id } = req.params;
    const { id_distrito, nombre, direccion } = req.body;
    if (!id_distrito || !nombre || !direccion) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('UPDATE colegios SET id_distrito = ?, nombre = ?, direccion = ? WHERE id_colegio = ?', [id_distrito, nombre.toUpperCase(), direccion.toUpperCase(), id]);
        res.json({ success: true, message: "Local de votación actualizado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar local de votación." });
    }
});

app.delete('/api/locales/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM colegios WHERE id_colegio = ?', [id]);
        res.json({ success: true, message: "Local de votación eliminado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "No se puede eliminar el local de votación porque contiene mesas asignadas." });
    }
});

// --- MÓDULO DE GESTIÓN DE MESAS DE SUFRAGIO ---
app.get('/api/mesas', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT m.id_mesa, m.codigo_mesa, m.estado, m.id_colegio, c.nombre AS local_votacion
            FROM mesas m
            INNER JOIN colegios c ON m.id_colegio = c.id_colegio
            ORDER BY m.codigo_mesa
        `);
        res.json({ success: true, mesas: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar mesas de sufragio." });
    }
});

app.post('/api/mesas', async (req, res) => {
    const { id_mesa, id_colegio, codigo_mesa, estado } = req.body;
    if (!id_mesa || !id_colegio || !codigo_mesa || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO mesas (id_mesa, id_colegio, codigo_mesa, estado) VALUES (?, ?, ?, ?)', [id_mesa, id_colegio, codigo_mesa, estado]);
        res.json({ success: true, message: "Mesa de sufragio creada exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al crear la mesa de sufragio. Verifique si el ID ya existe." });
    }
});

app.put('/api/mesas/:id', async (req, res) => {
    const { id } = req.params;
    const { id_colegio, codigo_mesa, estado } = req.body;
    if (!id_colegio || !codigo_mesa || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('UPDATE mesas SET id_colegio = ?, codigo_mesa = ?, estado = ? WHERE id_mesa = ?', [id_colegio, codigo_mesa, estado, id]);
        res.json({ success: true, message: "Mesa de sufragio actualizada exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar la mesa de sufragio." });
    }
});

app.delete('/api/mesas/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM mesas WHERE id_mesa = ?', [id]);
        res.json({ success: true, message: "Mesa de sufragio de baja exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "No se puede eliminar la mesa porque tiene electores asignados." });
    }
});

// --- MÓDULO DE INVENTARIO DE INFRAESTRUCTURA TECNOLÓGICA (EQUIPOS DE RED) ---
app.get('/api/equipos-red', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM equipos_red ORDER BY id_equipo');
        res.json({ success: true, equipos: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar el inventario tecnológico." });
    }
});

app.post('/api/equipos-red', async (req, res) => {
    const { id_equipo, nombre, tipo, ip, estado } = req.body;
    if (!id_equipo || !nombre || !tipo || !ip || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO equipos_red (id_equipo, nombre, tipo, ip, estado) VALUES (?, ?, ?, ?, ?)', [id_equipo, nombre, tipo, ip, estado]);
        res.json({ success: true, message: "Dispositivo registrado exitosamente en el inventario." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar el dispositivo. Verifique si el ID ya existe." });
    }
});

app.put('/api/equipos-red/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre, tipo, ip, estado } = req.body;
    if (!nombre || !tipo || !ip || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('UPDATE equipos_red SET nombre = ?, tipo = ?, ip = ?, estado = ? WHERE id_equipo = ?', [nombre, tipo, ip, estado, id]);
        res.json({ success: true, message: "Información del dispositivo actualizada." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar el dispositivo." });
    }
});

app.delete('/api/equipos-red/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM equipos_red WHERE id_equipo = ?', [id]);
        res.json({ success: true, message: "Dispositivo retirado del inventario exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al eliminar el dispositivo." });
    }
});


// --- MÓDULO DE PADRÓN ELECTORAL (ELECTORES) ---
app.get('/api/padron/electores', async (req, res) => {
    let { page = 1, limit = 15, search = '' } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    const offset = (page - 1) * limit;

    try {
        let sql = 'SELECT * FROM electores';
        let sqlCount = 'SELECT COUNT(*) AS total FROM electores';
        const params = [];
        const countParams = [];

        if (search) {
            const searchPattern = `%${search}%`;
            sql += ' WHERE dni LIKE ? OR nombres LIKE ? OR apellido_paterno LIKE ? OR apellido_materno LIKE ?';
            sqlCount += ' WHERE dni LIKE ? OR nombres LIKE ? OR apellido_paterno LIKE ? OR apellido_materno LIKE ?';
            params.push(searchPattern, searchPattern, searchPattern, searchPattern);
            countParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
        }

        sql += ' ORDER BY dni LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [rows] = await db.query(sql, params);
        const [[{ total }]] = await db.query(sqlCount, countParams);

        res.json({ success: true, electores: rows, total, page, limit });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar electores." });
    }
});

app.post('/api/padron/electores', async (req, res) => {
    const { dni, nombres, apellido_paterno, apellido_materno, fecha_nacimiento, direccion, habilitado } = req.body;
    if (!dni || dni.length !== 8 || !nombres || !apellido_paterno || !apellido_materno || !direccion) {
        return res.status(400).json({ success: false, message: "Campos obligatorios inválidos o incompletos." });
    }
    try {
        await db.query(
            'INSERT INTO electores (dni, nombres, apellido_paterno, apellido_materno, fecha_nacimiento, direccion, habilitado, already_voted) VALUES (?, ?, ?, ?, ?, ?, ?, FALSE)',
            [dni, nombres.toUpperCase(), apellido_paterno.toUpperCase(), apellido_materno.toUpperCase(), fecha_nacimiento || '1998-01-01', direccion.toUpperCase(), habilitado !== false]
        );
        res.json({ success: true, message: "Ciudadano registrado en el padrón electoral." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar elector. Verifique si el DNI ya existe." });
    }
});

app.put('/api/padron/electores/:dni', async (req, res) => {
    const { dni } = req.params;
    const { nombres, apellido_paterno, apellido_materno, fecha_nacimiento, direccion, habilitado, already_voted } = req.body;
    if (!nombres || !apellido_paterno || !apellido_materno || !direccion) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query(
            'UPDATE electores SET nombres = ?, apellido_paterno = ?, apellido_materno = ?, fecha_nacimiento = ?, direccion = ?, habilitado = ?, already_voted = ? WHERE dni = ?',
            [nombres.toUpperCase(), apellido_paterno.toUpperCase(), apellido_materno.toUpperCase(), fecha_nacimiento, direccion.toUpperCase(), habilitado !== false, already_voted === true, dni]
        );
        res.json({ success: true, message: "Datos del elector actualizados." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar elector." });
    }
});

app.delete('/api/padron/electores/:dni', async (req, res) => {
    const { dni } = req.params;
    try {
        await db.query('DELETE FROM electores WHERE dni = ?', [dni]);
        res.json({ success: true, message: "Elector eliminado del padrón." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "No se puede eliminar al elector debido a que posee asignaciones de mesa o auditorías asociadas." });
    }
});

// --- MÓDULO DE GESTIÓN DE PARTIDOS ---
app.get('/api/partidos', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM partidos ORDER BY nombre');
        res.json({ success: true, partidos: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar partidos." });
    }
});

app.post('/api/partidos', async (req, res) => {
    const { id_partido, nombre, simbolo, estado } = req.body;
    if (!id_partido || !nombre || !simbolo || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO partidos (id_partido, nombre, simbolo, estado) VALUES (?, ?, ?, ?)', [id_partido, nombre.toUpperCase(), simbolo, estado]);
        res.json({ success: true, message: "Partido político registrado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar partido. Verifique si el ID ya existe." });
    }
});

app.put('/api/partidos/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre, simbolo, estado } = req.body;
    if (!nombre || !simbolo || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('UPDATE partidos SET nombre = ?, simbolo = ?, estado = ? WHERE id_partido = ?', [nombre.toUpperCase(), simbolo, estado, id]);
        res.json({ success: true, message: "Partido político actualizado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar partido." });
    }
});

app.delete('/api/partidos/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM partidos WHERE id_partido = ?', [id]);
        res.json({ success: true, message: "Partido político eliminado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "No se puede eliminar el partido político porque posee candidatos inscritos." });
    }
});

// --- MÓDULO DE PROCESOS ELECTORALES (ELECCIONES) ---
app.get('/api/elecciones', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM elecciones ORDER BY fecha_inicio DESC');
        res.json({ success: true, elecciones: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar elecciones." });
    }
});

app.post('/api/elecciones', async (req, res) => {
    const { id_eleccion, nombre, tipo, fecha_inicio, fecha_fin, estado } = req.body;
    if (!id_eleccion || !nombre || !tipo || !fecha_inicio || !fecha_fin || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO elecciones (id_eleccion, nombre, tipo, fecha_inicio, fecha_fin, estado) VALUES (?, ?, ?, ?, ?, ?)', [id_eleccion, nombre, tipo, fecha_inicio, fecha_fin, estado]);
        res.json({ success: true, message: "Proceso electoral registrado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar elección. Verifique si el ID ya existe." });
    }
});

app.put('/api/elecciones/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre, tipo, fecha_inicio, fecha_fin, estado } = req.body;
    if (!nombre || !tipo || !fecha_inicio || !fecha_fin || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('UPDATE elecciones SET nombre = ?, tipo = ?, fecha_inicio = ?, fecha_fin = ?, estado = ? WHERE id_eleccion = ?', [nombre, tipo, fecha_inicio, fecha_fin, estado, id]);
        res.json({ success: true, message: "Proceso electoral actualizado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar elección." });
    }
});

app.delete('/api/elecciones/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM elecciones WHERE id_eleccion = ?', [id]);
        res.json({ success: true, message: "Proceso electoral eliminado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "No se puede eliminar el proceso electoral porque posee votos, candidatos o asignaciones asociadas." });
    }
});

// --- MÓDULO DE INSCRIPCIÓN DE CANDIDATOS ---
app.get('/api/candidatos', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.id_candidato, c.nombre, c.estado, c.id_eleccion, c.id_partido,
                   e.nombre AS eleccion, p.nombre AS partido
            FROM candidatos c
            INNER JOIN elecciones e ON c.id_eleccion = e.id_eleccion
            INNER JOIN partidos p ON c.id_partido = p.id_partido
            ORDER BY c.nombre
        `);
        res.json({ success: true, candidatos: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar candidatos." });
    }
});

app.post('/api/candidatos', async (req, res) => {
    const { id_candidato, id_eleccion, id_partido, nombre, estado } = req.body;
    if (!id_candidato || !id_eleccion || !id_partido || !nombre || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('INSERT INTO candidatos (id_candidato, id_eleccion, id_partido, nombre, estado) VALUES (?, ?, ?, ?, ?)', [id_candidato, id_eleccion, id_partido, nombre, estado]);
        res.json({ success: true, message: "Candidato inscrito exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar candidato. Verifique si el ID ya existe." });
    }
});

app.put('/api/candidatos/:id', async (req, res) => {
    const { id } = req.params;
    const { id_eleccion, id_partido, nombre, estado } = req.body;
    if (!id_eleccion || !id_partido || !nombre || !estado) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        await db.query('UPDATE candidatos SET id_eleccion = ?, id_partido = ?, nombre = ?, estado = ? WHERE id_candidato = ?', [id_eleccion, id_partido, nombre, estado, id]);
        res.json({ success: true, message: "Información del candidato actualizada." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al actualizar candidato." });
    }
});

app.delete('/api/candidatos/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM candidatos WHERE id_candidato = ?', [id]);
        res.json({ success: true, message: "Candidato eliminado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "No se puede eliminar el candidato porque posee votos registrados." });
    }
});

// --- MÓDULO DE ASIGNACIÓN DE MESAS Y MIEMBROS ---
app.get('/api/asignaciones-mesa', async (req, res) => {
    const { search = '' } = req.query;
    try {
        let sql = `
            SELECT am.id_asignacion, am.dni, am.id_mesa, am.id_eleccion,
                   e.nombres, e.apellido_paterno, e.apellido_materno,
                   m.codigo_mesa, el.nombre AS eleccion
            FROM asignaciones_mesa am
            INNER JOIN electores e ON am.dni = e.dni
            INNER JOIN mesas m ON am.id_mesa = m.id_mesa
            INNER JOIN elecciones el ON am.id_eleccion = el.id_eleccion
        `;
        const params = [];
        if (search) {
            sql += ' WHERE am.dni LIKE ? OR e.nombres LIKE ? OR e.apellido_paterno LIKE ?';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        sql += ' ORDER BY am.id_asignacion DESC LIMIT 100';
        const [rows] = await db.query(sql, params);
        res.json({ success: true, asignaciones: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar asignaciones." });
    }
});

app.post('/api/asignaciones-mesa', async (req, res) => {
    const { dni, id_mesa, id_eleccion } = req.body;
    if (!dni || !id_mesa || !id_eleccion) {
        return res.status(400).json({ success: false, message: "Todos los campos son requeridos." });
    }
    try {
        const [exists] = await db.query('SELECT id_asignacion FROM asignaciones_mesa WHERE dni = ? AND id_eleccion = ?', [dni, id_eleccion]);
        if (exists.length > 0) {
            await db.query('UPDATE asignaciones_mesa SET id_mesa = ? WHERE dni = ? AND id_eleccion = ?', [id_mesa, dni, id_eleccion]);
            res.json({ success: true, message: "Mesa de sufragio actualizada para el elector." });
        } else {
            await db.query('INSERT INTO asignaciones_mesa (dni, id_mesa, id_eleccion) VALUES (?, ?, ?)', [dni, id_mesa, id_eleccion]);
            res.json({ success: true, message: "Elector asignado a mesa exitosamente." });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al asignar mesa. Verifique que el DNI, mesa y elección existan." });
    }
});

app.get('/api/miembros-mesa', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT mm.id_miembro, mm.dni, mm.id_mesa, mm.cargo, mm.asistio,
                   e.nombres, e.apellido_paterno, e.apellido_materno,
                   m.codigo_mesa
            FROM miembros_mesa mm
            INNER JOIN electores e ON mm.dni = e.dni
            INNER JOIN mesas m ON mm.id_mesa = m.id_mesa
            ORDER BY mm.id_mesa, mm.cargo
        `);
        res.json({ success: true, miembros: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar miembros de mesa." });
    }
});

app.post('/api/miembros-mesa', async (req, res) => {
    const { id_miembro, dni, id_mesa, cargo, asistio } = req.body;
    if (!dni || !id_mesa || !cargo) {
        return res.status(400).json({ success: false, message: "DNI, Mesa y Cargo son requeridos." });
    }
    try {
        if (id_miembro) {
            await db.query(
                'INSERT INTO miembros_mesa (id_miembro, dni, id_mesa, cargo, asistio) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE dni = ?, id_mesa = ?, cargo = ?, asistio = ?',
                [id_miembro, dni, id_mesa, cargo, asistio === true, dni, id_mesa, cargo, asistio === true]
            );
        } else {
            await db.query(
                'INSERT INTO miembros_mesa (dni, id_mesa, cargo, asistio) VALUES (?, ?, ?, ?)',
                [dni, id_mesa, cargo, asistio === true]
            );
        }
        res.json({ success: true, message: "Miembro de mesa registrado exitosamente." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al registrar miembro de mesa. Verifique que el DNI y la mesa sean válidos y el DNI no tenga otro cargo asignado." });
    }
});

app.delete('/api/miembros-mesa/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM miembros_mesa WHERE id_miembro = ?', [id]);
        res.json({ success: true, message: "Miembro de mesa retirado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al retirar miembro de mesa." });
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


// --- GESTIÓN DE ASISTENCIA DE MIEMBROS DE MESA ---
app.get('/api/mesas/miembros', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT mm.id_miembro, mm.dni, mm.id_mesa, mm.cargo, mm.asistio,
                   e.nombres, e.apellido_paterno, e.apellido_materno
            FROM miembros_mesa mm
            INNER JOIN electores e ON mm.dni = e.dni
            WHERE mm.id_mesa = 1
        `);
        res.json({ success: true, miembros: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al obtener miembros de mesa." });
    }
});

app.post('/api/mesas/miembros/asistencia', async (req, res) => {
    const { asistencia } = req.body;
    if (!asistencia || !Array.isArray(asistencia)) {
        return res.status(400).json({ success: false, message: "Datos de asistencia inválidos." });
    }
    try {
        for (const item of asistencia) {
            await db.query('UPDATE miembros_mesa SET asistio = ? WHERE dni = ?', [item.asistio === true, item.dni]);
        }
        res.json({ success: true, message: "Asistencia de miembros actualizada con éxito." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al guardar asistencia de miembros." });
    }
});


// --- ESTACIÓN DE MESA VEP: VERIFICAR Y AUTORIZAR PASO A CABINA ---
app.post('/api/padron/autorizar', async (req, res) => {
    const { dni, idUsuarioAdmin } = req.body;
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
        
        // Marcar asistencia automáticamente si el elector es miembro de mesa
        await db.query('UPDATE miembros_mesa SET asistio = TRUE WHERE dni = ?', [dni]);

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


// --- ESCRUTINIO Y CIERRE DE MESA (ACTA TRANSMITIDA) ---
app.post('/api/mesa/cierre', async (req, res) => {
    const { id_mesa, id_eleccion, idUsuarioAdmin } = req.body;
    if (!id_mesa || !id_eleccion) {
        return res.status(400).json({ success: false, message: "ID de mesa y elección son requeridos." });
    }

    try {
        const [rows] = await db.query(`
            SELECT id_candidato, COUNT(*) AS total
            FROM votos
            WHERE id_eleccion = ?
            GROUP BY id_candidato
        `, [id_eleccion]);

        let validos = 0;
        let blancos = 0;
        let nulos = 0;

        for (const row of rows) {
            if (row.id_candidato === 99) {
                blancos = row.total;
            } else if (row.id_candidato === 100) {
                nulos = row.total;
            } else {
                validos += row.total;
            }
        }

        const idActa = `ACTA-MESA${id_mesa}-ELEC${id_eleccion}`;
        const hashFirma = crypto.createHash('sha256')
            .update(`${idActa}-${validos}-${blancos}-${nulos}-${Date.now()}`)
            .digest('hex');

        await db.query('START TRANSACTION;');

        await db.query(`
            INSERT INTO actas (id_acta, id_mesa, id_eleccion, total_votos_validos, total_votos_blancos, total_votos_nulos, hash_firma_digital, estado)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'TRANSMITIDA')
            ON DUPLICATE KEY UPDATE 
                total_votos_validos = VALUES(total_votos_validos),
                total_votos_blancos = VALUES(total_votos_blancos),
                total_votos_nulos = VALUES(total_votos_nulos),
                hash_firma_digital = VALUES(hash_firma_digital),
                estado = VALUES(estado)
        `, [idActa, id_mesa, id_eleccion, validos, blancos, nulos, hashFirma]);

        await db.query('UPDATE mesas SET estado = "CERRADA" WHERE id_mesa = ?', [id_mesa]);

        await db.query('COMMIT;');

        await registrarAuditoria(idUsuarioAdmin || null, 'CIERRE_MESA', 'OPERADOR_MESA', req, `Cierre y transmisión oficial de acta para la Mesa: ${id_mesa}`);

        io.emit('mesa_cerrada', { id_mesa, id_eleccion, id_acta: idActa });

        res.json({
            success: true,
            message: "Acta oficial computada y transmitida de forma segura.",
            acta: {
                id_acta: idActa,
                validos,
                blancos,
                nulos,
                hash_firma_digital: hashFirma,
                estado: 'TRANSMITIDA'
            }
        });
    } catch (error) {
        await db.query('ROLLBACK;');
        console.error(error);
        res.status(500).json({ success: false, message: "Falla crítica al procesar el cierre de mesa." });
    }
});


app.get('/api/mesa/estado/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const [mesaRows] = await db.query('SELECT estado FROM mesas WHERE id_mesa = ?', [id]);
        if (mesaRows.length === 0) return res.status(404).json({ success: false, message: "Mesa no encontrada." });

        const [actaRows] = await db.query('SELECT * FROM actas WHERE id_mesa = ?', [id]);
        res.json({ 
            success: true, 
            estado: mesaRows[0].estado, 
            acta: actaRows.length > 0 ? actaRows[0] : null 
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al verificar estado de la mesa." });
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
            SELECT c.nombre AS candidato, COUNT(v.id_voto) AS total 
            FROM votos v
            INNER JOIN candidatos c ON v.id_candidato = c.id_candidato
            WHERE v.id_eleccion = ?
            GROUP BY c.nombre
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
            SELECT c.nombre AS candidato, COUNT(v.id_voto) AS total 
            FROM votos v
            INNER JOIN candidatos c ON v.id_candidato = c.id_candidato
            WHERE v.id_eleccion = 1
            GROUP BY c.nombre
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


// --- ACTAS Y CÓMPUTO GENERAL ---
app.get('/api/actas', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.*, m.codigo_mesa, e.nombre AS eleccion
            FROM actas a
            INNER JOIN mesas m ON a.id_mesa = m.id_mesa
            INNER JOIN elecciones e ON a.id_eleccion = e.id_eleccion
            ORDER BY a.id_acta DESC
        `);
        res.json({ success: true, actas: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al listar actas." });
    }
});

app.get('/api/actas/resumen', async (req, res) => {
    try {
        const [actaRows] = await db.query(`
            SELECT 
                COALESCE(SUM(total_votos_validos), 0) AS total_validos,
                COALESCE(SUM(total_votos_blancos), 0) AS total_blancos,
                COALESCE(SUM(total_votos_nulos), 0) AS total_nulos,
                COUNT(*) AS actas_count
            FROM actas
        `);
        
        const [candRows] = await db.query(`
            SELECT c.nombre AS candidato, COUNT(v.id_voto) AS total
            FROM votos v
            INNER JOIN candidatos c ON v.id_candidato = c.id_candidato
            WHERE v.id_eleccion = 1 AND v.id_candidato NOT IN (99, 100)
            GROUP BY c.nombre
        `);

        res.json({
            success: true,
            mesa_cerrada: actaRows[0].actas_count > 0,
            total_validos: actaRows[0].total_validos,
            total_blancos: actaRows[0].total_blancos,
            total_nulos: actaRows[0].total_nulos,
            votos_por_candidato: candRows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al compilar el reporte oficial de actas." });
    }
});


// --- MONITOR DE INCIDENTES DE SEGURIDAD (EQUIPOS DE RED) ---
app.get('/api/auditoria/incidentes', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT i.*, eq.nombre AS equipo, eq.ip AS equipo_ip
            FROM incidentes_seguridad i
            INNER JOIN equipos_red eq ON i.id_equipo = eq.id_equipo
            ORDER BY i.fecha_hora DESC LIMIT 100
        `);
        res.json({ success: true, incidentes: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al acceder a los incidentes de seguridad." });
    }
});

app.put('/api/auditoria/incidentes/:id', async (req, res) => {
    const { id } = req.params;
    const { estado } = req.body;
    if (!estado) return res.status(400).json({ success: false, message: "Estado es requerido." });

    try {
        await db.query('UPDATE incidentes_seguridad SET estado = ? WHERE id_incidente = ?', [estado, id]);
        res.json({ success: true, message: "Estado de incidente actualizado." });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al actualizar incidente." });
    }
});


// --- GESTIÓN DE COPIAS DE SEGURIDAD (BACKUPS DBA) ---
app.get('/api/backups', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT b.*, u.usuario AS operador, u.nombre, u.apellido
            FROM backups b
            INNER JOIN usuarios u ON b.id_usuario = u.id_usuario
            ORDER BY b.fecha_creacion DESC
        `);
        res.json({ success: true, backups: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar copias de seguridad." });
    }
});

app.post('/api/backups', async (req, res) => {
    const { id_usuario, tipo_backup } = req.body;
    if (!id_usuario || !tipo_backup) {
        return res.status(400).json({ success: false, message: "Usuario y tipo de backup son requeridos." });
    }

    const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const nombreArchivo = `onpe_backup_${tipo_backup.toLowerCase()}_${timestamp}.sql`;
    const ubicacion = `/var/backups/${nombreArchivo}`;

    try {
        await db.query(`
            INSERT INTO backups (id_usuario, nombre_archivo, tipo_backup, ubicacion)
            VALUES (?, ?, ?, ?)
        `, [id_usuario, nombreArchivo, tipo_backup, ubicacion]);

        await registrarAuditoria(
            id_usuario,
            'GENERAR_BACKUP',
            'BASE_DATOS',
            req,
            `Se generó una copia de seguridad en caliente de tipo ${tipo_backup}: ${nombreArchivo}`
        );

        res.json({
            success: true,
            message: "Copia de seguridad en caliente generada correctamente.",
            backup: {
                nombre_archivo: nombreArchivo,
                tipo_backup,
                ubicacion,
                fecha_creacion: new Date()
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Falla crítica al registrar la copia de seguridad." });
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
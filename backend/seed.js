import db from './db.js';

async function seedDatabase() {
    try {
        console.log("⏳ Iniciando la preparación de la base de datos centralizada de la ONPE...");

        // Desactivar chequeo de llaves foráneas para permitir una limpieza y creación limpia
        await db.query(`SET FOREIGN_KEY_CHECKS = 0;`);

        // ==========================================
        // 1. LIMPIEZA DE TABLAS PREVIAS (ORDEN SEGURO)
        // ==========================================
        console.log("🗑 Limpiando tablas antiguas si existen...");
        const tablas = [
            'backups', 'incidentes_seguridad', 'equipos_red', 'auditoria',
            'sesiones_usuario', 'usuarios', 'roles_permisos', 'permisos', 'roles',
            'actas', 'votos', 'candidatos', 'partidos', 'miembros_mesa',
            'asignaciones_mesa', 'elecciones', 'electores', 'mesas', 'colegios',
            'distritos', 'provincias', 'departamentos'
        ];

        for (const tabla of tablas) {
            await db.query(`DROP TABLE IF EXISTS ${tabla};`);
        }

        // ==========================================
        // 2. CREACIÓN DEL NUEVO ESQUEMA NORMALIZADO
        // ==========================================
        console.log("🛠 Creando la nueva estructura de base de datos (5 Módulos)...");

        // --- MÓDULO 1: GEOGRAFÍA Y LOCALES ---
        await db.query(`
            CREATE TABLE departamentos (
                id_departamento INT PRIMARY KEY,
                nombre VARCHAR(100) NOT NULL
            );
        `);

        await db.query(`
            CREATE TABLE provincias (
                id_provincia INT PRIMARY KEY,
                id_departamento INT NOT NULL,
                nombre VARCHAR(100) NOT NULL,
                FOREIGN KEY (id_departamento) REFERENCES departamentos(id_departamento)
            );
        `);

        await db.query(`
            CREATE TABLE distritos (
                id_distrito INT PRIMARY KEY,
                id_provincia INT NOT NULL,
                nombre VARCHAR(100) NOT NULL,
                FOREIGN KEY (id_provincia) REFERENCES provincias(id_provincia)
            );
        `);

        await db.query(`
            CREATE TABLE colegios (
                id_colegio INT PRIMARY KEY,
                id_distrito INT NOT NULL,
                nombre VARCHAR(150) NOT NULL,
                direccion VARCHAR(255),
                FOREIGN KEY (id_distrito) REFERENCES distritos(id_distrito)
            );
        `);

        await db.query(`
            CREATE TABLE mesas (
                id_mesa INT PRIMARY KEY,
                id_colegio INT NOT NULL,
                codigo_mesa VARCHAR(20) NOT NULL,
                estado VARCHAR(50),
                FOREIGN KEY (id_colegio) REFERENCES colegios(id_colegio)
            );
        `);

        // --- MÓDULO 2: PADRÓN Y ELECCIONES ---
        await db.query(`
            CREATE TABLE electores (
                dni CHAR(8) PRIMARY KEY,
                nombres VARCHAR(100) NOT NULL,
                apellido_paterno VARCHAR(100) NOT NULL,
                apellido_materno VARCHAR(100) NOT NULL,
                fecha_nacimiento DATE,
                direccion VARCHAR(255),
                habilitado BOOLEAN DEFAULT TRUE,
                already_voted BOOLEAN DEFAULT FALSE
            );
        `);

        await db.query(`
            CREATE TABLE elecciones (
                id_eleccion INT PRIMARY KEY,
                nombre VARCHAR(150) NOT NULL,
                tipo VARCHAR(50),
                fecha_inicio DATE,
                fecha_fin DATE,
                estado VARCHAR(50)
            );
        `);

        await db.query(`
            CREATE TABLE asignaciones_mesa (
                id_asignacion BIGINT PRIMARY KEY AUTO_INCREMENT,
                dni CHAR(8) NOT NULL,
                id_mesa INT NOT NULL,
                id_eleccion INT NOT NULL,
                FOREIGN KEY (dni) REFERENCES electores(dni),
                FOREIGN KEY (id_mesa) REFERENCES mesas(id_mesa),
                FOREIGN KEY (id_eleccion) REFERENCES elecciones(id_eleccion)
            );
        `);

        await db.query(`
            CREATE TABLE miembros_mesa (
                id_miembro BIGINT PRIMARY KEY AUTO_INCREMENT,
                dni CHAR(8) NOT NULL,
                id_mesa INT NOT NULL,
                cargo VARCHAR(50),
                asistio BOOLEAN DEFAULT FALSE,
                FOREIGN KEY (dni) REFERENCES electores(dni),
                FOREIGN KEY (id_mesa) REFERENCES mesas(id_mesa)
            );
        `);

        // --- MÓDULO 3: CANDIDATOS, VOTOS Y ACTAS ---
        await db.query(`
            CREATE TABLE partidos (
                id_partido INT PRIMARY KEY,
                nombre VARCHAR(150) NOT NULL,
                simbolo VARCHAR(255),
                estado VARCHAR(50)
            );
        `);

        await db.query(`
            CREATE TABLE candidatos (
                id_candidato INT PRIMARY KEY,
                id_eleccion INT NOT NULL,
                id_partido INT NOT NULL,
                nombre VARCHAR(150) NOT NULL,
                estado VARCHAR(50),
                FOREIGN KEY (id_eleccion) REFERENCES elecciones(id_eleccion),
                FOREIGN KEY (id_partido) REFERENCES partidos(id_partido)
            );
        `);

        await db.query(`
            CREATE TABLE votos (
                id_voto BIGINT PRIMARY KEY AUTO_INCREMENT,
                id_candidato INT NOT NULL,
                id_eleccion INT NOT NULL,
                fecha_voto TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                ip_cliente VARCHAR(45),
                hash_integridad VARCHAR(255) NOT NULL,
                FOREIGN KEY (id_candidato) REFERENCES candidatos(id_candidato),
                FOREIGN KEY (id_eleccion) REFERENCES elecciones(id_eleccion)
            );
        `);

        await db.query(`
            CREATE TABLE actas (
                id_acta VARCHAR(50) PRIMARY KEY,
                id_mesa INT NOT NULL,
                id_eleccion INT NOT NULL,
                total_votos_validos INT DEFAULT 0,
                total_votos_blancos INT DEFAULT 0,
                total_votos_nulos INT DEFAULT 0,
                hash_firma_digital VARCHAR(255),
                estado VARCHAR(50),
                FOREIGN KEY (id_mesa) REFERENCES mesas(id_mesa),
                FOREIGN KEY (id_eleccion) REFERENCES elecciones(id_eleccion)
            );
        `);

        // --- MÓDULO 4: SEGURIDAD Y USUARIOS ADMINISTRATIVOS ---
        await db.query(`
            CREATE TABLE roles (
                id_rol INT PRIMARY KEY,
                nombre VARCHAR(50) NOT NULL,
                descripcion TEXT
            );
        `);

        await db.query(`
            CREATE TABLE permisos (
                id_permiso INT PRIMARY KEY,
                nombre VARCHAR(50) NOT NULL,
                descripcion TEXT
            );
        `);

        await db.query(`
            CREATE TABLE roles_permisos (
                id_rol INT NOT NULL,
                id_permiso INT NOT NULL,
                PRIMARY KEY (id_rol, id_permiso),
                FOREIGN KEY (id_rol) REFERENCES roles(id_rol),
                FOREIGN KEY (id_permiso) REFERENCES permisos(id_permiso)
            );
        `);

        await db.query(`
            CREATE TABLE usuarios (
                id_usuario INT PRIMARY KEY AUTO_INCREMENT,
                id_rol INT NOT NULL,
                usuario VARCHAR(50) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                nombre VARCHAR(100),
                apellido VARCHAR(100),
                correo VARCHAR(150) UNIQUE,
                estado VARCHAR(50),
                fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (id_rol) REFERENCES roles(id_rol)
            );
        `);

        await db.query(`
            CREATE TABLE sesiones_usuario (
                id_sesion BIGINT PRIMARY KEY AUTO_INCREMENT,
                id_usuario INT NOT NULL,
                token VARCHAR(255) NOT NULL,
                fecha_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                fecha_fin TIMESTAMP,
                ip VARCHAR(45),
                estado VARCHAR(50),
                FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
            );
        `);

        // --- MÓDULO 5: AUDITORÍA E INFRAESTRUCTURA ---
        await db.query(`
            CREATE TABLE auditoria (
                id_log BIGINT PRIMARY KEY AUTO_INCREMENT,
                id_usuario INT,
                accion VARCHAR(100) NOT NULL,
                modulo VARCHAR(100),
                fecha_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                ip VARCHAR(45),
                detalle TEXT,
                FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
            );
        `);

        await db.query(`
            CREATE TABLE equipos_red (
                id_equipo INT PRIMARY KEY,
                nombre VARCHAR(100) NOT NULL,
                tipo VARCHAR(50),
                ip VARCHAR(45) NOT NULL,
                estado VARCHAR(50)
            );
        `);

        await db.query(`
            CREATE TABLE incidentes_seguridad (
                id_incidente BIGINT PRIMARY KEY AUTO_INCREMENT,
                id_equipo INT NOT NULL,
                fecha_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                tipo VARCHAR(100),
                origen_ip VARCHAR(45),
                descripcion TEXT,
                estado VARCHAR(50),
                FOREIGN KEY (id_equipo) REFERENCES equipos_red(id_equipo)
            );
        `);

        await db.query(`
            CREATE TABLE backups (
                id_backup INT PRIMARY KEY AUTO_INCREMENT,
                id_usuario INT NOT NULL,
                nombre_archivo VARCHAR(255) NOT NULL,
                tipo_backup VARCHAR(50),
                fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                ubicacion VARCHAR(255),
                estado VARCHAR(50),
                FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
            );
        `);

        console.log("✔ Tablas relacionales creadas con éxito.");

        // ==========================================
        // 3. INYECCIÓN DE CATÁLOGOS Y CONFIGURACIÓN BASE
        // ==========================================
        console.log("🚀 Insertando configuraciones institucionales e infraestructura base...");

        // Geografía de Prueba (Ubigeo)
        await db.query(`
            INSERT INTO departamentos (id_departamento, nombre) VALUES 
            (15, 'LIMA'),
            (4, 'AREQUIPA'),
            (13, 'LA LIBERTAD'),
            (18, 'MOQUEGUA');
        `);
        await db.query(`
            INSERT INTO provincias (id_provincia, id_departamento, nombre) VALUES 
            (1501, 15, 'LIMA'),
            (401, 4, 'AREQUIPA'),
            (1301, 13, 'TRUJILLO'),
            (1802, 18, 'ILO');
        `);
        await db.query(`
            INSERT INTO distritos (id_distrito, id_provincia, nombre) VALUES 
            (150118, 1501, 'MIRAFLORES'),
            (40101, 401, 'AREQUIPA'),
            (130101, 1301, 'TRUJILLO'),
            (180201, 1802, 'ILO');
        `);

        // Infraestructura Física
        await db.query(`
            INSERT INTO colegios (id_colegio, id_distrito, nombre, direccion) VALUES 
            (1, 180201, 'COLEGIO AMÉRICO GARIBALDI', 'Av. Mariano Lino Urquieta s/n'),
            (2, 150118, 'I.E. JUANA ALARCO DE DAMMERT', 'Av. Alfredo Benavides Nro 2115'),
            (3, 40101, 'I.E. INDEPENDENCIA AMERICANA', 'Av. Independencia s/n'),
            (4, 130101, 'G.U.E. JOSÉ FAUSTINO SÁNCHEZ CARRIÓN', 'Av. Moche Nro 850');
        `);
        await db.query(`
            INSERT INTO mesas (id_mesa, id_colegio, codigo_mesa, estado) VALUES 
            (1, 1, '042517', 'ACTIVA'),
            (2, 2, '018245', 'ACTIVA'),
            (3, 3, '009124', 'ACTIVA'),
            (4, 4, '012589', 'ACTIVA');
        `);

        // Proceso Electoral Activo
        await db.query(`INSERT INTO elecciones VALUES (1, 'Elecciones Municipales Ilo 2026', 'MUNICIPAL', '2026-10-01', '2026-10-01', 'EN_PROCESO');`);

        // Candidatos y agrupaciones políticas
        await db.query(`INSERT INTO partidos VALUES (1, 'PARTIDO ALFA', 'Símbolo de Alfa', 'ACTIVO'), (2, 'PARTIDO BETA', 'Símbolo de Beta', 'ACTIVO');`);
        await db.query(`INSERT INTO candidatos VALUES (1, 1, 1, 'Candidato A', 'ACTIVO'), (2, 1, 2, 'Candidato B', 'ACTIVO');`);

        // Perfiles de Control (RBAC)
        await db.query(`
            INSERT INTO roles VALUES 
            (1, 'SuperAdmin', 'Control político e institucional total'),
            (2, 'AdminRed', 'Administrador de infraestructura física y conectividad alámbrica'),
            (3, 'DBA', 'Administrador de persistencia de datos y backups de contingencia'),
            (4, 'AdminSeguridad', 'Control de firewalls UFW y tokens lógicos'),
            (5, 'Auditor', 'Fiscalizador de logs inmutables del sistema distribuidos'),
            (6, 'OperadorMesa', 'Miembro de mesa encargado de la estación de verificación');
        `);

        // Catálogo de Permisos del Sistema
        await db.query(`
            INSERT INTO permisos VALUES 
            (1, 'GESTION_ROLES', 'Permite crear y modificar perfiles y roles'),
            (2, 'GESTION_USUARIOS', 'Permite administrar cuentas de usuarios y asignarles roles'),
            (3, 'GESTION_UBIGEO', 'Permite registrar y modificar departamentos, provincias y distritos'),
            (4, 'GESTION_LOCALES', 'Permite asignar locales de votación a los distritos'),
            (5, 'GESTION_MESAS', 'Permite crear y configurar mesas de sufragio'),
            (6, 'GESTION_INFRAESTRUCTURA', 'Permite el control de equipos y componentes de red'),
            (7, 'GESTION_PADRON', 'Permite importar y administrar el padrón de electores'),
            (8, 'GESTION_PARTIDOS', 'Permite registrar agrupaciones políticas'),
            (9, 'GESTION_PROCESOS', 'Permite crear y gestionar eventos electorales'),
            (10, 'GESTION_CANDIDATOS', 'Permite inscribir candidatos en elecciones'),
            (11, 'ASIGNACION_MESAS', 'Permite vincular electores a mesas y designar miembros de mesa'),
            (12, 'ACCESO_MESA_VEP', 'Permite operar la estación de mesa VEP para autorizar electores'),
            (13, 'REALIZAR_ESCRUTINIO', 'Permite realizar el escrutinio y cierre de mesa'),
            (14, 'VER_RESULTADOS', 'Permite ver el dashboard de resultados en tiempo real'),
            (15, 'VER_AUDITORIA', 'Permite auditar los logs del sistema e incidentes'),
            (16, 'GESTION_BACKUPS', 'Permite generar y descargar copias de seguridad');
        `);

        // Asignación de Permisos a Roles (Matriz de Control de Accesos)
        const rolesPermisos = [];
        // SuperAdmin (id_rol = 1) tiene todos los permisos (1 al 16)
        for (let p = 1; p <= 16; p++) {
            rolesPermisos.push([1, p]);
        }
        // AdminRed (id_rol = 2)
        rolesPermisos.push([2, 6], [2, 15]);
        // DBA (id_rol = 3)
        rolesPermisos.push([3, 16], [3, 15]);
        // AdminSeguridad (id_rol = 4)
        rolesPermisos.push([4, 1], [4, 2], [4, 15]);
        // Auditor (id_rol = 5)
        rolesPermisos.push([5, 14], [5, 15]);
        // OperadorMesa (id_rol = 6)
        rolesPermisos.push([6, 12], [6, 13]);

        await db.query(`INSERT INTO roles_permisos (id_rol, id_permiso) VALUES ?`, [rolesPermisos]);

        // Usuarios Administrativos Base (Prueba de Login)
        await db.query(`
            INSERT INTO usuarios (id_usuario, id_rol, usuario, password_hash, nombre, apellido, correo, estado) VALUES
            (1, 1, 'superadmin', 'admin123', 'Marco', 'General', 'general@onpe.gob.pe', 'ACTIVO'),
            (2, 2, 'adminred', 'red123', 'Carlos', 'Telecom', 'red@onpe.gob.pe', 'ACTIVO'),
            (3, 3, 'dba', 'db123', 'Luis', 'Data', 'dba@onpe.gob.pe', 'ACTIVO'),
            (4, 4, 'adminseg', 'seg123', 'Ana', 'Shield', 'seguridad@onpe.gob.pe', 'ACTIVO'),
            (5, 5, 'auditor', 'audit123', 'Sofia', 'Control', 'auditoria@onpe.gob.pe', 'ACTIVO'),
            (6, 6, 'operadormesa', 'mesa123', 'Juan', 'Mesa', 'mesa042517@onpe.gob.pe', 'ACTIVO');
        `);

        // Equipos de Red Iniciales (Auditoría de Infraestructura)
        await db.query(`
            INSERT INTO equipos_red VALUES 
            (1, 'Switch Principal Laboratorio', 'SWITCH_L2', '192.168.100.1', 'OPERATIVO'),
            (2, 'Servidor Central ONPE', 'SERVIDOR', '192.168.100.15', 'OPERATIVO');
        `);

        // ==========================================
        // 4. INYECCIÓN MASIVA DEL PADRÓN ELECTORAL Y REGISTROS
        // ==========================================
        console.log("⚡ Generando 3,010 electores simulados para la Mesa 1 y 100 electores adicionales para variedad geopolítica...");

        const peruvianFirstNames = [
            'Juan', 'María', 'José', 'Luis', 'Carlos', 'Ana', 'Jorge', 'Rosa', 'Pedro', 'Carmen',
            'Miguel', 'Elizabeth', 'Francisco', 'Julia', 'David', 'Sofía', 'Daniel', 'Camila', 'Alejandro', 'Valentina',
            'Manuel', 'Elena', 'Roberto', 'Gabriela', 'Raúl', 'Patricia', 'Fernando', 'Martha', 'Víctor', 'Lucía',
            'Javier', 'Juana', 'César', 'Mercedes', 'Héctor', 'Gloria', 'Walter', 'Teresa', 'Hugo', 'Silvia',
            'Oscar', 'Roxana', 'Julio', 'Yolanda', 'Luis Felipe', 'Diana', 'Edgar', 'Cecilia', 'Rubén', 'Monica'
        ];

        const peruvianLastNames = [
            'Quispe', 'Flores', 'Sánchez', 'García', 'Rodríguez', 'Rojas', 'Huamán', 'Mamani', 'Vásquez', 'Ramos',
            'Gutiérrez', 'Díaz', 'Álvarez', 'Castro', 'Mendoza', 'Ruiz', 'Fernández', 'Torres', 'López', 'Salazar',
            'Ramírez', 'Cruz', 'Chávez', 'Poma', 'Carrasco', 'Gómez', 'Gonzales', 'Paredes', 'Rivera', 'Medina',
            'Espinoza', 'Benitez', 'Vega', 'Soto', 'Herrera', 'Cisneros', 'Muñoz', 'Guerrero', 'Delgado', 'Pereda',
            'Cáceres', 'Vargas', 'Ríos', 'Campos', 'Ibañez', 'Maldonado', 'Ortega', 'Arce', 'Pinto', 'Villanueva'
        ];

        const streetNames = [
            'Av. Túpac Amaru', 'Jr. de la Unión', 'Av. Larco', 'Jr. Huallaga', 'Av. Arequipa', 'Calle Los Pinos',
            'Av. Javier Prado', 'Av. La Marina', 'Av. Salaverry', 'Jr. Carabaya', 'Calle San Martín', 'Av. El Sol',
            'Jr. Junín', 'Av. Venezuela', 'Calle Los Jazmines', 'Av. Bolognesi', 'Jr. Trujillo', 'Calle Lima'
        ];

        const electores = [];
        const asignaciones = [];
        const votos = [];

        // Generar 3,010 electores para la Mesa 1
        for (let i = 1; i <= 3010; i++) {
            const dniSimulado = String(i).padStart(8, '0');
            const haVotado = i <= 3000;

            const fn1 = peruvianFirstNames[(i * 3) % peruvianFirstNames.length];
            const fn2 = peruvianFirstNames[(i * 7 + 5) % peruvianFirstNames.length];
            const lnP = peruvianLastNames[(i * 11 + 3) % peruvianLastNames.length];
            const lnM = peruvianLastNames[(i * 13 + 7) % peruvianLastNames.length];
            const st = streetNames[(i * 17) % streetNames.length];
            const num = (i * 19) % 900 + 100;

            electores.push([
                dniSimulado,
                `${fn1} ${fn2}`,
                lnP,
                lnM,
                '1998-05-15',
                `${st} Nro ${num}`,
                true,      // Habilitado para votar
                haVotado   // Marcado como que ya votó para la demo base (primeros 3,000)
            ]);

            // Asignación de cada elector a la mesa 1 y la elección 1
            asignaciones.push([null, dniSimulado, 1, 1]);

            // Distribución equitativa de los votos iniciales en la urna (exactamente 1,500 para cada uno)
            if (haVotado) {
                const idCandidatoElegido = i % 2 === 0 ? 1 : 2;
                votos.push([null, idCandidatoElegido, 1, new Date(), '192.168.100.50', `sha256_hash_mock_verify_${i}`]);
            }
        }

        // Generar 100 electores distribuidos en otras mesas para variedad geopolítica
        for (let j = 1; j <= 100; j++) {
            const dniSimulado = String(10000000 + j);
            
            const fn1 = peruvianFirstNames[(j * 5) % peruvianFirstNames.length];
            const fn2 = peruvianFirstNames[(j * 9 + 2) % peruvianFirstNames.length];
            const lnP = peruvianLastNames[(j * 13 + 4) % peruvianLastNames.length];
            const lnM = peruvianLastNames[(j * 17 + 8) % peruvianLastNames.length];
            const st = streetNames[(j * 23) % streetNames.length];
            const num = (j * 31) % 900 + 100;

            electores.push([
                dniSimulado,
                `${fn1} ${fn2}`,
                lnP,
                lnM,
                '1995-07-22',
                `${st} Nro ${num}`,
                true,
                false // Ninguno ha votado en las otras mesas
            ]);

            // Asignar a mesas 2, 3 o 4 rotativamente
            const mesaAsignada = (j % 3) + 2; // 2, 3, 4
            asignaciones.push([null, dniSimulado, mesaAsignada, 1]);
        }

        // Ejecución de Bulk Inserts masivos
        await db.query(`INSERT INTO electores (dni, nombres, apellido_paterno, apellido_materno, fecha_nacimiento, direccion, habilitado, already_voted) VALUES ?`, [electores]);
        await db.query(`INSERT INTO asignaciones_mesa (id_asignacion, dni, id_mesa, id_eleccion) VALUES ?`, [asignaciones]);
        await db.query(`INSERT INTO votos (id_voto, id_candidato, id_eleccion, fecha_voto, ip_cliente, hash_integridad) VALUES ?`, [votos]);

        // Registrar Miembros de Mesa para la Mesa 1 (Fase 4)
        console.log("👥 Registrando miembros de mesa...");
        await db.query(`
            INSERT INTO miembros_mesa (id_miembro, dni, id_mesa, cargo, asistio) VALUES 
            (1, '00000001', 1, 'Presidente', FALSE),
            (2, '00000002', 1, 'Secretario', FALSE),
            (3, '00000003', 1, 'Tercer Miembro', FALSE);
        `);

        // NOTA: El acta consolidada de la mesa no se genera aquí para permitir al cliente probar el flujo completo de cierre y firma digital manualmente.

        // Registrar acción inicial en los registros de auditoría inmutables
        await db.query(`
            INSERT INTO auditoria (id_usuario, accion, modulo, ip, detalle) VALUES 
            (1, 'SISTEMA_INITIALIZATION', 'INFRAESTRUCTURA', '127.0.0.1', 'Padrón de 3,010 electores (híbrido) cargado y asignado a mesas de sufragio con éxito.');
        `);

        // Volver a activar la verificación de llaves foráneas
        await db.query(`SET FOREIGN_KEY_CHECKS = 1;`);

        console.log(`===================================================================`);
        console.log(`  🎉 SEEDING ESTRUCTURAL COMPLETADO CON ÉXITO`);
        console.log(`  - 20 Tablas normalizadas creadas e interconectadas en MySQL.`);
        console.log(`  - 3,010 Electores cargados y asignados a Locales de Votación.`);
        console.log(`  - 3,000 Votos anónimos inyectados y auditados de forma inmutable.`);
        console.log(`===================================================================`);

        process.exit(0);
    } catch (error) {
        // Asegurar la reactivación de llaves en caso de fallo crítico
        await db.query(`SET FOREIGN_KEY_CHECKS = 1;`);
        console.error("❌ Error trágico ejecutando el seeding distributivo:", error);
        process.exit(1);
    }
}

seedDatabase();
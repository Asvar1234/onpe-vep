# 🏛️ Guía Completa del Sistema de Simulación Electoral ONPE VEP

---

## 1. Visión General

El **Sistema de Simulación Electoral y Voto Electrónico Presencial (ONPE VEP)** es una solución tecnológica integral diseñada para simular y gestionar los procesos electorales oficiales de la **Oficina Nacional de Procesos Electorales (ONPE)** en el Perú.

### Propósito del Sistema
El objetivo principal de esta plataforma es proporcionar una arquitectura robusta, segura y descentralizada que abarque todo el ciclo de vida de un evento electoral. Esto incluye:
- **Gestión previa al sufragio**: Administración de la estructura geopolítica (Ubigeo), locales de votación, mesas de sufragio, equipos de red, padrón de electores, partidos políticos y listas de candidatos.
- **Operación durante la jornada electoral**: Consulta pública de locales para los ciudadanos, estación de control e identificación en mesa por parte de los miembros de mesa, y la **Cabina de Voto Electrónico Presencial (CVE)** en cámara secreta.
- **Cierre y pos-sufragio**: Escrutinio automatizado con generación de actas electorales firmadas digitalmente mediante algoritmos criptográficos (`SHA-256`), transmisión segura de actas, auditoría de eventos y tablero de resultados en vivo.

---

## 2. Arquitectura y Tecnologías

El sistema está desarrollado sobre una arquitectura cliente-servidor distribuida, conteinerizada mediante Docker y preparada para la comunicación en tiempo real entre la central y los locales de sufragio.

```
       ┌─────────────────────────────────────────────────────────┐
       │                   CAPA DE PRESENTACIÓN                  │
       │                   (Frontend - Vite + React 19)          │
       │   - Portal Ciudadano   - Estación Mesa VEP              │
       │   - Cabina CVE         - Consola Admin & Dashboard      │
       └────────────────────────────┬────────────────────────────┘
                                    │ HTTP / REST / WebSockets
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                    CAPA DE LÓGICA                       │
       │                 (Backend - Node.js + Express)           │
       │   - API RESTful        - WebSockets (Socket.io)         │
       │   - RBAC & Auditoría   - Firma Digital Criptográfica    │
       └────────────────────────────┬────────────────────────────┘
                                    │ MySQL2 (Pool de Conexiones)
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                  CAPA DE PERSISTENCIA                   │
       │                   (Base de Datos - MySQL 8.0)           │
       │   - Tablas Relacionales con Restricciones FK             │
       │   - Votos, Actas, Padrón, Usuarios & Auditoría           │
       └─────────────────────────────────────────────────────────┘
```

### Componentes y Tecnologías Utilizadas

| Capa / Componente | Tecnología | Descripción |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, React Router DOM v7, Socket.io Client | Interfaz web de alta velocidad que provee tanto el portal del ciudadano como la consola administrativa y la cabina de votación. |
| **Backend** | Node.js, Express 5, Socket.io | Servidor central encargado del procesamiento de solicitudes RESTful, validaciones de seguridad, emisión de firmas criptográficas y difusión WebSocket. |
| **Tiempo Real** | Socket.io (WebSockets) | Canal de comunicación bidireccional en tiempo real para la transmisión instantánea de actas procesadas hacia el Dashboard de Resultados. |
| **Persistencia** | MySQL 8.0, Driver `mysql2` | Motor de base de datos relacional con soporte de transacciones, llaves foráneas y pool de conexiones optimizado. |
| **Seguridad y Firma** | Node.js `crypto` (`SHA-256`), RBAC | Módulo de hash criptográfico para generación de firma digital de actas y control de acceso basado en roles. |
| **Contenedores** | Docker, Docker Compose | Orquestación completa de servicios en contenedores (`db`, `backend`, `frontend`) con variables de entorno y *healthchecks*. |

---

## 3. Módulos Principales

La plataforma se organiza funcionalmente en 5 módulos articulados entre sí:

### 🛡️ Módulo 1: Núcleo de Seguridad y Accesos
- **Roles y Permisos (RBAC)**: Configuración y administración de permisos por rol (`roles`, `permisos`, `roles_permisos`).
- **Gestión de Usuarios Administrativos**: Registro y mantenimiento de usuarios autorizados con sus respectivas credenciales en la tabla `usuarios`.
- **Autenticación (Login)**: Verificación de credenciales, emisión de token de sesión y registro de sesiones en `sesiones_usuario`.
- **Monitor de Auditoría**: Bitácora inmutable de eventos (`auditoria`) y registro de `incidentes_seguridad`.
- **Panel de Backups**: Gestión y descarga de respaldos de la base de datos de la ONPE.

### 🌍 Módulo 2: Infraestructura y Geografía
- **Ubigeo Geopolítico**: Mantenimiento de la jerarquía geográfica nacional (`departamentos`, `provincias`, `distritos`).
- **Locales de Votación**: Asignación de instituciones educativas físicas a sus distritos correspondientes (`colegios`).
- **Mesas de Sufragio**: Gestión de las mesas físicas de votación y su vinculación con locales (`mesas`).
- **Inventario Tecnológico (Equipos de Red)**: Registro y monitoreo del hardware distribuido en locales de votación (`equipos_red`).

### 👥 Módulo 3: Padrón y Actores Electorales
- **Padrón Electoral**: Base de datos de ciudadanos habilitados para ejercer su derecho al voto (`electores`).
- **Partidos Políticos**: Registro de agrupaciones y símbolos políticos (`partidos`).
- **Procesos Electorales**: Definición del evento electoral, tipo y vigencia (`elecciones`).
- **Inscripción de Candidatos**: Asignación de personas a partidos y procesos electorales específicos (`candidatos`).
- **Asignación de Mesas y Miembros**: Distribución de electores a mesas (`asignaciones_mesa`) y designación de miembros de mesa (`miembros_mesa`).

### 🗳️ Módulo 4: Operación de Campo y VEP
- **Portal Ciudadano (Consulta de Local)**: Consulta pública donde el elector ingresa su DNI y obtiene su colegio, dirección y mesa asignada.
- **Estación de Mesa VEP**: Panel utilizado por el miembro de mesa para registrar la asistencia del elector y autorizar temporalmente su DNI para pasar a la cabina.
- **Cabina VEP (CVE - Cámara Secreta)**: Interfaz táctil donde el ciudadano emite su voto electrónico de manera anónima y segura.
- **Escrutinio y Cierre de Mesa**: Panel del operador para consolidar los votos de la mesa, generar el acta oficial con hash de firma digital y transmitir el acta al centro de cómputo.

### 📊 Módulo 5: Resultados y Supervisión
- **Dashboard de Resultados en Vivo**: Pantalla de visualización en tiempo real con transmisión síncrona mediante WebSockets de votos válidos, blancos, nulos y actas procesadas.

---

## 4. El Flujo de Sufragio

El proceso de votación electrónica presencial (VEP) sigue una secuencia estricta de 5 pasos coordinados entre las estaciones físicas y el backend central:

```
 [ Paso 1 ] Ciudadano consulta su local y mesa en el Portal Público (por DNI)
     │
     ▼
 [ Paso 2 ] Ciudadano se presenta a su Mesa -> Miembro de Mesa verifica DNI y AUTORIZA en Estación VEP
     │        └──> Backend guarda el DNI en 'dnisAutorizadosMesa' (Escudo en Memoria) y marca asistencia
     ▼
 [ Paso 3 ] Ciudadano ingresa a la Cabina VEP (CVE) -> Digita su DNI autorizado
     │        ├──> Backend valida autorización y que 'already_voted == false'
     │        ├──> Elector selecciona sus candidatos y confirma voto
     │        └──> Backend registra voto en 'votos' (con Hash SHA-256) y marca 'already_voted = true'
     ▼
 [ Paso 4 ] Cierre de Jornada -> Operador ejecuta Escrutinio y Cierre de Mesa
     │        ├──> Backend totaliza votos válidos, blancos y nulos
     │        ├──> Genera registro en 'actas' con 'hash_firma_digital' (SHA-256)
     │        └──> Emite evento WebSocket 'acta_transmitida'
     ▼
 [ Paso 5 ] Transmisión Inmediata -> El Dashboard de Resultados recibe el acta y actualiza los conteos en vivo
```

### Detalle Operativo de los Pasos:

1. **Consulta de Ubicación**: El elector ingresa su DNI en `/consulta` para ubicar su colegio y número de mesa.
2. **Autorización en Mesa**: El miembro de mesa ingresa a `/modelo-vep/mesa`, busca el DNI del elector, registra su asistencia (`asistio = true`) y presiona **"Autorizar Voto VEP"**. Esto añade el DNI a un conjunto temporal seguro en memoria (`dnisAutorizadosMesa`).
3. **Votación Electrónica en Cabina**: El ciudadano acude a la pantalla en cámara secreta (`/modelo-vep/cabina`), digita su DNI. El servidor verifica que el DNI esté autorizado y no haya votado previamente (`already_voted = false`). Al confirmar la elección, se inserta un registro anónimo en la tabla `votos` firmado con un `hash_integridad` y se actualiza el elector como `already_voted = true`. El DNI se remueve inmediatamente de la memoria temporal.
4. **Escrutinio Automatizado**: Al finalizar el horario de votación, el operador de mesa en `/modelo-vep/cierre` da clic en **"Procesar Escrutinio y Firmar Digitalmente Acta"**. El sistema calcula los resultados, construye el hash de firma digital y marca el acta como `'TRANSMITIDA'`.
5. **Difusión en Tiempo Real**: Al guardarse el acta, el backend emite un mensaje mediante `Socket.io` (`io.emit('acta_transmitida', ...)`). El **Dashboard de Resultados** en `/resultados` captura la señal e incrementa de forma instantánea el conteo global y los porcentajes.

---

## 5. Roles y Seguridad

El sistema implementa un esquema de **Seguridad en Profundidad (Defense in Depth)** que abarca control de acceso basado en roles, escudos en memoria, encriptación criptográfica y auditoría.

### Matriz de Roles y Privilegios

| Rol | Alcance y Permisos | Módulos Accesibles |
| :--- | :--- | :--- |
| **SuperAdmin** | Acceso total al sistema, administración de usuarios, roles, infraestructura, padrón y operaciones. | Todos los módulos y rutas. |
| **OperadorMesa** | Gestión operativa de la mesa durante el sufragio y ejecución del escrutinio final. | Estación de Mesa VEP (`/modelo-vep/mesa`), Cierre de Mesa (`/modelo-vep/cierre`). |
| **Auditor** | Monitoreo inmutable de la transparencia electoral, logs de auditoría y tableros de control. | Monitor de Auditoría (`/seguridad/auditoria`), Dashboard de Resultados (`/resultados`). |
| **AdminRed** | Gestión del hardware e infraestructura tecnológica desplegada en los centros de votación. | Inventario de Red (`/infraestructura/red`). |
| **DBA** | Administración de respaldos y mantenimiento de la base de datos de la ONPE. | Consola de Backups (`/seguridad/backups`). |

### Mecanismos de Seguridad Implementados

1. **Control de Acceso Basado en Roles (RBAC)**:
   - Componente React `<RutaProtegida>` que intercepta la navegación e impide el acceso no autorizado a rutas privadas según el rol en localStorage/token.
2. **Escudo de Seguridad en Memoria (`dnisAutorizadosMesa`)**:
   - Para evitar suplantaciones o sufragios no autorizados, la cabina solo permite votar si el DNI fue explícitamente habilitado minutos antes en la mesa por un miembro de mesa autorizado.
3. **Firma Digital Criptográfica de Actas (`SHA-256`)**:
   - Cada acta electoral generada incluye un campo `hash_firma_digital` generado a partir del `id_acta`, `id_mesa`, votos válidos/blancos/nulos y una clave privada institucional mediante la librería `crypto` de Node.js.
4. **Integridad del Voto Anónimo**:
   - Los registros de la tabla `votos` contienen un `hash_integridad` para garantizar que la base de datos no haya sido manipulada, sin guardar ninguna vinculación directa entre la identidad del elector y la opción elegida.
5. **Auditaría Inmutable Asíncrona**:
   - Función `registrarAuditoria()` que guarda en background cada acción administrativa, módulo afectado, dirección IP y detalle sin penalizar el tiempo de respuesta de los endpoints REST.

---

## 6. La Base de Datos

La base de datos `onpe_db` está estructurada en un modelo relacional de **22 tablas** distribuidas en los 5 módulos funcionales del sistema.

### Esquema Relacional Completo de las 22 Tablas

El siguiente mapa representa las **22 tablas** de la base de datos `onpe_db` organizadas por sus 5 módulos relacionales:

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                MÓDULO 1: GEOGRAFÍA E INFRAESTRUCTURA                    │
│  [departamentos] ──► [provincias] ──► [distritos] ──► [colegios] ──► [mesas]            │
└───────────────────────────────────────────┬──────────────────────────────┬──────────────┘
                                            │                              │
                                            ▼                              ▼
┌───────────────────────────────────────────┴──────────────────────────────┴──────────────┐
│                                MÓDULO 2: PADRÓN Y ELECCIONES                            │
│  [electores] ──► [asignaciones_mesa] ◄── [mesas] ──► [miembros_mesa]                    │
│  [elecciones] ──► [asignaciones_mesa]                                                   │
└───────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            │
                                            ▼
┌───────────────────────────────────────────┴─────────────────────────────────────────────┐
│                            MÓDULO 3: VOTACIÓN, CANDIDATOS Y ACTAS                       │
│  [partidos] ──► [candidatos] ◄── [elecciones]                                           │
│  [candidatos] ──► [votos]                                                               │
│  [mesas] ──► [actas] ◄── [elecciones]                                                   │
└───────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            │
                                            ▼
┌───────────────────────────────────────────┴─────────────────────────────────────────────┐
│                            MÓDULO 4: SEGURIDAD Y CONTROL DE ACCESO (RBAC)               │
│  [roles] ◄───► [roles_permisos] ◄───► [permisos]                                        │
│  [roles] ──► [usuarios] ──► [sesiones_usuario]                                          │
└───────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            │
                                            ▼
┌───────────────────────────────────────────┴─────────────────────────────────────────────┐
│                            MÓDULO 5: AUDITORÍA E INFRAESTRUCTURA                        │
│  [usuarios] ──► [auditoria]               [equipos_red] ──► [incidentes_seguridad]      │
│  [usuarios] ──► [backups]                                                               │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### Diccionario Completo de las 22 Tablas por Módulo

#### Módulo 1: Geografía e Infraestructura Local
- **`departamentos`**: `(id_departamento PK, nombre)` — Regiones geopolíticas del Perú.
- **`provincias`**: `(id_provincia PK, id_departamento FK, nombre)` — Provincias asignadas a departamentos.
- **`distritos`**: `(id_distrito PK, id_provincia FK, nombre)` — Distritos dentro de las provincias.
- **`colegios`**: `(id_colegio PK, id_distrito FK, nombre, direccion)` — Instituciones educativas donde se vota.
- **`mesas`**: `(id_mesa PK, id_colegio FK, codigo_mesa, estado)` — Mesas físicas de sufragio.

#### Módulo 2: Padrón Electoral y Procesos
- **`electores`**: `(dni PK, nombres, apellido_paterno, apellido_materno, fecha_nacimiento, direccion, habilitado, already_voted)` — Padrón nacional de votantes.
- **`elecciones`**: `(id_eleccion PK, nombre, tipo, fecha_inicio, fecha_fin, estado)` — Procesos electorales registrados.
- **`asignaciones_mesa`**: `(id_asignacion PK, dni FK, id_mesa FK, id_eleccion FK)` — Relación que determina en qué mesa vota cada ciudadano.
- **`miembros_mesa`**: `(id_miembro PK, dni FK, id_mesa FK, cargo, asistio)` — Presidentes, secretarios y vocales designados.

#### Módulo 3: Actores Electorales, Votos y Actas
- **`partidos`**: `(id_partido PK, nombre, simbolo, estado)` — Organizaciones políticas inscritas.
- **`candidatos`**: `(id_candidato PK, id_eleccion FK, id_partido FK, nombre, estado)` — Lista de candidatos a elección.
- **`votos`**: `(id_voto PK, id_candidato FK, id_eleccion FK, fecha_voto, ip_cliente, hash_integridad)` — Registros individuales de votos emitidos en la cabina.
- **`actas`**: `(id_acta PK, id_mesa FK, id_eleccion FK, total_votos_validos, total_votos_blancos, total_votos_nulos, hash_firma_digital, estado)` — Actas oficiales consolidadas por mesa.

#### Módulo 4: Seguridad y Control de Usuarios
- **`roles`**: `(id_rol PK, nombre, descripcion)` — Catálogo de roles del sistema.
- **`permisos`**: `(id_permiso PK, nombre, descripcion)` — Definición de capacidades operativas.
- **`roles_permisos`**: `(id_rol PK/FK, id_permiso PK/FK)` — Tabla intermedia para relación N:M entre roles y permisos.
- **`usuarios`**: `(id_usuario PK, id_rol FK, usuario, password_hash, nombre, apellido, correo, estado, fecha_creacion)` — Cuentas del personal administrativo.
- **`sesiones_usuario`**: `(id_sesion PK, id_usuario FK, token, fecha_inicio, fecha_fin, ip, estado)` — Control de inicios de sesión activos.

#### Módulo 5: Auditoría e Infraestructura Tecnológica
- **`auditoria`**: `(id_log PK, id_usuario FK, accion, modulo, fecha_hora, ip, detalle)` — Bitácora histórica de eventos.
- **`equipos_red`**: `(id_equipo PK, nombre, tipo, ip, estado)` — Hardware de red asignado a centros de cómputo/locales.
- **`incidentes_seguridad`**: `(id_incidente PK, id_equipo FK, fecha_hora, tipo, nivel_riesgo, estado, descripcion)` — Alertas de seguridad del sistema.
- **`backups`**: `(id_backup PK, id_usuario FK, nombre_archivo, tamaño_mb, fecha_creacion, estado)` — Historial de copias de seguridad.

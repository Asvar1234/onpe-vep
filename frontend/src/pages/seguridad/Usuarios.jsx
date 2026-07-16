import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Usuarios() {
    const [usuarios, setUsuarios] = useState([]);
    const [roles, setRoles] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario de Usuario
    const [editandoId, setEditandoId] = useState(null);
    const [usuarioForm, setUsuarioForm] = useState({
        usuario: '',
        password: '',
        nombre: '',
        apellido: '',
        correo: '',
        id_rol: '',
        estado: 'ACTIVO'
    });

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            const [resUsuarios, resRoles] = await Promise.all([
                fetch(`${BACKEND_URL}/api/seguridad/usuarios`),
                fetch(`${BACKEND_URL}/api/seguridad/roles`)
            ]);
            const dataUsuarios = await resUsuarios.json();
            const dataRoles = await resRoles.json();

            if (dataUsuarios.success && dataRoles.success) {
                setUsuarios(dataUsuarios.usuarios);
                setRoles(dataRoles.roles);
                if (dataRoles.roles.length > 0) {
                    setUsuarioForm(prev => ({ ...prev, id_rol: dataRoles.roles[0].id_rol }));
                }
            } else {
                mostrarMensaje('Error al obtener datos del servidor.', 'error');
            }
        } catch (err) {
            mostrarMensaje('Falla de conectividad con el servidor central.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const mostrarMensaje = (texto, tipo) => {
        setMensaje({ texto, tipo });
        setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
    };

    const limpiarFormulario = () => {
        setEditandoId(null);
        setUsuarioForm({
            usuario: '',
            password: '',
            nombre: '',
            apellido: '',
            correo: '',
            id_rol: roles.length > 0 ? roles[0].id_rol : '',
            estado: 'ACTIVO'
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value } = e.target;
        setUsuarioForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const guardarUsuario = async (e) => {
        e.preventDefault();

        // Validaciones básicas
        if (!usuarioForm.usuario || !usuarioForm.correo || !usuarioForm.id_rol) {
            mostrarMensaje('Por favor completa todos los campos requeridos.', 'error');
            return;
        }

        if (!editandoId && !usuarioForm.password) {
            mostrarMensaje('La contraseña es requerida para nuevos usuarios.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoId
                ? `${BACKEND_URL}/api/seguridad/usuarios/${editandoId}`
                : `${BACKEND_URL}/api/seguridad/usuarios`;

            const metodo = editandoId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(usuarioForm)
            });

            const data = await res.json();
            if (data.success) {
                mostrarMensaje(editandoId ? '✔️ Usuario actualizado con éxito.' : '✔️ Usuario registrado con éxito.', 'success');
                limpiarFormulario();
                await cargarDatos();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al intentar guardar.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarUsuario = (user) => {
        setEditandoId(user.id_usuario);
        setUsuarioForm({
            usuario: user.usuario,
            password: '', // Dejar en blanco en edición por seguridad
            nombre: user.nombre || '',
            apellido: user.apellido || '',
            correo: user.correo,
            id_rol: user.id_rol,
            estado: user.estado
        });
    };

    if (cargando && usuarios.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Accediendo al Padrón de Usuarios...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ONPE</div>
                <h1 style={styles.title}>GESTIÓN DE USUARIOS Y CRITERIOS RBAC</h1>
                <p style={styles.subtitle}>Consola Administrativa de Cuentas de Operadores y Fiscales</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario de registro / edición */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoId ? '⚙️ Editar Cuenta de Red' : '👤 Registrar Cuenta de Red'}
                    </h3>
                    <p style={styles.cardDesc}>
                        {editandoId ? 'Modifique los campos necesarios. Deje la contraseña en blanco si no desea cambiarla.' : 'Complete la información para ingresar un nuevo operador en el Data Center.'}
                    </p>

                    <form onSubmit={guardarUsuario} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Usuario (Acceso): *</label>
                            <input
                                type="text"
                                name="usuario"
                                value={usuarioForm.usuario}
                                onChange={manejarCambioInput}
                                placeholder="Ej: jmesa"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>
                                {editandoId ? 'Contraseña (Dejar en blanco para no cambiar):' : 'Contraseña: *'}
                            </label>
                            <input
                                type="password"
                                name="password"
                                value={usuarioForm.password}
                                onChange={manejarCambioInput}
                                placeholder="••••••••"
                                style={styles.input}
                                required={!editandoId}
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Correo Institucional: *</label>
                            <input
                                type="email"
                                name="correo"
                                value={usuarioForm.correo}
                                onChange={manejarCambioInput}
                                placeholder="usuario@onpe.gob.pe"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.row}>
                            <div style={{ ...styles.inputGroup, flex: 1 }}>
                                <label style={styles.label}>Nombre:</label>
                                <input
                                    type="text"
                                    name="nombre"
                                    value={usuarioForm.nombre}
                                    onChange={manejarCambioInput}
                                    placeholder="Juan"
                                    style={styles.input}
                                />
                            </div>
                            <div style={{ ...styles.inputGroup, flex: 1 }}>
                                <label style={styles.label}>Apellido:</label>
                                <input
                                    type="text"
                                    name="apellido"
                                    value={usuarioForm.apellido}
                                    onChange={manejarCambioInput}
                                    placeholder="Pérez"
                                    style={styles.input}
                                />
                            </div>
                        </div>

                        <div style={styles.row}>
                            <div style={{ ...styles.inputGroup, flex: 1 }}>
                                <label style={styles.label}>Rol Asignado: *</label>
                                <select
                                    name="id_rol"
                                    value={usuarioForm.id_rol}
                                    onChange={manejarCambioInput}
                                    style={styles.select}
                                    required
                                >
                                    {roles.map(rol => (
                                        <option key={rol.id_rol} value={rol.id_rol}>
                                            {rol.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ ...styles.inputGroup, flex: 1 }}>
                                <label style={styles.label}>Estado de la Cuenta: *</label>
                                <select
                                    name="estado"
                                    value={usuarioForm.estado}
                                    onChange={manejarCambioInput}
                                    style={styles.select}
                                    required
                                >
                                    <option value="ACTIVO">ACTIVO</option>
                                    <option value="INACTIVO">INACTIVO</option>
                                </select>
                            </div>
                        </div>

                        <div style={styles.buttonGroup}>
                            <button type="submit" style={styles.btnPrimary}>
                                {editandoId ? 'Guardar Cambios' : 'Registrar Cuenta'}
                            </button>
                            {editandoId && (
                                <button type="button" onClick={limpiarFormulario} style={styles.btnSecondary}>
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                {/* Tabla de listado de usuarios */}
                <section style={styles.tableCard}>
                    <h3 style={styles.cardTitle}>Listado General de Operadores</h3>
                    <p style={styles.cardDesc}>Registros activos y bloqueados en el sistema de sufragio.</p>

                    {mensaje.texto && (
                        <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
                            {mensaje.texto}
                        </div>
                    )}

                    <div style={styles.tableContainer}>
                        <table style={styles.table}>
                            <thead>
                                <tr style={styles.thRow}>
                                    <th style={styles.th}>Operador</th>
                                    <th style={styles.th}>Nombre</th>
                                    <th style={styles.th}>Correo</th>
                                    <th style={styles.th}>Rol</th>
                                    <th style={styles.th}>Estado</th>
                                    <th style={styles.th}>Acción</th>
                                </tr>
                            </thead>
                            <tbody>
                                {usuarios.map(user => (
                                    <tr key={user.id_usuario} style={styles.tr}>
                                        <td style={{ ...styles.td, fontWeight: 'bold' }}>{user.usuario}</td>
                                        <td style={styles.td}>{user.nombre} {user.apellido}</td>
                                        <td style={styles.td}>{user.correo}</td>
                                        <td style={styles.td}>
                                            <span style={styles.roleBadge}>{user.nombre_rol}</span>
                                        </td>
                                        <td style={styles.td}>
                                            <span style={user.estado === 'ACTIVO' ? styles.statusActive : styles.statusInactive}>
                                                {user.estado}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            <button onClick={() => editarUsuario(user)} style={styles.btnEdit}>
                                                ✏️ Editar
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>

            <footer style={styles.footer}>
                <button onClick={() => navigate('/')} style={styles.backButton}>
                    ← Volver al Menú Principal
                </button>
            </footer>
        </div>
    );
}

const styles = {
    container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#f1f5f9', minHeight: '100vh', display: 'flex', flexDirection: 'column' },
    header: { textAlign: 'center', padding: '25px', backgroundColor: '#0a2540', color: '#fff', borderBottom: '4px solid #e67e22' },
    title: { margin: '5px 0', fontSize: '22px', fontWeight: 'bold', letterSpacing: '0.5px' },
    subtitle: { margin: '5px 0 0 0', fontSize: '13px', color: '#bdc3c7' },
    badge: { backgroundColor: '#e67e22', color: '#fff', display: 'inline-block', padding: '4px 12px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', marginBottom: '5px' },
    loadingContainer: { backgroundColor: '#0f172a', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' },
    spinner: { border: '4px solid rgba(255, 255, 255, 0.1)', width: '36px', height: '36px', borderRadius: '50%', borderLeftColor: '#e67e22', animation: 'spin 1s linear infinite' },
    mainLayout: { display: 'flex', flex: 1, padding: '25px', gap: '25px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box', flexWrap: 'wrap' },
    formCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '1', minWidth: '350px', display: 'flex', flexDirection: 'column', gap: '15px' },
    tableCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '2', minWidth: '450px', display: 'flex', flexDirection: 'column', gap: '15px' },
    cardTitle: { margin: 0, fontSize: '16px', color: '#0a2540', fontWeight: 'bold' },
    cardDesc: { margin: 0, fontSize: '12px', color: '#64748b', lineHeight: '1.4' },
    form: { display: 'flex', flexDirection: 'column', gap: '15px' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
    row: { display: 'flex', gap: '15px' },
    label: { fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    // Modifica estas dos propiedades en tu objeto styles:
    input: {
        width: '100%',
        boxSizing: 'border-box',
        padding: '10px 12px',
        border: '1px solid #cbd5e1',
        borderRadius: '6px',
        fontSize: '14px',
        outline: 'none',
        backgroundColor: '#f8fafc',
        color: '#334155'
    },
    select: {
        width: '100%',
        boxSizing: 'border-box',
        padding: '10px 12px',
        border: '1px solid #cbd5e1',
        borderRadius: '6px',
        fontSize: '14px',
        outline: 'none',
        backgroundColor: '#f8fafc',
        color: '#334155',
        fontWeight: 'bold'
    },
    buttonGroup: { display: 'flex', gap: '10px', marginTop: '10px' },
    btnPrimary: { padding: '12px 20px', backgroundColor: '#0a2540', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', flex: 1 },
    btnSecondary: { padding: '12px 20px', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' },
    tableContainer: { overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px' },
    table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
    thRow: { backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' },
    th: { padding: '12px', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    tr: { borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' },
    td: { padding: '12px', fontSize: '13px', color: '#334155' },
    roleBadge: { backgroundColor: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    statusActive: { backgroundColor: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    statusInactive: { backgroundColor: '#fee2e2', color: '#b91c1c', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    btnEdit: { padding: '5px 10px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

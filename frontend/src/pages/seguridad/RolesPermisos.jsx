import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function RolesPermisos() {
    const [roles, setRoles] = useState([]);
    const [permisos, setPermisos] = useState([]);
    const [rolSeleccionado, setRolSeleccionado] = useState(null);
    const [permisosSeleccionados, setPermisosSeleccionados] = useState([]);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const [guardando, setGuardando] = useState(false);
    const [cargando, setCargando] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const cargarDatosIniciales = async () => {
            try {
                const [resRoles, resPermisos] = await Promise.all([
                    fetch(`${BACKEND_URL}/api/seguridad/roles`),
                    fetch(`${BACKEND_URL}/api/seguridad/permisos`)
                ]);
                const dataRoles = await resRoles.json();
                const dataPermisos = await resPermisos.json();

                if (dataRoles.success && dataPermisos.success) {
                    setRoles(dataRoles.roles);
                    setPermisos(dataPermisos.permisos);
                    if (dataRoles.roles.length > 0) {
                        setRolSeleccionado(dataRoles.roles[0]);
                    }
                } else {
                    mostrarMensaje('Error al obtener datos del servidor.', 'error');
                }
            } catch (err) {
                mostrarMensaje('Falla de conexión con el Data Center.', 'error');
            } finally {
                setCargando(false);
            }
        };

        cargarDatosIniciales();
    }, []);

    useEffect(() => {
        if (!rolSeleccionado) return;

        const cargarPermisosDeRol = async () => {
            try {
                const res = await fetch(`${BACKEND_URL}/api/seguridad/roles/${rolSeleccionado.id_rol}/permisos`);
                const data = await res.json();
                if (data.success) {
                    setPermisosSeleccionados(data.permisos);
                } else {
                    mostrarMensaje('Error al cargar permisos del rol.', 'error');
                }
            } catch (err) {
                mostrarMensaje('Error al consultar permisos.', 'error');
            }
        };

        cargarPermisosDeRol();
    }, [rolSeleccionado]);

    const mostrarMensaje = (texto, tipo) => {
        setMensaje({ texto, tipo });
        setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
    };

    const togglePermiso = (idPermiso) => {
        setPermisosSeleccionados(prev => 
            prev.includes(idPermiso)
                ? prev.filter(id => id !== idPermiso)
                : [...prev, idPermiso]
        );
    };

    const guardarCambios = async () => {
        if (!rolSeleccionado) return;
        setGuardando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/seguridad/roles/${rolSeleccionado.id_rol}/permisos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ permisos: permisosSeleccionados })
            });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Matriz de permisos actualizada exitosamente.', 'success');
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Falla de conectividad al guardar.', 'error');
        } finally {
            setGuardando(false);
        }
    };

    const agruparPermisos = () => {
        const grupos = {};
        permisos.forEach(p => {
            let grupo = 'Otros Permisos';
            if (p.nombre.startsWith('GESTION_ROLES') || p.nombre.startsWith('GESTION_USUARIOS')) {
                grupo = 'Seguridad y Accesos';
            } else if (p.nombre.startsWith('GESTION_UBIGEO') || p.nombre.startsWith('GESTION_LOCALES') || p.nombre.startsWith('GESTION_MESAS') || p.nombre.startsWith('GESTION_INFRAESTRUCTURA')) {
                grupo = 'Infraestructura y Territorio';
            } else if (p.nombre.startsWith('GESTION_PADRON') || p.nombre.startsWith('GESTION_PARTIDOS') || p.nombre.startsWith('GESTION_PROCESOS') || p.nombre.startsWith('GESTION_CANDIDATOS') || p.nombre.startsWith('ASIGNACION_MESAS')) {
                grupo = 'Padrón y Candidaturas';
            } else if (p.nombre.startsWith('ACCESO_MESA') || p.nombre.startsWith('REALIZAR_ESCRUTINIO')) {
                grupo = 'Operaciones de Campo (VEP)';
            } else if (p.nombre.startsWith('VER_RESULTADOS') || p.nombre.startsWith('VER_AUDITORIA') || p.nombre.startsWith('GESTION_BACKUPS')) {
                grupo = 'Monitoreo y Fiscalización';
            }
            if (!grupos[grupo]) grupos[grupo] = [];
            grupos[grupo].push(p);
        });
        return grupos;
    };

    if (cargando) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando infraestructura de seguridad...</p>
            </div>
        );
    }

    const permisosAgrupados = agruparPermisos();

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ONPE</div>
                <h1 style={styles.title}>MATRIZ DE ROLES Y PERMISOS (RBAC)</h1>
                <p style={styles.subtitle}>Consola Institucional de Control de Accesos Lógicos</p>
            </header>

            <main style={styles.mainLayout}>
                <section style={styles.sidebar}>
                    <h3 style={styles.sidebarTitle}>Perfiles del Sistema</h3>
                    <div style={styles.rolesList}>
                        {roles.map(rol => (
                            <button
                                key={rol.id_rol}
                                onClick={() => setRolSeleccionado(rol)}
                                style={{
                                    ...styles.roleButton,
                                    ...(rolSeleccionado?.id_rol === rol.id_rol ? styles.roleButtonActive : {})
                                }}
                            >
                                <span style={styles.roleIcon}>🛡️</span>
                                <div style={{ textAlign: 'left' }}>
                                    <div style={styles.roleName}>{rol.nombre}</div>
                                    <div style={styles.roleDesc}>{rol.descripcion}</div>
                                </div>
                            </button>
                        ))}
                    </div>
                </section>

                <section style={styles.content}>
                    {rolSeleccionado && (
                        <>
                            <div style={styles.contentHeader}>
                                <div>
                                    <h2 style={styles.contentTitle}>Permisos para: {rolSeleccionado.nombre}</h2>
                                    <p style={styles.contentSubtitle}>Configure los accesos autorizados para este perfil</p>
                                </div>
                                <button
                                    onClick={guardarCambios}
                                    disabled={guardando}
                                    style={styles.saveButton}
                                >
                                    {guardando ? 'Guardando...' : 'Guardar Cambios'}
                                </button>
                            </div>

                            {mensaje.texto && (
                                <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
                                    {mensaje.texto}
                                </div>
                            )}

                            <div style={styles.permisosScroll}>
                                {Object.keys(permisosAgrupados).map(grupo => (
                                    <div key={grupo} style={styles.grupoCard}>
                                        <h4 style={styles.grupoTitle}>{grupo}</h4>
                                        <div style={styles.permisosGrid}>
                                            {permisosAgrupados[grupo].map(permiso => {
                                                const estaActivo = permisosSeleccionados.includes(permiso.id_permiso);
                                                return (
                                                    <div
                                                        key={permiso.id_permiso}
                                                        onClick={() => togglePermiso(permiso.id_permiso)}
                                                        style={{
                                                            ...styles.permisoItem,
                                                            ...(estaActivo ? styles.permisoItemActive : {})
                                                        }}
                                                    >
                                                        <div style={styles.checkboxContainer}>
                                                            <input
                                                                type="checkbox"
                                                                checked={estaActivo}
                                                                readOnly
                                                                style={styles.hiddenCheckbox}
                                                            />
                                                            <div style={{
                                                                ...styles.customCheckbox,
                                                                ...(estaActivo ? styles.customCheckboxActive : {})
                                                            }}>
                                                                {estaActivo && '✓'}
                                                            </div>
                                                        </div>
                                                        <div style={styles.permisoInfo}>
                                                            <div style={styles.permisoName}>{permiso.nombre}</div>
                                                            <div style={styles.permisoDesc}>{permiso.descripcion}</div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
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
    mainLayout: { display: 'flex', flex: 1, padding: '25px', gap: '25px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box' },
    sidebar: { width: '320px', backgroundColor: '#ffffff', borderRadius: '8px', padding: '20px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', display: 'flex', flexDirection: 'column', gap: '15px' },
    sidebarTitle: { margin: '0 0 10px 0', color: '#0a2540', fontSize: '16px', fontWeight: 'bold', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' },
    rolesList: { display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto' },
    roleButton: { display: 'flex', gap: '12px', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '6px', backgroundColor: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s', outline: 'none' },
    roleButtonActive: { borderColor: '#e67e22', backgroundColor: '#fff7ed', boxShadow: '0 0 0 1px #e67e22' },
    roleIcon: { fontSize: '18px', marginTop: '2px' },
    roleName: { fontWeight: 'bold', fontSize: '14px', color: '#1e293b' },
    roleDesc: { fontSize: '11px', color: '#64748b', marginTop: '3px', lineHeight: '1.3' },
    content: { flex: 1, backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', display: 'flex', flexDirection: 'column', gap: '20px' },
    contentHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f1f5f9', paddingBottom: '15px' },
    contentTitle: { margin: 0, fontSize: '18px', color: '#0a2540', fontWeight: 'bold' },
    contentSubtitle: { margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' },
    saveButton: { padding: '10px 20px', backgroundColor: '#10b981', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', transition: 'background-color 0.2s' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold' },
    permisosScroll: { flex: 1, display: 'flex', flexDirection: 'column', gap: '25px', overflowY: 'auto', paddingRight: '5px', maxHeight: '550px' },
    grupoCard: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '15px', backgroundColor: '#f8fafc' },
    grupoTitle: { margin: '0 0 12px 0', fontSize: '13px', color: '#e67e22', fontWeight: 'bold', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' },
    permisosGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
    permisoItem: { display: 'flex', gap: '10px', padding: '10px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s', userSelect: 'none' },
    permisoItemActive: { borderColor: '#cbd5e1', backgroundColor: '#f1f5f9' },
    checkboxContainer: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
    hiddenCheckbox: { display: 'none' },
    customCheckbox: { width: '18px', height: '18px', border: '2px solid #cbd5e1', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold', color: '#fff', backgroundColor: '#fff', transition: 'all 0.2s' },
    customCheckboxActive: { borderColor: '#e67e22', backgroundColor: '#e67e22' },
    permisoInfo: { display: 'flex', flexDirection: 'column', gap: '2px' },
    permisoName: { fontSize: '12px', fontWeight: 'bold', color: '#334155' },
    permisoDesc: { fontSize: '10px', color: '#64748b', lineHeight: '1.2' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

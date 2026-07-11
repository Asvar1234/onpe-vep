import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Elecciones() {
    const [elecciones, setElecciones] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario de Eleccion
    const [editandoId, setEditandoId] = useState(null);
    const [form, setForm] = useState({
        id_eleccion: '',
        descripcion: '',
        tipo_proceso: 'MUNICIPAL',
        fecha_inicio: '',
        fecha_fin: '',
        estado: 'PLANIFICADA'
    });

    useEffect(() => {
        cargarElecciones();
    }, []);

    const cargarElecciones = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/elecciones`);
            const data = await res.json();
            if (data.success) {
                setElecciones(data.elecciones);
            }
        } catch (err) {
            mostrarMensaje('Error de red al cargar procesos electorales.', 'error');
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
        setForm({
            id_eleccion: '',
            descripcion: '',
            tipo_proceso: 'MUNICIPAL',
            fecha_inicio: '',
            fecha_fin: '',
            estado: 'PLANIFICADA'
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const guardarEleccion = async (e) => {
        e.preventDefault();

        if (!form.descripcion || !form.tipo_proceso || !form.fecha_inicio || !form.fecha_fin || !form.estado) {
            mostrarMensaje('Rellene todos los campos requeridos.', 'error');
            return;
        }

        if (!editandoId && !form.id_eleccion) {
            mostrarMensaje('El ID del proceso electoral es requerido.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoId
                ? `${BACKEND_URL}/api/elecciones/${editandoId}`
                : `${BACKEND_URL}/api/elecciones`;
            const metodo = editandoId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje(editandoId ? '✔️ Proceso electoral actualizado.' : '✔️ Proceso electoral registrado.', 'success');
                limpiarFormulario();
                await cargarElecciones();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar proceso.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarEleccion = (eleccion) => {
        setEditandoId(eleccion.id_eleccion);
        // Formatear fechas para input type="date"
        let fInicio = eleccion.fecha_inicio ? new Date(eleccion.fecha_inicio).toISOString().split('T')[0] : '';
        let fFin = eleccion.fecha_fin ? new Date(eleccion.fecha_fin).toISOString().split('T')[0] : '';

        setForm({
            id_eleccion: eleccion.id_eleccion,
            descripcion: eleccion.descripcion,
            tipo_proceso: eleccion.tipo_proceso,
            fecha_inicio: fInicio,
            fecha_fin: fFin,
            estado: eleccion.estado
        });
    };

    const eliminarEleccion = async (id) => {
        if (!confirm('¿Está seguro de eliminar este proceso electoral?')) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/elecciones/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Proceso electoral eliminado.', 'success');
                await cargarElecciones();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar proceso.', 'error');
        } finally {
            setCargando(false);
        }
    };

    if (cargando && elecciones.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando procesos electorales...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>PROCESOS ELECTORALES</div>
                <h1 style={styles.title}>PROCESOS ELECTORALES NACIONALES</h1>
                <p style={styles.subtitle}>Consola Administrativa de Apertura, Cierre y Monitoreo de Eventos de Sufragio</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoId ? '⚙️ Editar Proceso' : '📅 Planificar Proceso Electoral'}
                    </h3>
                    <p style={styles.cardDesc}>
                        Gestione las fechas operativas y la vigencia reglamentaria de las elecciones.
                    </p>

                    <form onSubmit={guardarEleccion} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>ID Elección (Numérico): *</label>
                            <input
                                type="text"
                                name="id_eleccion"
                                value={form.id_eleccion}
                                onChange={(e) => setForm(prev => ({ ...prev, id_eleccion: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 2"
                                style={styles.input}
                                disabled={!!editandoId}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Descripción / Título: *</label>
                            <input
                                type="text"
                                name="descripcion"
                                value={form.descripcion}
                                onChange={manejarCambioInput}
                                placeholder="Ej: Elecciones Regionales 2026"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Tipo de Proceso: *</label>
                            <select
                                name="tipo_proceso"
                                value={form.tipo_proceso}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                <option value="NACIONAL">NACIONAL</option>
                                <option value="REGIONAL">REGIONAL</option>
                                <option value="MUNICIPAL">MUNICIPAL</option>
                                <option value="REFERÉNDUM">REFERÉNDUM</option>
                            </select>
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Fecha de Inicio: *</label>
                            <input
                                type="date"
                                name="fecha_inicio"
                                value={form.fecha_inicio}
                                onChange={manejarCambioInput}
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Fecha de Cierre: *</label>
                            <input
                                type="date"
                                name="fecha_fin"
                                value={form.fecha_fin}
                                onChange={manejarCambioInput}
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Estado del Evento: *</label>
                            <select
                                name="estado"
                                value={form.estado}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                <option value="PLANIFICADA">PLANIFICADA</option>
                                <option value="EN_PROCESO">EN PROCESO (ACTIVA)</option>
                                <option value="FINALIZADA">FINALIZADA (CERRADA)</option>
                            </select>
                        </div>

                        <div style={styles.buttonGroup}>
                            <button type="submit" style={styles.btnPrimary}>
                                {editandoId ? 'Guardar Cambios' : 'Registrar Evento'}
                            </button>
                            {editandoId && (
                                <button type="button" onClick={limpiarFormulario} style={styles.btnSecondary}>
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                {/* Tabla */}
                <section style={styles.tableCard}>
                    <h3 style={styles.cardTitle}>Eventos Registrados</h3>
                    <p style={styles.cardDesc}>Relación de convocatorias a sufragio almacenadas en el sistema de cómputo.</p>

                    {mensaje.texto && (
                        <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
                            {mensaje.texto}
                        </div>
                    )}

                    <div style={styles.tableContainer}>
                        <table style={styles.table}>
                            <thead>
                                <tr style={styles.thRow}>
                                    <th style={styles.th}>ID</th>
                                    <th style={styles.th}>Descripción</th>
                                    <th style={styles.th}>Tipo</th>
                                    <th style={styles.th}>Fechas (Inicio/Fin)</th>
                                    <th style={styles.th}>Estado</th>
                                    <th style={styles.th}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {elecciones.map(eleccion => (
                                    <tr key={eleccion.id_eleccion} style={styles.tr}>
                                        <td style={{ ...styles.td, fontWeight: 'bold' }}>{eleccion.id_eleccion}</td>
                                        <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>{eleccion.descripcion}</td>
                                        <td style={styles.td}>
                                            <span style={styles.typeBadge}>{eleccion.tipo_proceso}</span>
                                        </td>
                                        <td style={styles.td}>
                                            {new Date(eleccion.fecha_inicio).toLocaleDateString()} al {new Date(eleccion.fecha_fin).toLocaleDateString()}
                                        </td>
                                        <td style={styles.td}>
                                            <span style={{
                                                ...styles.badgeStatus,
                                                ...(eleccion.estado === 'EN_PROCESO' ? styles.statusActive : 
                                                   eleccion.estado === 'FINALIZADA' ? styles.statusClosed : styles.statusPlanned)
                                            }}>
                                                {eleccion.estado}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                <button onClick={() => editarEleccion(eleccion)} style={styles.btnEdit}>✏️</button>
                                                <button onClick={() => eliminarEleccion(eleccion.id_eleccion)} style={{ ...styles.btnEdit, backgroundColor: '#fee2e2', color: '#b91c1c' }}>🗑️</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {elecciones.length === 0 && (
                                    <tr>
                                        <td colSpan={6} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', padding: '20px' }}>
                                            No hay procesos electorales registrados.
                                        </td>
                                    </tr>
                                )}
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
    formCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '1', minWidth: '320px', display: 'flex', flexDirection: 'column', gap: '15px' },
    tableCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '2', minWidth: '450px', display: 'flex', flexDirection: 'column', gap: '15px' },
    cardTitle: { margin: 0, fontSize: '16px', color: '#0a2540', fontWeight: 'bold' },
    cardDesc: { margin: 0, fontSize: '12px', color: '#64748b', lineHeight: '1.4' },
    form: { display: 'flex', flexDirection: 'column', gap: '12px' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '5px' },
    label: { fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    input: { padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', outline: 'none', backgroundColor: '#f8fafc' },
    select: { padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', outline: 'none', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 'bold' },
    buttonGroup: { display: 'flex', gap: '10px', marginTop: '10px' },
    btnPrimary: { padding: '12px 20px', backgroundColor: '#0a2540', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', flex: 1 },
    btnSecondary: { padding: '12px 20px', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' },
    tableContainer: { overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px' },
    table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
    thRow: { backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' },
    th: { padding: '12px', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    tr: { borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' },
    td: { padding: '12px', fontSize: '13px', color: '#334155' },
    typeBadge: { backgroundColor: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    badgeStatus: { padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    statusPlanned: { backgroundColor: '#fef3c7', color: '#d97706' },
    statusActive: { backgroundColor: '#dcfce7', color: '#15803d' },
    statusClosed: { backgroundColor: '#fee2e2', color: '#b91c1c' },
    btnEdit: { padding: '6px 10px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Partidos() {
    const [partidos, setPartidos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario de Partido
    const [editandoId, setEditandoId] = useState(null);
    const [form, setForm] = useState({
        id_partido: '',
        nombre: '',
        simbolo: '',
        estado: 'ACTIVO'
    });

    useEffect(() => {
        cargarPartidos();
    }, []);

    const cargarPartidos = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/partidos`);
            const data = await res.json();
            if (data.success) {
                setPartidos(data.partidos);
            }
        } catch (err) {
            mostrarMensaje('Error de red al cargar partidos políticos.', 'error');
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
            id_partido: '',
            nombre: '',
            simbolo: '',
            estado: 'ACTIVO'
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const guardarPartido = async (e) => {
        e.preventDefault();

        if (!form.nombre || !form.simbolo || !form.estado) {
            mostrarMensaje('Rellene todos los campos requeridos.', 'error');
            return;
        }

        if (!editandoId && !form.id_partido) {
            mostrarMensaje('El ID del partido es obligatorio.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoId
                ? `${BACKEND_URL}/api/partidos/${editandoId}`
                : `${BACKEND_URL}/api/partidos`;
            const metodo = editandoId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje(editandoId ? '✔️ Partido actualizado.' : '✔️ Partido registrado.', 'success');
                limpiarFormulario();
                await cargarPartidos();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al registrar partido.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarPartido = (partido) => {
        setEditandoId(partido.id_partido);
        setForm({
            id_partido: partido.id_partido,
            nombre: partido.nombre,
            simbolo: partido.simbolo,
            estado: partido.estado
        });
    };

    const eliminarPartido = async (id) => {
        if (!confirm('¿Está seguro de eliminar esta agrupación política?')) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/partidos/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Partido político eliminado.', 'success');
                await cargarPartidos();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar partido.', 'error');
        } finally {
            setCargando(false);
        }
    };

    if (cargando && partidos.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando agrupaciones políticas...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>PARTIDOS POLÍTICOS</div>
                <h1 style={styles.title}>GESTIÓN DE PARTIDOS POLÍTICOS</h1>
                <p style={styles.subtitle}>Consola Administrativa de Agrupaciones y Símbolos Electorales</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoId ? '⚙️ Editar Agrupación' : '🚩 Registrar Partido Político'}
                    </h3>
                    <p style={styles.cardDesc}>
                        Registre las agrupaciones y comités nacionales aptos para inscribir candidatos.
                    </p>

                    <form onSubmit={guardarPartido} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>ID Partido (Numérico): *</label>
                            <input
                                type="text"
                                name="id_partido"
                                value={form.id_partido}
                                onChange={(e) => setForm(prev => ({ ...prev, id_partido: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 3"
                                style={styles.input}
                                disabled={!!editandoId}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Nombre de la Agrupación: *</label>
                            <input
                                type="text"
                                name="nombre"
                                value={form.nombre}
                                onChange={manejarCambioInput}
                                placeholder="Ej: PARTIDO ALIANZA PERÚ"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Descripción del Símbolo / Logo: *</label>
                            <input
                                type="text"
                                name="simbolo"
                                value={form.simbolo}
                                onChange={manejarCambioInput}
                                placeholder="Ej: Símbolo de Sol"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Estado de Inscripción: *</label>
                            <select
                                name="estado"
                                value={form.estado}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                <option value="ACTIVO">ACTIVO</option>
                                <option value="INACTIVO">INACTIVO</option>
                            </select>
                        </div>

                        <div style={styles.buttonGroup}>
                            <button type="submit" style={styles.btnPrimary}>
                                {editandoId ? 'Guardar Cambios' : 'Registrar Partido'}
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
                    <h3 style={styles.cardTitle}>Partidos Inscritos</h3>
                    <p style={styles.cardDesc}>Relación de comités políticos habilitados en el sistema electoral.</p>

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
                                    <th style={styles.th}>Nombre del Partido</th>
                                    <th style={styles.th}>Símbolo / Logo</th>
                                    <th style={styles.th}>Estado</th>
                                    <th style={styles.th}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {partidos.map(partido => (
                                    <tr key={partido.id_partido} style={styles.tr}>
                                        <td style={{ ...styles.td, fontWeight: 'bold' }}>{partido.id_partido}</td>
                                        <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>{partido.nombre}</td>
                                        <td style={styles.td}>{partido.simbolo}</td>
                                        <td style={styles.td}>
                                            <span style={{
                                                ...styles.badgeStatus,
                                                backgroundColor: partido.estado === 'ACTIVO' ? '#dcfce7' : '#fee2e2',
                                                color: partido.estado === 'ACTIVO' ? '#15803d' : '#b91c1c'
                                            }}>
                                                {partido.estado}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                <button onClick={() => editarPartido(partido)} style={styles.btnEdit}>✏️</button>
                                                <button onClick={() => eliminarPartido(partido.id_partido)} style={{ ...styles.btnEdit, backgroundColor: '#fee2e2', color: '#b91c1c' }}>🗑️</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {partidos.length === 0 && (
                                    <tr>
                                        <td colSpan={5} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', padding: '20px' }}>
                                            No hay agrupaciones políticas registradas.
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
    tableCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '2', minWidth: '400px', display: 'flex', flexDirection: 'column', gap: '15px' },
    cardTitle: { margin: 0, fontSize: '16px', color: '#0a2540', fontWeight: 'bold' },
    cardDesc: { margin: 0, fontSize: '12px', color: '#64748b', lineHeight: '1.4' },
    form: { display: 'flex', flexDirection: 'column', gap: '12px' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '5px' },
    label: { fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    input: { padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', outline: 'none', backgroundColor: '#f8fafc', color: '#334155' },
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
    badgeStatus: { padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    btnEdit: { padding: '6px 10px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

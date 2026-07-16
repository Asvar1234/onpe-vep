import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Candidatos() {
    const [candidatos, setCandidatos] = useState([]);
    const [partidos, setPartidos] = useState([]);
    const [elecciones, setElecciones] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario de Candidato
    const [editandoId, setEditandoId] = useState(null);
    const [form, setForm] = useState({
        id_candidato: '',
        id_eleccion: '',
        id_partido: '',
        nombre: '',
        estado: 'ACTIVO'
    });

    useEffect(() => {
        cargarDatosIniciales();
    }, []);

    const cargarDatosIniciales = async () => {
        try {
            const [resCandidatos, resPartidos, resElecciones] = await Promise.all([
                fetch(`${BACKEND_URL}/api/candidatos`),
                fetch(`${BACKEND_URL}/api/partidos`),
                fetch(`${BACKEND_URL}/api/elecciones`)
            ]);
            const dataCandidatos = await resCandidatos.json();
            const dataPartidos = await resPartidos.json();
            const dataElecciones = await resElecciones.json();

            if (dataCandidatos.success && dataPartidos.success && dataElecciones.success) {
                setCandidatos(dataCandidatos.candidatos);
                setPartidos(dataPartidos.partidos);
                setElecciones(dataElecciones.elecciones);

                if (dataElecciones.elecciones.length > 0 && dataPartidos.partidos.length > 0) {
                    setForm(prev => ({
                        ...prev,
                        id_eleccion: dataElecciones.elecciones[0].id_eleccion,
                        id_partido: dataPartidos.partidos[0].id_partido
                    }));
                }
            }
        } catch (err) {
            mostrarMensaje('Falla de conectividad con el servidor.', 'error');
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
            id_candidato: '',
            id_eleccion: elecciones.length > 0 ? elecciones[0].id_eleccion : '',
            id_partido: partidos.length > 0 ? partidos[0].id_partido : '',
            nombre: '',
            estado: 'ACTIVO'
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const guardarCandidato = async (e) => {
        e.preventDefault();

        if (!form.nombre || !form.id_eleccion || !form.id_partido || !form.estado) {
            mostrarMensaje('Rellene todos los campos requeridos.', 'error');
            return;
        }

        if (!editandoId && !form.id_candidato) {
            mostrarMensaje('El ID del candidato es requerido.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoId
                ? `${BACKEND_URL}/api/candidatos/${editandoId}`
                : `${BACKEND_URL}/api/candidatos`;
            const metodo = editandoId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje(editandoId ? '✔️ Candidato actualizado.' : '✔️ Candidato registrado.', 'success');
                limpiarFormulario();
                await cargarDatosIniciales();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar candidato.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarCandidato = (cand) => {
        setEditandoId(cand.id_candidato);
        setForm({
            id_candidato: cand.id_candidato,
            id_eleccion: cand.id_eleccion,
            id_partido: cand.id_partido,
            nombre: cand.nombre,
            estado: cand.estado
        });
    };

    const eliminarCandidato = async (id) => {
        if (!confirm('¿Está seguro de eliminar este candidato?')) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/candidatos/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Candidato eliminado.', 'success');
                await cargarDatosIniciales();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar candidato.', 'error');
        } finally {
            setCargando(false);
        }
    };

    if (cargando && candidatos.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando candidatos oficiales...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>CANDIDATOS</div>
                <h1 style={styles.title}>INSCRIPCIÓN DE CANDIDATOS E AGRUPACIONES</h1>
                <p style={styles.subtitle}>Consola Administrativa de Registro y Homologación de Candidatos</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoId ? '⚙️ Editar Candidato' : '🪪 Inscribir Candidato'}
                    </h3>
                    <p style={styles.cardDesc}>
                        Registre a los postulantes vinculándolos a su respectivo partido y proceso electoral.
                    </p>

                    <form onSubmit={guardarCandidato} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>ID Candidato (Numérico): *</label>
                            <input
                                type="text"
                                name="id_candidato"
                                value={form.id_candidato}
                                onChange={(e) => setForm(prev => ({ ...prev, id_candidato: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 3"
                                style={styles.input}
                                disabled={!!editandoId}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Proceso Electoral: *</label>
                            <select
                                name="id_eleccion"
                                value={form.id_eleccion}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                {elecciones.map(el => (
                                    <option key={el.id_eleccion} value={el.id_eleccion}>
                                        {el.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Partido Político: *</label>
                            <select
                                name="id_partido"
                                value={form.id_partido}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                {partidos.map(p => (
                                    <option key={p.id_partido} value={p.id_partido}>
                                        {p.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Nombre del Candidato: *</label>
                            <input
                                type="text"
                                name="nombre"
                                value={form.nombre}
                                onChange={manejarCambioInput}
                                placeholder="Ej: Dr. Alberto Fujimori"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Estado de Postulación: *</label>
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
                                {editandoId ? 'Guardar Cambios' : 'Inscribir Candidato'}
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
                    <h3 style={styles.cardTitle}>Candidatos Oficiales</h3>
                    <p style={styles.cardDesc}>Relación de postulantes habilitados para la emisión de cédulas.</p>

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
                                    <th style={styles.th}>Candidato</th>
                                    <th style={styles.th}>Partido Político</th>
                                    <th style={styles.th}>Proceso Electoral</th>
                                    <th style={styles.th}>Estado</th>
                                    <th style={styles.th}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {candidatos.map(cand => (
                                    <tr key={cand.id_candidato} style={styles.tr}>
                                        <td style={{ ...styles.td, fontWeight: 'bold' }}>{cand.id_candidato}</td>
                                        <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>{cand.nombre}</td>
                                        <td style={styles.td}>
                                            <span style={styles.partyBadge}>{cand.partido}</span>
                                        </td>
                                        <td style={styles.td}>{cand.eleccion}</td>
                                        <td style={styles.td}>
                                            <span style={{
                                                ...styles.badgeStatus,
                                                backgroundColor: cand.estado === 'ACTIVO' ? '#dcfce7' : '#fee2e2',
                                                color: cand.estado === 'ACTIVO' ? '#15803d' : '#b91c1c'
                                            }}>
                                                {cand.estado}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                <button onClick={() => editarCandidato(cand)} style={styles.btnEdit}>✏️</button>
                                                <button onClick={() => eliminarCandidato(cand.id_candidato)} style={{ ...styles.btnEdit, backgroundColor: '#fee2e2', color: '#b91c1c' }}>🗑️</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {candidatos.length === 0 && (
                                    <tr>
                                        <td colSpan={6} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', padding: '20px' }}>
                                            No hay candidatos inscritos.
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
    partyBadge: { backgroundColor: '#f1f5f9', color: '#0a2540', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', border: '1px solid #cbd5e1' },
    badgeStatus: { padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    btnEdit: { padding: '6px 10px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

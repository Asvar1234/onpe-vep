import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Mesas() {
    const [mesas, setMesas] = useState([]);
    const [locales, setLocales] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario de Mesa
    const [editandoId, setEditandoId] = useState(null);
    const [mesaForm, setMesaForm] = useState({
        id_mesa: '',
        id_colegio: '',
        codigo_mesa: '',
        estado: 'ACTIVA'
    });

    useEffect(() => {
        cargarDatosIniciales();
    }, []);

    const cargarDatosIniciales = async () => {
        try {
            const [resMesas, resLocales] = await Promise.all([
                fetch(`${BACKEND_URL}/api/mesas`),
                fetch(`${BACKEND_URL}/api/locales`)
            ]);
            const dataMesas = await resMesas.json();
            const dataLocales = await resLocales.json();

            if (dataMesas.success && dataLocales.success) {
                setMesas(dataMesas.mesas);
                setLocales(dataLocales.locales);
                if (dataLocales.locales.length > 0) {
                    setMesaForm(prev => ({ ...prev, id_colegio: dataLocales.locales[0].id_colegio }));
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
        setMesaForm({
            id_mesa: '',
            id_colegio: locales.length > 0 ? locales[0].id_colegio : '',
            codigo_mesa: '',
            estado: 'ACTIVA'
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value } = e.target;
        setMesaForm(prev => ({ ...prev, [name]: value }));
    };

    const guardarMesa = async (e) => {
        e.preventDefault();

        if (!mesaForm.id_colegio || !mesaForm.codigo_mesa || !mesaForm.estado) {
            mostrarMensaje('Por favor completa todos los campos.', 'error');
            return;
        }

        if (!editandoId && !mesaForm.id_mesa) {
            mostrarMensaje('El ID de la mesa es requerido.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoId
                ? `${BACKEND_URL}/api/mesas/${editandoId}`
                : `${BACKEND_URL}/api/mesas`;
            const metodo = editandoId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(mesaForm)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje(editandoId ? '✔️ Mesa de sufragio actualizada.' : '✔️ Mesa de sufragio registrada.', 'success');
                limpiarFormulario();
                await cargarDatosIniciales();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar mesa.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarMesa = (mesa) => {
        setEditandoId(mesa.id_mesa);
        setMesaForm({
            id_mesa: mesa.id_mesa,
            id_colegio: mesa.id_colegio,
            codigo_mesa: mesa.codigo_mesa,
            estado: mesa.estado
        });
    };

    const eliminarMesa = async (id) => {
        if (!confirm('¿Está seguro de eliminar esta mesa de sufragio?')) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/mesas/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Mesa de sufragio dada de baja.', 'success');
                await cargarDatosIniciales();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar mesa.', 'error');
        } finally {
            setCargando(false);
        }
    };

    if (cargando && mesas.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando infraestructura de mesas...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ONPE</div>
                <h1 style={styles.title}>CONFIGURACIÓN DE MESAS DE SUFRAGIO</h1>
                <p style={styles.subtitle}>Consola Administrativa de Mesas Físicas de Votación</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoId ? '⚙️ Editar Mesa de Sufragio' : '🗳️ Registrar Mesa de Sufragio'}
                    </h3>
                    <p style={styles.cardDesc}>
                        Gestione las mesas receptoras de votos asignadas a los respectivos locales escolares.
                    </p>

                    <form onSubmit={guardarMesa} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>ID Mesa (Numérico): *</label>
                            <input
                                type="text"
                                name="id_mesa"
                                value={mesaForm.id_mesa}
                                onChange={(e) => setMesaForm(prev => ({ ...prev, id_mesa: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 2"
                                style={styles.input}
                                disabled={!!editandoId}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Sede Escolar / Local: *</label>
                            <select
                                name="id_colegio"
                                value={mesaForm.id_colegio}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                {locales.map(local => (
                                    <option key={local.id_colegio} value={local.id_colegio}>
                                        {local.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Código de Mesa (6 dígitos): *</label>
                            <input
                                type="text"
                                name="codigo_mesa"
                                maxLength={6}
                                value={mesaForm.codigo_mesa}
                                onChange={(e) => setMesaForm(prev => ({ ...prev, codigo_mesa: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 042517"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Estado Inicial: *</label>
                            <select
                                name="estado"
                                value={mesaForm.estado}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                <option value="ACTIVA">ACTIVA</option>
                                <option value="INACTIVA">INACTIVA</option>
                                <option value="INSTALADA">INSTALADA</option>
                            </select>
                        </div>

                        <div style={styles.buttonGroup}>
                            <button type="submit" style={styles.btnPrimary}>
                                {editandoId ? 'Guardar Cambios' : 'Registrar Mesa'}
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
                    <h3 style={styles.cardTitle}>Mesas Oficiales</h3>
                    <p style={styles.cardDesc}>Relación de mesas receptoras habilitadas en el sistema nacional.</p>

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
                                    <th style={styles.th}>Código</th>
                                    <th style={styles.th}>Sede Asignada</th>
                                    <th style={styles.th}>Estado</th>
                                    <th style={styles.th}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {mesas.map(mesa => (
                                    <tr key={mesa.id_mesa} style={styles.tr}>
                                        <td style={{ ...styles.td, fontWeight: 'bold' }}>{mesa.id_mesa}</td>
                                        <td style={{ ...styles.td, fontWeight: 'bold', color: '#e67e22' }}>{mesa.codigo_mesa}</td>
                                        <td style={styles.td}>{mesa.local_votacion}</td>
                                        <td style={styles.td}>
                                            <span style={{
                                                ...styles.statusBadge,
                                                ...(mesa.estado === 'ACTIVA' ? styles.statusActive : 
                                                   mesa.estado === 'INSTALADA' ? styles.statusInstalled : styles.statusInactive)
                                            }}>
                                                {mesa.estado}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                <button onClick={() => editarMesa(mesa)} style={styles.btnEdit}>✏️</button>
                                                <button onClick={() => eliminarMesa(mesa.id_mesa)} style={{ ...styles.btnEdit, backgroundColor: '#fee2e2', color: '#b91c1c' }}>🗑️</button>
                                            </div>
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
    label: { fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    input: { padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', outline: 'none', backgroundColor: '#f8fafc', color: '#334155' },
    select: { padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', outline: 'none', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 'bold' },
    buttonGroup: { display: 'flex', gap: '10px', marginTop: '10px' },
    btnPrimary: { padding: '12px 20px', backgroundColor: '#0a2540', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', flex: 1 },
    btnSecondary: { padding: '12px 20px', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' },
    tableContainer: { overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px' },
    table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
    thRow: { backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' },
    th: { padding: '12px', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    tr: { borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' },
    td: { padding: '12px', fontSize: '13px', color: '#334155' },
    statusBadge: { padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    statusActive: { backgroundColor: '#dcfce7', color: '#15803d' },
    statusInstalled: { backgroundColor: '#eff6ff', color: '#1d4ed8' },
    statusInactive: { backgroundColor: '#fee2e2', color: '#b91c1c' },
    btnEdit: { padding: '6px 10px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px', cursor: 'pointer', transition: 'all 0.2s' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

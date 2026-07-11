import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function AsignacionMesas() {
    const [tabActiva, setTabActiva] = useState('asignaciones'); // 'asignaciones' | 'miembros'

    const [asignaciones, setAsignaciones] = useState([]);
    const [miembros, setMiembros] = useState([]);
    const [mesas, setMesas] = useState([]);
    const [elecciones, setElecciones] = useState([]);

    const [searchAsig, setSearchAsig] = useState('');
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario Asignación
    const [formAsig, setFormAsig] = useState({
        dni: '',
        id_mesa: '',
        id_eleccion: ''
    });

    // Formulario Miembros
    const [editandoMiembroId, setEditandoMiembroId] = useState(null);
    const [formMiembro, setFormMiembro] = useState({
        id_miembro: '',
        dni: '',
        id_mesa: '',
        cargo: 'Presidente',
        asistio: false
    });

    useEffect(() => {
        cargarDatosBase();
    }, []);

    const cargarDatosBase = async () => {
        try {
            const [resMesas, resElecciones] = await Promise.all([
                fetch(`${BACKEND_URL}/api/mesas`),
                fetch(`${BACKEND_URL}/api/elecciones`)
            ]);
            const dataMesas = await resMesas.json();
            const dataElecciones = await resElecciones.json();

            if (dataMesas.success && dataElecciones.success) {
                setMesas(dataMesas.mesas);
                setElecciones(dataElecciones.elecciones);

                // Preseleccionar primeros items
                const defaultMesa = dataMesas.mesas.length > 0 ? dataMesas.mesas[0].id_mesa : '';
                const defaultEleccion = dataElecciones.elecciones.length > 0 ? dataElecciones.elecciones[0].id_eleccion : '';

                setFormAsig(prev => ({ ...prev, id_mesa: defaultMesa, id_eleccion: defaultEleccion }));
                setFormMiembro(prev => ({ ...prev, id_mesa: defaultMesa }));
            }

            await Promise.all([cargarAsignaciones(), cargarMiembros()]);
        } catch (err) {
            mostrarMensaje('Error de conectividad al cargar base de datos.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const cargarAsignaciones = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/asignaciones-mesa?search=${encodeURIComponent(searchAsig)}`);
            const data = await res.json();
            if (data.success) setAsignaciones(data.asignaciones);
        } catch (err) {
            mostrarMensaje('Error al cargar asignaciones de electores.', 'error');
        }
    };

    const cargarMiembros = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/miembros-mesa`);
            const data = await res.json();
            if (data.success) setMiembros(data.miembros);
        } catch (err) {
            mostrarMensaje('Error al cargar miembros de mesa.', 'error');
        }
    };

    const mostrarMensaje = (texto, tipo) => {
        setMensaje({ texto, tipo });
        setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
    };

    const manejarBuscarAsig = (e) => {
        e.preventDefault();
        cargarAsignaciones();
    };

    // Registrar Asignación
    const guardarAsignacion = async (e) => {
        e.preventDefault();
        if (!formAsig.dni || formAsig.dni.length !== 8 || !formAsig.id_mesa || !formAsig.id_eleccion) {
            mostrarMensaje('Complete los campos correctamente (DNI debe ser de 8 dígitos).', 'error');
            return;
        }

        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/asignaciones-mesa`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formAsig)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje('✔️ Asignación registrada exitosamente.', 'success');
                setFormAsig(prev => ({ ...prev, dni: '' }));
                await cargarAsignaciones();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar asignación.', 'error');
        } finally {
            setCargando(false);
        }
    };

    // Registrar Miembro
    const guardarMiembro = async (e) => {
        e.preventDefault();
        if (!formMiembro.dni || formMiembro.dni.length !== 8 || !formMiembro.id_mesa || !formMiembro.cargo) {
            mostrarMensaje('Complete los campos correctamente (DNI debe ser de 8 dígitos).', 'error');
            return;
        }

        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/miembros-mesa`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formMiembro)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje('✔️ Miembro de mesa guardado.', 'success');
                setEditandoMiembroId(null);
                setFormMiembro({
                    id_miembro: '',
                    dni: '',
                    id_mesa: mesas.length > 0 ? mesas[0].id_mesa : '',
                    cargo: 'Presidente',
                    asistio: false
                });
                await cargarMiembros();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar miembro.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarMiembro = (m) => {
        setEditandoMiembroId(m.id_miembro);
        setFormMiembro({
            id_miembro: m.id_miembro,
            dni: m.dni,
            id_mesa: m.id_mesa,
            cargo: m.cargo,
            asistio: m.asistio === 1 || m.asistio === true
        });
    };

    const eliminarMiembro = async (id) => {
        if (!confirm('¿Está seguro de retirar este miembro de su mesa?')) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/miembros-mesa/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Miembro de mesa retirado.', 'success');
                await cargarMiembros();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar miembro.', 'error');
        } finally {
            setCargando(false);
        }
    };

    if (cargando && asignaciones.length === 0 && miembros.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando asignaciones electorales...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ASIGNACIONES</div>
                <h1 style={styles.title}>ASIGNACIÓN DE MESAS Y MIEMBROS</h1>
                <p style={styles.subtitle}>Consola Administrativa de Locaciones de Sufragio y Cuerpos de Mesa</p>
            </header>

            {/* Selector de Pestaña */}
            <div style={styles.tabContainer}>
                <button
                    onClick={() => setTabActiva('asignaciones')}
                    style={{
                        ...styles.tabButton,
                        ...(tabActiva === 'asignaciones' ? styles.tabButtonActive : {})
                    }}
                >
                    🗳️ Asignación de Electores
                </button>
                <button
                    onClick={() => setTabActiva('miembros')}
                    style={{
                        ...styles.tabButton,
                        ...(tabActiva === 'miembros' ? styles.tabButtonActive : {})
                    }}
                >
                    👥 Miembros de Mesa
                </button>
            </div>

            <main style={styles.mainLayout}>
                {tabActiva === 'asignaciones' ? (
                    <>
                        {/* PESTAÑA 1: ASIGNACIÓN DE ELECTORES */}
                        <section style={styles.formCard}>
                            <h3 style={styles.cardTitle}>Asignar Elector a Mesa</h3>
                            <p style={styles.cardDesc}>
                                Relacione un ciudadano (por su DNI) con la mesa de votación para una elección específica.
                            </p>

                            <form onSubmit={guardarAsignacion} style={styles.form}>
                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>DNI del Elector (8 dígitos): *</label>
                                    <input
                                        type="text"
                                        name="dni"
                                        maxLength={8}
                                        value={formAsig.dni}
                                        onChange={(e) => setFormAsig(prev => ({ ...prev, dni: e.target.value.replace(/\D/g, '') }))}
                                        placeholder="Ej: 40012345"
                                        style={styles.input}
                                        required
                                    />
                                </div>

                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>Proceso Electoral: *</label>
                                    <select
                                        name="id_eleccion"
                                        value={formAsig.id_eleccion}
                                        onChange={(e) => setFormAsig(prev => ({ ...prev, id_eleccion: e.target.value }))}
                                        style={styles.select}
                                        required
                                    >
                                        {elecciones.map(el => (
                                            <option key={el.id_eleccion} value={el.id_eleccion}>{el.descripcion}</option>
                                        ))}
                                    </select>
                                </div>

                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>Mesa de Sufragio: *</label>
                                    <select
                                        name="id_mesa"
                                        value={formAsig.id_mesa}
                                        onChange={(e) => setFormAsig(prev => ({ ...prev, id_mesa: e.target.value }))}
                                        style={styles.select}
                                        required
                                    >
                                        {mesas.map(m => (
                                            <option key={m.id_mesa} value={m.id_mesa}>Mesa {m.codigo_mesa} ({m.local_votacion})</option>
                                        ))}
                                    </select>
                                </div>

                                <button type="submit" style={{ ...styles.btnPrimary, marginTop: '10px' }}>
                                    Asignar Mesa
                                </button>
                            </form>
                        </section>

                        <section style={styles.tableCard}>
                            <div style={styles.tableHeaderSection}>
                                <div>
                                    <h3 style={styles.cardTitle}>Electores Asignados</h3>
                                    <p style={styles.cardDesc}>Relación de electores con local y mesa (Muestra últimas 100).</p>
                                </div>
                                <form onSubmit={manejarBuscarAsig} style={styles.searchForm}>
                                    <input
                                        type="text"
                                        placeholder="Buscar DNI..."
                                        value={searchAsig}
                                        onChange={(e) => setSearchAsig(e.target.value)}
                                        style={styles.searchInput}
                                    />
                                    <button type="submit" style={styles.btnSearch}>Buscar</button>
                                </form>
                            </div>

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
                                            <th style={styles.th}>DNI</th>
                                            <th style={styles.th}>Nombres y Apellidos</th>
                                            <th style={styles.th}>Código Mesa</th>
                                            <th style={styles.th}>Proceso Electoral</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {asignaciones.map(asig => (
                                            <tr key={asig.id_asignacion} style={styles.tr}>
                                                <td style={styles.td}>{asig.id_asignacion}</td>
                                                <td style={{ ...styles.td, fontWeight: 'bold' }}>{asig.dni}</td>
                                                <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>
                                                    {asig.apellido_paterno} {asig.apellido_materno}, {asig.nombres}
                                                </td>
                                                <td style={{ ...styles.td, fontWeight: 'bold', color: '#e67e22' }}>{asig.codigo_mesa}</td>
                                                <td style={styles.td}>{asig.eleccion}</td>
                                            </tr>
                                        ))}
                                        {asignaciones.length === 0 && (
                                            <tr>
                                                <td colSpan={5} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', padding: '20px' }}>
                                                    No se encontraron asignaciones de mesa.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </>
                ) : (
                    <>
                        {/* PESTAÑA 2: MIEMBROS DE MESA */}
                        <section style={styles.formCard}>
                            <h3 style={styles.cardTitle}>
                                {editandoMiembroId ? '⚙️ Editar Miembro' : '👥 Designar Miembro de Mesa'}
                            </h3>
                            <p style={styles.cardDesc}>
                                Designe a los ciudadanos que oficiarán como Presidente, Secretario o Vocal de Mesa.
                            </p>

                            <form onSubmit={guardarMiembro} style={styles.form}>
                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>DNI del Miembro (8 dígitos): *</label>
                                    <input
                                        type="text"
                                        name="dni"
                                        maxLength={8}
                                        value={formMiembro.dni}
                                        onChange={(e) => setFormMiembro(prev => ({ ...prev, dni: e.target.value.replace(/\D/g, '') }))}
                                        placeholder="Ej: 00000001"
                                        style={styles.input}
                                        required
                                    />
                                </div>

                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>Mesa de Sufragio: *</label>
                                    <select
                                        name="id_mesa"
                                        value={formMiembro.id_mesa}
                                        onChange={manejarCambioInput}
                                        style={styles.select}
                                        required
                                    >
                                        {mesas.map(m => (
                                            <option key={m.id_mesa} value={m.id_mesa}>Mesa {m.codigo_mesa} ({m.local_votacion})</option>
                                        ))}
                                    </select>
                                </div>

                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>Cargo de Mesa: *</label>
                                    <select
                                        name="cargo"
                                        value={formMiembro.cargo}
                                        onChange={manejarCambioInput}
                                        style={styles.select}
                                        required
                                    >
                                        <option value="Presidente">Presidente</option>
                                        <option value="Secretario">Secretario</option>
                                        <option value="Tercer Miembro">Tercer Miembro</option>
                                    </select>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '5px 0' }}>
                                    <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                        <input
                                            type="checkbox"
                                            name="asistio"
                                            checked={formMiembro.asistio}
                                            onChange={manejarCambioInput}
                                        />
                                        Asistió (Firma Asistencia)
                                    </label>
                                </div>

                                <div style={styles.buttonGroup}>
                                    <button type="submit" style={styles.btnPrimary}>
                                        {editandoMiembroId ? 'Guardar Cambios' : 'Designar Miembro'}
                                    </button>
                                    {editandoMiembroId && (
                                        <button type="button" onClick={() => {
                                            setEditandoMiembroId(null);
                                            setFormMiembro({ id_miembro: '', dni: '', id_mesa: mesas.length > 0 ? mesas[0].id_mesa : '', cargo: 'Presidente', asistio: false });
                                        }} style={styles.btnSecondary}>
                                            Cancelar
                                        </button>
                                    )}
                                </div>
                            </form>
                        </section>

                        <section style={styles.tableCard}>
                            <h3 style={styles.cardTitle}>Miembros de Mesa Habilitados</h3>
                            <p style={styles.cardDesc}>Relación de comités designados para la validación del CVE.</p>

                            {mensaje.texto && (
                                <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
                                    {mensaje.texto}
                                </div>
                            )}

                            <div style={styles.tableContainer}>
                                <table style={styles.table}>
                                    <thead>
                                        <tr style={styles.thRow}>
                                            <th style={styles.th}>Mesa</th>
                                            <th style={styles.th}>DNI</th>
                                            <th style={styles.th}>Nombre Completo</th>
                                            <th style={styles.th}>Cargo</th>
                                            <th style={styles.th}>Asistencia</th>
                                            <th style={styles.th}>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {miembros.map(miembro => (
                                            <tr key={miembro.id_miembro} style={styles.tr}>
                                                <td style={{ ...styles.td, fontWeight: 'bold', color: '#e67e22' }}>Mesa {miembro.codigo_mesa}</td>
                                                <td style={{ ...styles.td, fontWeight: 'bold' }}>{miembro.dni}</td>
                                                <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>
                                                    {miembro.apellido_paterno} {miembro.apellido_materno}, {miembro.nombres}
                                                </td>
                                                <td style={styles.td}>{miembro.cargo}</td>
                                                <td style={styles.td}>
                                                    <span style={{
                                                        ...styles.badgeStatus,
                                                        backgroundColor: miembro.asistio ? '#dcfce7' : '#fee2e2',
                                                        color: miembro.asistio ? '#15803d' : '#b91c1c'
                                                    }}>
                                                        {miembro.asistio ? 'PRESENTE' : 'FALTÓ'}
                                                    </span>
                                                </td>
                                                <td style={styles.td}>
                                                    <div style={{ display: 'flex', gap: '5px' }}>
                                                        <button onClick={() => editarMiembro(miembro)} style={styles.btnEdit}>✏️</button>
                                                        <button onClick={() => eliminarMiembro(miembro.id_miembro)} style={{ ...styles.btnEdit, backgroundColor: '#fee2e2', color: '#b91c1c' }}>🗑️</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {miembros.length === 0 && (
                                            <tr>
                                                <td colSpan={6} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', padding: '20px' }}>
                                                    No hay miembros de mesa designados.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </>
                )}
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
    tabContainer: { display: 'flex', justifyContent: 'center', backgroundColor: '#fff', borderBottom: '1px solid #e2e8f0', gap: '20px' },
    tabButton: { padding: '15px 25px', background: 'none', border: 'none', borderBottom: '3px solid transparent', fontSize: '14px', fontWeight: 'bold', color: '#64748b', cursor: 'pointer', outline: 'none', transition: 'all 0.2s' },
    tabButtonActive: { color: '#0a2540', borderBottomColor: '#0a2540' },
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
    tableHeaderSection: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' },
    searchForm: { display: 'flex', gap: '6px', flex: 1, maxWidth: '250px' },
    searchInput: { padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', outline: 'none', backgroundColor: '#f8fafc', flex: 1 },
    btnSearch: { padding: '8px 15px', backgroundColor: '#0a2540', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' },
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

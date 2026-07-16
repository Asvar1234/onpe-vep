import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Locales() {
    const [locales, setLocales] = useState([]);
    const [departamentos, setDepartamentos] = useState([]);
    const [provincias, setProvincias] = useState([]);
    const [distritos, setDistritos] = useState([]);

    const [depForm, setDepForm] = useState('');
    const [provForm, setProvForm] = useState('');

    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario de Local
    const [editandoId, setEditandoId] = useState(null);
    const [localForm, setLocalForm] = useState({
        id_colegio: '',
        id_distrito: '',
        nombre: '',
        direccion: ''
    });

    useEffect(() => {
        cargarDatosIniciales();
    }, []);

    useEffect(() => {
        if (depForm) {
            cargarProvincias(depForm);
            setProvForm('');
            setDistritos([]);
        }
    }, [depForm]);

    useEffect(() => {
        if (provForm) {
            cargarDistritos(provForm);
        }
    }, [provForm]);

    const cargarDatosIniciales = async () => {
        try {
            const [resLocales, resDeps] = await Promise.all([
                fetch(`${BACKEND_URL}/api/locales`),
                fetch(`${BACKEND_URL}/api/ubigeo/departamentos`)
            ]);
            const dataLocales = await resLocales.json();
            const dataDeps = await resDeps.json();

            if (dataLocales.success && dataDeps.success) {
                setLocales(dataLocales.locales);
                setDepartamentos(dataDeps.departamentos);
            }
        } catch (err) {
            mostrarMensaje('Falla de conectividad con el servidor.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const cargarProvincias = async (idDep) => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/ubigeo/provincias?id_departamento=${idDep}`);
            const data = await res.json();
            if (data.success) setProvincias(data.provincias);
        } catch (err) {
            mostrarMensaje('Error al obtener provincias.', 'error');
        }
    };

    const cargarDistritos = async (idProv) => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/ubigeo/distritos?id_provincia=${idProv}`);
            const data = await res.json();
            if (data.success) {
                setDistritos(data.distritos);
                if (data.distritos.length > 0) {
                    setLocalForm(prev => ({ ...prev, id_distrito: data.distritos[0].id_distrito }));
                }
            }
        } catch (err) {
            mostrarMensaje('Error al obtener distritos.', 'error');
        }
    };

    const mostrarMensaje = (texto, tipo) => {
        setMensaje({ texto, tipo });
        setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
    };

    const limpiarFormulario = () => {
        setEditandoId(null);
        setDepForm('');
        setProvForm('');
        setProvincias([]);
        setDistritos([]);
        setLocalForm({
            id_colegio: '',
            id_distrito: '',
            nombre: '',
            direccion: ''
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value } = e.target;
        setLocalForm(prev => ({ ...prev, [name]: value }));
    };

    const guardarLocal = async (e) => {
        e.preventDefault();

        if (!localForm.id_distrito || !localForm.nombre || !localForm.direccion) {
            mostrarMensaje('Por favor rellena todos los campos requeridos.', 'error');
            return;
        }

        if (!editandoId && !localForm.id_colegio) {
            mostrarMensaje('El ID del colegio es requerido.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoId
                ? `${BACKEND_URL}/api/locales/${editandoId}`
                : `${BACKEND_URL}/api/locales`;
            const metodo = editandoId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(localForm)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje(editandoId ? '✔️ Local de votación actualizado.' : '✔️ Local de votación registrado.', 'success');
                limpiarFormulario();
                await cargarDatosIniciales();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar local.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarLocal = (local) => {
        setEditandoId(local.id_colegio);
        setLocalForm({
            id_colegio: local.id_colegio,
            id_distrito: local.id_distrito,
            nombre: local.nombre,
            direccion: local.direccion
        });
    };

    const eliminarLocal = async (id) => {
        if (!confirm('¿Está seguro de eliminar este local de votación?')) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/locales/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Local de votación eliminado.', 'success');
                await cargarDatosIniciales();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar local.', 'error');
        } finally {
            setCargando(false);
        }
    };

    if (cargando && locales.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando infraestructura de locales...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ONPE</div>
                <h1 style={styles.title}>LOCALES DE VOTACIÓN (CENTROS FÍSICOS)</h1>
                <p style={styles.subtitle}>Consola Administrativa de Infraestructura Educativa y Colegios Nacionales</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoId ? '⚙️ Editar Local de Votación' : '🏫 Registrar Local de Votación'}
                    </h3>
                    <p style={styles.cardDesc}>
                        Registre los centros educativos para habilitarlos como sedes de sufragio a nivel nacional.
                    </p>

                    <form onSubmit={guardarLocal} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>ID Colegio (Numérico): *</label>
                            <input
                                type="text"
                                name="id_colegio"
                                value={localForm.id_colegio}
                                onChange={(e) => setLocalForm(prev => ({ ...prev, id_colegio: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 2"
                                style={styles.input}
                                disabled={!!editandoId}
                                required
                            />
                        </div>

                        {!editandoId && (
                            <>
                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>Departamento: *</label>
                                    <select
                                        value={depForm}
                                        onChange={(e) => setDepForm(e.target.value)}
                                        style={styles.select}
                                        required
                                    >
                                        <option value="">-- Seleccione --</option>
                                        {departamentos.map(d => (
                                            <option key={d.id_departamento} value={d.id_departamento}>
                                                {d.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>Provincia: *</label>
                                    <select
                                        value={provForm}
                                        onChange={(e) => setProvForm(e.target.value)}
                                        style={styles.select}
                                        disabled={!depForm}
                                        required
                                    >
                                        <option value="">-- Seleccione --</option>
                                        {provincias.map(p => (
                                            <option key={p.id_provincia} value={p.id_provincia}>
                                                {p.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div style={styles.inputGroup}>
                                    <label style={styles.label}>Distrito: *</label>
                                    <select
                                        name="id_distrito"
                                        value={localForm.id_distrito}
                                        onChange={manejarCambioInput}
                                        style={styles.select}
                                        disabled={!provForm}
                                        required
                                    >
                                        <option value="">-- Seleccione --</option>
                                        {distritos.map(di => (
                                            <option key={di.id_distrito} value={di.id_distrito}>
                                                {di.nombre}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </>
                        )}

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Nombre del Colegio: *</label>
                            <input
                                type="text"
                                name="nombre"
                                value={localForm.nombre}
                                onChange={manejarCambioInput}
                                placeholder="Ej: COLEGIO JOSÉ PARDO"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Dirección del Centro: *</label>
                            <input
                                type="text"
                                name="direccion"
                                value={localForm.direccion}
                                onChange={manejarCambioInput}
                                placeholder="Ej: Av. Balta Nro 123"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.buttonGroup}>
                            <button type="submit" style={styles.btnPrimary}>
                                {editandoId ? 'Guardar Cambios' : 'Registrar Local'}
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
                    <h3 style={styles.cardTitle}>Locales Operativos</h3>
                    <p style={styles.cardDesc}>Relación de sedes cargadas y validadas en la infraestructura de votación.</p>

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
                                    <th style={styles.th}>Nombre del Local</th>
                                    <th style={styles.th}>Dirección</th>
                                    <th style={styles.th}>Ubicación (Ubigeo)</th>
                                    <th style={styles.th}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {locales.map(local => (
                                    <tr key={local.id_colegio} style={styles.tr}>
                                        <td style={{ ...styles.td, fontWeight: 'bold' }}>{local.id_colegio}</td>
                                        <td style={{ ...styles.td, fontWeight: 'bold' }}>{local.nombre}</td>
                                        <td style={styles.td}>{local.direccion}</td>
                                        <td style={styles.td}>
                                            <span style={styles.geoBadge}>
                                                {local.departamento} / {local.provincia} / {local.distrito}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            <div style={{ display: 'flex', gap: '5px' }}>
                                                <button onClick={() => editarLocal(local)} style={styles.btnEdit}>✏️</button>
                                                <button onClick={() => eliminarLocal(local.id_colegio)} style={{ ...styles.btnEdit, backgroundColor: '#fee2e2', color: '#b91c1c' }}>🗑️</button>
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
    geoBadge: { backgroundColor: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
    btnEdit: { padding: '6px 10px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '12px', cursor: 'pointer', transition: 'all 0.2s' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

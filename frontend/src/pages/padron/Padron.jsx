import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Padron() {
    const [electores, setElectores] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    const limit = 15;

    // Formulario de Elector
    const [editandoDni, setEditandoDni] = useState(null);
    const [form, setForm] = useState({
        dni: '',
        nombres: '',
        apellido_paterno: '',
        apellido_materno: '',
        fecha_nacimiento: '',
        direccion: '',
        habilitado: true,
        already_voted: false
    });

    useEffect(() => {
        cargarElectores();
    }, [page]);

    const cargarElectores = async () => {
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/padron/electores?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`);
            const data = await res.json();
            if (data.success) {
                setElectores(data.electores);
                setTotal(data.total);
            }
        } catch (err) {
            mostrarMensaje('Error de conectividad al cargar el padrón.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const buscarElector = (e) => {
        e.preventDefault();
        setPage(1);
        cargarElectores();
    };

    const mostrarMensaje = (texto, tipo) => {
        setMensaje({ texto, tipo });
        setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
    };

    const limpiarFormulario = () => {
        setEditandoDni(null);
        setForm({
            dni: '',
            nombres: '',
            apellido_paterno: '',
            apellido_materno: '',
            fecha_nacimiento: '',
            direccion: '',
            habilitado: true,
            already_voted: false
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value, type, checked } = e.target;
        setForm(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const guardarElector = async (e) => {
        e.preventDefault();

        if (!form.dni || form.dni.length !== 8 || !form.nombres || !form.apellido_paterno || !form.apellido_materno || !form.direccion) {
            mostrarMensaje('Por favor rellena todos los campos requeridos correctamente.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoDni
                ? `${BACKEND_URL}/api/padron/electores/${editandoDni}`
                : `${BACKEND_URL}/api/padron/electores`;
            const metodo = editandoDni ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje(editandoDni ? '✔️ Elector actualizado.' : '✔️ Elector registrado.', 'success');
                limpiarFormulario();
                await cargarElectores();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar elector.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const editarElector = (elector) => {
        setEditandoDni(elector.dni);
        // Formatear fecha para el input type="date" (YYYY-MM-DD)
        let fechaFormateada = '';
        if (elector.fecha_nacimiento) {
            fechaFormateada = new Date(elector.fecha_nacimiento).toISOString().split('T')[0];
        }
        setForm({
            dni: elector.dni,
            nombres: elector.nombres,
            apellido_paterno: elector.apellido_paterno,
            apellido_materno: elector.apellido_materno,
            fecha_nacimiento: fechaFormateada,
            direccion: elector.direccion,
            habilitado: elector.habilitado === 1 || elector.habilitado === true,
            already_voted: elector.already_voted === 1 || elector.already_voted === true
        });
    };

    const eliminarElector = async (dni) => {
        if (!confirm(`¿Está seguro de eliminar al ciudadano con DNI ${dni} del padrón electoral?`)) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/padron/electores/${dni}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Elector eliminado.', 'success');
                await cargarElectores();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar elector.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const paginasTotales = Math.ceil(total / limit);

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>PADRÓN NACIONAL</div>
                <h1 style={styles.title}>PADRÓN ELECTORAL DE CIUDADANOS</h1>
                <p style={styles.subtitle}>Consola Administrativa de Identificaciones y Habilitaciones de Electores</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoDni ? '⚙️ Editar Elector' : '👥 Registrar Elector'}
                    </h3>
                    <p style={styles.cardDesc}>
                        Gestione la elegibilidad electoral y el estado de sufragio de los ciudadanos.
                    </p>

                    <form onSubmit={guardarElector} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>DNI (8 dígitos): *</label>
                            <input
                                type="text"
                                name="dni"
                                maxLength={8}
                                value={form.dni}
                                onChange={(e) => setForm(prev => ({ ...prev, dni: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 46871234"
                                style={styles.input}
                                disabled={!!editandoDni}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Nombres: *</label>
                            <input
                                type="text"
                                name="nombres"
                                value={form.nombres}
                                onChange={manejarCambioInput}
                                placeholder="Nombres completos"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Apellido Paterno: *</label>
                            <input
                                type="text"
                                name="apellido_paterno"
                                value={form.apellido_paterno}
                                onChange={manejarCambioInput}
                                placeholder="Apellido Paterno"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Apellido Materno: *</label>
                            <input
                                type="text"
                                name="apellido_materno"
                                value={form.apellido_materno}
                                onChange={manejarCambioInput}
                                placeholder="Apellido Materno"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Fecha Nacimiento:</label>
                            <input
                                type="date"
                                name="fecha_nacimiento"
                                value={form.fecha_nacimiento}
                                onChange={manejarCambioInput}
                                style={styles.input}
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Dirección Domiciliaria: *</label>
                            <input
                                type="text"
                                name="direccion"
                                value={form.direccion}
                                onChange={manejarCambioInput}
                                placeholder="Ej: Av. Brasil Nro 450"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '20px', margin: '5px 0' }}>
                            <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    name="habilitado"
                                    checked={form.habilitado}
                                    onChange={manejarCambioInput}
                                />
                                Elector Habilitado
                            </label>

                            {editandoDni && (
                                <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                    <input
                                        type="checkbox"
                                        name="already_voted"
                                        checked={form.already_voted}
                                        onChange={manejarCambioInput}
                                    />
                                    Ya Sufragó (Bloqueo)
                                </label>
                            )}
                        </div>

                        <div style={styles.buttonGroup}>
                            <button type="submit" style={styles.btnPrimary}>
                                {editandoDni ? 'Guardar Cambios' : 'Registrar Ciudadano'}
                            </button>
                            {editandoDni && (
                                <button type="button" onClick={limpiarFormulario} style={styles.btnSecondary}>
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                {/* Tabla y Buscador */}
                <section style={styles.tableCard}>
                    <div style={styles.tableHeaderSection}>
                        <div>
                            <h3 style={styles.cardTitle}>Padrón Registrado</h3>
                            <p style={styles.cardDesc}>Visualice, busque y filtre el listado consolidado de electores.</p>
                        </div>
                        <form onSubmit={buscarElector} style={styles.searchForm}>
                            <input
                                type="text"
                                placeholder="Buscar por DNI o nombres..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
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
                        {cargando && electores.length === 0 ? (
                            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontWeight: 'bold' }}>
                                Buscando electores en el Data Center...
                            </div>
                        ) : (
                            <table style={styles.table}>
                                <thead>
                                    <tr style={styles.thRow}>
                                        <th style={styles.th}>DNI</th>
                                        <th style={styles.th}>Nombre Completo</th>
                                        <th style={styles.th}>Dirección</th>
                                        <th style={styles.th}>Habilitado</th>
                                        <th style={styles.th}>Estado Voto</th>
                                        <th style={styles.th}>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {electores.map(elector => (
                                        <tr key={elector.dni} style={styles.tr}>
                                            <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>{elector.dni}</td>
                                            <td style={{ ...styles.td, fontWeight: 'bold' }}>
                                                {elector.apellido_paterno} {elector.apellido_materno}, {elector.nombres}
                                            </td>
                                            <td style={styles.td}>{elector.direccion}</td>
                                            <td style={styles.td}>
                                                <span style={{
                                                    ...styles.badgeStatus,
                                                    backgroundColor: elector.habilitado ? '#dcfce7' : '#fee2e2',
                                                    color: elector.habilitado ? '#15803d' : '#b91c1c'
                                                }}>
                                                    {elector.habilitado ? 'SÍ' : 'NO'}
                                                </span>
                                            </td>
                                            <td style={styles.td}>
                                                <span style={{
                                                    ...styles.badgeStatus,
                                                    backgroundColor: elector.already_voted ? '#eff6ff' : '#fff7ed',
                                                    color: elector.already_voted ? '#1d4ed8' : '#c2410c'
                                                }}>
                                                    {elector.already_voted ? 'Emitido' : 'Pendiente'}
                                                </span>
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{ display: 'flex', gap: '5px' }}>
                                                    <button onClick={() => editarElector(elector)} style={styles.btnEdit}>✏️</button>
                                                    <button onClick={() => eliminarElector(elector.dni)} style={{ ...styles.btnEdit, backgroundColor: '#fee2e2', color: '#b91c1c' }}>🗑️</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {electores.length === 0 && (
                                        <tr>
                                            <td colSpan={6} style={{ ...styles.td, textAlign: 'center', color: '#94a3b8', fontStyle: 'italic', padding: '20px' }}>
                                                Ningún elector coincide con la búsqueda.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Paginación */}
                    {paginasTotales > 1 && (
                        <div style={styles.pagination}>
                            <button
                                onClick={() => setPage(p => Math.max(p - 1, 1))}
                                disabled={page === 1}
                                style={styles.btnPage}
                            >
                                Anterior
                            </button>
                            <span style={styles.pageInfo}>Página {page} de {paginasTotales} ({total} electores)</span>
                            <button
                                onClick={() => setPage(p => Math.min(p + 1, paginasTotales))}
                                disabled={page === paginasTotales}
                                style={styles.btnPage}
                            >
                                Siguiente
                            </button>
                        </div>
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
    mainLayout: { display: 'flex', flex: 1, padding: '25px', gap: '25px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box', flexWrap: 'wrap' },
    formCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '1', minWidth: '320px', display: 'flex', flexDirection: 'column', gap: '15px' },
    tableCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '2.5', minWidth: '500px', display: 'flex', flexDirection: 'column', gap: '15px' },
    cardTitle: { margin: 0, fontSize: '16px', color: '#0a2540', fontWeight: 'bold' },
    cardDesc: { margin: 0, fontSize: '12px', color: '#64748b', lineHeight: '1.4' },
    form: { display: 'flex', flexDirection: 'column', gap: '12px' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '5px' },
    label: { fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    input: { padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', outline: 'none', backgroundColor: '#f8fafc' },
    buttonGroup: { display: 'flex', gap: '10px', marginTop: '10px' },
    btnPrimary: { padding: '12px 20px', backgroundColor: '#0a2540', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', flex: 1 },
    btnSecondary: { padding: '12px 20px', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' },
    tableHeaderSection: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' },
    searchForm: { display: 'flex', gap: '6px', flex: 1, maxWidth: '350px' },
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
    pagination: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' },
    btnPage: { padding: '8px 16px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    pageInfo: { fontSize: '12px', color: '#64748b', fontWeight: 'bold' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

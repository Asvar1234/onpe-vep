import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function InventarioRed() {
    const [equipos, setEquipos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formulario de Dispositivo
    const [editandoId, setEditandoId] = useState(null);
    const [form, setForm] = useState({
        id_equipo: '',
        nombre: '',
        tipo: 'SWITCH_L2',
        ip: '',
        estado: 'OPERATIVO'
    });

    useEffect(() => {
        cargarEquipos();
    }, []);

    const cargarEquipos = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/equipos-red`);
            const data = await res.json();
            if (data.success) {
                setEquipos(data.equipos);
            }
        } catch (err) {
            mostrarMensaje('Falla de conectividad con el servidor de red.', 'error');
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
            id_equipo: '',
            nombre: '',
            tipo: 'SWITCH_L2',
            ip: '',
            estado: 'OPERATIVO'
        });
    };

    const manejarCambioInput = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const guardarEquipo = async (e) => {
        e.preventDefault();

        if (!form.nombre || !form.tipo || !form.ip || !form.estado) {
            mostrarMensaje('Por favor completa todos los campos requeridos.', 'error');
            return;
        }

        if (!editandoId && !form.id_equipo) {
            mostrarMensaje('El ID del dispositivo es requerido.', 'error');
            return;
        }

        setCargando(true);
        try {
            const url = editandoId
                ? `${BACKEND_URL}/api/equipos-red/${editandoId}`
                : `${BACKEND_URL}/api/equipos-red`;
            const metodo = editandoId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method: metodo,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();

            if (data.success) {
                mostrarMensaje(editandoId ? '✔️ Dispositivo actualizado.' : '✔️ Dispositivo registrado.', 'success');
                limpiarFormulario();
                await cargarEquipos();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al guardar dispositivo.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const toggleEstado = async (equipo) => {
        const nuevoEstado = equipo.estado === 'OPERATIVO' ? 'INOPERATIVO' : 'OPERATIVO';
        try {
            const res = await fetch(`${BACKEND_URL}/api/equipos-red/${equipo.id_equipo}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nombre: equipo.nombre,
                    tipo: equipo.tipo,
                    ip: equipo.ip,
                    estado: nuevoEstado
                })
            });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje(`✔️ Estado de ${equipo.nombre} cambiado a ${nuevoEstado}.`, 'success');
                await cargarEquipos();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error al cambiar de estado.', 'error');
        }
    };

    const editarEquipo = (equipo) => {
        setEditandoId(equipo.id_equipo);
        setForm({
            id_equipo: equipo.id_equipo,
            nombre: equipo.nombre,
            tipo: equipo.tipo,
            ip: equipo.ip,
            estado: equipo.estado
        });
    };

    const eliminarEquipo = async (id) => {
        if (!confirm('¿Está seguro de retirar este dispositivo de la red?')) return;
        setCargando(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/equipos-red/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Dispositivo eliminado del inventario.', 'success');
                await cargarEquipos();
            } else {
                mostrarMensaje(`❌ ${data.message}`, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error de red al eliminar dispositivo.', 'error');
        } finally {
            setCargando(false);
        }
    };

    if (cargando && equipos.length === 0) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando inventario tecnológico de red...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ADMIN RED</div>
                <h1 style={styles.title}>INVENTARIO DE INFRAESTRUCTURA TECNOLÓGICA</h1>
                <p style={styles.subtitle}>Panel de Control y Monitoreo de Componentes de Hardware Físicos</p>
            </header>

            <main style={styles.mainLayout}>
                {/* Formulario */}
                <section style={styles.formCard}>
                    <h3 style={styles.cardTitle}>
                        {editandoId ? '⚙️ Modificar Dispositivo' : '🔌 Registrar Dispositivo de Red'}
                    </h3>
                    <p style={styles.cardDesc}>
                        Gestione los switches de capa L2/L3, servidores locales y enrutadores asignados al entorno de transmisión electoral.
                    </p>

                    <form onSubmit={guardarEquipo} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>ID del Equipo (Numérico): *</label>
                            <input
                                type="text"
                                name="id_equipo"
                                value={form.id_equipo}
                                onChange={(e) => setForm(prev => ({ ...prev, id_equipo: e.target.value.replace(/\D/g, '') }))}
                                placeholder="Ej: 3"
                                style={styles.input}
                                disabled={!!editandoId}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Nombre Descriptivo: *</label>
                            <input
                                type="text"
                                name="nombre"
                                value={form.nombre}
                                onChange={manejarCambioInput}
                                placeholder="Ej: Switch Capa 2 Aula 102"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Tipo de Dispositivo: *</label>
                            <select
                                name="tipo"
                                value={form.tipo}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                <option value="SWITCH_L2">SWITCH CAPA 2 (SWITCH_L2)</option>
                                <option value="SWITCH_L3">SWITCH CAPA 3 (SWITCH_L3)</option>
                                <option value="SERVIDOR">SERVIDOR ONPE (SERVIDOR)</option>
                                <option value="ENRUTADOR">ENRUTADOR PERIFÉRICO (ENRUTADOR)</option>
                                <option value="OTROS">OTROS DISPOSITIVOS (OTROS)</option>
                            </select>
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Dirección IP: *</label>
                            <input
                                type="text"
                                name="ip"
                                value={form.ip}
                                onChange={manejarCambioInput}
                                placeholder="Ej: 192.168.100.2"
                                style={styles.input}
                                required
                            />
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}>Estado del Enlace: *</label>
                            <select
                                name="estado"
                                value={form.estado}
                                onChange={manejarCambioInput}
                                style={styles.select}
                                required
                            >
                                <option value="OPERATIVO">OPERATIVO</option>
                                <option value="INOPERATIVO">INOPERATIVO</option>
                                <option value="MANTENIMIENTO">MANTENIMIENTO</option>
                            </select>
                        </div>

                        <div style={styles.buttonGroup}>
                            <button type="submit" style={styles.btnPrimary}>
                                {editandoId ? 'Guardar Cambios' : 'Registrar Equipo'}
                            </button>
                            {editandoId && (
                                <button type="button" onClick={limpiarFormulario} style={styles.btnSecondary}>
                                    Cancelar
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                {/* Grid Visual de Hardware */}
                <section style={styles.gridCard}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                        <div>
                            <h3 style={styles.cardTitle}>Topología de Componentes</h3>
                            <p style={styles.cardDesc}>Visualización del estado y configuración IP de los equipos conectados.</p>
                        </div>
                        <button onClick={cargarEquipos} style={styles.btnRefresh}>🔄 Actualizar</button>
                    </div>

                    {mensaje.texto && (
                        <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
                            {mensaje.texto}
                        </div>
                    )}

                    <div style={styles.hardwareGrid}>
                        {equipos.map(equipo => {
                            const isOperativo = equipo.estado === 'OPERATIVO';
                            const isMantenimiento = equipo.estado === 'MANTENIMIENTO';
                            return (
                                <div key={equipo.id_equipo} style={styles.hwCard}>
                                    <div style={styles.hwHeader}>
                                        <span style={styles.hwTypeBadge}>{equipo.tipo}</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{
                                                ...styles.statusDot,
                                                backgroundColor: isOperativo ? '#2ecc71' : isMantenimiento ? '#e67e22' : '#e74c3c'
                                            }}></span>
                                            <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b' }}>
                                                {equipo.estado}
                                            </span>
                                        </div>
                                    </div>
                                    <h4 style={styles.hwName}>{equipo.nombre}</h4>
                                    <p style={styles.hwIp}>🌐 {equipo.ip}</p>
                                    <div style={styles.hwActions}>
                                        <button onClick={() => toggleEstado(equipo)} style={{
                                            ...styles.btnHw,
                                            backgroundColor: isOperativo ? '#fee2e2' : '#dcfce7',
                                            color: isOperativo ? '#b91c1c' : '#15803d'
                                        }}>
                                            {isOperativo ? 'Desactivar' : 'Activar'}
                                        </button>
                                        <button onClick={() => editarEquipo(equipo)} style={{ ...styles.btnHw, backgroundColor: '#f1f5f9', color: '#475569' }}>
                                            Editar
                                        </button>
                                        <button onClick={() => eliminarEquipo(equipo.id_equipo)} style={{ ...styles.btnHw, backgroundColor: '#fca5a5', color: '#7f1d1d' }}>
                                            Retirar
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                        {equipos.length === 0 && <p style={styles.emptyText}>No hay equipos registrados en el inventario tecnológico.</p>}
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
    gridCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', flex: '2', minWidth: '450px', display: 'flex', flexDirection: 'column', gap: '15px' },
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
    btnRefresh: { padding: '6px 12px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
    hardwareGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px', overflowY: 'auto', maxHeight: '480px', paddingRight: '5px' },
    hwCard: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '15px', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '10px', transition: 'all 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' },
    hwHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    hwTypeBadge: { backgroundColor: '#e2e8f0', color: '#475569', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' },
    statusDot: { width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block' },
    hwName: { margin: 0, fontSize: '14px', color: '#1e293b', fontWeight: 'bold' },
    hwIp: { margin: 0, fontSize: '12px', color: '#64748b', fontFamily: 'monospace', fontWeight: 'bold' },
    hwActions: { display: 'flex', gap: '5px', marginTop: '5px' },
    btnHw: { flex: 1, padding: '6px', border: 'none', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' },
    emptyText: { fontSize: '12px', color: '#94a3b8', textAlign: 'center', width: '100%', marginTop: '20px' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

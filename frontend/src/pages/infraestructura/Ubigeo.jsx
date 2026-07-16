import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Ubigeo() {
    const [departamentos, setDepartamentos] = useState([]);
    const [provincias, setProvincias] = useState([]);
    const [distritos, setDistritos] = useState([]);

    const [depSeleccionado, setDepSeleccionado] = useState(null);
    const [provSeleccionada, setProvSeleccionada] = useState(null);

    const [cargando, setCargando] = useState(true);
    const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
    const navigate = useNavigate();

    // Formularios de Creación
    const [nuevoDep, setNuevoDep] = useState({ id_departamento: '', nombre: '' });
    const [nuevaProv, setNuevaProv] = useState({ id_provincia: '', nombre: '' });
    const [nuevoDist, setNuevoDist] = useState({ id_distrito: '', nombre: '' });

    useEffect(() => {
        cargarDepartamentos();
    }, []);

    useEffect(() => {
        if (depSeleccionado) {
            cargarProvincias(depSeleccionado.id_departamento);
            setProvSeleccionada(null);
            setDistritos([]);
        }
    }, [depSeleccionado]);

    useEffect(() => {
        if (provSeleccionada) {
            cargarDistritos(provSeleccionada.id_provincia);
        }
    }, [provSeleccionada]);

    const cargarDepartamentos = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/ubigeo/departamentos`);
            const data = await res.json();
            if (data.success) {
                setDepartamentos(data.departamentos);
                if (data.departamentos.length > 0 && !depSeleccionado) {
                    setDepSeleccionado(data.departamentos[0]);
                }
            }
        } catch (err) {
            mostrarMensaje('Falla de conectividad al listar departamentos.', 'error');
        } finally {
            setCargando(false);
        }
    };

    const cargarProvincias = async (idDep) => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/ubigeo/provincias?id_departamento=${idDep}`);
            const data = await res.json();
            if (data.success) {
                setProvincias(data.provincias);
            }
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
            }
        } catch (err) {
            mostrarMensaje('Error al obtener distritos.', 'error');
        }
    };

    const mostrarMensaje = (texto, tipo) => {
        setMensaje({ texto, tipo });
        setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
    };

    const crearDepartamento = async (e) => {
        e.preventDefault();
        if (!nuevoDep.id_departamento || !nuevoDep.nombre) {
            mostrarMensaje('Rellene todos los campos.', 'error');
            return;
        }
        try {
            const res = await fetch(`${BACKEND_URL}/api/ubigeo/departamentos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevoDep)
            });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Departamento registrado.', 'success');
                setNuevoDep({ id_departamento: '', nombre: '' });
                cargarDepartamentos();
            } else {
                mostrarMensaje(data.message, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error al registrar departamento.', 'error');
        }
    };

    const crearProvincia = async (e) => {
        e.preventDefault();
        if (!nuevaProv.id_provincia || !nuevaProv.nombre || !depSeleccionado) {
            mostrarMensaje('Rellene todos los campos.', 'error');
            return;
        }
        try {
            const res = await fetch(`${BACKEND_URL}/api/ubigeo/provincias`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...nuevaProv,
                    id_departamento: depSeleccionado.id_departamento
                })
            });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Provincia registrada.', 'success');
                setNuevaProv({ id_provincia: '', nombre: '' });
                cargarProvincias(depSeleccionado.id_departamento);
            } else {
                mostrarMensaje(data.message, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error al registrar provincia.', 'error');
        }
    };

    const crearDistrito = async (e) => {
        e.preventDefault();
        if (!nuevoDist.id_distrito || !nuevoDist.nombre || !provSeleccionada) {
            mostrarMensaje('Rellene todos los campos.', 'error');
            return;
        }
        try {
            const res = await fetch(`${BACKEND_URL}/api/ubigeo/distritos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...nuevoDist,
                    id_provincia: provSeleccionada.id_provincia
                })
            });
            const data = await res.json();
            if (data.success) {
                mostrarMensaje('✔️ Distrito registrado.', 'success');
                setNuevoDist({ id_distrito: '', nombre: '' });
                cargarDistritos(provSeleccionada.id_provincia);
            } else {
                mostrarMensaje(data.message, 'error');
            }
        } catch (err) {
            mostrarMensaje('Error al registrar distrito.', 'error');
        }
    };

    if (cargando) {
        return (
            <div style={styles.loadingContainer}>
                <div style={styles.spinner}></div>
                <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando infraestructura geopolítica...</p>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ONPE</div>
                <h1 style={styles.title}>GESTIÓN DE UBIGEO GEOPOLÍTICO</h1>
                <p style={styles.subtitle}>Consola de Configuración de Estructura Territorial Nacional</p>
            </header>

            {mensaje.texto && (
                <div style={{
                    maxWidth: '1200px', width: '90%', margin: '20px auto 0 auto',
                    ...(mensaje.tipo === 'success' ? styles.successBox : styles.errorBox)
                }}>
                    {mensaje.texto}
                </div>
            )}

            <main style={styles.mainLayout}>
                {/* 1. DEPARTAMENTOS */}
                <section style={styles.column}>
                    <h3 style={styles.columnTitle}>1. Departamentos</h3>
                    <form onSubmit={crearDepartamento} style={styles.formMini}>
                        <input
                            type="text"
                            placeholder="Cod: 18"
                            maxLength={2}
                            value={nuevoDep.id_departamento}
                            onChange={(e) => setNuevoDep(prev => ({ ...prev, id_departamento: e.target.value.replace(/\D/g, '') }))}
                            style={styles.inputMini}
                            required
                        />
                        <input
                            type="text"
                            placeholder="Nombre"
                            value={nuevoDep.nombre}
                            onChange={(e) => setNuevoDep(prev => ({ ...prev, nombre: e.target.value }))}
                            style={styles.inputMiniName}
                            required
                        />
                        <button type="submit" style={styles.btnPlus}>+</button>
                    </form>
                    <div style={styles.list}>
                        {departamentos.map(d => (
                            <button
                                key={d.id_departamento}
                                onClick={() => setDepSeleccionado(d)}
                                style={{
                                    ...styles.itemButton,
                                    ...(depSeleccionado?.id_departamento === d.id_departamento ? styles.itemActive : {})
                                }}
                            >
                                <span style={styles.code}>{String(d.id_departamento).padStart(2, '0')}</span>
                                <span style={styles.name}>{d.nombre}</span>
                            </button>
                        ))}
                    </div>
                </section>

                {/* 2. PROVINCIAS */}
                <section style={styles.column}>
                    <h3 style={styles.columnTitle}>
                        2. Provincias {depSeleccionado && `(${depSeleccionado.nombre})`}
                    </h3>
                    {depSeleccionado ? (
                        <>
                            <form onSubmit={crearProvincia} style={styles.formMini}>
                                <input
                                    type="text"
                                    placeholder="Cod: 1802"
                                    maxLength={4}
                                    value={nuevaProv.id_provincia}
                                    onChange={(e) => setNuevaProv(prev => ({ ...prev, id_provincia: e.target.value.replace(/\D/g, '') }))}
                                    style={styles.inputMini}
                                    required
                                />
                                <input
                                    type="text"
                                    placeholder="Nombre"
                                    value={nuevaProv.nombre}
                                    onChange={(e) => setNuevaProv(prev => ({ ...prev, nombre: e.target.value }))}
                                    style={styles.inputMiniName}
                                    required
                                />
                                <button type="submit" style={styles.btnPlus}>+</button>
                            </form>
                            <div style={styles.list}>
                                {provincias.map(p => (
                                    <button
                                        key={p.id_provincia}
                                        onClick={() => setProvSeleccionada(p)}
                                        style={{
                                            ...styles.itemButton,
                                            ...(provSeleccionada?.id_provincia === p.id_provincia ? styles.itemActive : {})
                                        }}
                                    >
                                        <span style={styles.code}>{String(p.id_provincia).padStart(4, '0')}</span>
                                        <span style={styles.name}>{p.nombre}</span>
                                    </button>
                                ))}
                                {provincias.length === 0 && <p style={styles.emptyText}>No hay provincias registradas.</p>}
                            </div>
                        </>
                    ) : (
                        <p style={styles.selectPrompt}>Seleccione un departamento para ver sus provincias.</p>
                    )}
                </section>

                {/* 3. DISTRITOS */}
                <section style={styles.column}>
                    <h3 style={styles.columnTitle}>
                        3. Distritos {provSeleccionada && `(${provSeleccionada.nombre})`}
                    </h3>
                    {provSeleccionada ? (
                        <>
                            <form onSubmit={crearDistrito} style={styles.formMini}>
                                <input
                                    type="text"
                                    placeholder="Cod: 180201"
                                    maxLength={6}
                                    value={nuevoDist.id_distrito}
                                    onChange={(e) => setNuevoDist(prev => ({ ...prev, id_distrito: e.target.value.replace(/\D/g, '') }))}
                                    style={styles.inputMini}
                                    required
                                />
                                <input
                                    type="text"
                                    placeholder="Nombre"
                                    value={nuevoDist.nombre}
                                    onChange={(e) => setNuevoDist(prev => ({ ...prev, nombre: e.target.value }))}
                                    style={styles.inputMiniName}
                                    required
                                />
                                <button type="submit" style={styles.btnPlus}>+</button>
                            </form>
                            <div style={styles.list}>
                                {distritos.map(di => (
                                    <div key={di.id_distrito} style={styles.itemStatic}>
                                        <span style={styles.code}>{String(di.id_distrito).padStart(6, '0')}</span>
                                        <span style={styles.name}>{di.nombre}</span>
                                    </div>
                                ))}
                                {distritos.length === 0 && <p style={styles.emptyText}>No hay distritos registrados.</p>}
                            </div>
                        </>
                    ) : (
                        <p style={styles.selectPrompt}>Seleccione una provincia para ver sus distritos.</p>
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
    mainLayout: { display: 'flex', flex: 1, padding: '25px', gap: '25px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box', overflow: 'hidden' },
    column: { flex: 1, backgroundColor: '#ffffff', borderRadius: '8px', padding: '20px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', display: 'flex', flexDirection: 'column', gap: '15px', minWidth: '280px' },
    columnTitle: { margin: 0, color: '#0a2540', fontSize: '15px', fontWeight: 'bold', borderBottom: '2px solid #f1f5f9', paddingBottom: '8px' },
    formMini: { display: 'flex', gap: '6px' },
    inputMini: { padding: '8px', width: '70px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '13px', outline: 'none', backgroundColor: '#f8fafc', fontWeight: 'bold', textAlign: 'center', color: '#334155' },
    inputMiniName: { padding: '8px', flex: 1, border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '13px', outline: 'none', backgroundColor: '#f8fafc', color: '#334155' },
    btnPlus: { padding: '8px 12px', backgroundColor: '#0a2540', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' },
    list: { display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', maxHeight: '420px', paddingRight: '5px' },
    itemButton: { display: 'flex', gap: '12px', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '6px', backgroundColor: '#f8fafc', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left', outline: 'none' },
    itemActive: { borderColor: '#e67e22', backgroundColor: '#fff7ed', boxShadow: '0 0 0 1px #e67e22' },
    itemStatic: { display: 'flex', gap: '12px', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '6px', backgroundColor: '#f8fafc' },
    code: { fontWeight: 'bold', color: '#e67e22', fontSize: '13px' },
    name: { fontSize: '13px', color: '#334155', fontWeight: 'bold' },
    selectPrompt: { fontSize: '12px', color: '#64748b', textAlign: 'center', marginTop: '20px', fontStyle: 'italic' },
    emptyText: { fontSize: '12px', color: '#94a3b8', textAlign: 'center', marginTop: '10px' },
    successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0' },
    backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

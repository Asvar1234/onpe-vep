import { useState } from 'react';

const BACKEND_URL = 'http://192.168.242.20:5000';

export default function ConsultaCentroVotacion() {
    const [dni, setDni] = useState('');
    const [resultado, setResultado] = useState(null);
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    const manejarConsulta = async (e) => {
        e.preventDefault();
        if (dni.length !== 8) {
            setError('⚠️ El número de DNI debe contener estrictamente 8 dígitos.');
            return;
        }

        setCargando(true);
        setError('');
        setResultado(null);

        try {
            const res = await fetch(`${BACKEND_URL}/api/onpe/consulta/${dni}`);
            const data = await res.json();

            if (data.success) {
                if (data.existe) {
                    setResultado(data.datos);
                } else {
                    setError(`❌ ${data.message}`);
                }
            } else {
                setError('❌ Error al procesar la consulta en el padrón electoral.');
            }
        } catch (err) {
            setError('❌ Falla de conectividad alámbrica con el Data Center Central de la ONPE.');
        } finally {
            setCargando(false);
        }
    };

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.badge}>ONPE</div>
                <h1 style={styles.title}>CONSULTA DEL PADRÓN ELECTORAL NACIONAL</h1>
                <p style={styles.subtitle}>Simulación Descentralizada de Consulta de Locales de Votación</p>
            </header>

            <main style={styles.mainContent}>
                <div style={styles.card}>
                    <h3 style={styles.cardHeading}>Consulte su Local de Votación</h3>
                    <form onSubmit={manejarConsulta} style={styles.form}>
                        <input
                            type="text"
                            placeholder="Ingrese su número de DNI"
                            maxLength={8}
                            value={dni}
                            onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                            style={styles.input}
                        />
                        <button type="submit" disabled={cargando} style={styles.button}>
                            {cargando ? 'Buscando en el Servidor...' : 'Consultar'}
                        </button>
                    </form>

                    {error && <div style={styles.errorBox}>{error}</div>}

                    {resultado && (
                        <div style={styles.resultBox}>
                            <h4 style={styles.resultTitle}>DATOS DEL ELECTOR</h4>
                            <p style={styles.line}><strong>Ciudadano:</strong> {resultado.apellido_paterno} {resultado.apellido_materno}, {resultado.nombres}</p>
                            <p style={styles.line}><strong>Documento:</strong> DNI {resultado.dni}</p>
                            <p style={styles.line}><strong>Estado de Sufragio:</strong> {resultado.already_voted ? '⚠️ YA VOTÓ' : '✅ HABILITADO PARA VOTAR'}</p>
                            
                            <div style={styles.divider} />
                            
                            <h4 style={styles.resultTitle}>UBICACIÓN GEOPOLÍTICA (UBIGEO)</h4>
                            <p style={styles.line}><strong>Departamento:</strong> {resultado.departamento}</p>
                            <p style={styles.line}><strong>Provincia:</strong> {resultado.provincia}</p>
                            <p style={styles.line}><strong>Distrito:</strong> {resultado.distrito}</p>

                            <div style={styles.divider} />

                            <h4 style={styles.resultTitle}>LOCAL DE SUFRAGIO</h4>
                            <p style={styles.line}><strong>Centro de Votación:</strong> {resultado.nombre_colegio}</p>
                            <p style={styles.line}><strong>Dirección:</strong> {resultado.direccion_colegio}</p>
                            <p style={styles.line}><strong>Mesa de Sufragio:</strong> N° {resultado.codigo_mesa}</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

const styles = {
    container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#f1f5f9', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center' },
    header: { textAlign: 'center', padding: '25px', backgroundColor: '#0a2540', color: '#fff', width: '100%', boxSizing: 'border-box', borderBottom: '4px solid #e67e22' },
    title: { margin: '5px 0', fontSize: '22px', fontWeight: 'bold' },
    subtitle: { margin: '5px 0 0 0', fontSize: '13px', color: '#bdc3c7' },
    badge: { backgroundColor: '#e67e22', color: '#fff', display: 'inline-block', padding: '4px 12px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', marginBottom: '5px' },
    mainContent: { width: '90%', maxWidth: '550px', marginTop: '30px' },
    card: { backgroundColor: '#ffffff', padding: '30px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' },
    cardHeading: { margin: '0 0 20px 0', fontSize: '18px', color: '#0a2540', textAlign: 'center', fontWeight: 'bold' },
    form: { display: 'flex', flexDirection: 'column', gap: '15px' },
    input: { padding: '14px', fontSize: '18px', borderRadius: '6px', border: '2px solid #cbd5e1', textAlign: 'center', fontWeight: 'bold', outline: 'none' },
    button: { padding: '14px', fontSize: '15px', backgroundColor: '#0a2540', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' },
    errorBox: { backgroundColor: '#fff5f5', color: '#c53030', border: '1px solid #feb2b2', padding: '12px', borderRadius: '6px', fontWeight: 'bold', marginTop: '15px', fontSize: '13px', textAlign: 'center' },
    resultBox: { marginTop: '25px', backgroundColor: '#f8fafc', padding: '20px', borderRadius: '8px', border: '1px solid #e2e8f0' },
    resultTitle: { margin: '0 0 10px 0', fontSize: '13px', color: '#e67e22', fontWeight: 'bold', letterSpacing: '0.5px' },
    line: { margin: '6px 0', fontSize: '14px', color: '#334155', lineHeight: '1.4' },
    divider: { height: '1px', backgroundColor: '#e2e8f0', margin: '15px 0' }
};
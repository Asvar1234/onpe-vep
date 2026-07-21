import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function MesaVep() {
  const navigate = useNavigate();
  const [dni, setDni] = useState('');
  const [resultado, setResultado] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [miembros, setMiembros] = useState([]);
  const [tiempoRestante, setTiempoRestante] = useState(180);

  useEffect(() => {
    cargarMiembros();
  }, []);

  useEffect(() => {
    let timer;
    if (resultado && !resultado.already_voted && tiempoRestante > 0) {
      timer = setInterval(() => {
        setTiempoRestante(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resultado, tiempoRestante]);

  const formatearTiempo = (segundos) => {
    const min = Math.floor(segundos / 60);
    const seg = segundos % 60;
    return `${min}:${seg < 10 ? '0' : ''}${seg}`;
  };

  const cargarMiembros = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/mesas/miembros`);
      const data = await res.json();
      if (data.success) {
        setMiembros(data.miembros);
      }
    } catch (err) {
      console.error("Error al cargar miembros de mesa:", err);
    }
  };

  const toggleAsistencia = async (dniMiembro, actual) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/mesas/miembros/asistencia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          asistencia: [{ dni: dniMiembro, asistio: !actual }]
        })
      });
      const data = await res.json();
      if (data.success) {
        await cargarMiembros();
      }
    } catch (err) {
      console.error("Error al guardar asistencia:", err);
    }
  };

  const verificarElector = async (e) => {
    e.preventDefault();
    if (dni.length !== 8) {
      setMensaje('El DNI debe tener 8 dígitos.');
      setTimeout(() => setMensaje(''), 4000);
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/padron/autorizar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          dni, 
          idUsuarioAdmin: 6 
        })
      });
      const data = await res.json();

      if (data.success) {
        setResultado({ 
          already_voted: false,
          token: data.token,
          expiresInSeconds: data.expiresInSeconds || 180
        });
        setTiempoRestante(data.expiresInSeconds || 180);
        setMensaje('');
        setDni(''); 
        await cargarMiembros(); // Recargar por si el elector era miembro de mesa
      } else {
        setResultado({ already_voted: true });
        setMensaje(data.message);

        setTimeout(() => {
          setMensaje('');
          setResultado(null);
        }, 5000);
      }
    } catch (err) {
      setMensaje('No hay conexión con el servidor central de la ONPE.');
      setTimeout(() => setMensaje(''), 5000);
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <span style={styles.headerLogo}>🏛️ ONPE</span>
          <span style={styles.headerTitle}>SISTEMA DE VERIFICACIÓN DE BIOMETRÍA Y PADRÓN</span>
        </div>
        <div style={styles.stationBadge}>MESA VEP-0001</div>
      </header>
      
      <main style={styles.mainContent}>
        <div style={styles.infoBanner}>
          🛡️ **Consola de Seguridad Interna:** Esta estación está destinada exclusivamente a la comprobación de identidad y habilitación de credenciales en el padrón general de electores.
        </div>

        {/* REGISTRO DE ASISTENCIA DE MIEMBROS */}
        <div style={styles.card}>
          <h3 style={styles.cardHeading}>📋 Registro de Asistencia: Miembros de Mesa</h3>
          <p style={styles.cardSubheading}>Marque la asistencia física de los operadores designados para la apertura de la mesa.</p>
          <div style={styles.miembrosList}>
            {miembros.map((m) => (
              <div key={m.id_miembro} style={styles.miembroRow}>
                <div style={{ textAlign: 'left' }}>
                  <strong style={{ fontSize: '13px', color: '#1e293b' }}>
                    {m.apellido_paterno} {m.apellido_materno}, {m.nombres}
                  </strong>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    {m.cargo} (DNI: {m.dni})
                  </div>
                </div>
                <button 
                  onClick={() => toggleAsistencia(m.dni, m.asistio)}
                  style={{
                    ...styles.asistioBtn,
                    backgroundColor: m.asistio ? '#10b981' : '#ef4444',
                  }}
                >
                  {m.asistio ? 'Asistió' : 'Faltó'}
                </button>
              </div>
            ))}
            {miembros.length === 0 && (
              <p style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', margin: 0 }}>
                No hay miembros de mesa asignados.
              </p>
            )}
          </div>
        </div>

        {/* CONSULTA DEL PADRÓN */}
        <div style={styles.card}>
          <h3 style={styles.cardHeading}>Consulta del Padrón Electoral</h3>
          <p style={styles.cardSubheading}>Ingrese el documento nacional de identidad del ciudadano para verificar su estado de sufragio.</p>
          
          <form onSubmit={verificarElector} style={styles.form}>
            <div style={styles.inputWrapper}>
              <span style={styles.inputIcon}>🪪</span>
              <input 
                type="text" 
                placeholder="NÚMERO DE DNI" 
                maxLength={8}
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                style={styles.input}
              />
            </div>
            <button type="submit" style={styles.button}>Consultar Base de Datos</button>
          </form>

          {mensaje && <div style={styles.errorBox}>⚠️ {mensaje}</div>}

          {resultado && (
            <div style={styles.resultBox}>
              {resultado.already_voted ? (
                <div style={{ ...styles.statusBadge, backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' }}>
                  <span style={{ fontSize: '20px', marginRight: '8px' }}>❌</span>
                  <div>
                    <strong>ACCESO DENEGADO</strong>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px' }}>El ciudadano ya ejerció el derecho al voto en este proceso electoral.</p>
                  </div>
                </div>
              ) : (
                <div style={styles.successWrapper}>
                  <div style={{ ...styles.statusBadge, backgroundColor: '#d1fae5', color: '#065f46', border: '1px solid #6ee7b7' }}>
                    <span style={{ fontSize: '20px', marginRight: '8px' }}>🟢</span>
                    <div>
                      <strong>ELECTOR AUTORIZADO</strong>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px' }}>Ciudadano habilitado en el padrón de la mesa para sufragar.</p>
                    </div>
                  </div>
                  
                  <div style={styles.tokenBox}>
                    <div style={{ ...styles.tokenHeader, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>🔑 TOKEN JWT EFÍMERO DE SUFRAGIO (HS256)</span>
                      <span style={{
                        backgroundColor: tiempoRestante > 30 ? '#dbeafe' : '#fee2e2',
                        color: tiempoRestante > 30 ? '#1e40af' : '#b91c1c',
                        padding: '3px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        border: tiempoRestante > 30 ? '1px solid #93c5fd' : '1px solid #fca5a5'
                      }}>
                        ⏱️ Vence en: {formatearTiempo(tiempoRestante)} min
                      </span>
                    </div>
                    
                    <div style={{
                      backgroundColor: '#0f172a',
                      color: '#38bdf8',
                      fontFamily: 'monospace',
                      fontSize: '11px',
                      padding: '12px',
                      borderRadius: '6px',
                      wordBreak: 'break-all',
                      margin: '10px 0',
                      border: '1px solid #334155'
                    }}>
                      {resultado.token || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'}
                    </div>

                    <p style={{ fontSize: '12px', margin: 0, color: '#334155', textAlign: 'justify', lineHeight: '1.4' }}>
                      🛡️ <strong>Seguridad Criptográfica Activa:</strong> La credencial de votación ha sido firmada digitalmente con un tiempo de vida límite de 3 minutos (180 segundos). Indique al ciudadano que proceda a la cabina antes del vencimiento.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer style={styles.footer}>
        <button onClick={() => navigate('/')} style={styles.footerBtnSecondary}>
          ← Menú Principal
        </button>
        <button onClick={() => navigate('/modelo-vep/cierre')} style={styles.footerBtnPrimary}>
          🗳️ Realizar Escrutinio y Cierre de Mesa →
        </button>
      </footer>
    </div>
  );
}

const styles = {
  container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#f1f5f9', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', margin: 0, padding: 0 },
  header: { backgroundColor: '#0a2540', color: '#fff', width: '100%', padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxSizing: 'border-box', borderBottom: '4px solid #00d4b2' },
  headerContent: { display: 'flex', alignItems: 'center', gap: '15px' },
  headerLogo: { fontWeight: 'bold', fontSize: '18px', backgroundColor: '#e67e22', padding: '4px 10px', borderRadius: '4px' },
  headerTitle: { fontSize: '14px', fontWeight: 'bold', letterSpacing: '0.5px', color: '#e2e8f0' },
  stationBadge: { backgroundColor: '#1e293b', padding: '6px 12px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', border: '1px solid #334155' },
  mainContent: { width: '90%', maxWidth: '550px', marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '20px' },
  infoBanner: { backgroundColor: '#e2e8f0', color: '#334155', padding: '12px 15px', borderRadius: '6px', fontSize: '12px', lineHeight: '1.4', borderLeft: '4px solid #64748b' },
  card: { backgroundColor: '#ffffff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' },
  cardHeading: { margin: '0 0 5px 0', fontSize: '16px', color: '#0a2540', fontWeight: 'bold', textAlign: 'left' },
  cardSubheading: { margin: '0 0 15px 0', fontSize: '12px', color: '#64748b', textAlign: 'left', lineHeight: '1.4' },
  form: { display: 'flex', flexDirection: 'column', gap: '15px' },
  inputWrapper: { display: 'flex', alignItems: 'center', border: '2px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#f8fafc', overflow: 'hidden' },
  inputIcon: { padding: '12px', backgroundColor: '#e2e8f0', borderRight: '2px solid #cbd5e1' },
  input: { padding: '14px', fontSize: '20px', border: 'none', textAlign: 'center', letterSpacing: '4px', fontWeight: 'bold', width: '100%', outline: 'none', backgroundColor: 'transparent', color: '#0a2540' },
  button: { padding: '14px', fontSize: '14px', backgroundColor: '#0a2540', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', letterSpacing: '0.5px', boxShadow: '0 4px 10px rgba(10,37,64,0.15)' },
  errorBox: { backgroundColor: '#fff5f5', color: '#c53030', border: '1px solid #feb2b2', padding: '12px', borderRadius: '6px', fontWeight: 'bold', marginTop: '20px', fontSize: '13px', textAlign: 'center' },
  resultBox: { marginTop: '20px', borderTop: '2px solid #f1f5f9', paddingTop: '20px' },
  statusBadge: { padding: '15px', borderRadius: '8px', display: 'flex', alignItems: 'center', textAlign: 'left' },
  successWrapper: { display: 'flex', flexDirection: 'column', gap: '15px' },
  tokenBox: { border: '2px dashed #0a2540', padding: '15px', borderRadius: '8px', backgroundColor: '#f8fafc' },
  tokenHeader: { fontSize: '11px', fontWeight: 'bold', color: '#0a2540', marginBottom: '8px', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '5px' },
  
  // Asistencia
  miembrosList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  miembroRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#f8fafc' },
  asistioBtn: { border: 'none', borderRadius: '4px', padding: '6px 12px', color: '#fff', fontWeight: 'bold', fontSize: '12px', cursor: 'pointer', outline: 'none', minWidth: '70px', transition: 'background-color 0.2s' },
  
  // Footer
  footer: { display: 'flex', justifyContent: 'space-between', width: '90%', maxWidth: '550px', marginTop: '30px', marginBottom: '40px', gap: '15px' },
  footerBtnSecondary: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' },
  footerBtnPrimary: { border: 'none', backgroundColor: '#e67e22', color: '#ffffff', borderRadius: '6px', padding: '10px 15px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 6px rgba(230,126,34,0.15)' }
};

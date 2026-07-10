import { useState } from 'react';

const BACKEND_URL = 'http://192.168.242.20:5000';

export default function MesaVep() {
  const [dni, setDni] = useState('');
  const [resultado, setResultado] = useState(null);
  const [mensaje, setMensaje] = useState('');

  const verificarElector = async (e) => {
  e.preventDefault();
  if (dni.length !== 8) {
    setMensaje('El DNI debe tener 8 dígitos.');
    setTimeout(() => setMensaje(''), 4000); // Desaparece en 4 segundos
    return;
  }

  try {
    const res = await fetch(`${BACKEND_URL}/api/padron/autorizar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        dni, 
        idUsuarioAdmin: 6 // Envía el ID del operador de mesa para el log de auditoría
      })
    });
    const data = await res.json();

    if (data.success) {
      setResultado({ already_voted: false });
      setMensaje('');
      setDni(''); // Limpia el input de una vez

      // ⏳ CANDADO TEMPORAL: Limpiar la alerta verde en 5 segundos
      setTimeout(() => {
        setResultado(null);
      }, 5000);

    } else {
      setResultado({ already_voted: true });
      setMensaje(data.message);

      // ⏳ Limpiar el error de duplicado en 5 segundos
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
      {/* Barra superior institucional */}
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
                <div style={{...styles.statusBadge, backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5'}}>
                  <span style={{fontSize: '20px', marginRight: '8px'}}>❌</span>
                  <div>
                    <strong>ACCESO DENEGADO</strong>
                    <p style={{margin: '4px 0 0 0', fontSize: '13px'}}>El ciudadano ya ejerció el derecho al voto en este proceso electoral.</p>
                  </div>
                </div>
              ) : (
                <div style={styles.successWrapper}>
                  <div style={{...styles.statusBadge, backgroundColor: '#d1fae5', color: '#065f46', border: '1px solid #6ee7b7'}}>
                    <span style={{fontSize: '20px', marginRight: '8px'}}>🟢</span>
                    <div>
                      <strong>ELECTOR AUTORIZADO</strong>
                      <p style={{margin: '4px 0 0 0', fontSize: '13px'}}>Ciudadano habilitado en el padrón de la mesa para sufragar.</p>
                    </div>
                  </div>
                  
                  <div style={styles.tokenBox}>
                    <div style={styles.tokenHeader}>
                      <span>📟 EMULACIÓN DE TOKEN CREDENCIAL VEP</span>
                    </div>
                    <p style={{fontSize: '13px', margin: 0, color: '#334155', textAlign: 'justify', lineHeight: '1.4'}}>
                      La tarjeta inteligente virtual ha sido cargada con éxito en el backend. Indique al elector que proceda a la cámara secreta y digite su número de DNI en la cabina para desbloquear la cédula electrónica.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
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
  mainContent: { width: '90%', maxWidth: '550px', marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '20px' },
  infoBanner: { backgroundColor: '#e2e8f0', color: '#334155', padding: '12px 15px', borderRadius: '6px', fontSize: '12px', lineHeight: '1.4', borderLeft: '4px solid #64748b' },
  card: { backgroundColor: '#ffffff', padding: '30px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' },
  cardHeading: { margin: '0 0 5px 0', fontSize: '18px', color: '#0a2540', textAlign: 'center' },
  cardSubheading: { margin: '0 0 25px 0', fontSize: '13px', color: '#64748b', textAlign: 'center', lineHeight: '1.4' },
  form: { display: 'flex', flexDirection: 'column', gap: '18px' },
  inputWrapper: { display: 'flex', alignItems: 'center', border: '2px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#f8fafc', overflow: 'hidden' },
  inputIcon: { padding: '12px', backgroundColor: '#e2e8f0', borderRight: '2px solid #cbd5e1' },
  input: { padding: '14px', fontSize: '20px', border: 'none', textAlign: 'center', letterSpacing: '4px', fontWeight: 'bold', width: '100%', outline: 'none', backgroundColor: 'transparent', color: '#0a2540' },
  button: { padding: '14px', fontSize: '15px', backgroundColor: '#0a2540', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', letterSpacing: '0.5px', boxShadow: '0 4px 10px rgba(10,37,64,0.15)' },
  errorBox: { backgroundColor: '#fff5f5', color: '#c53030', border: '1px solid #feb2b2', padding: '12px', borderRadius: '6px', fontWeight: 'bold', marginTop: '20px', fontSize: '13px', textAlign: 'center' },
  resultBox: { marginTop: '25px', borderTop: '2px solid #f1f5f9', paddingTop: '25px' },
  statusBadge: { padding: '15px', borderRadius: '8px', display: 'flex', alignItems: 'center', textAlign: 'left' },
  successWrapper: { display: 'flex', flexDirection: 'column', gap: '20px' },
  tokenBox: { border: '2px dashed #0a2540', padding: '20px', borderRadius: '8px', backgroundColor: '#f8fafc' },
  tokenHeader: { fontSize: '11px', fontWeight: 'bold', color: '#0a2540', marginBottom: '8px', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '5px' }
};


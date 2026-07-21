import { useState } from 'react';
import { BACKEND_URL } from '../../config';

export default function CabinaVep() {
  const [step, setStep] = useState(1); // 1: Insertar Tarjeta (DNI), 2: Cédula, 3: Voucher de constancia
  const [dni, setDni] = useState('');
  const [error, setError] = useState('');
  const [votoExitoso, setVotoExitoso] = useState('');
  const [candidatos, setCandidatos] = useState([]);

  const cargarCandidatos = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/candidatos`);
      const data = await res.json();
      if (data.success) {
        // Excluir Blanco (99) y Nulo (100) para colocarlos manualmente abajo
        setCandidatos(data.candidatos.filter(c => c.id_candidato !== 99 && c.id_candidato !== 100));
      }
    } catch (err) {
      console.error("Error al cargar candidatos:", err);
    }
  };

  const validarTarjetaVirtual = async (e) => {
    e.preventDefault();
    if (dni.length !== 8) {
      setError('Escriba un DNI válido.');
      setTimeout(() => setError(''), 3000);
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/padron/validar-cabina/${dni}`);
      const data = await res.json();

      if (data.success) {
        setError('');
        await cargarCandidatos();
        setStep(2); // Desbloquea cédula
      } else {
        setError(data.message);
        setDni(''); // Limpia el DNI erróneo

        // ⏳ CANDADO TEMPORAL: Borrar el error en 4 segundos
        setTimeout(() => {
          setError('');
        }, 4000);
      }
    } catch (err) {
      setError('Sin conexión con la cabina central.');
      setTimeout(() => setError(''), 4000);
    }
  };

const emitirVoto = async (idCandidato, nombreCandidato) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/votos/votar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          dni, 
          idCandidato,   // Envía el número ID del candidato
          idEleccion: 1  // ID fijo de la elección municipal activa
        })
      });
      const data = await res.json();

      if (data.success) {
        setVotoExitoso(nombreCandidato);


        setStep(3); // Mostrar el voucher impreso simulado

        // Esperar 4 segundos mostrando la constancia impresa física y reiniciar la cabina
        setTimeout(() => {
          setDni('');
          setVotoExitoso('');
          setStep(1);
        }, 4000);
      } else {
        alert(data.message);
        setStep(1);
      }
    } catch (err) {
      alert('Error de red al procesar el voto.');
    }
  };

  return (
    <div style={styles.container}>
      {/* PASO 1: ESPERANDO AUTORIZACIÓN / INSERTAR TARJETA */}
      {step === 1 && (
        <div style={styles.cardCenter}>
          <div style={styles.onpeBadgeTop}>🏛️ ONPE</div>
          <h2 style={styles.mainTitle}>CABINA DE VOTACIÓN ELECTRÓNICA</h2>
          <div style={styles.dividerHorizontal} />
          <p style={styles.instructionText}>
            Por favor, digite su número de DNI para validar la Credencial Criptográfica JWT efímera emitida por la Mesa (Tiempo límite: 3 minutos).
          </p>
          <form onSubmit={validarTarjetaVirtual} style={styles.form}>
            <input 
              type="text" 
              placeholder="00000000" 
              maxLength={8}
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
              style={styles.inputBig}
            />
            <button type="submit" style={styles.btnDesbloquear}>
              CONECTAR TARJETA VIRTUAL
            </button>
          </form>
          {error && <div style={styles.errorBox}>⚠️ {error}</div>}
        </div>
      )}

      {/* PASO 2: LA CÉDULA ELECTRÓNICA OFICIAL DE LA ONPE */}
      {step === 2 && (
        <div style={styles.cedulaTerminal}>
          {/* Encabezado Institucional de la Cédula */}
          <div style={styles.cedulaHeader}>
            <span style={styles.onpeTextMicro}>ORGANISMO NACIONAL DE PROCESOS ELECTORALES</span>
            <h3 style={styles.cedulaMainTitle}>CÉDULA DE SUFRAGIO ELECTRÓNICO</h3>
            <p style={styles.cedulaSubTitle}>ELECCIONES MUNICIPALES SIMULADAS - ILO</p>
          </div>
          
          <div style={styles.instructionBanner}>
            👉 SELECCIONE EL SÍMBOLO O EL NOMBRE DE SU PREFERENCIA TOCANDO LA PANTALLA
          </div>

          <div style={styles.gridOpciones}>
            {candidatos.map((cand, idx) => (
              <button key={cand.id_candidato} onClick={() => emitirVoto(cand.id_candidato, cand.partido)} style={styles.opcionRow}>
                <div style={styles.opcionNumero}>{idx + 1}</div>
                <div style={styles.partidoInfo}>
                  <span style={styles.partidoTitle}>{cand.partido}</span>
                  <span style={styles.partidoSub}>{cand.nombre}</span>
                </div>
                <div style={{...styles.partidoSymbolBox, backgroundColor: '#f5f7fa', borderLeft: '3px dashed #cbd5e1'}}>
                  <span style={{fontSize: '36px'}}>{cand.id_partido === 1 ? '🔵' : cand.id_partido === 2 ? '🟠' : '⚫'}</span>
                </div>
              </button>
            ))}

            {/* Voto en Blanco */}
            <button onClick={() => emitirVoto(99, 'Voto en Blanco')} style={{...styles.opcionRow, borderColor: '#cbd5e1', backgroundColor: '#f8fafc'}}>
              <div style={{...styles.opcionNumero, backgroundColor: '#64748b'}}>⚪</div>
              <div style={styles.partidoInfo}>
                <span style={{...styles.partidoTitle, color: '#475569'}}>VOTO EN BLANCO</span>
                <span style={styles.partidoSub}>Voto sin preferencia de lista</span>
              </div>
              <div style={{...styles.partidoSymbolBox, backgroundColor: '#ffffff', borderLeft: '3px dashed #cbd5e1'}}>
                <span style={{fontSize: '36px', opacity: 0.2}}>⬜</span>
              </div>
            </button>

            {/* Voto Nulo */}
            <button onClick={() => emitirVoto(100, 'Voto Nulo')} style={{...styles.opcionRow, borderColor: '#fca5a5', backgroundColor: '#fff5f5'}}>
              <div style={{...styles.opcionNumero, backgroundColor: '#ef4444'}}>❌</div>
              <div style={styles.partidoInfo}>
                <span style={{...styles.partidoTitle, color: '#b91c1c'}}>VOTO NULO</span>
                <span style={styles.partidoSub}>Invalidar el sufragio</span>
              </div>
              <div style={{...styles.partidoSymbolBox, backgroundColor: '#ffffff', borderLeft: '3px dashed #cbd5e1'}}>
                <span style={{fontSize: '36px', opacity: 0.2}}>✖️</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* PASO 3: IMPRESIÓN Y VOUCHER DE CONSTANCIA */}
      {step === 3 && (
        <div style={styles.voucherContainer}>
          <div style={styles.thermalPrinterSlot}>
            <div style={styles.voucherCard}>
              <div style={{textAlign: 'center', fontWeight: 'bold', fontSize: '14px'}}>🏛️ ONPE</div>
              <div style={{textAlign: 'center', fontSize: '11px', fontWeight: 'bold', marginBottom: '10px'}}>
                CONSTANCIA DE VOTO ELECTRÓNICO
              </div>
              <div style={styles.voucherDivider}>==================================</div>
              <p style={styles.ticketLine}><strong>PROCESO:</strong> ELECCIONES SIMULACIÓN ILO</p>
              <p style={styles.ticketLine}><strong>MESA DE SUFRAGIO:</strong> VEP-0001</p>
              <p style={styles.ticketLine}><strong>ESTADO:</strong> VOTO CONFIRMADO Y DEPOSITADO</p>
              <div style={styles.voucherDivider}>----------------------------------</div>
              <p style={{...styles.ticketLine, textAlign: 'center', padding: '5px 0', backgroundColor: '#f1f5f9', fontWeight: 'bold'}}>
                SELECCIÓN: {votoExitoso.toUpperCase()}
              </p>
              <div style={styles.voucherDivider}>==================================</div>
              <p style={styles.ticketFooter}>
                Verifique que el comprobante impreso coincida con su elección en pantalla, deposítelo en el ánfora física y retire su DNI.
              </p>
            </div>
          </div>
          <div style={styles.loaderContainer}>
            <div style={styles.spinner} />
            <p style={styles.loaderText}>Cerrando sesión y formateando cabina de forma segura...</p>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#07162c', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', boxSizing: 'border-box' },
  
  // LOGIN / TARJETA VIRTUAL
  cardCenter: { backgroundColor: '#ffffff', padding: '40px 30px', borderRadius: '16px', width: '100%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', borderTop: '8px solid #00d4b2' },
  onpeBadgeTop: { backgroundColor: '#0a2540', color: '#fff', display: 'inline-block', padding: '6px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold', marginBottom: '15px', letterSpacing: '1px' },
  mainTitle: { fontSize: '20px', color: '#0a2540', margin: '0 0 10px 0', fontWeight: '8px' },
  dividerHorizontal: { height: '2px', backgroundColor: '#e2e8f0', width: '60%', margin: '0 auto 20px auto' },
  instructionText: { color: '#4a5568', fontSize: '14px', lineHeight: '1.6', margin: '0 0 25px 0' },
  form: { width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' },
  inputBig: { padding: '15px', fontSize: '26px', textAlign: 'center', borderRadius: '8px', border: '2px solid #cbd5e1', width: '100%', boxSizing: 'border-box', letterSpacing: '6px', fontWeight: 'bold', color: '#0a2540', backgroundColor: '#f8fafc', transition: 'border-color 0.2s' },
  btnDesbloquear: { padding: '16px', fontSize: '15px', backgroundColor: '#00d4b2', color: '#07162c', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', width: '100%', letterSpacing: '0.5px', boxShadow: '0 4px 12px rgba(0,212,178,0.2)' },
  errorBox: { backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontWeight: 'bold', marginTop: '15px', fontSize: '13px', textAlign: 'left' },
  
  // CÉDULA DE SUFRAGIO TERMINAL
  cedulaTerminal: { width: '100%', maxWidth: '600px', backgroundColor: '#ffffff', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.5)', border: '4px solid #fff' },
  cedulaHeader: { backgroundColor: '#0a2540', color: '#fff', padding: '20px', textAlign: 'center', borderBottom: '4px solid #e67e22' },
  onpeTextMicro: { fontSize: '10px', letterSpacing: '2px', color: '#94a3b8', display: 'block', marginBottom: '4px' },
  cedulaMainTitle: { margin: 0, fontSize: '22px', fontWeight: 'bold', letterSpacing: '0.5px' },
  cedulaSubTitle: { margin: '5px 0 0 0', fontSize: '12px', color: '#cbd5e1', fontWeight: 'bold' },
  instructionBanner: { backgroundColor: '#f8fafc', padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 'bold', color: '#475569', borderBottom: '1px solid #e2e8f0' },
  gridOpciones: { padding: '25px', display: 'flex', flexDirection: 'column', gap: '18px', backgroundColor: '#e2e8f0' },
  opcionRow: { backgroundColor: '#ffffff', border: '2px solid #94a3b8', borderRadius: '8px', display: 'flex', alignItems: 'stretch', padding: 0, cursor: 'pointer', width: '100%', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', transition: 'transform 0.1s' },
  opcionNumero: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '50px', fontSize: '24px', fontWeight: 'bold', backgroundColor: '#0a2540', color: '#fff' },
  partidoInfo: { flex: 1, padding: '15px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'left' },
  partidoTitle: { fontSize: '18px', fontWeight: '900', color: '#1e293b', letterSpacing: '0.5px' },
  partidoSub: { fontSize: '13px', color: '#64748b', marginTop: '2px', fontWeight: 'bold' },
  partidoSymbolBox: { width: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  
  // COMPROBANTE TÉRMICO / REINICIO
  voucherContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '25px' },
  thermalPrinterSlot: { backgroundColor: '#1e293b', padding: '10px 15px 0 15px', borderRadius: '8px 8px 0 0', borderBottom: '6px solid #0f172a' },
  voucherCard: { backgroundColor: '#ffffff', color: '#000', padding: '25px 20px', fontFamily: 'monospace', width: '290px', boxShadow: '0 10px 20px rgba(0,0,0,0.3)', boxSizing: 'border-box' },
  voucherDivider: { textAlign: 'center', margin: '8px 0', color: '#64748b' },
  ticketLine: { margin: '5px 0', fontSize: '12px', lineHeight: '1.4' },
  ticketFooter: { fontSize: '10px', color: '#475569', textAlign: 'justify', marginTop: '12px', lineHeight: '1.4', borderTop: '1px dashed #cbd5e1', paddingTop: '10px' },
  loaderContainer: { textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' },
  spinner: { width: '24px', height: '24px', border: '3px solid rgba(255,255,255,0.1)', borderTop: '3px solid #00d4b2', borderRadius: '50%', animation: 'spin 1s linear infinite' },
  loaderText: { color: '#94a3b8', fontSize: '13px', fontWeight: 'bold', margin: 0 }
};


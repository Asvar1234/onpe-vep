import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function CierreMesa() {
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(true);
  const [mesaEstado, setMesaEstado] = useState('ACTIVA');
  const [acta, setActa] = useState(null);
  const [votosLocal, setVotosLocal] = useState({
    validos: 0,
    blancos: 0,
    nulos: 0,
    total: 0
  });
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });

  useEffect(() => {
    cargarEstadoMesa();
  }, []);

  const cargarEstadoMesa = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/mesa/estado/1`);
      const data = await res.json();

      if (data.success) {
        setMesaEstado(data.estado);
        if (data.acta) {
          setActa(data.acta);
        } else {
          // Si la mesa está activa, cargar los votos del resumen en tiempo real
          await cargarResumenVotos();
        }
      }
    } catch (err) {
      mostrarMensaje('Error de conectividad con la ONPE.', 'error');
    } finally {
      setCargando(false);
    }
  };

  const cargarResumenVotos = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/votos/resumen`);
      const data = await res.json();

      if (data.success) {
        let validos = 0;
        let blancos = 0;
        let nulos = 0;

        data.votos_por_candidato.forEach(item => {
          if (item.candidato === 'Voto en Blanco') {
            blancos = item.total;
          } else if (item.candidato === 'Voto Nulo') {
            nulos = item.total;
          } else {
            validos += item.total;
          }
        });

        setVotosLocal({
          validos,
          blancos,
          nulos,
          total: data.total_general
        });
      }
    } catch (err) {
      console.error("Error al cargar resumen local:", err);
    }
  };

  const ejecutarCierre = async () => {
    setCargando(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/mesa/cierre`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_mesa: 1,
          id_eleccion: 1,
          idUsuarioAdmin: 6 // ID del miembro de mesa logueado
        })
      });
      const data = await res.json();

      if (data.success) {
        mostrarMensaje('✔️ Mesa cerrada y acta transmitida con éxito.', 'success');
        setMesaEstado('CERRADA');
        setActa(data.acta);
      } else {
        mostrarMensaje(`❌ ${data.message}`, 'error');
      }
    } catch (err) {
      mostrarMensaje('Error al transmitir el cierre de mesa.', 'error');
    } finally {
      setCargando(false);
    }
  };

  const mostrarMensaje = (texto, tipo) => {
    setMensaje({ texto, tipo });
    setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
  };

  if (cargando) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Procesando datos de escrutinio...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <span style={styles.headerLogo}>🏛️ ONPE</span>
          <span style={styles.headerTitle}>ESCRUTINIO Y TRANSMISIÓN DE ACTAS</span>
        </div>
        <div style={styles.stationBadge}>MESA VEP-0001</div>
      </header>

      <main style={styles.mainContent}>
        {mensaje.texto && (
          <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
            {mensaje.texto}
          </div>
        )}

        {mesaEstado === 'CERRADA' && acta ? (
          // VISTA DE MESA CERRADA CON ACTA TRANSMITIDA
          <div style={styles.card}>
            <div style={styles.closedHeader}>
              <span style={styles.closedCheck}>✔️</span>
              <div>
                <h3 style={{ ...styles.cardHeading, color: '#047857', margin: 0 }}>MESA CERRADA Y ACTA TRANSMITIDA</h3>
                <p style={{ ...styles.cardSubheading, margin: '2px 0 0 0' }}>El escrutinio oficial ha sido enviado y firmado digitalmente en el nodo central.</p>
              </div>
            </div>

            <div style={styles.voucherBox}>
              <div style={styles.voucherHeader}>
                <strong>ACTA ELECTORAL OFICIAL</strong>
                <div>MESA DE SUFRAGIO: 042517</div>
              </div>
              
              <div style={styles.voucherDivider}>======================================</div>
              <div style={styles.voucherLine}><strong>CÓDIGO ACTA:</strong> {acta.id_acta}</div>
              <div style={styles.voucherLine}><strong>ESTADO:</strong> TRANSMITIDA</div>
              <div style={styles.voucherLine}><strong>FECHA CIERRE:</strong> {new Date().toLocaleString()}</div>
              
              <div style={styles.voucherDivider}>--------------------------------------</div>
              <div style={styles.voucherLine}><strong>VOTOS VÁLIDOS:</strong> {acta.total_votos_validos || acta.validos}</div>
              <div style={styles.voucherLine}><strong>VOTOS EN BLANCO:</strong> {acta.total_votos_blancos || acta.blancos}</div>
              <div style={styles.voucherLine}><strong>VOTOS NULOS:</strong> {acta.total_votos_nulos || acta.nulos}</div>
              
              <div style={styles.voucherDivider}>--------------------------------------</div>
              <div style={{ ...styles.voucherLine, fontWeight: 'bold' }}>
                TOTAL GENERAL DE VOTOS: {(acta.total_votos_validos || acta.validos) + (acta.total_votos_blancos || acta.blancos) + (acta.total_votos_nulos || acta.nulos)}
              </div>

              <div style={styles.voucherDivider}>======================================</div>
              <div style={styles.firmaDigitalBox}>
                <div style={{ fontWeight: 'bold', fontSize: '11px', color: '#475569', marginBottom: '4px' }}>🛡️ FIRMA DIGITAL CENTRAL (SHA-256):</div>
                <div style={styles.firmaHash}>{acta.hash_firma_digital}</div>
              </div>
            </div>
          </div>
        ) : (
          // VISTA DE MESA ACTIVA: PENDIENTE DE ESCRIUTINIO
          <div style={styles.card}>
            <h3 style={styles.cardHeading}>Consola de Cierre Elector</h3>
            <p style={styles.cardSubheading}>Al cerrar la mesa de sufragio, se detendrá el proceso de votación de forma definitiva. Se sumarán los votos de la urna digital y se transmitirá el acta final firmada digitalmente.</p>

            <div style={styles.statsSummary}>
              <div style={styles.statRow}>
                <span style={styles.statLabel}>Votos Válidos:</span>
                <span style={{ ...styles.statVal, color: '#1e293b' }}>{votosLocal.validos}</span>
              </div>
              <div style={styles.statRow}>
                <span style={styles.statLabel}>Votos en Blanco:</span>
                <span style={{ ...styles.statVal, color: '#475569' }}>{votosLocal.blancos}</span>
              </div>
              <div style={styles.statRow}>
                <span style={styles.statLabel}>Votos Nulos:</span>
                <span style={{ ...styles.statVal, color: '#b91c1c' }}>{votosLocal.nulos}</span>
              </div>
              <div style={styles.divider} />
              <div style={styles.statRow}>
                <span style={{ ...styles.statLabel, fontWeight: 'bold' }}>Total Urna VEP:</span>
                <span style={{ ...styles.statVal, fontWeight: 'bold', color: '#0a2540' }}>{votosLocal.total}</span>
              </div>
            </div>

            <button onClick={ejecutarCierre} style={styles.cierreBtn}>
              🔒 Cerrar Mesa de Sufragio y Emitir Acta
            </button>
          </div>
        )}
      </main>

      <footer style={styles.footer}>
        <button onClick={() => navigate('/modelo-vep/mesa')} style={styles.footerBtnSecondary}>
          ← Estación de Mesa VEP
        </button>
        <button onClick={() => navigate('/')} style={styles.footerBtnPrimary}>
          Menú Principal
        </button>
      </footer>
    </div>
  );
}

const styles = {
  container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#f1f5f9', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', margin: 0, padding: 0 },
  header: { backgroundColor: '#0a2540', color: '#fff', width: '100%', padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxSizing: 'border-box', borderBottom: '4px solid #e67e22' },
  headerContent: { display: 'flex', alignItems: 'center', gap: '15px' },
  headerLogo: { fontWeight: 'bold', fontSize: '18px', backgroundColor: '#e67e22', padding: '4px 10px', borderRadius: '4px' },
  headerTitle: { fontSize: '14px', fontWeight: 'bold', letterSpacing: '0.5px', color: '#e2e8f0' },
  stationBadge: { backgroundColor: '#1e293b', padding: '6px 12px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', border: '1px solid #334155' },
  mainContent: { width: '90%', maxWidth: '500px', marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '20px' },
  card: { backgroundColor: '#ffffff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', boxSizing: 'border-box' },
  cardHeading: { margin: '0 0 5px 0', fontSize: '16px', color: '#0a2540', fontWeight: 'bold' },
  cardSubheading: { margin: '0 0 20px 0', fontSize: '12px', color: '#64748b', lineHeight: '1.4' },
  loadingContainer: { backgroundColor: '#0f172a', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' },
  spinner: { border: '4px solid rgba(255, 255, 255, 0.1)', width: '36px', height: '36px', borderRadius: '50%', borderLeftColor: '#e67e22', animation: 'spin 1s linear infinite' },
  
  // Mesa Cerrada
  closedHeader: { display: 'flex', gap: '15px', alignItems: 'center', borderBottom: '2px solid #ecfdf5', paddingBottom: '15px', marginBottom: '20px' },
  closedCheck: { fontSize: '28px', backgroundColor: '#ecfdf5', color: '#10b981', padding: '4px 10px', borderRadius: '50%', border: '1px solid #a7f3d0' },
  
  // Voucher
  voucherBox: { border: '2px dashed #94a3b8', padding: '20px', borderRadius: '8px', backgroundColor: '#f8fafc', fontFamily: 'monospace' },
  voucherHeader: { textAlign: 'center', fontSize: '13px', color: '#0f172a', marginBottom: '10px' },
  voucherDivider: { textAlign: 'center', margin: '8px 0', color: '#64748b' },
  voucherLine: { fontSize: '12px', margin: '6px 0', color: '#334155', textAlign: 'left' },
  firmaDigitalBox: { border: '1px solid #cbd5e1', borderRadius: '6px', padding: '10px', backgroundColor: '#ffffff', marginTop: '15px' },
  firmaHash: { fontSize: '10px', color: '#1e293b', wordBreak: 'break-all', lineHeight: '1.4' },
  
  // Mesa Activa
  statsSummary: { display: 'flex', flexDirection: 'column', gap: '10px', border: '1px solid #cbd5e1', padding: '15px', borderRadius: '8px', backgroundColor: '#f8fafc', marginBottom: '20px' },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  statLabel: { fontSize: '13px', color: '#64748b' },
  statVal: { fontSize: '15px', fontWeight: 'bold' },
  divider: { height: '1px', backgroundColor: '#cbd5e1', margin: '5px 0' },
  cierreBtn: { width: '100%', padding: '14px', backgroundColor: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 10px rgba(185,28,28,0.2)' },
  
  // Alerts
  successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
  errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
  
  // Footer
  footer: { display: 'flex', justifyContent: 'space-between', width: '90%', maxWidth: '500px', marginTop: '30px', marginBottom: '40px', gap: '15px' },
  footerBtnSecondary: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' },
  footerBtnPrimary: { border: 'none', backgroundColor: '#0a2540', color: '#ffffff', borderRadius: '6px', padding: '10px 15px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }
};

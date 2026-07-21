import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function MonitoreoServidor() {
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(true);
  const [hardware, setHardware] = useState({
    cpuPercent: 0,
    ramPercent: 0,
    diskPercent: 0,
    ramUsadaMB: 0,
    ramTotalMB: 0,
    cpusCount: 1,
    uptimeHoras: 0
  });
  const [alertas, setAlertas] = useState([]);
  const [contenedores, setContenedores] = useState([]);
  const [logsRed, setLogsRed] = useState([]);
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });

  useEffect(() => {
    cargarMetricas();
    // Auto-refresh cada 5 segundos para monitoreo continuo en vivo
    const interval = setInterval(cargarMetricas, 5000);
    return () => clearInterval(interval);
  }, []);

  const cargarMetricas = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/infraestructura/monitoreo`);
      const data = await res.json();
      if (data.success) {
        setHardware(data.hardware);
        setAlertas(data.alertas);
        setContenedores(data.contenedores);
        setLogsRed(data.logsRed);
      }
    } catch (err) {
      console.error("Error al cargar métricas de monitoreo:", err);
      setMensaje({ texto: 'Error de conexión con el nodo central de monitoreo.', tipo: 'error' });
    } finally {
      setCargando(false);
    }
  };

  const getBarColor = (percent) => {
    if (percent >= 85) return '#ef4444'; // Rojo crítico (>85%)
    if (percent >= 70) return '#f59e0b'; // Naranja advertencia
    return '#10b981'; // Verde óptimo
  };

  if (cargando && hardware.ramTotalMB === 0) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Conectando a los sensores de hardware y daemon Docker...</p>
      </div>
    );
  }

  const hayAlertaCritica = hardware.cpuPercent >= 85 || hardware.ramPercent >= 85 || hardware.diskPercent >= 85 || alertas.length > 0;

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.badge}>ADMIN RED</div>
        <h1 style={styles.title}>MONITOREO DE RECURSOS E INFRAESTRUCTURA DEL SERVIDOR</h1>
        <p style={styles.subtitle}>Supervisión de Salud del Hardware, Salud de Docker e Historial de Red en Tiempo Real</p>
      </header>

      {/* BANNER DE ALERTA DE CAPACIDAD CRÍTICA (> 85%) */}
      {hayAlertaCritica && (
        <div style={styles.alertBanner}>
          <span style={{ fontSize: '24px', marginRight: '10px' }}>🚨</span>
          <div>
            <strong style={{ fontSize: '15px' }}>ALERTA DE CAPACIDAD CRÍTICA DETECTADA (&gt; 85%)</strong>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px' }}>
              Uno o más recursos del servidor han superado el umbral del 85% de capacidad. Se recomienda liberar memoria o ampliar recursos para prevenir caídas de servicio durante la jornada electoral.
            </p>
            {alertas.map((a, idx) => (
              <div key={idx} style={{ marginTop: '4px', fontWeight: 'bold', fontSize: '12px' }}>{a}</div>
            ))}
          </div>
        </div>
      )}

      {mensaje.texto && (
        <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
          {mensaje.texto}
        </div>
      )}

      <main style={styles.mainLayout}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0, color: '#0a2540', fontSize: '16px', fontWeight: 'bold' }}>
            📊 Consumo de Hardware del Servidor
          </h3>
          <button onClick={cargarMetricas} style={styles.btnRefresh}>
            🔄 Actualizar Métricas Ahora (Cada 5s)
          </button>
        </div>

        {/* 1. SECCIÓN DE CONSUMO DE HARDWARE */}
        <div style={styles.hardwareGrid}>
          {/* PROCESADOR CPU */}
          <div style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <span>💻 Procesador (CPU)</span>
              <span style={{ fontWeight: 'bold', color: getBarColor(hardware.cpuPercent) }}>
                {hardware.cpuPercent}%
              </span>
            </div>
            <div style={styles.barBg}>
              <div style={{ ...styles.barFill, width: `${hardware.cpuPercent}%`, backgroundColor: getBarColor(hardware.cpuPercent) }} />
            </div>
            <div style={styles.metricMeta}>
              <span>Núcleos Activos: <strong>{hardware.cpusCount} Cores</strong></span>
              <span>Uptime: <strong>{hardware.uptimeHoras} hrs</strong></span>
            </div>
          </div>

          {/* MEMORIA RAM */}
          <div style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <span>🧠 Memoria RAM</span>
              <span style={{ fontWeight: 'bold', color: getBarColor(hardware.ramPercent) }}>
                {hardware.ramPercent}%
              </span>
            </div>
            <div style={styles.barBg}>
              <div style={{ ...styles.barFill, width: `${hardware.ramPercent}%`, backgroundColor: getBarColor(hardware.ramPercent) }} />
            </div>
            <div style={styles.metricMeta}>
              <span>En Uso: <strong>{hardware.ramUsadaMB} MB</strong></span>
              <span>Total: <strong>{hardware.ramTotalMB} MB</strong></span>
            </div>
          </div>

          {/* DISCO DURO STORAGE */}
          <div style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <span>💽 Almacenamiento (Disco)</span>
              <span style={{ fontWeight: 'bold', color: getBarColor(hardware.diskPercent) }}>
                {hardware.diskPercent}%
              </span>
            </div>
            <div style={styles.barBg}>
              <div style={{ ...styles.barFill, width: `${hardware.diskPercent}%`, backgroundColor: getBarColor(hardware.diskPercent) }} />
            </div>
            <div style={styles.metricMeta}>
              <span>Volumen: <strong>/var/lib/mysql</strong></span>
              <span>Estado: <strong>ÓPTIMO</strong></span>
            </div>
          </div>
        </div>

        {/* 2. SEMÁFORO DE SALUD DE CONTENEDORES DOCKER */}
        <section style={{ ...styles.card, marginTop: '20px' }}>
          <h3 style={styles.cardHeading}>🚦 Monitor de Contenedores Docker (Semáforo de Salud)</h3>
          <p style={styles.cardSubheading}>Comprobación del estado operativo de los microservicios del sistema de votación.</p>

          <div style={styles.dockerGrid}>
            {contenedores.map((c) => (
              <div key={c.id} style={styles.dockerCard}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '24px' }}>{c.activo ? '🟢' : '🔴'}</span>
                  <div>
                    <strong style={{ fontSize: '14px', color: '#0a2540' }}>{c.nombre}</strong>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>{c.servicio}</div>
                    <div style={{ fontSize: '10px', color: '#94a3b8', fontFamily: 'monospace' }}>IP: {c.ip} | Puerto: {c.puerto}</div>
                  </div>
                </div>
                <span style={{
                  ...styles.statusBadge,
                  backgroundColor: c.activo ? '#d1fae5' : '#fee2e2',
                  color: c.activo ? '#065f46' : '#991b1b',
                  border: c.activo ? '1px solid #6ee7b7' : '1px solid #fca5a5'
                }}>
                  {c.estado}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 3. REGISTRO DE LOGS DE RED E INTENTOS DE INTRUSIÓN / HTTP 500 */}
        <section style={{ ...styles.card, marginTop: '20px' }}>
          <h3 style={styles.cardHeading}>🌐 Historial de Eventos de Red e Intentos de Acceso</h3>
          <p style={styles.cardSubheading}>Registro de auditoría perimetral, bloqueos de seguridad e interacciones sistémicas.</p>

          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.thRow}>
                  <th style={styles.th}>Fecha y Hora</th>
                  <th style={styles.th}>Acción</th>
                  <th style={styles.th}>Módulo</th>
                  <th style={styles.th}>IP Origen</th>
                  <th style={styles.th}>Detalle del Evento</th>
                </tr>
              </thead>
              <tbody>
                {logsRed.map((log) => (
                  <tr key={log.id_log} style={styles.tr}>
                    <td style={{ ...styles.td, whiteSpace: 'nowrap', fontSize: '11px', color: '#64748b' }}>
                      {new Date(log.fecha_hora).toLocaleString()}
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.actionBadge,
                        backgroundColor: log.accion.includes('BLOQUEADA') || log.accion.includes('ERROR') ? '#fee2e2' : '#e0f2fe',
                        color: log.accion.includes('BLOQUEADA') || log.accion.includes('ERROR') ? '#991b1b' : '#0369a1'
                      }}>
                        {log.accion}
                      </span>
                    </td>
                    <td style={styles.td}>{log.modulo}</td>
                    <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px', fontWeight: 'bold' }}>
                      {log.ip || '127.0.0.1'}
                    </td>
                    <td style={{ ...styles.td, fontSize: '12px', color: '#334155' }}>{log.detalle}</td>
                  </tr>
                ))}
                {logsRed.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ ...styles.td, textAlign: 'center', fontStyle: 'italic', padding: '15px' }}>
                      No se han registrado incidentes de red recientes.
                    </td>
                  </tr>
                )}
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
  header: { textAlign: 'center', padding: '25px', backgroundColor: '#0a2540', color: '#fff', borderBottom: '4px solid #3498db' },
  title: { margin: '5px 0', fontSize: '22px', fontWeight: 'bold', letterSpacing: '0.5px' },
  subtitle: { margin: '5px 0 0 0', fontSize: '13px', color: '#bdc3c7' },
  badge: { backgroundColor: '#3498db', color: '#fff', display: 'inline-block', padding: '4px 12px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', marginBottom: '5px' },
  
  loadingContainer: { backgroundColor: '#0f172a', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' },
  spinner: { border: '4px solid rgba(255, 255, 255, 0.1)', width: '36px', height: '36px', borderRadius: '50%', borderLeftColor: '#3498db', animation: 'spin 1s linear infinite' },
  
  alertBanner: { backgroundColor: '#fef2f2', borderLeft: '6px solid #ef4444', color: '#991b1b', padding: '15px 25px', display: 'flex', alignItems: 'flex-start', maxWidth: '1200px', width: '90%', margin: '20px auto 0 auto', borderRadius: '6px', boxSizing: 'border-box' },
  
  mainLayout: { padding: '20px 25px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box' },
  btnRefresh: { padding: '8px 15px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', color: '#475569', cursor: 'pointer' },
  
  hardwareGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginTop: '10px' },
  metricCard: { backgroundColor: '#ffffff', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', display: 'flex', flexDirection: 'column', gap: '12px' },
  metricHeader: { display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 'bold', color: '#0a2540' },
  barBg: { backgroundColor: '#e2e8f0', height: '16px', borderRadius: '8px', overflow: 'hidden' },
  barFill: { height: '100%', transition: 'width 0.4s ease-in-out' },
  metricMeta: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b' },

  card: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' },
  cardHeading: { margin: '0 0 5px 0', fontSize: '15px', color: '#0a2540', fontWeight: 'bold' },
  cardSubheading: { margin: '0 0 15px 0', fontSize: '12px', color: '#64748b', lineHeight: '1.4' },

  dockerGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '15px' },
  dockerCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#f8fafc' },
  statusBadge: { padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },

  // Table
  tableContainer: { overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  thRow: { backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' },
  th: { padding: '12px', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
  tr: { borderBottom: '1px solid #e2e8f0' },
  td: { padding: '12px', fontSize: '13px', color: '#334155' },
  actionBadge: { padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' },

  successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center', margin: '20px auto 0 auto', maxWidth: '1200px', width: '90%', boxSizing: 'border-box' },
  errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center', margin: '20px auto 0 auto', maxWidth: '1200px', width: '90%', boxSizing: 'border-box' },
  
  footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
  backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

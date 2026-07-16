import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Auditoria() {
  const navigate = useNavigate();
  const [tabActiva, setTabActiva] = useState('logs'); // 'logs' | 'incidentes'
  const [cargando, setCargando] = useState(true);
  const [logs, setLogs] = useState([]);
  const [incidentes, setIncidentes] = useState([]);
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [resLogs, resIncidentes] = await Promise.all([
        fetch(`${BACKEND_URL}/api/auditoria/logs`),
        fetch(`${BACKEND_URL}/api/auditoria/incidentes`)
      ]);
      const dataLogs = await resLogs.json();
      const dataIncidentes = await resIncidentes.json();

      if (dataLogs.success) setLogs(dataLogs.logs);
      if (dataIncidentes.success) setIncidentes(dataIncidentes.incidentes);
    } catch (err) {
      mostrarMensaje('Error al conectar con la consola de auditoría.', 'error');
    } finally {
      setCargando(false);
    }
  };

  const resolverIncidente = async (id) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/auditoria/incidentes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'RESOLVIDO' })
      });
      const data = await res.json();
      if (data.success) {
        mostrarMensaje('✔️ Incidente marcado como resuelto con éxito.', 'success');
        // Recargar incidentes
        const resInc = await fetch(`${BACKEND_URL}/api/auditoria/incidentes`);
        const dataInc = await resInc.json();
        if (dataInc.success) setIncidentes(dataInc.incidentes);
      } else {
        mostrarMensaje(`❌ ${data.message}`, 'error');
      }
    } catch (err) {
      mostrarMensaje('Error de red al actualizar incidente.', 'error');
    }
  };

  const mostrarMensaje = (texto, tipo) => {
    setMensaje({ texto, tipo });
    setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
  };

  if (cargando && logs.length === 0 && incidentes.length === 0) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Cargando bitácora de auditoría e infraestructura...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.badge}>AUDITORÍA</div>
        <h1 style={styles.title}>MONITOR DE AUDITORÍA Y SEGURIDAD</h1>
        <p style={styles.subtitle}>Consola Fiscalizadora de Logs Inmutables e Incidentes de Infraestructura de Red</p>
      </header>

      {/* Selector de Pestañas */}
      <div style={styles.tabContainer}>
        <button 
          onClick={() => setTabActiva('logs')} 
          style={{ ...styles.tabButton, ...(tabActiva === 'logs' ? styles.tabButtonActive : {}) }}
        >
          📋 Bitácora de Eventos (Logs)
        </button>
        <button 
          onClick={() => setTabActiva('incidentes')} 
          style={{ ...styles.tabButton, ...(tabActiva === 'incidentes' ? styles.tabButtonActive : {}) }}
        >
          🛡️ Alertas de Red e Incidentes ({incidentes.filter(i => i.estado === 'PENDIENTE').length} pendientes)
        </button>
      </div>

      <main style={styles.mainLayout}>
        <div style={{ width: '100%', marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={cargarDatos} style={styles.btnRefresh}>
            🔄 Recargar Datos en Tiempo Real
          </button>
          {mensaje.texto && (
            <div style={{ ...styles.successBox, padding: '8px 15px', margin: 0, fontSize: '12px' }}>
              {mensaje.texto}
            </div>
          )}
        </div>

        {tabActiva === 'logs' ? (
          // PESTAÑA LOGS DE AUDITORÍA
          <section style={styles.tableCard}>
            <div style={styles.cardHeader}>
              <h3 style={styles.cardTitle}>Logs del Servidor Central</h3>
              <p style={styles.cardDesc}>Registro histórico e inmutable de eventos sistémicos, autenticaciones y transacciones.</p>
            </div>

            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.thRow}>
                    <th style={styles.th}>Fecha y Hora</th>
                    <th style={styles.th}>Acción</th>
                    <th style={styles.th}>Módulo</th>
                    <th style={styles.th}>Operador</th>
                    <th style={styles.th}>Detalle</th>
                    <th style={styles.th}>IP Origen</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id_log} style={styles.tr}>
                      <td style={{ ...styles.td, whiteSpace: 'nowrap', fontSize: '11px', color: '#64748b' }}>
                        {new Date(log.fecha_hora).toLocaleString()}
                      </td>
                      <td style={{ ...styles.td, fontWeight: 'bold' }}>
                        <span style={styles.actionBadge}>{log.accion}</span>
                      </td>
                      <td style={styles.td}>{log.modulo}</td>
                      <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>
                        {log.operador || 'CIUDADANO/SISTEMA'}
                      </td>
                      <td style={{ ...styles.td, fontSize: '12px', color: '#475569' }}>{log.detalle}</td>
                      <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px' }}>{log.ip_cliente || 'N/A'}</td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ ...styles.td, textAlign: 'center', fontStyle: 'italic', padding: '20px' }}>
                        No hay logs registrados en este momento.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          // PESTAÑA INCIDENTES DE SEGURIDAD
          <section style={styles.tableCard}>
            <div style={styles.cardHeader}>
              <h3 style={styles.cardTitle}>Alertas de Intrusión e Infraestructura de Red</h3>
              <p style={styles.cardDesc}>Reportes generados por firewalls y switches sobre accesos sospechosos o fallos físicos.</p>
            </div>

            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.thRow}>
                    <th style={styles.th}>Fecha y Hora</th>
                    <th style={styles.th}>Equipo Red Afiliado</th>
                    <th style={styles.th}>Tipo Alerta</th>
                    <th style={styles.th}>Origen IP</th>
                    <th style={styles.th}>Descripción del Suceso</th>
                    <th style={styles.th}>Severidad</th>
                    <th style={styles.th}>Estado</th>
                    <th style={styles.th}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {incidentes.map((inc) => (
                    <tr key={inc.id_incidente} style={styles.tr}>
                      <td style={{ ...styles.td, whiteSpace: 'nowrap', fontSize: '11px', color: '#64748b' }}>
                        {new Date(inc.fecha_hora).toLocaleString()}
                      </td>
                      <td style={styles.td}>
                        <strong>{inc.equipo}</strong>
                        <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>IP: {inc.equipo_ip}</div>
                      </td>
                      <td style={{ ...styles.td, fontWeight: 'bold', color: '#0a2540' }}>{inc.tipo}</td>
                      <td style={{ ...styles.td, fontFamily: 'monospace' }}>{inc.origen_ip}</td>
                      <td style={{ ...styles.td, fontSize: '12px' }}>{inc.descripcion}</td>
                      <td style={styles.td}>
                        <span style={{
                          ...styles.sevBadge,
                          backgroundColor: inc.estado === 'RESOLVIDO' ? '#e2e8f0' : '#fee2e2',
                          color: inc.estado === 'RESOLVIDO' ? '#64748b' : '#dc2626',
                          border: inc.estado === 'RESOLVIDO' ? '1px solid #cbd5e1' : '1px solid #fca5a5'
                        }}>
                          ALTA
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          ...styles.statusBadge,
                          backgroundColor: inc.estado === 'RESOLVIDO' ? '#d1fae5' : '#fef3c7',
                          color: inc.estado === 'RESOLVIDO' ? '#065f46' : '#d97706',
                          border: inc.estado === 'RESOLVIDO' ? '1px solid #6ee7b7' : '1px solid #fcd34d'
                        }}>
                          {inc.estado}
                        </span>
                      </td>
                      <td style={styles.td}>
                        {inc.estado === 'PENDIENTE' ? (
                          <button onClick={() => resolverIncidente(inc.id_incidente)} style={styles.btnResolve}>
                            Resolver
                          </button>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px', fontStyle: 'italic' }}>Atendido</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {incidentes.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ ...styles.td, textAlign: 'center', fontStyle: 'italic', padding: '20px' }}>
                        No se han registrado alertas ni incidentes de seguridad de red.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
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
  
  // Tabs
  tabContainer: { display: 'flex', justifyContent: 'center', backgroundColor: '#fff', borderBottom: '1px solid #e2e8f0', gap: '20px' },
  tabButton: { padding: '15px 25px', background: 'none', border: 'none', borderBottom: '3px solid transparent', fontSize: '13px', fontWeight: 'bold', color: '#64748b', cursor: 'pointer', outline: 'none', transition: 'all 0.2s' },
  tabButtonActive: { color: '#0a2540', borderBottomColor: '#0a2540' },
  
  loadingContainer: { backgroundColor: '#0f172a', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' },
  spinner: { border: '4px solid rgba(255, 255, 255, 0.1)', width: '36px', height: '36px', borderRadius: '50%', borderLeftColor: '#e67e22', animation: 'spin 1s linear infinite' },
  
  mainLayout: { display: 'flex', flex: 1, padding: '20px 25px', gap: '25px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box', flexDirection: 'column' },
  tableCard: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', display: 'flex', flexDirection: 'column', gap: '15px' },
  cardHeader: { borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' },
  cardTitle: { margin: 0, fontSize: '16px', color: '#0a2540', fontWeight: 'bold' },
  cardDesc: { margin: '2px 0 0 0', fontSize: '12px', color: '#64748b', lineHeight: '1.4' },
  
  btnRefresh: { padding: '8px 15px', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', color: '#475569', cursor: 'pointer' },
  btnResolve: { padding: '6px 12px', backgroundColor: '#0a2540', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer', transition: 'background-color 0.2s' },
  
  // Table
  tableContainer: { overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  thRow: { backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' },
  th: { padding: '12px', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
  tr: { borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' },
  td: { padding: '12px', fontSize: '13px', color: '#334155', verticalAlign: 'middle' },
  
  // Badges
  actionBadge: { backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },
  sevBadge: { padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' },
  statusBadge: { padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' },
  
  successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
  errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
  
  footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
  backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../../config';

export default function Backups() {
  const navigate = useNavigate();
  const [backups, setBackups] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [tipoBackup, setTipoBackup] = useState('COMPLETO');
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
  
  // Estado de respaldos automáticos
  const [configAuto, setConfigAuto] = useState({
    activo: true,
    intervaloMinutos: 15,
    ultimoBackup: null,
    proximoBackup: null
  });

  // Estados para simulación de barra de progreso
  const [respaldando, setRespaldando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [faseActual, setFaseActual] = useState('');

  useEffect(() => {
    cargarDatos();
    cargarConfigAuto();
  }, []);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [resBackups, resEquipos] = await Promise.all([
        fetch(`${BACKEND_URL}/api/backups`),
        fetch(`${BACKEND_URL}/api/equipos-red`)
      ]);
      const dataBackups = await resBackups.json();
      const dataEquipos = await resEquipos.json();

      if (dataBackups.success) setBackups(dataBackups.backups);
      if (dataEquipos.success) setEquipos(dataEquipos.equipos);
    } catch (err) {
      mostrarMensaje('Error de red al sincronizar copias y servidores.', 'error');
    } finally {
      setCargando(false);
    }
  };

  const cargarConfigAuto = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/backups/config`);
      const data = await res.json();
      if (data.success) {
        setConfigAuto(data.config);
      }
    } catch (err) {
      console.error("Error al cargar configuración de respaldos automáticos:", err);
    }
  };

  const guardarConfigAuto = async (nuevoActivo, nuevoIntervalo) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/backups/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activo: nuevoActivo,
          intervaloMinutos: Number(nuevoIntervalo)
        })
      });
      const data = await res.json();
      if (data.success) {
        setConfigAuto(data.config);
        mostrarMensaje('✔️ Configuración de respaldos automáticos actualizada.', 'success');
      }
    } catch (err) {
      mostrarMensaje('Error al guardar la configuración del programador.', 'error');
    }
  };

  const ejecutarCopiaEnCaliente = () => {
    setRespaldando(true);
    setProgreso(0);
    setFaseActual('Bloqueando escrituras en tablas...');

    const interval = setInterval(() => {
      setProgreso((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          guardarRegistroBackup();
          return 100;
        }
        
        if (prev === 25) setFaseActual('Copiando esquemas de base de datos...');
        if (prev === 50) setFaseActual('Extrayendo tuplas e índices relacionales...');
        if (prev === 75) setFaseActual('Escribiendo archivo de volcado SQL...');
        if (prev === 90) setFaseActual('Comprimiendo archivo e inyectando firma SHA-256...');

        return prev + 5;
      });
    }, 120);
  };

  const guardarRegistroBackup = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('usuarioLogueado') || '{}');
      const idUsuario = user.id_usuario || 3;

      const res = await fetch(`${BACKEND_URL}/api/backups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_usuario: idUsuario,
          tipo_backup: tipoBackup
        })
      });
      const data = await res.json();

      if (data.success) {
        mostrarMensaje(`✔️ Respaldo ${data.backup.nombre_archivo} creado y guardado en /var/backups.`, 'success');
        await cargarDatos();
      } else {
        mostrarMensaje(`❌ Falla: ${data.message}`, 'error');
      }
    } catch (err) {
      mostrarMensaje('Fallo al registrar backup en el nodo central.', 'error');
    } finally {
      setRespaldando(false);
      setProgreso(0);
      setFaseActual('');
    }
  };

  const descargarBackupSimulado = (filename) => {
    window.open(`${BACKEND_URL}/api/backups/descargar/${filename}`, '_blank');
    mostrarMensaje(`📥 Descarga iniciada: ${filename}`, 'success');
  };

  const mostrarMensaje = (texto, tipo) => {
    setMensaje({ texto, tipo });
    setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
  };

  if (cargando && backups.length === 0 && equipos.length === 0) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={{ color: '#fff', marginTop: '15px', fontWeight: 'bold' }}>Conectando a los nodos de almacenamiento y base de datos...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.badge}>BD CONFIG</div>
        <h1 style={styles.title}>CONSOLA DE RESPALDOS Y CONTINGENCIA DE DATOS</h1>
        <p style={styles.subtitle}>Gestión de Copias de Seguridad Relacionales e Integridad de Nodos Físicos</p>
      </header>

      {mensaje.texto && (
        <div style={mensaje.tipo === 'success' ? styles.successBox : styles.errorBox}>
          {mensaje.texto}
        </div>
      )}

      {/* OVERLAY DE SIMULACIÓN DE PROGRESO */}
      {respaldando && (
        <div style={styles.overlay}>
          <div style={styles.progressCard}>
            <h3 style={{ margin: '0 0 10px 0', color: '#0a2540' }}>⚙️ Respaldando en caliente (Hot Backup)</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#64748b' }}>{faseActual}</p>
            <div style={styles.progressBarBg}>
              <div style={{ ...styles.progressBarFill, width: `${progreso}%` }} />
            </div>
            <div style={{ marginTop: '10px', fontWeight: 'bold', color: '#e67e22' }}>{progreso}% completado</div>
          </div>
        </div>
      )}

      <main style={styles.mainLayout}>
        {/* COLUMNA IZQUIERDA: CREAR Y LISTAR BACKUPS */}
        <div style={styles.leftCol}>
          {/* CONTROL DE BACKUPS AUTOMÁTICOS PERIÓDICOS */}
          <section style={styles.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={styles.cardHeading}>⏱️ Respaldos Automáticos Periódicos (Cron Scheduler)</h3>
                <p style={{ ...styles.cardSubheading, margin: 0 }}>Frecuencia recomendada durante la votación activa: cada 15 a 30 minutos.</p>
              </div>
              <span style={{
                ...styles.statusBadge,
                backgroundColor: configAuto.activo ? '#d1fae5' : '#fee2e2',
                color: configAuto.activo ? '#065f46' : '#991b1b',
                padding: '5px 10px',
                fontSize: '11px'
              }}>
                {configAuto.activo ? `🟢 ACTIVO (Cada ${configAuto.intervaloMinutos} min)` : '🔴 DESACTIVADO'}
              </span>
            </div>

            <div style={{ ...styles.formRow, borderTop: '1px solid #f1f5f9', paddingTop: '15px', marginTop: '10px' }}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>ESTADO DEL PROGRAMADOR</label>
                <select 
                  value={configAuto.activo ? 'true' : 'false'} 
                  onChange={(e) => guardarConfigAuto(e.target.value === 'true', configAuto.intervaloMinutos)}
                  style={styles.select}
                >
                  <option value="true">HABILITADO (Respaldos automáticos en segundo plano)</option>
                  <option value="false">DESHABILITADO (Solo respaldos manuales)</option>
                </select>
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}>FRECUENCIA DE RESPALDO</label>
                <select 
                  value={configAuto.intervaloMinutos} 
                  onChange={(e) => guardarConfigAuto(configAuto.activo, Number(e.target.value))}
                  style={styles.select}
                >
                  <option value={15}>Cada 15 minutos (Jornada Electoral Activa - Recomendado ONPE)</option>
                  <option value={30}>Cada 30 minutos (Carga Moderada)</option>
                  <option value={60}>Cada 60 minutos (Periodo Ordinario)</option>
                </select>
              </div>
            </div>
          </section>

          {/* GENERACIÓN MANUAL */}
          <section style={styles.card}>
            <h3 style={styles.cardHeading}>⚡ Generar Copia Manual Inmediata</h3>
            <p style={styles.cardSubheading}>Seleccione el tipo de volcado lógico de la base de datos central de la ONPE.</p>
            
            <div style={styles.formRow}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>TIPO DE BACKUP</label>
                <select 
                  value={tipoBackup} 
                  onChange={(e) => setTipoBackup(e.target.value)}
                  style={styles.select}
                >
                  <option value="COMPLETO">COMPLETO (.sql completo con DDL y DML)</option>
                  <option value="INCREMENTAL">INCREMENTAL (Solo modificaciones del día)</option>
                </select>
              </div>
              <button onClick={ejecutarCopiaEnCaliente} style={styles.btnCopia}>
                💾 Ejecutar Hot Backup Manual
              </button>
            </div>
          </section>

          {/* HISTORIAL */}
          <section style={styles.card}>
            <h3 style={styles.cardHeading}>📋 Historial de Copias de Seguridad Registradas</h3>
            <p style={styles.cardSubheading}>Listado de volcados de base de datos creados por el personal autorizado o el programador.</p>

            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.thRow}>
                    <th style={styles.th}>Archivo de Respaldo</th>
                    <th style={styles.th}>Tipo</th>
                    <th style={styles.th}>Fecha Creación</th>
                    <th style={styles.th}>Operador</th>
                    <th style={styles.th}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {backups.map((b) => (
                    <tr key={b.id_backup} style={styles.tr}>
                      <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px' }}>{b.nombre_archivo}</td>
                      <td style={styles.td}>
                        <span style={{
                          ...styles.typeBadge,
                          backgroundColor: b.tipo_backup === 'COMPLETO' ? '#dbeafe' : '#fef3c7',
                          color: b.tipo_backup === 'COMPLETO' ? '#1e40af' : '#92400e'
                        }}>
                          {b.tipo_backup}
                        </span>
                      </td>
                      <td style={{ ...styles.td, fontSize: '11px', color: '#64748b' }}>
                        {new Date(b.fecha_creacion).toLocaleString()}
                      </td>
                      <td style={{ ...styles.td, fontWeight: 'bold' }}>{b.nombre} {b.apellido}</td>
                      <td style={styles.td}>
                        <button onClick={() => descargarBackupSimulado(b.nombre_archivo)} style={styles.btnDownload}>
                          📥 Descargar
                        </button>
                      </td>
                    </tr>
                  ))}
                  {backups.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ ...styles.td, textAlign: 'center', fontStyle: 'italic', padding: '15px' }}>
                        No hay backups registrados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* COLUMNA DERECHA: ESTADO DE EQUIPOS Y SERVIDORES */}
        <aside style={styles.rightCol}>
          <section style={styles.card}>
            <h3 style={styles.cardHeading}>🌐 Estado de Servidores de Datos</h3>
            <p style={styles.cardSubheading}>Infraestructura física de conectividad donde residen los nodos del clúster.</p>

            <div style={styles.nodesList}>
              {equipos.map((eq) => (
                <div key={eq.id_equipo} style={styles.nodeRow}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <strong style={{ fontSize: '13px', color: '#1e293b' }}>{eq.nombre}</strong>
                    <span style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>IP: {eq.ip}</span>
                    <span style={styles.nodeTypeBadge}>{eq.tipo}</span>
                  </div>
                  <span style={{
                    ...styles.statusBadge,
                    backgroundColor: eq.estado === 'OPERATIVO' ? '#d1fae5' : '#fee2e2',
                    color: eq.estado === 'OPERATIVO' ? '#065f46' : '#991b1b'
                  }}>
                    {eq.estado}
                  </span>
                </div>
              ))}
              {equipos.length === 0 && (
                <p style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', textAlign: 'center' }}>
                  Sincronizando topología de red...
                </p>
              )}
            </div>
          </section>
        </aside>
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
  
  mainLayout: { display: 'flex', flex: 1, padding: '20px 25px', gap: '25px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box' },
  leftCol: { flex: 2, display: 'flex', flexDirection: 'column', gap: '25px' },
  rightCol: { flex: 1 },
  
  card: { backgroundColor: '#ffffff', borderRadius: '8px', padding: '25px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', boxSizing: 'border-box' },
  cardHeading: { margin: '0 0 5px 0', fontSize: '15px', color: '#0a2540', fontWeight: 'bold' },
  cardSubheading: { margin: '0 0 15px 0', fontSize: '12px', color: '#64748b', lineHeight: '1.4' },
  
  formRow: { display: 'flex', gap: '15px', alignItems: 'flex-end', flexWrap: 'wrap' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, minWidth: '220px' },
  label: { fontSize: '11px', fontWeight: 'bold', color: '#475569' },
  select: { padding: '10px', fontSize: '13px', border: '1px solid #cbd5e1', borderRadius: '6px', backgroundColor: '#f8fafc', outline: 'none', color: '#1e293b' },
  btnCopia: { padding: '11px 20px', backgroundColor: '#e67e22', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', transition: 'background-color 0.2s' },
  
  // Table
  tableContainer: { overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px', marginTop: '10px' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  thRow: { backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' },
  th: { padding: '12px', fontSize: '12px', fontWeight: 'bold', color: '#475569' },
  tr: { borderBottom: '1px solid #e2e8f0' },
  td: { padding: '12px', fontSize: '13px', color: '#334155' },
  btnDownload: { padding: '5px 10px', backgroundColor: '#0a2540', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' },
  typeBadge: { padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' },

  // Nodes Sidebar
  nodesList: { display: 'flex', flexDirection: 'column', gap: '12px' },
  nodeRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#f8fafc' },
  nodeTypeBadge: { alignSelf: 'flex-start', fontSize: '9px', backgroundColor: '#e2e8f0', color: '#475569', padding: '1px 5px', borderRadius: '3px', fontWeight: 'bold', marginTop: '2px' },
  statusBadge: { padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold' },

  // Overlay
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  progressCard: { backgroundColor: '#ffffff', padding: '30px', borderRadius: '12px', width: '90%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' },
  progressBarBg: { backgroundColor: '#e2e8f0', height: '14px', borderRadius: '7px', overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#e67e22', transition: 'width 0.1s linear' },

  // Alerts
  successBox: { backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center', margin: '20px auto 0 auto', maxWidth: '1200px', width: '90%', boxSizing: 'border-box' },
  errorBox: { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center', margin: '20px auto 0 auto', maxWidth: '1200px', width: '90%', boxSizing: 'border-box' },
  
  footer: { textAlign: 'center', padding: '15px', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', marginTop: 'auto' },
  backButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};

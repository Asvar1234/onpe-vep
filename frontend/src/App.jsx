import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './pages/seguridad/Login';
import Dashboard from './pages/Dashboard';
import ConsultaCentroVotacion from './pages/campo/ConsultaCentroVotacion';
import MesaVep from './pages/campo/MesaVep';
import CabinaVep from './pages/campo/CabinaVep';
import CierreMesa from './pages/campo/CierreMesa';
import RolesPermisos from './pages/seguridad/RolesPermisos';
import Usuarios from './pages/seguridad/Usuarios';
import Auditoria from './pages/seguridad/Auditoria';
import Backups from './pages/seguridad/Backups';
import Ubigeo from './pages/infraestructura/Ubigeo';
import Locales from './pages/infraestructura/Locales';
import Mesas from './pages/infraestructura/Mesas';
import InventarioRed from './pages/infraestructura/InventarioRed';
import MonitoreoServidor from './pages/infraestructura/MonitoreoServidor';
import Partidos from './pages/padron/Partidos';
import Elecciones from './pages/padron/Elecciones';
import Candidatos from './pages/padron/Candidatos';
import AsignacionMesas from './pages/padron/AsignacionMesas';

// ==========================================
// COMPONENTE: RUTAS PROTEGIDAS (RBAC GUARD)
// ==========================================
const RutaProtegida = ({ children, rolesPermitidos = [] }) => {
  const token = localStorage.getItem('token');
  const usuarioJson = localStorage.getItem('usuarioLogueado');
  let usuario = null;

  try { usuario = usuarioJson ? JSON.parse(usuarioJson) : null; }
  catch (e) { usuario = null; }

  if (!token || !usuario) return <Navigate to="/" replace />;
  if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(usuario.rol)) return <Navigate to="/" replace />;

  return children;
};

function HomeMenu() {
  const navigate = useNavigate();
  const [sesionActiva, setSesionActiva] = useState(false);
  const [rolUsuario, setRolUsuario] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('usuarioLogueado');
    if (token && user) {
      setSesionActiva(true);
      try { setRolUsuario(JSON.parse(user).rol); }
      catch (e) { }
    }
  }, []);

  const cerrarSesion = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuarioLogueado');
    setSesionActiva(false);
    setRolUsuario('');
    navigate('/');
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.badge}>🏛️ ONPE</div>
        <h1 style={styles.title}>
          {sesionActiva ? `CONSOLA ADMINISTRATIVA: ${rolUsuario.toUpperCase()}` : 'SISTEMA DE SIMULACIÓN ELECTORAL'}
        </h1>
        <p style={styles.subtitle}>
          {sesionActiva ? 'Panel de Operaciones y Control de Red' : 'Portal Descentralizado de Gestión y Votación Nacional'}
        </p>
      </header>

      <main style={styles.grid}>
        {!sesionActiva ? (
          <>
            {/* SECCIÓN PÚBLICA: Para electores anónimos */}
            <section style={styles.cardPublic}>
              <div>
                <h2 style={styles.cardTitle}>MÓDULO DEL CIUDADANO</h2>
                <p style={styles.cardDesc}>
                  Consulte su local de votación asignado en el padrón oficial o ingrese a la cámara secreta digital para la emisión de su voto electrónico.
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', marginTop: '15px' }}>
                <button onClick={() => navigate('/consulta')} style={{ ...styles.btnPublic, backgroundColor: '#0a2540' }}>
                  🔍 Consultar Centro de Votación
                </button>
                <button onClick={() => navigate('/modelo-vep/cabina')} style={styles.btnPublic}>
                  🗳️ Ir a Cabina de Votación (CVE)
                </button>
                <div style={{ height: '1px', backgroundColor: '#e2e8f0', margin: '15px 0' }} />
                <button onClick={() => navigate('/login')} style={{ ...styles.btnVerify, backgroundColor: '#7f8c8d' }}>
                  🔒 Acceso Intranet Administrativa
                </button>
              </div>
            </section>
          </>
        ) : (
          <>
            {/* SECCIÓN ADMINISTRATIVA PERSONALIZADA POR ROL */}
            <section style={styles.cardPrivate}>
              <h2 style={styles.cardTitle}>Consola de Control y Operaciones</h2>
              <p style={styles.cardDesc}>
                Usted ha iniciado sesión como miembro del personal autorizado. Seleccione una de las siguientes opciones de control según sus credenciales:
              </p>

              <div style={styles.adminLinks}>
                <div style={styles.successAlert}>SESIÓN ACTIVA: {rolUsuario.toUpperCase()}</div>

                {rolUsuario === 'SuperAdmin' ? (
                  <div style={styles.adminGroupsContainer}>
                    {/* Grupo 1: Seguridad */}
                    <div style={styles.adminGroupCard}>
                      <h4 style={styles.groupTitle}>🛡️ Seguridad y Control de Acceso (RBAC)</h4>
                      <div style={styles.groupButtons}>
                        <button onClick={() => navigate('/seguridad/roles')} style={{ ...styles.btnAdmin, backgroundColor: '#8e44ad', margin: 0 }}>
                          🛡️ Roles y Permisos (RBAC)
                        </button>
                        <button onClick={() => navigate('/seguridad/usuarios')} style={{ ...styles.btnAdmin, backgroundColor: '#2c3e50', margin: 0 }}>
                          👥 Usuarios Administrativos
                        </button>
                        <button onClick={() => navigate('/seguridad/auditoria')} style={{ ...styles.btnAdmin, backgroundColor: '#e67e22', margin: 0 }}>
                          🔍 Monitor de Auditoría y Seguridad
                        </button>
                        <button onClick={() => navigate('/seguridad/backups')} style={{ ...styles.btnAdmin, backgroundColor: '#2980b9', margin: 0 }}>
                          💾 Copias de Seguridad (Backups)
                        </button>
                      </div>
                    </div>

                    {/* Grupo 2: Infraestructura */}
                    <div style={styles.adminGroupCard}>
                      <h4 style={styles.groupTitle}>🌍 Infraestructura y Logística</h4>
                      <div style={styles.groupButtons}>
                        <button onClick={() => navigate('/infraestructura/ubigeo')} style={{ ...styles.btnAdmin, backgroundColor: '#27ae60', margin: 0 }}>
                          🌍 Ubigeo Geopolítico
                        </button>
                        <button onClick={() => navigate('/infraestructura/locales')} style={{ ...styles.btnAdmin, backgroundColor: '#16a085', margin: 0 }}>
                          🏫 Locales de Votación
                        </button>
                        <button onClick={() => navigate('/infraestructura/mesas')} style={{ ...styles.btnAdmin, backgroundColor: '#d35400', margin: 0 }}>
                          🗳️ Mesas de Sufragio
                        </button>
                        <button onClick={() => navigate('/infraestructura/red')} style={{ ...styles.btnAdmin, backgroundColor: '#7f8c8d', margin: 0 }}>
                          🌐 Inventario de Red
                        </button>
                        <button onClick={() => navigate('/infraestructura/monitoreo')} style={{ ...styles.btnAdmin, backgroundColor: '#3498db', margin: 0 }}>
                          🖥️ Monitoreo del Servidor
                        </button>
                      </div>
                    </div>

                    {/* Grupo 3: Elecciones */}
                    <div style={styles.adminGroupCard}>
                      <h4 style={styles.groupTitle}>🚩 Procesos y Actores Electorales</h4>
                      <div style={styles.groupButtons}>
                        <button onClick={() => navigate('/padron/partidos')} style={{ ...styles.btnAdmin, backgroundColor: '#9b59b6', margin: 0 }}>
                          🚩 Partidos Políticos
                        </button>
                        <button onClick={() => navigate('/padron/elecciones')} style={{ ...styles.btnAdmin, backgroundColor: '#e67e22', margin: 0 }}>
                          📅 Procesos Electorales
                        </button>
                        <button onClick={() => navigate('/padron/candidatos')} style={{ ...styles.btnAdmin, backgroundColor: '#1abc9c', margin: 0 }}>
                          🪪 Inscripción de Candidatos
                        </button>
                        <button onClick={() => navigate('/padron/asignaciones')} style={{ ...styles.btnAdmin, backgroundColor: '#2c3e50', margin: 0 }}>
                          🔗 Asignación de Electores
                        </button>
                      </div>
                    </div>

                    {/* Grupo 4: Operación */}
                    <div style={styles.adminGroupCard}>
                      <h4 style={styles.groupTitle}>📊 Operaciones de Campo y Escrutinio</h4>
                      <div style={styles.groupButtons}>
                        <button onClick={() => navigate('/modelo-vep/mesa')} style={{ ...styles.btnAdmin, margin: 0 }}>
                          🪪 Estación de Mesa VEP
                        </button>
                        <button onClick={() => navigate('/modelo-vep/cierre')} style={{ ...styles.btnAdmin, backgroundColor: '#d35400', margin: 0 }}>
                          🗳️ Escrutinio y Cierre de Mesa
                        </button>
                        <button onClick={() => navigate('/resultados')} style={{ ...styles.btnAdmin, backgroundColor: '#2980b9', margin: 0 }}>
                          📊 Resultados en Vivo (Dashboard)
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={styles.singleListButtons}>
                    {rolUsuario === 'OperadorMesa' && (
                      <>
                        <button onClick={() => navigate('/modelo-vep/mesa')} style={styles.btnAdmin}>
                          🪪 Estación de Mesa VEP (Autorizar DNI)
                        </button>
                        <button onClick={() => navigate('/modelo-vep/cierre')} style={{ ...styles.btnAdmin, backgroundColor: '#d35400' }}>
                          🗳️ Escrutinio y Cierre de Mesa
                        </button>
                      </>
                    )}

                    {rolUsuario === 'Auditor' && (
                      <>
                        <button onClick={() => navigate('/resultados')} style={{ ...styles.btnAdmin, backgroundColor: '#2980b9' }}>
                          📊 Dashboard: Ver Resultados en Vivo
                        </button>
                        <button onClick={() => navigate('/seguridad/auditoria')} style={{ ...styles.btnAdmin, backgroundColor: '#e67e22' }}>
                          🔍 Monitor de Auditoría y Seguridad
                        </button>
                      </>
                    )}

                    {rolUsuario === 'AdminRed' && (
                      <>
                        <button onClick={() => navigate('/infraestructura/red')} style={{ ...styles.btnAdmin, backgroundColor: '#7f8c8d' }}>
                          🌐 Inventario Tecnológico (Equipos de Red)
                        </button>
                        <button onClick={() => navigate('/infraestructura/monitoreo')} style={{ ...styles.btnAdmin, backgroundColor: '#3498db' }}>
                          🖥️ Monitoreo de Recursos del Servidor
                        </button>
                      </>
                    )}

                    {rolUsuario === 'DBA' && (
                      <button onClick={() => navigate('/seguridad/backups')} style={{ ...styles.btnAdmin, backgroundColor: '#2980b9' }}>
                        💾 Copias de Seguridad (Backups)
                      </button>
                    )}
                  </div>
                )}

                {rolUsuario !== 'SuperAdmin' && rolUsuario !== 'OperadorMesa' && rolUsuario !== 'Auditor' && rolUsuario !== 'AdminRed' && rolUsuario !== 'DBA' && (
                  <div style={styles.infoAlert}>
                    ⚠️ Módulos en desarrollo. Su rol está registrado pero no cuenta con vistas asociadas aún.
                  </div>
                )}

                <button onClick={cerrarSesion} style={styles.btnLock}>
                  🔒 Cerrar Sesión Segura
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

// Componente Principal de Enrutamiento
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeMenu />} />
        <Route path="/login" element={<Login />} />
        <Route path="/consulta" element={<ConsultaCentroVotacion />} />
        <Route path="/modelo-vep/cabina" element={<CabinaVep />} />

        {/* RUTAS PROTEGIDAS */}
        <Route
          path="/modelo-vep/mesa"
          element={
            <RutaProtegida rolesPermitidos={['OperadorMesa', 'SuperAdmin']}>
              <MesaVep />
            </RutaProtegida>
          }
        />
        <Route
          path="/modelo-vep/cierre"
          element={
            <RutaProtegida rolesPermitidos={['OperadorMesa', 'SuperAdmin']}>
              <CierreMesa />
            </RutaProtegida>
          }
        />
        <Route
          path="/resultados"
          element={
            <RutaProtegida rolesPermitidos={['Auditor', 'SuperAdmin']}>
              <Dashboard />
            </RutaProtegida>
          }
        />
        <Route
          path="/seguridad/roles"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <RolesPermisos />
            </RutaProtegida>
          }
        />
        <Route
          path="/seguridad/usuarios"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <Usuarios />
            </RutaProtegida>
          }
        />
        <Route
          path="/seguridad/auditoria"
          element={
            <RutaProtegida rolesPermitidos={['Auditor', 'SuperAdmin']}>
              <Auditoria />
            </RutaProtegida>
          }
        />
        <Route
          path="/seguridad/backups"
          element={
            <RutaProtegida rolesPermitidos={['DBA', 'SuperAdmin']}>
              <Backups />
            </RutaProtegida>
          }
        />
        <Route
          path="/infraestructura/ubigeo"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <Ubigeo />
            </RutaProtegida>
          }
        />
        <Route
          path="/infraestructura/locales"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <Locales />
            </RutaProtegida>
          }
        />
        <Route
          path="/infraestructura/mesas"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <Mesas />
            </RutaProtegida>
          }
        />
        <Route
          path="/infraestructura/red"
          element={
            <RutaProtegida rolesPermitidos={['AdminRed', 'SuperAdmin']}>
              <InventarioRed />
            </RutaProtegida>
          }
        />
        <Route
          path="/infraestructura/monitoreo"
          element={
            <RutaProtegida rolesPermitidos={['AdminRed', 'SuperAdmin']}>
              <MonitoreoServidor />
            </RutaProtegida>
          }
        />

        <Route
          path="/padron/partidos"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <Partidos />
            </RutaProtegida>
          }
        />
        <Route
          path="/padron/elecciones"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <Elecciones />
            </RutaProtegida>
          }
        />
        <Route
          path="/padron/candidatos"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <Candidatos />
            </RutaProtegida>
          }
        />
        <Route
          path="/padron/asignaciones"
          element={
            <RutaProtegida rolesPermitidos={['SuperAdmin']}>
              <AsignacionMesas />
            </RutaProtegida>
          }
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

// Estilos modulares integrados en el archivo
const styles = {
  container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#f3f4f6', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', margin: 0, padding: 0 },
  header: { textAlign: 'center', padding: '30px', backgroundColor: '#0a2540', color: '#fff', width: '100%', boxSizing: 'border-box', borderBottom: '4px solid #e67e22' },
  title: { margin: '5px 0', fontSize: '24px', letterSpacing: '0.5px' },
  subtitle: { margin: '5px 0 0 0', fontSize: '14px', color: '#bdc3c7' },
  badge: { backgroundColor: '#e67e22', color: '#fff', display: 'inline-block', padding: '4px 12px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold', marginBottom: '5px' },
  grid: { display: 'flex', gap: '30px', justifyContent: 'center', width: '95%', maxWidth: '850px', marginTop: '40px' },
  cardPublic: { backgroundColor: '#fff', padding: '30px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', width: '100%', borderTop: '5px solid #2ecc71', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' },
  cardPrivate: { backgroundColor: '#fff', padding: '30px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', width: '100%', borderTop: '5px solid #e74c3c' },
  cardTitle: { margin: '0 0 10px 0', fontSize: '18px', color: '#2c3e50', fontWeight: 'bold' },
  cardDesc: { fontSize: '13px', color: '#666', lineHeight: '1.5', margin: '0 0 15px 0' },
  form: { display: 'flex', flexDirection: 'column', gap: '12px' },
  input: { padding: '12px', fontSize: '15px', borderRadius: '4px', border: '1px solid #ccc', textAlign: 'center', fontWeight: 'bold', letterSpacing: '2px' },
  btnPublic: { padding: '15px', backgroundColor: '#2ecc71', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer', width: '100%' },
  btnVerify: { padding: '12px', backgroundColor: '#e74c3c', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px', width: '100%' },
  btnAdmin: { padding: '12px 15px', backgroundColor: '#34495e', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer', textAlign: 'left', width: '100%', marginBottom: '10px', fontSize: '13px' },
  btnLock: { padding: '10px', backgroundColor: '#e85243', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer', marginTop: '5px', width: '100%', fontSize: '12px' },
  error: { color: '#e74c3c', fontSize: '13px', fontWeight: 'bold', marginTop: '5px', textAlign: 'center', margin: 0 },
  successAlert: { backgroundColor: '#d4edda', color: '#155724', padding: '10px', borderRadius: '4px', textAlign: 'center', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px', border: '1px solid #c3e6cb' },
  infoAlert: { backgroundColor: '#fff8e1', color: '#b78103', padding: '10px', borderRadius: '4px', textAlign: 'center', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px', border: '1px solid #ffe082' },
  loginPrompt: { display: 'flex', flexDirection: 'column', gap: '15px' },
  adminLinks: { display: 'flex', flexDirection: 'column', width: '100%' },
  adminGroupsContainer: { display: 'flex', flexDirection: 'column', gap: '15px', width: '100%', marginBottom: '15px' },
  adminGroupCard: { border: '1px solid #cbd5e1', borderRadius: '8px', padding: '15px', backgroundColor: '#f8fafc', boxSizing: 'border-box' },
  groupTitle: { margin: '0 0 10px 0', fontSize: '13px', color: '#0a2540', fontWeight: 'bold', borderBottom: '2px solid #e2e8f0', paddingBottom: '6px' },
  groupButtons: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }
};

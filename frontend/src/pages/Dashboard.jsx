import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { BACKEND_URL } from '../config';

export default function Dashboard() {
  const navigate = useNavigate();
  const [token, setToken] = useState(null);
  const [data, setData] = useState({
    total_general: 0,
    votos_por_candidato: []
  });
  const [error, setError] = useState(null);
  const [eleccionFinalizada, setEleccionFinalizada] = useState(false);
  const [mesaCerrada, setMesaCerrada] = useState(false);
  const [actasResumen, setActasResumen] = useState({
    total_validos: 0,
    total_blancos: 0,
    total_nulos: 0
  });

  useEffect(() => {
    setToken(localStorage.getItem('token'));
    
    // Cargar conteo de votos live
    cargarVotosLive();
    // Cargar resumen de actas
    cargarResumenActas();

    // WebSockets para tiempo real
    const socket = io(BACKEND_URL);

    socket.on('cambio_votos', (payload) => {
      console.log("📥 ¡Bocinazo de WebSocket recibido!", payload);
      setData({
        total_general: payload.total_general,
        votos_por_candidato: payload.votos_por_candidato
      });
      if (payload.finalizado) {
        setEleccionFinalizada(true);
      }
    });

    socket.on('mesa_cerrada', (payload) => {
      console.log("📥 ¡Mesa Cerrada recibida por WebSocket!", payload);
      cargarResumenActas();
      cargarVotosLive();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const cargarVotosLive = () => {
    fetch(`${BACKEND_URL}/api/votos/resumen`)
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success) {
          setData({
            total_general: resData.total_general,
            votos_por_candidato: resData.votos_por_candidato
          });
          if (resData.total_general >= 3003) setEleccionFinalizada(true);
        }
      })
      .catch((err) => {
        console.error("Error al conectar con la API de votos:", err);
        setError("No se pudo conectar con el servidor central de la ONPE.");
      });
  };

  const cargarResumenActas = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/actas/resumen`);
      const resData = await res.json();
      if (resData.success) {
        setMesaCerrada(resData.mesa_cerrada);
        setActasResumen({
          total_validos: resData.total_validos,
          total_blancos: resData.total_blancos,
          total_nulos: resData.total_nulos
        });
        if (resData.mesa_cerrada) {
          setEleccionFinalizada(true);
        }
      }
    } catch (err) {
      console.error("Error al cargar resumen de actas:", err);
    }
  };

  const obtenerVotosCandidato = (nombre) => {
    const c = data.votos_por_candidato.find((item) => item.candidato === nombre);
    return c ? c.total : 0;
  };

  const calcularPorcentaje = (votos) => {
    if (data.total_general === 0) return 0;
    return ((votos / data.total_general) * 100).toFixed(2);
  };

  const votosA = obtenerVotosCandidato("Candidato A");
  const votosB = obtenerVotosCandidato("Candidato B");
  const votosBlanco = obtenerVotosCandidato("Voto en Blanco");
  const votosNulo = obtenerVotosCandidato("Voto Nulo");

  const porcA = calcularPorcentaje(votosA);
  const porcB = calcularPorcentaje(votosB);
  const porcBlanco = calcularPorcentaje(votosBlanco);
  const porcNulo = calcularPorcentaje(votosNulo);

  const obtenerGanador = () => {
    if (votosA > votosB) return { nombre: "PARTIDO ALFA (CANDIDATO A)", color: '#0056b3', partido: 'A' };
    if (votosB > votosA) return { nombre: "PARTIDO BETA (CANDIDATO B)", color: '#e67e22', partido: 'B' };
    return { nombre: "EMPATE TÉCNICO ELECTORAL", color: '#7f8c8d', partido: 'E' };
  };
  const ganador = obtenerGanador();

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.logoArea}>🏛️ ONPE</div>
        <div style={styles.titleArea}>
          <h2 style={styles.mainTitle}>SIMULACIÓN ELECTORAL NACIONAL</h2>
          <p style={styles.subTitle}>Reporte de Resultados Oficiales en Tiempo Real</p>
        </div>
        {token && (
          <button onClick={() => navigate('/')} style={styles.backButton}>
            ⚙️ Panel de Control
          </button>
        )}
      </header>

      {error && <div style={styles.errorBanner}>{error}</div>}

      {/* 👑 PROCLAMACIÓN DE CIERRE OFICIAL O EN PROCESO */}
      {mesaCerrada ? (
        <div style={{ ...styles.ganadorBanner, backgroundColor: ganador.color }}>
          <div style={{ fontSize: '30px', fontWeight: 'bold' }}>🏆 GANADOR ELECTORAL PROCLAMADO 🏆</div>
          <div style={{ fontSize: '24px', fontWeight: '900', marginTop: '12px', letterSpacing: '1px' }}>
            {ganador.nombre}
          </div>
          <p style={{ margin: '8px 0 0 0', fontSize: '13px', opacity: 0.95, fontWeight: 'bold' }}>
            PROCESO DE TRANSMISIÓN OFICIAL CERRADO Y VALIDADO CON FIRMA DIGITAL
          </p>
        </div>
      ) : eleccionFinalizada ? (
        <div style={{ ...styles.ganadorBanner, backgroundColor: '#27ae60' }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold' }}>⚡ ESCRUTINIO EN MESA COMPLETADO</div>
          <p style={{ margin: '5px 0 0 0', fontSize: '13px', opacity: 0.9 }}>
            Esperando la transmisión oficial de actas por parte del Operador de Mesa.
          </p>
        </div>
      ) : (
        <div style={styles.procesoBanner}>
          ⚡ PROCESO EN CURSO: RECEPCIÓN DE SUFRAGIOS EN TIEMPO REAL...
        </div>
      )}

      {/* Tarjeta de Conteo General */}
      <section style={styles.summaryCard}>
        <h3 style={styles.summaryLabel}>TOTAL DE VOTOS EMITIDOS (URNA DIGITAL)</h3>
        <div style={styles.summaryCount}>{data.total_general.toLocaleString()}</div>
      </section>

      {/* CÓMPUTO OFICIAL DE ACTAS SI LA MESA ESTÁ CERRADA */}
      {mesaCerrada && (
        <section style={styles.actasSummaryCard}>
          <h4 style={styles.actasTitle}>📋 CÓMPUTO OFICIAL GENERAL (ACTAS CONFIRMADAS)</h4>
          <div style={styles.actasGrid}>
            <div style={styles.actaBox}>
              <span style={styles.actaLabel}>Votos Válidos:</span>
              <strong style={{ color: '#0056b3' }}>{actasResumen.total_validos.toLocaleString()}</strong>
            </div>
            <div style={styles.actaBox}>
              <span style={styles.actaLabel}>Votos en Blanco:</span>
              <strong style={{ color: '#475569' }}>{actasResumen.total_blancos.toLocaleString()}</strong>
            </div>
            <div style={styles.actaBox}>
              <span style={styles.actaLabel}>Votos Nulos:</span>
              <strong style={{ color: '#b91c1c' }}>{actasResumen.total_nulos.toLocaleString()}</strong>
            </div>
          </div>
        </section>
      )}

      {/* Listado de Candidatos y Votos */}
      <main style={styles.grid}>
        {/* Candidato A */}
        <div style={{
          ...styles.candidateCard,
          borderLeft: `6px solid #0056b3`,
          boxShadow: eleccionFinalizada && ganador.partido === 'A' ? '0 0 20px rgba(0,86,179,0.4)' : '0 4px 6px rgba(0,0,0,0.05)'
        }}>
          <div style={styles.candidateHeader}>
            <span style={styles.partyName}>🔵 PARTIDO ALFA</span>
            <span style={styles.candidateName}>Candidato A</span>
            {eleccionFinalizada && ganador.partido === 'A' && <span style={styles.winnerBadge}>🏆 ELECTO</span>}
          </div>
          <div style={styles.barContainer}>
            <div style={{ ...styles.barFill, width: `${porcA}%`, backgroundColor: '#0056b3' }} />
          </div>
          <div style={styles.statsRow}>
            <span style={styles.voteCount}>{votosA.toLocaleString()} votos</span>
            <span style={styles.percentage}>{porcA}%</span>
          </div>
        </div>

        {/* Candidato B */}
        <div style={{
          ...styles.candidateCard,
          borderLeft: `6px solid #e67e22`,
          boxShadow: eleccionFinalizada && ganador.partido === 'B' ? '0 0 20px rgba(230,126,34,0.4)' : '0 4px 6px rgba(0,0,0,0.05)'
        }}>
          <div style={styles.candidateHeader}>
            <span style={styles.partyName}>🟠 PARTIDO BETA</span>
            <span style={styles.candidateName}>Candidato B</span>
            {eleccionFinalizada && ganador.partido === 'B' && <span style={styles.winnerBadge}>🏆 ELECTO</span>}
          </div>
          <div style={styles.barContainer}>
            <div style={{ ...styles.barFill, width: `${porcB}%`, backgroundColor: '#e67e22' }} />
          </div>
          <div style={styles.statsRow}>
            <span style={styles.voteCount}>{votosB.toLocaleString()} votos</span>
            <span style={styles.percentage}>{porcB}%</span>
          </div>
        </div>

        {/* Votos en Blanco */}
        <div style={{ ...styles.candidateCard, borderLeft: `6px solid #64748b` }}>
          <div style={styles.candidateHeader}>
            <span style={{ ...styles.partyName, color: '#475569' }}>⬜ VOTOS EN BLANCO</span>
            <span style={styles.candidateName}>Sin preferencia</span>
          </div>
          <div style={styles.barContainer}>
            <div style={{ ...styles.barFill, width: `${porcBlanco}%`, backgroundColor: '#64748b' }} />
          </div>
          <div style={styles.statsRow}>
            <span style={styles.voteCount}>{votosBlanco.toLocaleString()} votos</span>
            <span style={styles.percentage}>{porcBlanco}%</span>
          </div>
        </div>

        {/* Votos Nulos */}
        <div style={{ ...styles.candidateCard, borderLeft: `6px solid #dc2626` }}>
          <div style={styles.candidateHeader}>
            <span style={{ ...styles.partyName, color: '#b91c1c' }}>❌ VOTOS NULOS</span>
            <span style={styles.candidateName}>Votos invalidados</span>
          </div>
          <div style={styles.barContainer}>
            <div style={{ ...styles.barFill, width: `${porcNulo}%`, backgroundColor: '#dc2626' }} />
          </div>
          <div style={styles.statsRow}>
            <span style={styles.voteCount}>{votosNulo.toLocaleString()} votos</span>
            <span style={styles.percentage}>{porcNulo}%</span>
          </div>
        </div>
      </main>
    </div>
  );
}

const styles = {
  container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#f4f6f9', minHeight: '100vh', padding: '0 0 40px 0', color: '#333' },
  header: { backgroundColor: '#0a2540', color: '#fff', padding: '20px 40px', display: 'flex', alignItems: 'center', borderBottom: '5px solid #00d4b2' },
  backButton: { padding: '8px 16px', backgroundColor: '#e67e22', color: '#ffffff', border: 'none', borderRadius: '4px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', transition: 'background-color 0.2s', marginLeft: 'auto' },
  logoArea: { fontSize: '28px', fontWeight: 'bold', marginRight: '30px', letterSpacing: '1px' },
  titleArea: { display: 'flex', flexDirection: 'column' },
  mainTitle: { margin: 0, fontSize: '22px', fontWeight: '600' },
  subTitle: { margin: '4px 0 0 0', fontSize: '14px', color: '#00d4b2' },
  errorBanner: { backgroundColor: '#f8d7da', color: '#721c24', padding: '15px', textAlign: 'center', fontWeight: 'bold' },
  summaryCard: { backgroundColor: '#fff', maxWidth: '400px', margin: '30px auto 15px auto', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center', border: '1px solid #e1e4e8' },
  summaryLabel: { margin: 0, fontSize: '13px', color: '#777', letterSpacing: '1px', fontWeight: 'bold' },
  summaryCount: { fontSize: '48px', fontWeight: 'bold', color: '#0a2540', marginTop: '10px' },
  
  // Actas summary
  actasSummaryCard: { backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', maxWidth: '400px', margin: '0 auto 30px auto', padding: '15px 20px', boxSizing: 'border-box' },
  actasTitle: { margin: '0 0 10px 0', fontSize: '12px', color: '#166534', fontWeight: 'bold', letterSpacing: '0.5px', textAlign: 'center' },
  actasGrid: { display: 'flex', justifyContent: 'space-between', gap: '10px' },
  actaBox: { display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, backgroundColor: '#ffffff', border: '1px solid #dcfce7', padding: '8px', borderRadius: '6px' },
  actaLabel: { fontSize: '10px', color: '#15803d', marginBottom: '2px', fontWeight: 'bold' },

  grid: { display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '800px', margin: '0 auto', padding: '0 20px' },
  candidateCard: { backgroundColor: '#fff', padding: '25px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '6px solid #0a2540' },
  candidateHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' },
  partyName: { fontWeight: 'bold', fontSize: '16px' },
  candidateName: { color: '#666', fontSize: '14px', marginLeft: 'auto' },
  barContainer: { backgroundColor: '#ecf0f1', height: '25px', borderRadius: '4px', overflow: 'hidden', width: '100%' },
  barFill: { height: '100%', transition: 'width 0.6s ease-in-out' },
  statsRow: { display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '15px', fontWeight: '600' },
  voteCount: { color: '#555' },
  percentage: { fontSize: '18px', color: '#0a2540' },
  procesoBanner: { backgroundColor: '#2c3e50', color: '#00d4b2', padding: '12px', textAlign: 'center', fontWeight: 'bold', fontSize: '14px', letterSpacing: '1px' },
  ganadorBanner: { color: '#fff', padding: '25px 20px', textAlign: 'center', borderRadius: '0', boxShadow: 'inset 0 0 20px rgba(0,0,0,0.2)', borderBottom: '4px solid #fff' },
  winnerBadge: { backgroundColor: '#f1c40f', color: '#000', padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', marginLeft: '15px', letterSpacing: '1px' }
};

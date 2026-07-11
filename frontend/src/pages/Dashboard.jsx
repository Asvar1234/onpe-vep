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

  useEffect(() => {
    setToken(localStorage.getItem('token'));
    // 1. Obtener el conteo inicial (Los 3,000 votos del seeder)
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
        console.error("Error al conectar con la API:", err);
        setError("No se pudo conectar con el servidor central de la ONPE.");
      });

    // 2. Conectar al canal de WebSockets para escuchar actualizaciones en vivo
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

    // Limpiar la conexión del socket cuando se cierre la pestaña
    return () => {
      socket.disconnect();
    };
  }, []);

  // Funciones auxiliares para calcular porcentajes de forma segura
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
  const porcA = calcularPorcentaje(votosA);
  const porcB = calcularPorcentaje(votosB);
  const obtenerGanador = () => {
    if (votosA > votosB) return { nombre: "PARTIDO ALFA (CANDIDATO A)", color: '#0056b3', partido: 'A' };
    if (votosB > votosA) return { nombre: "PARTIDO BETA (CANDIDATO B)", color: '#e67e22', partido: 'B' };
    return { nombre: "EMPATE TÉCNICO ELECTORAL", color: '#7f8c8d', partido: 'E' };
  };
  const ganador = obtenerGanador();


  return (
<div style={styles.container}>
      {/* Encabezado Institucional */}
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

      {/* 👑 PANEL DE PROCLAMACIÓN DEL GANADOR OFICIAL */}
      {eleccionFinalizada ? (
        <div style={{...styles.ganadorBanner, backgroundColor: ganador.color}}>
          <div style={{fontSize: '32px'}}>🏆 GANADOR ELECTORAL PROCLAMADO 🏆</div>
          <div style={{fontSize: '24px', fontWeight: 'bold', marginTop: '10px', letterSpacing: '1px'}}>
            {ganador.nombre}
          </div>
          <p style={{margin: '5px 0 0 0', fontSize: '13px', opacity: 0.9}}>
            Proceso de escrutinio cerrado al 100% de actas válidas de acuerdo a ley.
          </p>
        </div>
      ) : (
        <div style={styles.procesoBanner}>
          ⚡ PROCESO EN CURSO: ESCUCHANDO TRANSMISIONES EN VIVO...
        </div>
      )}

      {/* Tarjeta de Conteo Absoluto */}
      <section style={styles.summaryCard}>
        <h3 style={styles.summaryLabel}>TOTAL DE VOTOS EMITIDOS VÁLIDOS</h3>
        <div style={styles.summaryCount}>{data.total_general.toLocaleString()}</div>
      </section>

      {/* Gráficas de barras (SIEMPRE VISIBLES) */}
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
      </main>
    </div>
  );
}

// Estilos limpios y corporativos en JavaScript pura
const styles = {
  container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#f4f6f9', minHeight: '100vh', padding: '0 0 40px 0', color: '#333' },
  header: { backgroundColor: '#0a2540', color: '#fff', padding: '20px 40px', display: 'flex', alignItems: 'center', borderBottom: '5px solid #00d4b2' },
  backButton: { padding: '8px 16px', backgroundColor: '#e67e22', color: '#ffffff', border: 'none', borderRadius: '4px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', transition: 'background-color 0.2s', marginLeft: 'auto' },
  logoArea: { fontSize: '28px', fontWeight: 'bold', marginRight: '30px', letterSpacing: '1px' },
  titleArea: { display: 'flex', flexDirection: 'column' },
  mainTitle: { margin: 0, fontSize: '22px', fontWeight: '600' },
  subTitle: { margin: '4px 0 0 0', fontSize: '14px', color: '#00d4b2' },
  errorBanner: { backgroundColor: '#f8d7da', color: '#721c24', padding: '15px', textAlign: 'center', fontWeight: 'bold' },
  finalizadoBanner: { backgroundColor: '#2ecc71', color: '#fff', padding: '15px', textAlign: 'center', fontWeight: 'bold', fontSize: '18px', letterSpacing: '1px', animation: 'blink 1s infinite' },
  summaryCard: { backgroundColor: '#fff', maxWidth: '400px', margin: '30px auto', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center', border: '1px solid #e1e4e8' },
  summaryLabel: { margin: 0, fontSize: '13px', color: '#777', letterSpacing: '1px' },
  summaryCount: { fontSize: '48px', fontWeight: 'bold', color: '#0a2540', marginTop: '10px' },
  grid: { display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '800px', margin: '0 auto', padding: '0 20px' },
  candidateCard: { backgroundColor: '#fff', padding: '25px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '6px solid #0a2540' },
  candidateHeader: { display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' },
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


import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// ⚠️ Recuerda mantener tu IP real de VirtualBox
const BACKEND_URL = 'http://192.168.100.15:5000'; 

export default function Login() {
    const [usuario, setUsuario] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    const navigate = useNavigate();

    const manejarLogin = async (e) => {
        e.preventDefault();
        setCargando(true);
        setError('');

        try {
            const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuario, password })
            });

            const data = await res.json();

            if (data.success) {
                // 1. Guardar la credencial de forma segura en el navegador
                localStorage.setItem('token', data.token);
                localStorage.setItem('usuarioLogueado', JSON.stringify(data.usuario));

                // 2. Redirección Inteligente basada en Roles (RBAC)
                if (data.usuario.rol === 'OperadorMesa') {
                    navigate('/modelo-vep/mesa');
                } else if (data.usuario.rol === 'SuperAdmin' || data.usuario.rol === 'Auditor') {
                    navigate('/resultados');
                } else {
                    navigate('/'); // Redirección por defecto si el rol es de infraestructura
                }
            } else {
                setError(`❌ ${data.message}`);
            }
        } catch (err) {
            setError('❌ Falla de conectividad con el Data Center Central.');
        } finally {
            setCargando(false);
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <div style={styles.header}>
                    <span style={styles.badge}>ONPE</span>
                    <h2 style={styles.title}>INTRANET ADMINISTRATIVA</h2>
                    <p style={styles.subtitle}>Control de Acceso Institucional</p>
                </div>

                <form onSubmit={manejarLogin} style={styles.form}>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Usuario de Red:</label>
                        <input 
                            type="text" 
                            placeholder="Ej: operadormesa" 
                            value={usuario}
                            onChange={(e) => setUsuario(e.target.value)}
                            style={styles.input}
                            required
                        />
                    </div>

                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Contraseña / Token:</label>
                        <input 
                            type="password" 
                            placeholder="••••••••" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={styles.input}
                            required
                        />
                    </div>

                    {error && <div style={styles.errorBox}>{error}</div>}

                    <button type="submit" disabled={cargando} style={styles.button}>
                        {cargando ? 'Verificando Credenciales...' : 'AUTENTICAR SESIÓN'}
                    </button>
                </form>

                <div style={styles.footer}>
                    <button onClick={() => navigate('/')} style={styles.linkButton}>
                        ← Volver al Portal Ciudadano
                    </button>
                </div>
            </div>
        </div>
    );
}

const styles = {
    container: { fontFamily: 'Arial, sans-serif', backgroundColor: '#0f172a', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: 0, padding: '20px' },
    card: { backgroundColor: '#ffffff', width: '100%', maxWidth: '400px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' },
    header: { backgroundColor: '#0a2540', padding: '30px 20px', textAlign: 'center', borderBottom: '4px solid #e67e22' },
    badge: { backgroundColor: '#e67e22', color: '#fff', padding: '4px 12px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold' },
    title: { color: '#ffffff', margin: '15px 0 5px 0', fontSize: '20px', letterSpacing: '0.5px' },
    subtitle: { color: '#94a3b8', margin: 0, fontSize: '13px' },
    form: { padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
    label: { fontSize: '13px', fontWeight: 'bold', color: '#475569' },
    input: { padding: '12px 15px', border: '2px solid #cbd5e1', borderRadius: '6px', fontSize: '15px', outline: 'none', backgroundColor: '#f8fafc', color: '#0f172a', fontWeight: 'bold' },
    button: { padding: '15px', backgroundColor: '#00d4b2', color: '#0f172a', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', letterSpacing: '0.5px' },
    errorBox: { backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', padding: '12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' },
    footer: { backgroundColor: '#f1f5f9', padding: '15px', textAlign: 'center', borderTop: '1px solid #e2e8f0' },
    linkButton: { background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }
};
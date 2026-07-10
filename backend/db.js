import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Crear el pool de conexiones
const db = mysql.createPool({
    host: process.env.DB_HOST || 'db',               // 👈 Esto buscará el contenedor de Docker
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root_password_onpe', // 👈 Tu clave actual
    database: process.env.DB_NAME || 'onpe_db',      // 👈 Tu BD actual
    waitForConnections: true,
    connectionLimit: 10, // Máximo de conexiones simultáneas abiertas
    queueLimit: 0
});

export default db;


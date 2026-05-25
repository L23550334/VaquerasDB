
const mysql = require('mysql2/promise');
require('dotenv').config();

const configPrincipal = {
    host: process.env.DB_HOST_PRI,
    port: process.env.DB_PORT_PRI,
    user: process.env.DB_USER_PRI,
    password: process.env.DB_PASS_PRI || undefined, // <-- Corrección aquí
    database: process.env.DB_NAME_PRI,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const configSecundario = {
    host: process.env.DB_HOST_SEC,
    port: process.env.DB_PORT_SEC,
    user: process.env.DB_USER_SEC,
    password: process.env.DB_PASS_SEC || undefined, // <-- Corrección aquí
    database: process.env.DB_NAME_SEC,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const poolPrincipal = mysql.createPool(configPrincipal);
const poolSecundario = mysql.createPool(configSecundario);

let servidorActual = 'Principal';

function getPoolActivo() {
    return servidorActual === 'Principal' ? poolPrincipal : poolSecundario;
}

async function executeEnPool(pool, sql, params) {
    const [rows] = await pool.execute(sql, params);
    return rows;
}

async function query(sql, params) {
    try {
        return await executeEnPool(getPoolActivo(), sql, params);
    } catch (error) {
        console.error(`⚠️ Error en el Servidor ${servidorActual}:`, error.message);

        if (['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ETIMEDOUT'].includes(error.code)) {
            if (servidorActual === 'Principal') {
                console.warn('🚨 Conmutando al Servidor de Respaldo...');
                servidorActual = 'Secundario';
                return await executeEnPool(poolSecundario, sql, params);
            }
            console.warn('🚨 Conmutando de regreso al Servidor Principal...');
            servidorActual = 'Principal';
            return await executeEnPool(poolPrincipal, sql, params);
        }
        throw error;
    }
}

async function withTransaction(callback) {
    const pool = getPoolActivo();
    const connection = await pool.getConnection();

    const queryTx = async (sql, params) => {
        const [rows] = await connection.execute(sql, params);
        return rows;
    };

    try {
        await connection.beginTransaction();
        const result = await callback(queryTx);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = { query, withTransaction, getServidorActivo: () => servidorActual };
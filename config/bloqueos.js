const ENTIDADES_VALIDAS = new Set(['producto', 'categoria', 'proveedor', 'compra']);

async function ensureTable(query) {
    await query(`
        CREATE TABLE IF NOT EXISTS bloqueos (
            entidad VARCHAR(50) NOT NULL,
            id_registro INT NOT NULL,
            id_usuario INT NOT NULL,
            nombre_usuario VARCHAR(100) NOT NULL,
            bloqueado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (entidad, id_registro)
        ) ENGINE=InnoDB
    `);
}

function validarEntidad(entidad) {
    return ENTIDADES_VALIDAS.has(entidad);
}

async function adquirirBloqueo(query, entidad, idRegistro, idUsuario, nombreUsuario) {
    const existente = await query(
        'SELECT id_usuario, nombre_usuario FROM bloqueos WHERE entidad = ? AND id_registro = ?',
        [entidad, idRegistro]
    );

    if (existente.length === 0) {
        await query(
            'INSERT INTO bloqueos (entidad, id_registro, id_usuario, nombre_usuario) VALUES (?, ?, ?, ?)',
            [entidad, idRegistro, idUsuario, nombreUsuario]
        );
        return { ok: true };
    }

    if (Number(existente[0].id_usuario) === Number(idUsuario)) {
        return { ok: true };
    }

    return { ok: false, bloqueadoPor: existente[0].nombre_usuario };
}

async function liberarBloqueo(query, entidad, idRegistro, idUsuario) {
    await query(
        'DELETE FROM bloqueos WHERE entidad = ? AND id_registro = ? AND id_usuario = ?',
        [entidad, idRegistro, idUsuario]
    );
}

async function verificarBloqueoAjeno(query, entidad, idRegistro, idUsuario) {
    const filas = await query(
        'SELECT id_usuario, nombre_usuario FROM bloqueos WHERE entidad = ? AND id_registro = ?',
        [entidad, idRegistro]
    );

    if (filas.length === 0) {
        return { bloqueado: false };
    }

    if (Number(filas[0].id_usuario) === Number(idUsuario)) {
        return { bloqueado: false };
    }

    return { bloqueado: true, bloqueadoPor: filas[0].nombre_usuario };
}

module.exports = {
    ENTIDADES_VALIDAS,
    ensureTable,
    validarEntidad,
    adquirirBloqueo,
    liberarBloqueo,
    verificarBloqueoAjeno
};

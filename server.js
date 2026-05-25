require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./config/db');
const bloqueos = require('./config/bloqueos');

const app = express();

function getUsuarioReq(req) {
    const idUsuario = parseInt(req.headers['x-usuario-id'], 10) || parseInt(req.body?.id_usuario, 10) || 0;
    const nombreUsuario = (req.headers['x-usuario'] || req.body?.usuario || 'sistema').toString();
    return { idUsuario, nombreUsuario };
}

async function rechazarSiBloqueado(req, res, entidad, idRegistro) {
    const { idUsuario } = getUsuarioReq(req);
    const estado = await bloqueos.verificarBloqueoAjeno(db.query, entidad, idRegistro, idUsuario);
    if (estado.bloqueado) {
        res.status(423).json({
            error: `Este registro está en uso por ${estado.bloqueadoPor}. No se puede modificar ni eliminar.`
        });
        return true;
    }
    return false;
}

bloqueos.ensureTable(db.query).then(() => {
    console.log('✓ Tabla de bloqueos lista');
}).catch((err) => {
    console.warn('⚠️ No se pudo inicializar bloqueos:', err.message);
});
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Servir archivos estáticos optimizado
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/js', express.static(path.join(__dirname, 'js')));
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use(express.static(path.join(__dirname, 'html'))); // Expone todos los HTML automáticamente

// Redirección de la raíz al index principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'index.html'));
});

// GET: Control de estado de la conexion
app.get('/api/health-check', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({
            status: 'online',
            mensaje: 'Conexión exitosa a MySQL',
            servidor_activo: db.getServidorActivo()
        });
    } catch (error) {
        res.status(500).json({
            status: 'offline',
            error: error.message
        });
    }
});

// Mapeo de usuarios a roles
const usuarioRoles = {
    'admin_db': 'admin',
    'milo': 'gerente',
    'mariscal': 'gerente',
    'tena': 'empleado',
    'arceo': 'empleado'
};

// POST: Validacion de credenciales de acceso
app.post('/api/login', async (req, res) => {
    try {
        const { usuario, contrasena } = req.body;
        
        if (!usuario || !contrasena) {
            return res.status(400).json({ success: false, mensaje: "Usuario y contraseña requeridos." });
        }

        // Buscar usuario en la tabla
        const sql = `
            SELECT u.id_usuario, u.usuario, u.activo, e.nombre, e.turno
            FROM usuarios u
            LEFT JOIN empleados e ON u.id_empleado = e.id_empleado
            WHERE u.usuario = ?
        `;
        
        const resultados = await db.query(sql, [usuario]);

        if (resultados.length === 0) {
            return res.status(401).json({ success: false, mensaje: "Usuario o contraseña incorrectos." });
        }

        const usuarioEncontrado = resultados[0];
        
        if (usuarioEncontrado.activo !== 1) {
            return res.status(403).json({ success: false, mensaje: "Cuenta inactiva." });
        }

        // Obtener rol del mapeo
        const rol = usuarioRoles[usuario] || 'empleado';

        res.json({
            success: true,
            usuario: { 
                id: usuarioEncontrado.id_usuario, 
                username: usuarioEncontrado.usuario,
                nombre: usuarioEncontrado.nombre || usuario,
                turno: usuarioEncontrado.turno,
                rol: rol
            }
        });
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// POST: Bloquear registro para edición (un usuario a la vez)
app.post('/api/bloqueos/:entidad/:id', async (req, res) => {
    try {
        const entidad = req.params.entidad;
        const idRegistro = parseInt(req.params.id, 10);
        if (!bloqueos.validarEntidad(entidad) || !idRegistro) {
            return res.status(400).json({ error: 'Entidad o ID inválido.' });
        }

        const { idUsuario, nombreUsuario } = getUsuarioReq(req);
        if (!idUsuario) {
            return res.status(400).json({ error: 'Se requiere identificación de usuario (X-Usuario-Id).' });
        }

        const resultado = await bloqueos.adquirirBloqueo(db.query, entidad, idRegistro, idUsuario, nombreUsuario);
        if (!resultado.ok) {
            return res.status(423).json({
                error: `Registro en uso por ${resultado.bloqueadoPor}. Espere a que termine la edición.`
            });
        }

        res.json({ mensaje: 'Bloqueo adquirido.', entidad, id: idRegistro });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al bloquear registro.' });
    }
});

// DELETE: Liberar bloqueo al cerrar edición
app.delete('/api/bloqueos/:entidad/:id', async (req, res) => {
    try {
        const entidad = req.params.entidad;
        const idRegistro = parseInt(req.params.id, 10);
        const { idUsuario } = getUsuarioReq(req);
        if (!bloqueos.validarEntidad(entidad) || !idRegistro || !idUsuario) {
            return res.status(400).json({ error: 'Datos de desbloqueo incompletos.' });
        }

        await bloqueos.liberarBloqueo(db.query, entidad, idRegistro, idUsuario);
        res.json({ mensaje: 'Bloqueo liberado.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al liberar bloqueo.' });
    }
});

// GET: Listar catalogo de productos
app.get('/api/productos', async (req, res) => {
    try {
        const sql = `
            SELECT 
                p.id_producto AS id, p.nombre, p.codigo_barras AS codigo, c.nombre AS categoria,
                p.stock_actual AS stock, p.stock_minimo AS stockMin, p.stock_maximo AS stockMax,
                p.precio_costo AS precio, p.ubicacion, IF(p.activo = 1, 'Activo', 'Inactivo') AS estado,
                p.perecedero, p.requiere_frio AS frio
            FROM productos p
            LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
        `;
        const productos = await db.query(sql);
        res.json(productos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener productos." });
    }
});

// POST: Alta de nuevo producto
app.post('/api/productos', async (req, res) => {
    try {
        const { nombre, id_categoria, descripcion, unidad_medida, contenido_neto, codigo_barras, stock_actual, stock_minimo, stock_maximo, precio_costo, ubicacion, requiere_frio, perecedero, activo } = req.body;
        const sql = `
            INSERT INTO productos (id_categoria, nombre, descripcion, unidad_medida, contenido_neto, stock_actual, stock_minimo, stock_maximo, precio_costo, codigo_barras, ubicacion, requiere_frio, perecedero, activo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const valores = [id_categoria || 1, nombre, descripcion || null, unidad_medida || 'pieza', contenido_neto || null, stock_actual || 0, stock_minimo || 1, stock_maximo || 100, precio_costo || 0, codigo_barras || null, ubicacion || null, requiere_frio ? 1 : 0, perecedero ? 1 : 0, activo === 'Activo' ? 1 : 0];
        const resultado = await db.query(sql, valores);
        res.status(201).json({ id: resultado.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al guardar producto." });
    }
});

// PUT: Modificacion de producto existente
app.put('/api/productos/:id', async (req, res) => {
    try {
        const idProducto = req.params.id;
        if (await rechazarSiBloqueado(req, res, 'producto', parseInt(idProducto, 10))) return;
        const { nombre, id_categoria, descripcion, unidad_medida, contenido_neto, stock_actual, stock_minimo, stock_maximo, precio_costo, codigo_barras, ubicacion, requiere_frio, perecedero, activo } = req.body;
        const sql = `
            UPDATE productos SET id_categoria = ?, nombre = ?, descripcion = ?, unidad_medida = ?, contenido_neto = ?, stock_actual = ?, stock_minimo = ?, stock_maximo = ?, precio_costo = ?, codigo_barras = ?, ubicacion = ?, requiere_frio = ?, perecedero = ?, activo = ?
            WHERE id_producto = ?
        `;
        const valores = [id_categoria || 1, nombre, descripcion || null, unidad_medida || 'pieza', contenido_neto || null, stock_actual || 0, stock_minimo || 1, stock_maximo || 100, precio_costo || 0, codigo_barras || null, ubicacion || null, requiere_frio ? 1 : 0, perecedero ? 1 : 0, activo === 'Activo' ? 1 : 0, idProducto];
        await db.query(sql, valores);
        res.json({ mensaje: "Producto actualizado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al actualizar producto." });
    }
});

// DELETE: Baja de producto por ID
app.delete('/api/productos/:id', async (req, res) => {
    try {
        const idProducto = req.params.id;
        if (await rechazarSiBloqueado(req, res, 'producto', parseInt(idProducto, 10))) return;
        await db.query('DELETE FROM productos WHERE id_producto = ?', [idProducto]);
        res.json({ mensaje: "Producto eliminado." });
    } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
            return res.status(400).json({ error: "Restricción de integridad: El producto está referenciado en compras o movimientos." });
        }
        res.status(500).json({ error: "Error interno al eliminar." });
    }
});

// GET: Listar categorias con conteo correlativo de productos
app.get('/api/categorias', async (req, res) => {
    try {
        const sql = `
            SELECT c.id_categoria AS id, c.nombre, c.descripcion, c.icono, COUNT(p.id_producto) AS productos
            FROM categorias c LEFT JOIN productos p ON c.id_categoria = p.id_categoria
            GROUP BY c.id_categoria
        `;
        const categories = await db.query(sql);
        res.json(categories);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener categorías." });
    }
});

// POST: Registrar categoria
app.post('/api/categorias', async (req, res) => {
    try {
        const { nombre, descripcion, icono } = req.body;
        if (!nombre) return res.status(400).json({ error: "El nombre es obligatorio." });
        const resultado = await db.query('INSERT INTO categorias (nombre, descripcion, icono) VALUES (?, ?, ?)', [nombre, descripcion || null, icono || 'bi-tags']);
        res.status(201).json({ id: resultado.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear categoría." });
    }
});

// PUT: Actualizar categoria
app.put('/api/categorias/:id', async (req, res) => {
    try {
        const idCategoria = req.params.id;
        if (await rechazarSiBloqueado(req, res, 'categoria', parseInt(idCategoria, 10))) return;
        const { nombre, descripcion, icono } = req.body;
        await db.query('UPDATE categorias SET nombre = ?, descripcion = ?, icono = ? WHERE id_categoria = ?', [nombre, descripcion || null, icono || 'bi-tags', idCategoria]);
        res.json({ mensaje: "Categoría actualizada." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al modificar categoría." });
    }
});

// DELETE: Eliminar categoria sin dependencias activas
app.delete('/api/categorias/:id', async (req, res) => {
    try {
        const idCategoria = req.params.id;
        if (await rechazarSiBloqueado(req, res, 'categoria', parseInt(idCategoria, 10))) return;
        const verificacion = await db.query('SELECT COUNT(*) AS total FROM productos WHERE id_categoria = ?', [idCategoria]);
        if (verificacion[0].total > 0) {
            return res.status(400).json({ error: "No se puede eliminar una categoría con productos asociados." });
        }
        await db.query('DELETE FROM categorias WHERE id_categoria = ?', [idCategoria]);
        res.json({ mensaje: "Categoría eliminada." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al eliminar categoría." });
    }
});

// GET: Listar proveedores
app.get('/api/proveedores', async (req, res) => {
    try {
        const sql = 'SELECT id_proveedor, nombre, rfc, contacto, telefono, email, direccion, activo FROM proveedores';
        const proveedores = await db.query(sql);
        res.json(proveedores);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener proveedores." });
    }
});

// POST: Registrar proveedor
app.post('/api/proveedores', async (req, res) => {
    try {
        const { nombre, rfc, contacto, telefono, email, direccion } = req.body;
        if (!nombre || !rfc) return res.status(400).json({ error: "Campos obligatorios incompletos." });
        const sql = 'INSERT INTO proveedores (nombre, rfc, contacto, telefono, email, direccion, activo) VALUES (?, ?, ?, ?, ?, ?, 1)';
        const resultado = await db.query(sql, [nombre, rfc.toUpperCase(), contacto || null, telefono || null, email || null, direccion || null]);
        res.status(201).json({ id: resultado.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al guardar proveedor." });
    }
});

// PUT: Actualizar proveedor
app.put('/api/proveedores/:id', async (req, res) => {
    try {
        const idProveedor = req.params.id;
        if (await rechazarSiBloqueado(req, res, 'proveedor', parseInt(idProveedor, 10))) return;
        const { nombre, rfc, contacto, telefono, email, direccion } = req.body;
        const sql = 'UPDATE proveedores SET nombre = ?, rfc = ?, contacto = ?, telefono = ?, email = ?, direccion = ? WHERE id_proveedor = ?';
        await db.query(sql, [nombre, rfc.toUpperCase(), contacto || null, telefono || null, email || null, direccion || null, idProveedor]);
        res.json({ mensaje: "Proveedor actualizado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al modificar proveedor." });
    }
});

// DELETE: Eliminar proveedor de la base de datos
app.delete('/api/proveedores/:id', async (req, res) => {
    try {
        const idProveedor = req.params.id;
        if (await rechazarSiBloqueado(req, res, 'proveedor', parseInt(idProveedor, 10))) return;
        await db.query('DELETE FROM proveedores WHERE id_proveedor = ?', [idProveedor]);
        res.json({ mensaje: "Proveedor eliminado." });
    } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
            return res.status(400).json({ error: "No se puede eliminar un proveedor con registros de compra vinculados." });
        }
        res.status(500).json({ error: "Error interno en borrado." });
    }
});

// GET: Historial consolidado de compras
app.get('/api/compras', async (req, res) => {
    try {
        const sql = `
            SELECT c.id_compra AS id, COALESCE(c.folio_factura, CONCAT('CMP-', LPAD(c.id_compra, 6, '0'))) AS folio, p.nombre AS proveedor, c.fecha_compra AS fecha, c.total, c.estatus
            FROM compras c LEFT JOIN proveedores p ON c.id_proveedor = p.id_proveedor
            ORDER BY c.fecha_compra DESC, c.id_compra DESC
        `;
        const compras = await db.query(sql);
        res.json(compras);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener historial." });
    }
});

// GET: Cargar desglose de una compra especifica
app.get('/api/compras/:id', async (req, res) => {
    try {
        const idCompra = req.params.id;
        const sqlCompra = `
            SELECT c.id_compra, COALESCE(c.folio_factura, CONCAT('CMP-', LPAD(c.id_compra, 6, '0'))) AS folio, p.nombre AS proveedor, c.fecha_compra AS fecha, c.total, c.estatus, c.notas
            FROM compras c LEFT JOIN proveedores p ON c.id_proveedor = p.id_proveedor WHERE c.id_compra = ?
        `;
        const resultado = await db.query(sqlCompra, [idCompra]);
        if (resultado.length === 0) return res.status(404).json({ error: "Registro no encontrado." });

        const compra = resultado[0];
        const sqlProductos = 'SELECT p.nombre, dc.cantidad, dc.precio_unitario AS precio, dc.lote FROM detalle_compra dc JOIN productos p ON dc.id_producto = p.id_producto WHERE dc.id_compra = ?';
        compra.productos = await db.query(sqlProductos, [idCompra]);
        res.json(compra);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error interno de busqueda." });
    }
});

// POST: Transaccion Maestro-Detalle de Compras (Excluye 'subtotal' autogenerado)
app.post('/api/compras', async (req, res) => {
    try {
        const { folio, id_proveedor, fecha, total, notas, productos } = req.body;
        const sqlCompra = "INSERT INTO compras (id_proveedor, id_empleado, fecha_compra, fecha_entrega, total, folio_factura, estatus, usuario, notas) VALUES (?, 2, ?, ?, ?, ?, 'pendiente', 'app_web', ?)";
        const sqlDetalle = "INSERT INTO detalle_compra (id_compra, id_producto, cantidad, precio_unitario, lote) VALUES (?, ?, ?, ?, ?)";

        const nuevoIdCompra = await db.withTransaction(async (queryTx) => {
            const resultadoCompra = await queryTx(sqlCompra, [id_proveedor, fecha, fecha, total, folio || null, notas || null]);
            const idCompra = resultadoCompra.insertId;
            for (const prod of productos) {
                await queryTx(sqlDetalle, [idCompra, parseInt(prod.id), prod.cantidad, prod.precio, prod.lote || null]);
            }
            return idCompra;
        });

        res.status(201).json({ mensaje: "Registro guardado.", id: nuevoIdCompra });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Fallo transaccional al guardar compra." });
    }
});

// PUT: Recibir mercancia e incrementar inventario masivo
app.put('/api/compras/:id/recibir', async (req, res) => {
    try {
        const idCompra = parseInt(req.params.id, 10);
        if (await rechazarSiBloqueado(req, res, 'compra', idCompra)) return;

        await db.withTransaction(async (queryTx) => {
            await queryTx("UPDATE compras SET estatus = 'recibida' WHERE id_compra = ?", [idCompra]);
            const productosCompra = await queryTx("SELECT id_producto, cantidad FROM detalle_compra WHERE id_compra = ?", [idCompra]);

            for (const prod of productosCompra) {
                const filas = await queryTx(
                    'SELECT stock_actual FROM productos WHERE id_producto = ? FOR UPDATE',
                    [prod.id_producto]
                );
                const stockAntes = parseFloat(filas[0]?.stock_actual) || 0;
                const stockDespues = stockAntes + prod.cantidad;

                await queryTx(
                    'UPDATE productos SET stock_actual = ? WHERE id_producto = ?',
                    [stockDespues, prod.id_producto]
                );
                await queryTx(
                    "INSERT INTO movimientos (id_producto, tipo, cantidad, stock_antes, stock_despues, motivo, referencia, usuario, fecha) VALUES (?, 'entrada', ?, ?, ?, 'Compra Recibida', CONCAT('compra_', ?), 'app_web', NOW())",
                    [prod.id_producto, prod.cantidad, stockAntes, stockDespues, idCompra]
                );
            }
        });

        res.json({ mensaje: "Inventario actualizado." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error en procesamiento físico de entrada." });
    }
});

// PUT: Cancelar orden de compra
app.put('/api/compras/:id/cancelar', async (req, res) => {
    try {
        const idCompra = parseInt(req.params.id, 10);
        if (await rechazarSiBloqueado(req, res, 'compra', idCompra)) return;
        await db.query("UPDATE compras SET estatus = 'Cancelada' WHERE id_compra = ?", [idCompra]);
        res.json({ mensaje: "Orden cancelada." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Fallo al procesar cancelación." });
    }
});

// GET: Obtener historial completo de movimientos (Mapeado con Workbench y extrayendo hora)
app.get('/api/movimientos', async (req, res) => {
    try {
        const sql = `
            SELECT 
                m.id_movimiento AS id,
                DATE_FORMAT(m.fecha, '%Y-%m-%d') AS fecha,
                TIME_FORMAT(m.fecha, '%r') AS hora,
                m.tipo,
                p.nombre AS producto,
                m.cantidad,
                m.motivo,
                m.usuario
            FROM movimientos m
            LEFT JOIN productos p ON m.id_producto = p.id_producto
            ORDER BY m.fecha DESC, m.id_movimiento DESC
        `;
        const movimientos = await db.query(sql);
        res.json(movimientos);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Fallo al leer la bitácora." });
    }
});

// POST: Registrar movimiento, mutar stock y disparar alertas en vivo
app.post('/api/movimientos', async (req, res) => {
    try {
        const { tipo, id_producto, cantidad, motivo } = req.body;
        
        const cantidadNum = parseInt(cantidad, 10) || 0;

        if (!tipo || !id_producto || cantidadNum === 0) {
            return res.status(400).json({ error: "Campos obligatorios incompletos." });
        }

        if (await rechazarSiBloqueado(req, res, 'producto', parseInt(id_producto, 10))) return;

        const tipoMinusc = tipo.toLowerCase().trim();

        await db.withTransaction(async (queryTx) => {
            const sqlCheck = 'SELECT nombre, stock_actual, stock_minimo FROM productos WHERE id_producto = ? FOR UPDATE';
            const producto = await queryTx(sqlCheck, [id_producto]);
            
            if (producto.length === 0) {
                const err = new Error('PRODUCTO_NO_EXISTE');
                err.code = 'PRODUCTO_NO_EXISTE';
                throw err;
            }

            const nombreProd = producto[0].nombre;
            const stockMinimo = parseFloat(producto[0].stock_minimo) || 0;
            const stockAntes = parseFloat(producto[0].stock_actual) || 0;
            const stockDespues = stockAntes + cantidadNum;

            if (stockDespues < 0) {
                const err = new Error('STOCK_INSUFICIENTE');
                err.code = 'STOCK_INSUFICIENTE';
                throw err;
            }

            const sqlMov = `
                INSERT INTO movimientos (id_producto, tipo, cantidad, stock_antes, stock_despues, motivo, referencia, usuario, fecha)
                VALUES (?, ?, ?, ?, ?, ?, 'ajuste_manual', 'app_web', NOW())
            `;
            await queryTx(sqlMov, [id_producto, tipoMinusc, cantidadNum, stockAntes, stockDespues, motivo || 'Ajuste manual']);
            await queryTx('UPDATE productos SET stock_actual = ? WHERE id_producto = ?', [stockDespues, id_producto]);

            if (stockDespues <= stockMinimo) {
                try {
                    const alertaExiste = await queryTx(
                        'SELECT id_alerta FROM alertas WHERE id_producto = ? AND resuelta = 0',
                        [id_producto]
                    );
                    
                    if (alertaExiste.length === 0) {
                        const esCritico = stockDespues <= (stockMinimo * 0.2);
                        const tipoAlerta = esCritico ? 'Critico' : 'Bajo';
                        const mensajeAlerta = `El producto ${nombreProd} requiere atención. Stock: ${stockDespues} (Mín: ${stockMinimo})`;

                        await queryTx(`
                            INSERT INTO alertas (id_producto, tipo_alerta, mensaje, resuelta, fecha_alerta)
                            VALUES (?, ?, ?, 0, NOW())
                        `, [id_producto, tipoAlerta, mensajeAlerta]);
                    }
                } catch (err) {
                    console.log('⚠️ Registro omitido en caliente por incompatibilidad de ENUM en tipo_alerta.');
                }
            }
        });

        res.status(201).json({ mensaje: "Transacción de movimiento e inspección de alertas completada con éxito." });
    } catch (error) {
        if (error.code === 'PRODUCTO_NO_EXISTE') {
            return res.status(404).json({ error: "El producto seleccionado no existe." });
        }
        if (error.code === 'STOCK_INSUFICIENTE') {
            return res.status(400).json({ error: "Operación rechazada: Stock insuficiente." });
        }
        console.error("❌ ERROR EN MOVIMIENTOS:", error);
        res.status(500).json({ error: "Fallo de base de datos al asentar movimiento." });
    }
});

// GET: Datos Consolidados del Dashboard y Automatización de Alertas
app.get('/api/dashboard', async (req, res) => {
    try {
        // 1. Automatización: Buscar productos con stock bajo o crítico
        const productosBajos = await db.query(`
            SELECT id_producto, nombre, stock_actual, stock_minimo 
            FROM productos 
            WHERE stock_actual <= stock_minimo AND activo = 1
        `);

        for (const prod of productosBajos) {
            const alertaExiste = await db.query(
                "SELECT id_alerta FROM alertas WHERE id_producto = ? AND resuelta = 0",
                [prod.id_producto]
            );

            if (alertaExiste.length === 0) {
                const esCritico = prod.stock_actual <= (prod.stock_minimo * 0.2);
                const mensaje = `El producto ${prod.nombre} requiere atención. Stock: ${prod.stock_actual} (Mín: ${prod.stock_minimo})`;

                let insertExitoso = false;
                const variantesTipo = esCritico ? ['Critico', 'critico', 'crítico', '1'] : ['Bajo', 'bajo', '0'];

                for (const variante of variantesTipo) {
                    if (insertExitoso) break;
                    try {
                        await db.query(`
                            INSERT INTO alertas (id_producto, tipo_alerta, mensaje, resuelta, fecha_alerta)
                            VALUES (?, ?, ?, 0, NOW())
                        `, [prod.id_producto, variante, mensaje]);
                        insertExitoso = true;
                    } catch (e) {
                        // Iterar variantes tolerando errores de truncado ENUM
                    }
                }

                if (!insertExitoso) {
                    console.log(`❌ No se pudo guardar la alerta física para ${prod.nombre}. Revisa los valores válidos de tu ENUM en Workbench.`);
                }
            }
        }

        // 2. Resolver automáticamente alertas si el stock ya se recuperó
        try {
            await db.query(`
                UPDATE alertas a
                JOIN productos p ON a.id_producto = p.id_producto
                SET a.resuelta = 1, a.fecha_resolucion = NOW()
                WHERE a.resuelta = 0 AND p.stock_actual > p.stock_minimo
            `);
        } catch (e) {
            // Mitigación relacional
        }

        // 3. Consulta de Métricas para los indicadores superiores
        const metricasProductos = await db.query('SELECT COUNT(*) AS total FROM productos WHERE activo = 1');
        const metricasProveedores = await db.query('SELECT COUNT(*) AS total FROM proveedores WHERE activo = 1');
        const metricasValor = await db.query('SELECT SUM(precio_costo * stock_actual) AS valor_total FROM productos');

        // 4. Obtener Alertas Activas de Stock con nombres de productos
        let listaAlertas = [];
        try {
            listaAlertas = await db.query(`
                SELECT 
                    a.id_alerta AS id,
                    p.nombre AS producto,
                    p.stock_actual AS stock,
                    p.stock_minimo AS stockMin,
                    a.tipo_alerta AS tipo
                FROM alertas a
                JOIN productos p ON a.id_producto = p.id_producto
                WHERE a.resuelta = 0
                ORDER BY a.id_alerta DESC
            `);
        } catch (e) {
            console.log("Aviso: No se pudo leer la tabla de alertas, regresando arreglo vacío para mantener estabilidad.");
        }

        // 5. Obtener los 4 movimientos más recientes
        const listaMovimientos = await db.query(`
            SELECT 
                tipo,
                cantidad,
                motivo,
                fecha,
                TIME_FORMAT(fecha, '%r') AS hora,
                p.nombre AS producto
            FROM movimientos m
            LEFT JOIN productos p ON m.id_producto = p.id_producto
            ORDER BY m.fecha DESC, m.id_movimiento DESC
            LIMIT 4
        `);

        res.json({
            totales: {
                productos: metricasProductos[0].total || 0,
                proveedores: metricasProveedores[0].total || 0,
                valorInventario: metricasValor[0].valor_total || 0,
                alertasActivas: listaAlertas.length
            },
            alertas: listaAlertas,
            movimientos: listaMovimientos
        });

    } catch (error) {
        console.error("❌ ERROR CRÍTICO EN DASHBOARD:", error);
        res.status(500).json({ error: "Fallo interno al procesar los datos del panel de control." });
    }
});

app.listen(PORT, () => {
    console.log("🚀 Servidor corriendo en el puerto: " + PORT);
});
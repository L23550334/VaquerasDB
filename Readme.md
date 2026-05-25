DOCUMENTACION GENERAL.
BACK
    Moroni:
Correcciones Realizadas:

Conexión Real a Base de Datos: Se quitó la validación fija del login local y se implementó una petición HTTP asíncrona hacia el backend para validar las credenciales con la tabla de usuarios en MySQL.

Creación de Endpoint de Autenticación: Se programó la ruta POST /api/login en el archivo server.js para procesar el inicio de sesión, verificando que el usuario coincida, que la contraseña sea correcta y que la cuenta esté activa.

Persistencia de Sesión: Se configuró el almacenamiento en sessionStorage para guardar dinámicamente el username y el rol de la cuenta que inició sesión en el sistema.

Control de Acceso: Se agregó una validación al inicio del dashboard que comprueba si existe una sesión activa; de lo contrario, redirige automáticamente al archivo login.html para proteger las rutas.

Actualización Dinámica de Interfaz: Se integró un script global en data.js que detecta los contenedores de texto en la barra lateral mediante selectores de Bootstrap, reemplazando los nombres genéricos por el usuario y cargo real en todas las pestañas de la aplicación.

Mapeo de Atributos HTML: Se asignaron identificadores únicos (id) a los campos del modal en productos.html (Unidad de Medida, Contenido Neto, Código de Barras, Stocks y Precio Costo) para permitir que JavaScript extraiga los valores del formulario.

Corrección de Desplazamiento de Datos (Bug SQL): Se reestructuró el arreglo de valores en las rutas POST y PUT de server.js. Se alinearon las variables en orden estricto de fila india para corregir el desfase que provocaba el registro de valores cruzados (Precio Costo en Stock Máximo) y campos vacíos (NULL).

Sincronización de Persistencia: El flujo completo de altas, bajas, consultas y modificaciones de productos opera ahora de forma homogénea sobre el servidor real de Node.js, eliminando cualquier dependencia de almacenamiento local simulado.

Persistencia Transaccional Maestro-Detalle: Se crearon endpoints en el servidor para almacenar la información de forma dividida y relacionada en las tablas compras y detalle_compra mediante el uso de llaves foráneas.

Formato de Fecha y Folios Dinámicos: Se implementó una función en el Front-End para limpiar el formato ISO de MySQL a formato legible (DD/MM/AAAA). También se añadió la instrucción COALESCE en el backend para autogenerar folios de respaldo si no se ingresa una factura física.

Control de Columnas Generadas: Se ajustó la consulta de inserción del servidor eliminando la columna subtotal. Esto evita errores de mutación en la base de datos, delegando el cálculo aritmético directamente a MySQL.

Bloqueo Temporal en Calendario: Se integró la restricción min en los campos de fecha de la interfaz. El sistema calcula el día actual, lo asigna por defecto y bloquea por completo la selección de días pasados tanto para la compra como para la entrega.

CRUD de Proveedores en MySQL: Se migraron las funciones de almacenamiento local a la base de datos, conectando el formulario directamente con la tabla proveedores.

Validación de Integridad en Borrado: Se implementó la captura del error 1451 de MySQL para impedir la eliminación física de un proveedor o producto si cuenta con registros activos en el historial de compras.

Conteo Dinámico de Productos: Se reestructuró la lectura de categorías mediante un LEFT JOIN hacia la tabla productos, permitiendo mostrar en la interfaz la cantidad exacta de artículos vinculados en tiempo real.

Mapeo del Formulario Modal: Se corrigieron los selectores en el script de categorías para capturar con precisión los inputs del modal (select.form-select), resolviendo los fallos al enviar peticiones POST y PUT.

Estrategia Inserción Segura (Tolerant-Inserts): El servidor implementa una secuencia asíncrona estructurada que testea múltiples variantes sintácticas para el campo tipo_alerta ('Critico', 'critico', 'Bajo', 'bajo'). Al capturar y aislar de forma individual cualquier excepción relacional por truncado (Error 1265), se garantiza que una discrepancia en MySQL Workbench jamás interrumpa la carga de la aplicación.

Disparador Transaccional (Trigger en Servidor): El endpoint de movimientos procesa las mermas, ajustes y salidas forzando un casteo numérico estricto para calcular de forma exacta el inventario final. Si la cantidad resultante desciende del límite establecido (stock_minimo), el backend inyecta de forma atómica la alerta correspondiente en la base de datos en tiempo real.

Resolución Automática de Existencias: Mediante una sentencia de actualización combinada con un JOIN entre las tablas de productos y alertas, el backend identifica si el stock de un artículo superó nuevamente su límite. En ese instante, cambia su estado en Workbench de forma automática (resuelta = 1) y registra la fecha exacta de solución.

Sincronización Reactiva por ID: Se reestructuró la comunicación asíncrona en el frontend eliminando selectores CSS genéricos que mantenían datos estáticos en la maqueta. La API inyecta las respuestas directamente sobre identificadores únicos por ID (dashTotalProductos, dashValorInventario, listaAlertasStock, listaMovimientosRecientes), dinamizando el panel al instante.

BASE
INTERFAZ
    PRIMER AVANCE DEL FRONT
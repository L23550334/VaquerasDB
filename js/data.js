// =============================================
// BASE DE DATOS LOCAL (LocalStorage)
// =============================================

const DB = {
    // Inicializar datos por defecto
    init() {
        if (!localStorage.getItem('productos')) {
            localStorage.setItem('productos', JSON.stringify(this.defaultProductos));
        }
        if (!localStorage.getItem('categorias')) {
            localStorage.setItem('categorias', JSON.stringify(this.defaultCategorias));
        }
        if (!localStorage.getItem('proveedores')) {
            localStorage.setItem('proveedores', JSON.stringify(this.defaultProveedores));
        }
        if (!localStorage.getItem('compras')) {
            localStorage.setItem('compras', JSON.stringify(this.defaultCompras));
        }
        if (!localStorage.getItem('movimientos')) {
            localStorage.setItem('movimientos', JSON.stringify(this.defaultMovimientos));
        }
    },

    // Datos por defecto
    defaultProductos: [
        { id: 1, nombre: 'Leche Entera 1L', codigo: '7501055900015', categoria: 'Lacteos', stock: 5, stockMin: 50, precio: 18.50, ubicacion: 'Pasillo 2, Anaquel A', estado: 'Activo', perecedero: true, frio: true },
        { id: 2, nombre: 'Azucar Refinada 1kg', codigo: '7501055900022', categoria: 'Abarrotes', stock: 8, stockMin: 100, precio: 28.00, ubicacion: 'Pasillo 1, Anaquel C', estado: 'Activo', perecedero: false, frio: false },
        { id: 3, nombre: 'Refresco Cola 600ml', codigo: '7501055900039', categoria: 'Bebidas', stock: 250, stockMin: 50, precio: 12.50, ubicacion: 'Pasillo 4, Anaquel B', estado: 'Activo', perecedero: false, frio: true },
        { id: 4, nombre: 'Jabon en Polvo 1kg', codigo: '7501055900046', categoria: 'Limpieza', stock: 85, stockMin: 30, precio: 45.00, ubicacion: 'Pasillo 6, Anaquel A', estado: 'Activo', perecedero: false, frio: false },
        { id: 5, nombre: 'Aceite Vegetal 900ml', codigo: '7501055900053', categoria: 'Abarrotes', stock: 25, stockMin: 40, precio: 35.00, ubicacion: 'Pasillo 1, Anaquel B', estado: 'Activo', perecedero: false, frio: false },
        { id: 6, nombre: 'Harina de Trigo 1kg', codigo: '7501055900060', categoria: 'Abarrotes', stock: 18, stockMin: 30, precio: 22.00, ubicacion: 'Pasillo 1, Anaquel D', estado: 'Activo', perecedero: false, frio: false },
        { id: 7, nombre: 'Yogurt Natural 1kg', codigo: '7501055900077', categoria: 'Lacteos', stock: 45, stockMin: 20, precio: 32.00, ubicacion: 'Pasillo 2, Anaquel B', estado: 'Activo', perecedero: true, frio: true },
        { id: 8, nombre: 'Detergente Liquido 1L', codigo: '7501055900084', categoria: 'Limpieza', stock: 60, stockMin: 25, precio: 55.00, ubicacion: 'Pasillo 6, Anaquel B', estado: 'Activo', perecedero: false, frio: false }
    ],

    defaultCategorias: [
        { id: 1, nombre: 'Lacteos', descripcion: 'Leche, quesos, yogurt', icono: 'bi-droplet', color: 'info', productos: 148 },
        { id: 2, nombre: 'Abarrotes', descripcion: 'Granos, aceites, enlatados', icono: 'bi-basket', color: 'warning', productos: 425 },
        { id: 3, nombre: 'Bebidas', descripcion: 'Refrescos, jugos, agua', icono: 'bi-cup-straw', color: 'primary', productos: 312 },
        { id: 4, nombre: 'Limpieza', descripcion: 'Jabones, detergentes', icono: 'bi-spray', color: 'success', productos: 187 },
        { id: 5, nombre: 'Cuidado Personal', descripcion: 'Higiene y belleza', icono: 'bi-heart-pulse', color: 'danger', productos: 98 },
        { id: 6, nombre: 'Congelados', descripcion: 'Helados, carnes, verduras', icono: 'bi-snow2', color: 'secondary', productos: 78 }
    ],

    defaultProveedores: [
        { id: 1, nombre: 'Distribuidora Lopez S.A.', rfc: 'DLO980521HK4', contacto: 'Juan Lopez Hernandez', telefono: '55 1234 5678', email: 'contacto@distribuidoralopez.com', direccion: 'Av. Industrial 234, Col. Centro', estado: 'Activo', iniciales: 'DL', color: 'primary' },
        { id: 2, nombre: 'Lacteos del Norte', rfc: 'LNO050315AB2', contacto: 'Maria Garcia Ruiz', telefono: '81 9876 5432', email: 'ventas@lacteosnorte.mx', direccion: 'Carr. Nacional Km 15, Monterrey', estado: 'Activo', iniciales: 'LN', color: 'info' },
        { id: 3, nombre: 'Abarrotes Mayoreo', rfc: 'AMA101023CD5', contacto: 'Carlos Mendoza Torres', telefono: '33 2468 1357', email: 'pedidos@abarrotesmayoreo.com', direccion: 'Blvd. Lopez Mateos 567, Guadalajara', estado: 'Activo', iniciales: 'AM', color: 'warning' },
        { id: 4, nombre: 'Bebidas Express', rfc: 'BEX150812JK9', contacto: 'Ana Martinez Solis', telefono: '55 7890 1234', email: 'info@bebidasexpress.mx', direccion: 'Calle Revolucion 89, CDMX', estado: 'Activo', iniciales: 'BE', color: 'success' }
    ],

    defaultCompras: [
        { id: 1, folio: 'FAC-001234', proveedor: 'Distribuidora Lopez S.A.', fecha: '2024-01-15', total: 8450.00, estatus: 'Recibida', productos: [{ nombre: 'Leche Entera 1L', cantidad: 100, precio: 18.50 }] },
        { id: 2, folio: 'FAC-001233', proveedor: 'Lacteos del Norte', fecha: '2024-01-14', total: 5200.00, estatus: 'Pendiente', productos: [{ nombre: 'Yogurt Natural 1kg', cantidad: 50, precio: 32.00 }] },
        { id: 3, folio: 'FAC-001232', proveedor: 'Abarrotes Mayoreo', fecha: '2024-01-12', total: 12800.00, estatus: 'Recibida', productos: [{ nombre: 'Azucar Refinada 1kg', cantidad: 200, precio: 28.00 }] },
        { id: 4, folio: 'FAC-001231', proveedor: 'Distribuidora Lopez S.A.', fecha: '2024-01-10', total: 3100.00, estatus: 'Cancelada', productos: [] },
        { id: 5, folio: 'FAC-001230', proveedor: 'Bebidas Express', fecha: '2024-01-08', total: 6750.00, estatus: 'Recibida', productos: [{ nombre: 'Refresco Cola 600ml', cantidad: 150, precio: 12.50 }] }
    ],

    defaultMovimientos: [
        { id: 1, fecha: '2024-01-15', hora: '10:30 AM', tipo: 'Entrada', producto: 'Leche Entera 1L', cantidad: 100, motivo: 'Compra a proveedor', usuario: 'Juan Lopez', iniciales: 'JL', color: 'primary' },
        { id: 2, fecha: '2024-01-15', hora: '09:15 AM', tipo: 'Merma', producto: 'Yogurt Natural 1kg', cantidad: -12, motivo: 'Producto caducado', usuario: 'Maria Garcia', iniciales: 'MG', color: 'info' },
        { id: 3, fecha: '2024-01-14', hora: '04:45 PM', tipo: 'Ajuste', producto: 'Refresco Cola 600ml', cantidad: 8, motivo: 'Conteo fisico', usuario: 'Carlos Mendoza', iniciales: 'CM', color: 'success' },
        { id: 4, fecha: '2024-01-14', hora: '02:20 PM', tipo: 'Salida', producto: 'Azucar Refinada 1kg', cantidad: -25, motivo: 'Venta mostrador', usuario: 'Ana Martinez', iniciales: 'AM', color: 'warning' },
        { id: 5, fecha: '2024-01-14', hora: '11:00 AM', tipo: 'Entrada', producto: 'Aceite Vegetal 900ml', cantidad: 50, motivo: 'Compra a proveedor', usuario: 'Juan Lopez', iniciales: 'JL', color: 'primary' }
    ],

    getAll(collection) {
        return JSON.parse(localStorage.getItem(collection)) || [];
    },

    getById(collection, id) {
        const items = this.getAll(collection);
        return items.find(item => item.id === id);
    },

    add(collection, item) {
        const items = this.getAll(collection);
        item.id = items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
        items.push(item);
        localStorage.setItem(collection, JSON.stringify(items));
        return item;
    },

    update(collection, id, data) {
        const items = this.getAll(collection);
        const index = items.findIndex(item => item.id === id);
        if (index !== -1) {
            items[index] = { ...items[index], ...data };
            localStorage.setItem(collection, JSON.stringify(items));
            return items[index];
        }
        return null;
    },

    delete(collection, id) {
        const items = this.getAll(collection);
        const filtered = items.filter(item => item.id !== id);
        localStorage.setItem(collection, JSON.stringify(filtered));
        return true;
    },

    search(collection, query, fields) {
        const items = this.getAll(collection);
        const lowerQuery = query.toLowerCase();
        return items.filter(item => 
            fields.some(field => 
                String(item[field]).toLowerCase().includes(lowerQuery)
            )
        );
    }
};

DB.init();

// =============================================
// UTILIDADES
// =============================================

const Utils = {
    formatCurrency(amount) {
        return new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN'
        }).format(amount);
    },

    // Obtener rol actual
    getRole() {
        return (sessionStorage.getItem('usuarioRol') || '').toString().toLowerCase();
    },

    // Comprobar permisos por acción y recurso
    can(action, resource) {
        const role = this.getRole();
        if (!role) return false;
        if (role === 'admin' || role === 'rol_admin' || role === 'administrador') return true;

        const catalogs = ['productos','categorias','proveedores','empleados','movimientos'];
        const flow = ['compras','detalle_compra','inventario','movimientos'];

        if (role === 'gerente' || role === 'rol_gerente') {
            if (action === 'delete') {
                return catalogs.includes(resource); // puede borrar en catálogos y movimientos
            }
            // crear/leer/actualizar en catálogos y flujos
            if (['create','read','update'].includes(action)) return true;
        }

        if (role === 'empleado' || role === 'rol_empleado') {
            if (action === 'delete') return false; // no puede borrar
            if (['create','read','update'].includes(action)) {
                return flow.includes(resource);
            }
        }

        return false;
    },

    formatDate(dateStr) {
        const parts = dateStr.split('-');
        if (parts.length === 3) {
            const year = parts[0];
            const month = parts[1];
            const day = parts[2];
            return `${day}/${month}/${year}`;
        }
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('es-MX', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    },

    showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toastContainer') || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-bg-${type} border-0 show`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    },

    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        container.style.zIndex = '1100';
        document.body.appendChild(container);
        return container;
    },

    confirm(message) {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.className = 'modal fade';
            modal.innerHTML = `
                <div class="modal-dialog modal-sm modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-header border-0">
                            <h6 class="modal-title">Confirmar</h6>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <p class="mb-0">${message}</p>
                        </div>
                        <div class="modal-footer border-0">
                            <button type="button" class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal">Cancelar</button>
                            <button type="button" class="btn btn-danger btn-sm" id="confirmBtn">Eliminar</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            
            const bsModal = new bootstrap.Modal(modal);
            bsModal.show();
            
            modal.querySelector('#confirmBtn').addEventListener('click', () => {
                bsModal.hide();
                resolve(true);
            });
            
            modal.addEventListener('hidden.bs.modal', () => {
                modal.remove();
                resolve(false);
            });
        });
    },

    // Esconde acciones del UI según rol
    applyRoleUI() {
        const role = this.getRole();
        if (!role) return;
        // Empleado no puede borrar: ocultar botones de eliminación
        if (role === 'empleado' || role === 'rol_empleado') {
            document.querySelectorAll('.btn-outline-danger').forEach(b => b.remove());
        }
        // Mostrar etiqueta de rol legible en la interfaz
        const rolMap = { 'admin': 'Admin', 'rol_admin': 'Admin', 'gerente': 'Gerente', 'rol_gerente': 'Gerente', 'empleado': 'Empleado', 'rol_empleado': 'Empleado' };
        const rolLabel = rolMap[role] || role;
        const txtRolSidebar = document.querySelector('small.d-block:not(.fw-bold)');
        if (txtRolSidebar) txtRolSidebar.textContent = rolLabel;
    },

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    getInitials(name) {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    },

    bloqueoActivo: null,

    apiHeaders(extra = {}) {
        return {
            'Content-Type': 'application/json',
            'X-Usuario-Id': sessionStorage.getItem('usuarioId') || '',
            'X-Usuario': sessionStorage.getItem('usuarioActivo') || '',
            ...extra
        };
    },

    async adquirirBloqueo(entidad, id) {
        const idNum = parseInt(id, 10);
        if (!idNum) return { ok: false, error: 'ID inválido' };

        if (this.bloqueoActivo && (this.bloqueoActivo.entidad !== entidad || this.bloqueoActivo.id !== idNum)) {
            await this.liberarBloqueo();
        }

        try {
            const response = await fetch(`http://localhost:3000/api/bloqueos/${entidad}/${idNum}`, {
                method: 'POST',
                headers: this.apiHeaders()
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                return { ok: false, error: data.error || 'No se pudo bloquear el registro' };
            }
            this.bloqueoActivo = { entidad, id: idNum };
            return { ok: true };
        } catch (e) {
            return { ok: false, error: 'Error de conexión al bloquear registro' };
        }
    },

    async liberarBloqueo(entidad, id) {
        const activo = entidad && id
            ? { entidad, id: parseInt(id, 10) }
            : this.bloqueoActivo;
        if (!activo?.id) return;

        try {
            await fetch(`http://localhost:3000/api/bloqueos/${activo.entidad}/${activo.id}`, {
                method: 'DELETE',
                headers: this.apiHeaders()
            });
        } catch (e) {
            console.warn('No se pudo liberar bloqueo', e);
        }

        if (!entidad || this.bloqueoActivo?.entidad === activo.entidad && this.bloqueoActivo?.id === activo.id) {
            this.bloqueoActivo = null;
        }
    },

    async fetchApi(url, options = {}) {
        const headers = this.apiHeaders(options.headers || {});
        const response = await fetch(url, { ...options, headers });
        if (response.status === 423) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.error || 'Registro en uso por otro usuario');
        }
        return response;
    }
};

// Actualizacion automatica del menu lateral en todo el sistema
document.addEventListener('DOMContentLoaded', () => {
    const usuarioLogueado = sessionStorage.getItem('usuarioActivo');
    const rolLogueado = sessionStorage.getItem('usuarioRol');

    if (usuarioLogueado) {
        const txtAdminSidebar = document.querySelector('small.d-block.fw-bold');
        const txtRolSidebar = document.querySelector('small.d-block:not(.fw-bold)');
        
        if (txtAdminSidebar) {
            txtAdminSidebar.textContent = usuarioLogueado.charAt(0).toUpperCase() + usuarioLogueado.slice(1);
        }
        if (txtRolSidebar && rolLogueado) {
            txtRolSidebar.textContent = rolLogueado;
        }
    }

    // Aplicar restricciones de UI por rol
    Utils.applyRoleUI();
});

// =============================================
// FUNCIÓN PARA CERRAR SESIÓN
// =============================================
function cerrarSesion() {
    Utils.confirm('¿Está seguro de que desea cerrar sesión?').then(confirmado => {
        if (confirmado) {
            sessionStorage.removeItem('usuarioActivo');
            sessionStorage.removeItem('usuarioRol');
            sessionStorage.removeItem('usuarioId');
            localStorage.removeItem('token');
            window.location.href = '/login.html';
        }
    });
}

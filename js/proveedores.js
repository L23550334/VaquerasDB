const ProveedoresModule = {
    editingId: null,

    init() {
        if (!Utils.can('create', 'proveedores')) {
            const addBtn = document.querySelector('button[data-bs-target="#proveedorModal"]');
            if (addBtn) addBtn.style.display = 'none';
        }
        this.loadProveedores();
        this.bindEvents();
    },

    bindEvents() {
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.search(e.target.value));
        }

        const saveBtn = document.querySelector('#proveedorModal .btn-primary');
        if (saveBtn) {
            saveBtn.replaceWith(saveBtn.cloneNode(true)); 
            document.querySelector('#proveedorModal .btn-primary').addEventListener('click', () => this.saveProveedor());
        }

        const modal = document.getElementById('proveedorModal');
        if (modal) {
            modal.addEventListener('hidden.bs.modal', () => this.resetForm());
        }
    },

    async loadProveedores() {
        try {
            const response = await fetch('http://localhost:3000/api/proveedores');
            if (!response.ok) throw new Error('Error HTTP');
            const proveedores = await response.json();
            this.renderCards(proveedores);
        } catch (error) {
            console.error(error);
            Utils.showToast('Fallo al recuperar listado de proveedores.', 'danger');
        }
    },

    renderCards(proveedores) {
        const container = document.querySelector('section .row.g-4');
        if (!container) return;

        if (proveedores.length === 0) {
            container.innerHTML = `<div class="col-12 text-center text-muted py-4">No hay proveedores registrados.</div>`;
            return;
        }

        const colors = ['primary', 'info', 'warning', 'success', 'danger', 'secondary'];

        container.innerHTML = proveedores.map((prov, index) => {
            const id = prov.id_proveedor;
            const iniciales = Utils.getInitials(prov.nombre || 'PV');
            const color = colors[index % colors.length]; 
            const estadoTexto = prov.activo === 1 ? 'Activo' : 'Inactivo';

            return `
                <div class="col-md-6 col-lg-4" data-id="${id}">
                    <div class="card border-0 shadow-sm h-100 provider-card">
                        <div class="card-body">
                            <div class="d-flex align-items-start mb-3">
                                <div class="provider-avatar bg-${color} text-white rounded-circle d-flex align-items-center justify-content-center me-3">
                                    ${iniciales}
                                </div>
                                <div class="flex-grow-1">
                                    <h6 class="mb-0 fw-semibold">${prov.nombre}</h6>
                                    <small class="text-muted">RFC: ${prov.rfc || 'S/R'}</small>
                                </div>
                                <span class="badge bg-${prov.activo === 1 ? 'success' : 'secondary'}-subtle text-${prov.activo === 1 ? 'success' : 'secondary'}">${estadoTexto}</span>
                            </div>
                            <div class="mb-2"><i class="bi bi-person text-muted me-2"></i><span class="small">${prov.contacto || 'Sin contacto'}</span></div>
                            <div class="mb-2"><i class="bi bi-telephone text-muted me-2"></i><span class="small">${prov.telefono || 'Sin teléfono'}</span></div>
                            <div class="mb-2"><i class="bi bi-envelope text-muted me-2"></i><span class="small">${prov.email || 'Sin correo'}</span></div>
                            <div class="mb-3"><i class="bi bi-geo-alt text-muted me-2"></i><span class="small">${prov.direccion || 'Sin dirección'}</span></div>
                            <div class="d-flex gap-2">
                                ${Utils.can('update', 'proveedores') ? `<button class="btn btn-sm btn-outline-primary flex-grow-1" onclick="ProveedoresModule.editProveedor(${id})"><i class="bi bi-pencil me-1"></i>Editar</button>` : ''}
                                <button class="btn btn-sm btn-outline-secondary" onclick="ProveedoresModule.createCompra(${id}, '${prov.nombre}')" title="Nueva compra"><i class="bi bi-cart-plus"></i></button>
                                ${Utils.can('delete', 'proveedores') ? `<button class="btn btn-sm btn-outline-danger" onclick="ProveedoresModule.deleteProveedor(${id})" title="Eliminar"><i class="bi bi-trash"></i></button>` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    async search(query) {
        if (!query.trim()) {
            this.loadProveedores();
            return;
        }
        try {
            const response = await fetch('http://localhost:3000/api/proveedores');
            const proveedores = await response.json();
            const lowerQuery = query.toLowerCase();
            
            const filtrados = proveedores.filter(prov => 
                prov.nombre.toLowerCase().includes(lowerQuery) ||
                (prov.rfc && prov.rfc.toLowerCase().includes(lowerQuery)) ||
                (prov.contacto && prov.contacto.toLowerCase().includes(lowerQuery))
            );
            this.renderCards(filtrados);
        } catch (error) {
            console.error(error);
        }
    },

    async saveProveedor() {
        if (!Utils.can(this.editingId ? 'update' : 'create', 'proveedores')) {
            Utils.showToast('No tiene permisos para guardar proveedores', 'warning');
            return;
        }

        const modal = document.getElementById('proveedorModal');
        const form = modal.querySelector('form');
        const inputs = form.querySelectorAll('input, textarea');

        const proveedorData = {
            nombre: inputs[0].value.trim(),
            rfc: inputs[1].value.trim().toUpperCase(),
            contacto: inputs[2].value.trim(),
            telefono: inputs[3].value.trim(),
            email: inputs[4].value.trim(),
            direccion: inputs[5].value.trim()
        };

        if (!proveedorData.nombre || !proveedorData.rfc) {
            Utils.showToast('Nombre y RFC requeridos.', 'warning');
            return;
        }

        try {
            const url = this.editingId ? `http://localhost:3000/api/proveedores/${this.editingId}` : 'http://localhost:3000/api/proveedores';
            const method = this.editingId ? 'PUT' : 'POST';

            const response = await Utils.fetchApi(url, {
                method: method,
                body: JSON.stringify(proveedorData)
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error);
            }

            Utils.showToast(this.editingId ? 'Registro modificado.' : 'Registro completado.', 'success');
            bootstrap.Modal.getInstance(modal).hide();
            this.loadProveedores();
        } catch (error) {
            console.error(error);
            Utils.showToast(error.message, 'danger');
        }
    },

    async editProveedor(id) {
        if (!Utils.can('update', 'proveedores')) {
            Utils.showToast('No tiene permisos para editar proveedores', 'warning');
            return;
        }

        const bloqueo = await Utils.adquirirBloqueo('proveedor', id);
        if (!bloqueo.ok) {
            Utils.showToast(bloqueo.error, 'warning');
            return;
        }

        this.editingId = id;
        try {
            const response = await fetch('http://localhost:3000/api/proveedores');
            const proveedores = await response.json();
            const proveedor = proveedores.find(p => p.id_proveedor === id);
            if (!proveedor) return;

            const modal = document.getElementById('proveedorModal');
            modal.querySelector('.modal-title').textContent = 'Editar Proveedor';
            const inputs = modal.querySelectorAll('form input, form textarea');

            inputs[0].value = proveedor.nombre || '';
            inputs[1].value = proveedor.rfc || '';
            inputs[2].value = proveedor.contacto || '';
            inputs[3].value = proveedor.telefono || '';
            inputs[4].value = proveedor.email || '';
            inputs[5].value = proveedor.direccion || '';

            (bootstrap.Modal.getInstance(modal) || new bootstrap.Modal(modal)).show();
        } catch (error) {
            console.error(error);
        }
    },

    createCompra(proveedorId, nombreProveedor) {
        sessionStorage.setItem('selectedProveedor', JSON.stringify({ id: proveedorId, nombre: nombreProveedor }));
        window.location.href = 'compras.html';
    },

    async deleteProveedor(id) {
        if (!Utils.can('delete', 'proveedores')) {
            Utils.showToast('No tiene permiso para eliminar proveedores.', 'warning');
            return;
        }
        const confirmed = await Utils.confirm('¿Desea eliminar este registro?');
        if (confirmed) {
            try {
                const response = await Utils.fetchApi(`http://localhost:3000/api/proveedores/${id}`, { method: 'DELETE' });
                if (!response.ok) {
                    const errData = await response.json();
                    throw new Error(errData.error);
                }
                Utils.showToast('Registro eliminado.', 'success');
                this.loadProveedores();
            } catch (error) {
                Utils.showToast(error.message, 'danger');
            }
        }
    },

    async resetForm() {
        if (this.editingId) {
            await Utils.liberarBloqueo('proveedor', this.editingId);
        }
        this.editingId = null;
        const modal = document.getElementById('proveedorModal');
        if (modal) {
            modal.querySelector('.modal-title').textContent = 'Nuevo Proveedor';
            modal.querySelector('form').reset();
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('#proveedorModal') || window.location.pathname.includes('proveedores')) {
        ProveedoresModule.init();
    }
});

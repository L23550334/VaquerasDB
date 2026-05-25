/* ==========================================================================
   Sistema de Inventario "Las Vaqueras" - Módulo de Categorías
   ========================================================================== */

const CategoriasModule = {
    editingId: null,

    init() {
        if (!Utils.can('create', 'categorias')) {
            const addBtn = document.querySelector('button[data-bs-target="#categoriaModal"]');
            if (addBtn) addBtn.style.display = 'none';
        }
        this.loadCategorias();
        this.bindEvents();
    },

    bindEvents() {
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.search(e.target.value));
        }

        const saveBtn = document.querySelector('#categoriaModal .btn-primary');
        if (saveBtn) {
            saveBtn.replaceWith(saveBtn.cloneNode(true));
            document.querySelector('#categoriaModal .btn-primary').addEventListener('click', () => this.saveCategoria());
        }

        const modal = document.getElementById('categoriaModal');
        if (modal) {
            modal.addEventListener('hidden.bs.modal', () => this.resetForm());
        }
    },

    async loadCategorias() {
        try {
            const response = await fetch('http://localhost:3000/api/categorias');
            if (!response.ok) throw new Error('Error de comunicación');
            const categorias = await response.json();
            this.renderCards(categorias);
        } catch (error) {
            console.error(error);
            Utils.showToast('Fallo al mapear el catálogo de categorías.', 'danger');
        }
    },

    renderCards(categorias) {
        const container = document.querySelector('.row.g-4');
        if (!container) return;

        if (categorias.length === 0) {
            container.innerHTML = `<div class="col-12 text-center text-muted py-4">No hay registros de categoría.</div>`;
            return;
        }

        const iconColors = {
            'bi-droplet': 'info', 'bi-basket': 'warning', 'bi-cup-straw': 'primary',
            'bi-spray': 'success', 'bi-heart-pulse': 'danger', 'bi-snow2': 'secondary'
        };

        container.innerHTML = categorias.map(cat => {
            const color = iconColors[cat.icono] || 'primary';
            return `
                <div class="col-md-6 col-lg-3" data-id="${cat.id}">
                    <div class="card border-0 shadow-sm h-100 category-card">
                        <div class="card-body text-center p-4">
                            <div class="category-icon bg-${color}-subtle rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                <i class="bi ${cat.icono || 'bi-tags'} text-${color} fs-3"></i>
                            </div>
                            <h6 class="fw-semibold mb-1">${cat.nombre}</h6>
                            <p class="text-muted small mb-3">${cat.descripcion || 'Sin descripción'}</p>
                            <span class="badge bg-light text-dark">${cat.productos} productos</span>
                        </div>
                        <div class="card-footer bg-transparent border-0 p-3 pt-0">
                            <div class="d-flex gap-2">
                                ${Utils.can('update', 'categorias') ? `<button class="btn btn-sm btn-outline-secondary flex-grow-1" onclick="CategoriasModule.editCategoria(${cat.id})"><i class="bi bi-pencil me-1"></i>Editar</button>` : ''}
                                ${Utils.can('delete', 'categorias') ? `<button class="btn btn-sm btn-outline-danger" onclick="CategoriasModule.deleteCategoria(${cat.id})"><i class="bi bi-trash"></i></button>` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    async search(query) {
        if (!query.trim()) {
            this.loadCategorias();
            return;
        }
        try {
            const response = await fetch('http://localhost:3000/api/categorias');
            const categorias = await response.json();
            const lowerQuery = query.toLowerCase();
            
            const filtradas = categorias.filter(cat => 
                cat.nombre.toLowerCase().includes(lowerQuery) ||
                (cat.descripcion && cat.descripcion.toLowerCase().includes(lowerQuery))
            );
            this.renderCards(filtradas);
        } catch (error) {
            console.error(error);
        }
    },

    async saveCategoria() {
        if (!Utils.can(this.editingId ? 'update' : 'create', 'categorias')) {
            Utils.showToast('No tiene permisos para guardar categorías', 'warning');
            return;
        }

        const modal = document.getElementById('categoriaModal');
        const form = modal.querySelector('form');
        
        const inputNombre = form.querySelector('input[placeholder="Ej: Lacteos"]');
        const txtDescripcion = form.querySelector('textarea[placeholder="Breve descripcion..."]');
        const selectIcono = form.querySelector('select.form-select');

        const nombre = inputNombre ? inputNombre.value.trim() : '';
        const descripcion = txtDescripcion ? txtDescripcion.value.trim() : '';
        const icono = selectIcono ? selectIcono.value : 'bi-tags';

        if (!nombre) {
            Utils.showToast('Por favor ingresa un nombre para la categoría', 'warning');
            return;
        }

        const categoryData = { nombre, descripcion, icono };

        try {
            const url = this.editingId ? `http://localhost:3000/api/categorias/${this.editingId}` : 'http://localhost:3000/api/categorias';
            const method = this.editingId ? 'PUT' : 'POST';

            const response = await Utils.fetchApi(url, {
                method: method,
                body: JSON.stringify(categoryData)
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Error al procesar la solicitud');
            }

            Utils.showToast(this.editingId ? 'Categoría actualizada correctamente' : 'Categoría agregada correctamente', 'success');
            bootstrap.Modal.getInstance(modal).hide();
            this.loadCategorias();
        } catch (error) {
            console.error(error);
            Utils.showToast(error.message || 'Error de conexión con el servidor', 'danger');
        }
    },

    async editCategoria(id) {
        if (!Utils.can('update', 'categorias')) {
            Utils.showToast('No tiene permisos para editar categorías', 'warning');
            return;
        }

        const bloqueo = await Utils.adquirirBloqueo('categoria', id);
        if (!bloqueo.ok) {
            Utils.showToast(bloqueo.error, 'warning');
            return;
        }

        this.editingId = id;
        try {
            const response = await fetch('http://localhost:3000/api/categorias');
            const categorias = await response.json();
            const cat = categorias.find(c => c.id === id);
            if (!cat) return;

            const modal = document.getElementById('categoriaModal');
            modal.querySelector('.modal-title').textContent = 'Editar Categoría';
            const form = modal.querySelector('form');

            const inputNombre = form.querySelector('input[placeholder="Ej: Lacteos"]');
            const txtDescripcion = form.querySelector('textarea[placeholder="Breve descripcion..."]');
            const selectIcono = form.querySelector('select.form-select');

            if (inputNombre) inputNombre.value = cat.nombre || '';
            if (txtDescripcion) txtDescripcion.value = cat.descripcion || '';
            if (selectIcono) selectIcono.value = cat.icono || 'bi-tags';

            (bootstrap.Modal.getInstance(modal) || new bootstrap.Modal(modal)).show();
        } catch (error) {
            console.error(error);
        }
    },

    async deleteCategoria(id) {
        if (!Utils.can('delete', 'categorias')) {
            Utils.showToast('No tiene permiso para eliminar categorías.', 'warning');
            return;
        }
        const confirmed = await Utils.confirm('¿Seguro que desea eliminar esta categoría?');
        if (confirmed) {
            try {
                const response = await Utils.fetchApi(`http://localhost:3000/api/categorias/${id}`, { method: 'DELETE' });
                if (!response.ok) {
                    const errData = await response.json();
                    throw new Error(errData.error);
                }
                Utils.showToast('Registro purgado.', 'success');
                this.loadCategorias();
            } catch (error) {
                Utils.showToast(error.message, 'danger');
            }
        }
    },

    async resetForm() {
        if (this.editingId) {
            await Utils.liberarBloqueo('categoria', this.editingId);
        }
        this.editingId = null;
        const modal = document.getElementById('categoriaModal');
        if (modal) {
            modal.querySelector('.modal-title').textContent = 'Nueva Categoría';
            modal.querySelector('form').reset();
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('#categoriaModal') || window.location.pathname.includes('categorias')) {
        CategoriasModule.init();
    }
});
/* ==========================================================================
   Sistema de Inventario "Las Vaqueras" - Módulo de Productos
   ========================================================================== */

const ProductosModule = {
    currentPage: 1,
    itemsPerPage: 10,
    allProducts: [],       
    filteredProducts: [],  
    editingId: null,

    init() {
        if (!Utils.can('create', 'productos')) {
            const addBtn = document.querySelector('button[data-bs-target="#productoModal"]');
            if (addBtn) addBtn.style.display = 'none';
        }
        this.loadProducts();
        this.loadCategoriesSelect();
        this.bindEvents();
    },

    // Escucha los eventos de botones, inputs y filtros superiores
    bindEvents() {
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.search(e.target.value));
        }

        const filterSearch = document.querySelector('.card-body .input-group input');
        if (filterSearch) {
            filterSearch.addEventListener('input', () => this.filterProducts());
        }

        // Evento para el filtro de categorías
        const categorySelect = document.getElementById('filtroCategoriaSelect');
        if (categorySelect) {
            categorySelect.addEventListener('change', () => this.filterProducts());
        }
        
        // Evento para el filtro de estado (Activo/Inactivo)
        const statusSelect = document.getElementById('filterEstado');
        if (statusSelect) {
            statusSelect.addEventListener('change', () => this.filterProducts());
        }

        const perecederoCheck = document.getElementById('perecedero');
        const frioCheck = document.getElementById('frio');
        
        if (perecederoCheck) {
            perecederoCheck.addEventListener('change', () => this.filterProducts());
        }
        if (frioCheck) {
            frioCheck.addEventListener('change', () => this.filterProducts());
        }

        const saveBtn = document.querySelector('#productoModal .btn-primary');
        if (saveBtn) {
            saveBtn.replaceWith(saveBtn.cloneNode(true)); 
            document.querySelector('#productoModal .btn-primary').addEventListener('click', () => this.saveProduct());
        }

        const modal = document.getElementById('productoModal');
        if (modal) {
            modal.addEventListener('hidden.bs.modal', () => this.resetForm());
        }
    },

    // Consulta la API para traer los productos desde MySQL
    async loadProducts() {
        try {
            const response = await fetch('http://localhost:3000/api/productos');
            if (!response.ok) throw new Error('Error de conexión');
            
            const productos = await response.json();
            this.allProducts = productos;
            this.filteredProducts = productos;
            
            this.renderTable(productos);
            this.updateStats(productos);
        } catch (error) {
            console.error(error);
            Utils.showToast('Error al cargar productos desde MySQL', 'danger');
        }
    },

    // Consume el endpoint de categorías y llena ambos menús desplegables
    async loadCategoriesSelect() {
        try {
            const response = await fetch('http://localhost:3000/api/categorias');
            const categoriasBD = await response.json();

            // Rellena el select interno del modal
            const modalSelect = document.getElementById('modalCategoriaSelect');
            if (modalSelect) {
                modalSelect.innerHTML = '<option value="">Seleccionar...</option>';
                categoriasBD.forEach(cat => {
                    modalSelect.innerHTML += `<option value="${cat.id_categoria}">${cat.nombre}</option>`;
                });
            }

            // CORRECCIÓN: Rellena dinámicamente el select de filtros superiores
            const filtroSelect = document.getElementById('filtroCategoriaSelect');
            if (filtroSelect) {
                const currentValue = filtroSelect.value;
                filtroSelect.innerHTML = '<option value="">Todas</option>';
                categoriasBD.forEach(cat => {
                    filtroSelect.innerHTML += `<option value="${cat.nombre}">${cat.nombre}</option>`;
                });
                filtroSelect.value = currentValue;
            }
        } catch (error) {
            console.error(error);
        }
    },

    // Genera las filas visuales de la tabla
    renderTable(productos) {
        const tbody = document.querySelector('table tbody');
        if (!tbody) return;

        if (productos.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No hay registros</td></tr>`;
            this.renderPagination(0);
            return;
        }

        const start = (this.currentPage - 1) * this.itemsPerPage;
        const end = start + this.itemsPerPage;
        const paginatedProducts = productos.slice(start, end);

        tbody.innerHTML = paginatedProducts.map(producto => {
            const stockClass = parseFloat(producto.stock) < parseFloat(producto.stockMin) ? 'text-danger' : 'text-success';
            const categoryColors = {
                'Lacteos': 'info', 'Abarrotes': 'warning', 'Bebidas': 'primary',
                'Limpieza': 'secondary', 'Cuidado Personal': 'danger', 'Congelados': 'secondary'
            };
            const catColor = categoryColors[producto.categoria] || 'secondary';

            return `
                <tr data-id="${producto.id}">
                    <td>
                        <div class="d-flex align-items-center">
                            <div class="product-thumb bg-light rounded me-3 d-flex align-items-center justify-content-center" style="width:40px; height:40px;">
                                <i class="bi bi-box text-muted"></i>
                            </div>
                            <div>
                                <p class="mb-0 fw-medium">${producto.nombre}</p>
                                <small class="text-muted">${producto.codigo || 'S/C'}</small>
                            </div>
                        </div>
                    </td>
                    <td><span class="badge bg-${catColor}-subtle text-${catColor}">${producto.categoria}</span></td>
                    <td>
                        <span class="${stockClass} fw-semibold">${producto.stock}</span>
                        <small class="text-muted">/ ${producto.stockMin} min</small>
                    </td>
                    <td>${Utils.formatCurrency(producto.precio)}</td>
                    <td>${producto.ubicacion || 'No asignada'}</td>
                    <td><span class="badge bg-${producto.estado === 'Activo' ? 'success' : 'secondary'}-subtle text-${producto.estado === 'Activo' ? 'success' : 'secondary'}">${producto.estado}</span></td>
                    <td class="text-end">
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-secondary" onclick="ProductosModule.viewProduct(${producto.id})" title="Ver"><i class="bi bi-eye"></i></button>
                            ${Utils.can('update', 'productos') ? `<button class="btn btn-outline-secondary" onclick="ProductosModule.editProduct(${producto.id})" title="Editar"><i class="bi bi-pencil"></i></button>` : ''}
                            ${Utils.can('delete', 'productos') ? `<button class="btn btn-outline-danger" onclick="ProductosModule.deleteProduct(${producto.id})" title="Eliminar"><i class="bi bi-trash"></i></button>` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(productos.length);
    },

    renderPagination(totalItems) {
        const totalPages = Math.ceil(totalItems / this.itemsPerPage) || 1;
        const paginationContainer = document.querySelector('.pagination');
        const paginationInfo = document.querySelector('.card-footer small');
        
        if (paginationInfo) {
            const start = totalItems === 0 ? 0 : (this.currentPage - 1) * this.itemsPerPage + 1;
            const end = Math.min(this.currentPage * this.itemsPerPage, totalItems);
            paginationInfo.textContent = `Mostrando ${start}-${end} de ${totalItems} productos`;
        }

        if (paginationContainer) {
            let html = `
                <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="ProductosModule.goToPage(${this.currentPage - 1}); return false;">Anterior</a>
                </li>
            `;

            for (let i = 1; i <= totalPages; i++) {
                html += `
                    <li class="page-item ${this.currentPage === i ? 'active' : ''}">
                        <a class="page-link" href="#" onclick="ProductosModule.goToPage(${i}); return false;">${i}</a>
                    </li>
                `;
            }

            html += `
                <li class="page-item ${this.currentPage === totalPages || totalItems === 0 ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="ProductosModule.goToPage(${this.currentPage + 1}); return false;">Siguiente</a>
                </li>
            `;

            paginationContainer.innerHTML = html;
        }
    },

    goToPage(page) {
        const totalPages = Math.ceil(this.filteredProducts.length / this.itemsPerPage);
        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.renderTable(this.filteredProducts);
        }
    },

    search(query) {
        const cleanQuery = query.trim().toLowerCase();
        if (!cleanQuery) {
            this.filteredProducts = this.allProducts;
        } else {
            this.filteredProducts = this.allProducts.filter(p => 
                p.nombre.toLowerCase().includes(cleanQuery) || 
                (p.codigo && p.codigo.toLowerCase().includes(cleanQuery))
            );
        }
        this.currentPage = 1;
        this.renderTable(this.filteredProducts);
    },

    // Realiza los filtros cruzados (Texto, Categoría, Estado y Checkboxes) en tiempo real
    filterProducts() {
        let productos = this.allProducts;
        
        const searchInput = document.querySelector('.card-body .input-group input');
        if (searchInput && searchInput.value.trim()) {
            const query = searchInput.value.toLowerCase();
            productos = productos.filter(p => 
                p.nombre.toLowerCase().includes(query) || 
                (p.codigo && p.codigo.toLowerCase().includes(query))
            );
        }

        const categoria = document.getElementById('filtroCategoriaSelect')?.value;
        if (categoria) {
            productos = productos.filter(p => p.categoria === categoria);
        }

        const estado = document.getElementById('filterEstado')?.value;
        if (estado === 'Activos') {
            productos = productos.filter(p => p.estado === 'Activo');
        } else if (estado === 'Inactivos') {
            productos = productos.filter(p => p.estado === 'Inactivo');
        }

        const perecedero = document.getElementById('perecedero')?.checked;
        if (perecedero) {
            productos = productos.filter(p => p.perecedero === 1 || p.perecedero === true);
        }

        const frio = document.getElementById('frio')?.checked;
        if (frio) {
            productos = productos.filter(p => p.frio === 1 || p.frio === true);
        }

        this.filteredProducts = productos;
        this.currentPage = 1;
        this.renderTable(productos);
    },

    // Envía los datos capturados del formulario a la API
    async saveProduct() {
        if (!Utils.can(this.editingId ? 'update' : 'create', 'productos')) {
            Utils.showToast('No tiene permisos para guardar productos', 'warning');
            return;
        }

        const modal = document.getElementById('productoModal');
        const form = modal.querySelector('form');
        const textInputs = form.querySelectorAll('input[type="text"], input[type="number"], textarea, select');
        const checkboxes = form.querySelectorAll('input[type="checkbox"]');
        
        const productoData = {
            nombre: document.getElementById('nombre')?.value.trim() || '',
            id_categoria: parseInt(document.getElementById('modalCategoriaSelect')?.value) || 1,
            descripcion: document.getElementById('descripcion')?.value.trim() || '',
            unidad_medida: document.getElementById('unidad_medida')?.value.trim() || 'pieza',
            contenido_neto: document.getElementById('contenido_neto')?.value.trim() || '',
            codigo_barras: document.getElementById('codigo_barras')?.value.trim() || '',
            stock_actual: parseInt(document.getElementById('stock_actual')?.value) || 0,
            stock_minimo: parseInt(document.getElementById('stock_minimo')?.value) || 0,
            stock_maximo: parseInt(document.getElementById('stock_maximo')?.value) || 0,
            precio_costo: parseFloat(document.getElementById('precio_costo')?.value) || 0,
            ubicacion: document.getElementById('ubicacion')?.value.trim() || '',
            requiere_frio: document.getElementById('requiereFrio')?.checked ? 1 : 0,
            perecedero: document.getElementById('perecederoCheck')?.checked ? 1 : 0,
            activo: document.getElementById('activoCheck')?.checked ? 'Activo' : 'Inactivo'
        };

        if (!productoData.nombre) {
            Utils.showToast('Por favor completa el nombre', 'warning');
            return;
        }

        try {
            const url = this.editingId 
                ? `http://localhost:3000/api/productos/${this.editingId}`
                : 'http://localhost:3000/api/productos';
                
            const method = this.editingId ? 'PUT' : 'POST';

            const response = await Utils.fetchApi(url, {
                method: method,
                body: JSON.stringify(productoData)
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error || 'Error al guardar');
            }

            Utils.showToast(this.editingId ? 'Producto actualizado' : 'Producto creado', 'success');
            bootstrap.Modal.getInstance(modal).hide();
            this.loadProducts();
        } catch (error) {
            console.error(error);
            Utils.showToast(error.message || 'Error al guardar en la base de datos', 'danger');
        }
    },

    // Extrae los datos almacenados para pintarlos en el formulario al editar
    async editProduct(id) {
        if (!Utils.can('update', 'productos')) {
            Utils.showToast('No tiene permisos para editar productos', 'warning');
            return;
        }

        const bloqueo = await Utils.adquirirBloqueo('producto', id);
        if (!bloqueo.ok) {
            Utils.showToast(bloqueo.error, 'warning');
            return;
        }

        this.editingId = id;
        const producto = this.allProducts.find(p => p.id === id);
        if (!producto) return;

        const modal = document.getElementById('productoModal');
        modal.querySelector('.modal-title').textContent = 'Editar Producto';

        const inputNombre = document.getElementById('nombre');
        if (inputNombre) inputNombre.value = producto.nombre || '';

        const selectCat = document.getElementById('modalCategoriaSelect');
        if (selectCat) {
            const option = Array.from(selectCat.options).find(opt => opt.text === producto.categoria);
            if (option) selectCat.value = option.value;
        }

        const inputDesc = document.getElementById('descripcion');
        if (inputDesc) inputDesc.value = producto.descripcion || '';

        const inputUnidad = document.getElementById('unidad_medida');
        if (inputUnidad) inputUnidad.value = producto.unidad_medida || producto.unidadMedida || 'pieza';

        const inputNeto = document.getElementById('contenido_neto');
        if (inputNeto) inputNeto.value = producto.contenido_neto || producto.contenidoNeto || '';

        const inputCodigo = document.getElementById('codigo_barras');
        if (inputCodigo) inputCodigo.value = producto.codigo || producto.codigo_barras || '';

        const inputStock = document.getElementById('stock_actual');
        if (inputStock) inputStock.value = producto.stock || producto.stock_actual || 0;

        const inputMin = document.getElementById('stock_minimo');
        if (inputMin) inputMin.value = producto.stockMin || producto.stock_minimo || 0;

        const inputMax = document.getElementById('stock_maximo');
        if (inputMax) inputMax.value = producto.stockMax || producto.stock_maximo || producto.stock_max || 0;

        const inputPrecio = document.getElementById('precio_costo');
        if (inputPrecio) inputPrecio.value = producto.precio || producto.precio_costo || 0;

        const inputUbica = document.getElementById('ubicacion');
        if (inputUbica) inputUbica.value = producto.ubicacion || '';
        
        const checkFrio = document.getElementById('requiereFrio');
        if (checkFrio) checkFrio.checked = producto.frio === 1 || producto.frio === true;

        const checkPerecedero = document.getElementById('perecederoCheck');
        if (checkPerecedero) checkPerecedero.checked = producto.perecedero === 1 || producto.perecedero === true;

        const checkActivo = document.getElementById('activoCheck');
        if (checkActivo) checkActivo.checked = producto.estado === 'Activo' || producto.activo === 'Activo';

        const bsModal = bootstrap.Modal.getInstance(modal) || new bootstrap.Modal(modal);
        bsModal.show();
    },

    viewProduct(id) {
        const producto = this.allProducts.find(p => p.id === id);
        if (!producto) return;

        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header border-0">
                        <h5 class="modal-title fw-semibold">Detalles del Producto</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="text-center mb-4">
                            <div class="product-thumb bg-light rounded mx-auto mb-3 d-flex align-items-center justify-content-center" style="width:80px;height:80px;">
                                <i class="bi bi-box text-muted fs-1"></i>
                            </div>
                            <h5 class="mb-1">${producto.nombre}</h5>
                            <span class="badge bg-primary">${producto.categoria}</span>
                        </div>
                        <div class="row g-3">
                            <div class="col-6">
                                <small class="text-muted d-block">Código</small>
                                <span class="fw-medium">${producto.codigo || 'S/C'}</span>
                            </div>
                            <div class="col-6">
                                <small class="text-muted d-block">Precio</small>
                                <span class="fw-medium">${Utils.formatCurrency(producto.precio)}</span>
                            </div>
                            <div class="col-6">
                                <small class="text-muted d-block">Stock Actual</small>
                                <span class="fw-medium">${producto.stock}</span>
                            </div>
                            <div class="col-6">
                                <small class="text-muted d-block">Stock Mínimo</small>
                                <span class="fw-medium">${producto.stockMin}</span>
                            </div>
                            <div class="col-12">
                                <small class="text-muted d-block">Ubicación</small>
                                <span class="fw-medium">${producto.ubicacion || 'No asignada'}</span>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer border-0">
                        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cerrar</button>
                        ${Utils.can('update', 'productos') ? `<button type="button" class="btn btn-primary" onclick="ProductosModule.editProduct(${id}); bootstrap.Modal.getInstance(this.closest('.modal')).hide();">Editar</button>` : ''}
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
        modal.addEventListener('hidden.bs.modal', () => modal.remove());
    },

    async deleteProduct(id) {
        if (!Utils.can('delete', 'productos')) {
            Utils.showToast('No tiene permiso para eliminar productos.', 'warning');
            return;
        }
        const confirmed = await Utils.confirm('¿Estás seguro de eliminar este producto?');
        if (confirmed) {
            try {
                const response = await Utils.fetchApi(`http://localhost:3000/api/productos/${id}`, {
                    method: 'DELETE'
                });
                if (!response.ok) {
                    const errData = await response.json();
                    throw new Error(errData.error || 'No se pudo eliminar');
                }

                Utils.showToast('Producto eliminado de MySQL', 'success');
                this.loadProducts();
            } catch (error) {
                console.error(error);
                Utils.showToast(error.message || 'Error al eliminar', 'danger');
            }
        }
    },

    async resetForm() {
        if (this.editingId) {
            await Utils.liberarBloqueo('producto', this.editingId);
        }
        this.editingId = null;
        const modal = document.getElementById('productoModal');
        if (modal) {
            modal.querySelector('.modal-title').textContent = 'Nuevo Producto';
            modal.querySelector('form').reset();
        }
    },

    updateStats(productos) {
        const totalProductos = productos.length;
        const valorTotal = productos.reduce((sum, p) => sum + (p.stock * p.precio), 0);

        const statElements = document.querySelectorAll('.stat-card h3');
        if (statElements.length >= 2) {
            statElements[0].textContent = totalProductos.toLocaleString();
            statElements[1].textContent = Utils.formatCurrency(valorTotal);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('#productoModal') || window.location.pathname.includes('productos')) {
        ProductosModule.init();
    }
});

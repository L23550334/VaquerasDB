/* ==========================================================================
   Sistema de Inventario "Las Vaqueras" - Módulo de Movimientos (Validado)
   ========================================================================== */

const MovimientosModule = {
    currentPage: 1,
    itemsPerPage: 10,
    filteredMovimientos: [],

    init() {
        this.loadMovimientos();
        this.loadProductosSelect();
        this.bindEvents();
    },

    bindEvents() {
        // 1. ASIGNACIÓN ASISTIDA DE IDENTIFICADORES PARA FILTROS SUPERIORES
        // Buscamos el select de la barra de filtros usando la estructura de la sección
        const contenedorFiltros = document.querySelector('section .card-body');
        if (contenedorFiltros) {
            const tipoSelect = contenedorFiltros.querySelector('select');
            if (tipoSelect) tipoSelect.id = 'filterTipo';

            const inputsFecha = contenedorFiltros.querySelectorAll('input[type="date"]');
            if (inputsFecha[0]) inputsFecha[0].id = 'filterFechaInicio';
            if (inputsFecha[1]) inputsFecha[1].id = 'filterFechaFin';
        }

        // Evento de escucha para el cambio jerárquico del select de filtros
        const filterTipoElem = document.getElementById('filterTipo');
        if (filterTipoElem) {
            filterTipoElem.addEventListener('change', () => this.filterMovimientos());
        }

        // Botón manual de aplicar filtros
        const filterBtn = document.querySelector('section .card-body .btn-outline-primary');
        if (filterBtn) {
            filterBtn.addEventListener('click', () => this.filterMovimientos());
        }

        // Búsqueda global por texto
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.search(e.target.value));
        }

        // Botón de confirmación dentro del Modal
        const saveBtn = document.querySelector('#movimientoModal .btn-primary');
        if (saveBtn) {
            saveBtn.replaceWith(saveBtn.cloneNode(true)); 
            document.querySelector('#movimientoModal .btn-primary').addEventListener('click', () => this.saveMovimiento());
        }

        // Reinicio de campos al cerrar el modal
        const modal = document.getElementById('movimientoModal');
        if (modal) {
            modal.addEventListener('hidden.bs.modal', () => this.resetForm());
        }
    },

    async loadMovimientos() {
        try {
            const response = await fetch('http://localhost:3000/api/movimientos');
            if (!response.ok) throw new Error('Error HTTP');
            const movimientos = await response.json();
            this.filteredMovimientos = movimientos;
            this.renderTable(movimientos);
        } catch (error) {
            console.error(error);
            Utils.showToast('Fallo al recuperar la bitácora de movimientos.', 'danger');
        }
    },

    async loadProductosSelect() {
        try {
            const response = await fetch('http://localhost:3000/api/productos');
            const productos = await response.json();
            
            // Buscamos el select específico de productos usando su opción por defecto
            const modal = document.getElementById('movimientoModal');
            const selects = modal.querySelectorAll('select');
            
            // El de productos es el que contiene la opción de "Seleccionar producto..."
            let productoSelect = null;
            selects.forEach(sel => {
                if (sel.innerHTML.includes('producto') || sel.innerHTML.includes('Seleccionar')) {
                    productoSelect = sel;
                }
            });

            if (productoSelect) {
                productoSelect.innerHTML = '<option value="">Seleccionar producto...</option>';
                productos.forEach(prod => {
                    productoSelect.innerHTML += `<option value="${prod.id}">${prod.nombre}</option>`;
                });
                productoSelect.addEventListener('change', (e) => this.onProductoSeleccionado(e.target));
            }
        } catch (error) {
            console.error(error);
        }
    },

    renderTable(movimientos) {
        const tbody = document.querySelector('table tbody');
        if (!tbody) return;

        const start = (this.currentPage - 1) * this.itemsPerPage;
        const end = start + this.itemsPerPage;
        const paginatedMovimientos = movimientos.slice(start, end);

        const tipoColors = {
            'entrada': 'success', 'salida': 'secondary', 'ajuste': 'warning', 'merma': 'danger'
        };

        const avatarColors = ['primary', 'info', 'success', 'warning', 'danger', 'secondary'];

        tbody.innerHTML = paginatedMovimientos.map((mov, index) => {
            const tipoNormalizado = (mov.tipo || '').toLowerCase();
            const tipoColor = tipoColors[tipoNormalizado] || 'secondary';
            
            const cantidadClass = mov.cantidad >= 0 ? 'text-success' : 'text-danger';
            const cantidadPrefix = mov.cantidad >= 0 ? '+' : '';
            const iniciales = Utils.getInitials(mov.usuario || 'US');
            const color = avatarColors[index % avatarColors.length];

            let motivoLimpio = mov.motivo || 'Sin especificar';
            if (mov.motivo && (mov.motivo.startsWith('{') || mov.motivo.startsWith('['))) {
                try {
                    const jsonMotivo = JSON.parse(mov.motivo);
                    motivoLimpio = jsonMotivo.mensaje || jsonMotivo.motivo || motivoLimpio;
                } catch (e) {
                    console.error(error);
                }
            }

            return `
                <tr data-id="${mov.id}">
                    <td>
                        <div>
                            <p class="mb-0 small fw-medium">${Utils.formatDate(mov.fecha)}</p>
                            <small class="text-muted">${mov.hora}</small>
                        </div>
                    </td>
                    <td><span class="badge bg-${tipoColor} ${tipoNormalizado === 'ajuste' ? 'text-dark' : ''}">${mov.tipo}</span></td>
                    <td>${mov.producto}</td>
                    <td class="${cantidadClass} fw-semibold">${cantidadPrefix}${mov.cantidad}</td>
                    <td>${motivoLimpio}</td>
                    <td>
                        <div class="d-flex align-items-center">
                            <div class="avatar-sm bg-${color}-subtle text-${color} rounded-circle me-2 d-flex align-items-center justify-content-center">
                                <small>${iniciales}</small>
                            </div>
                            <span class="small">${mov.usuario || 'Sistema'}</span>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        this.renderPagination(movimientos.length);
    },

    renderPagination(totalItems) {
        const totalPages = Math.ceil(totalItems / this.itemsPerPage) || 1;
        const paginationContainer = document.querySelector('.pagination');
        const paginationInfo = document.querySelector('.card-footer small');
        
        if (paginationInfo) {
            const start = totalItems === 0 ? 0 : (this.currentPage - 1) * this.itemsPerPage + 1;
            const end = Math.min(this.currentPage * this.itemsPerPage, totalItems);
            paginationInfo.textContent = `Mostrando ${start}-${end} de ${totalItems} movimientos`;
        }

        if (paginationContainer) {
            let html = `
                <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="MovimientosModule.goToPage(${this.currentPage - 1}); return false;">Anterior</a>
                </li>
            `;

            for (let i = 1; i <= Math.min(totalPages, 5); i++) {
                html += `
                    <li class="page-item ${this.currentPage === i ? 'active' : ''}">
                        <a class="page-link" href="#" onclick="MovimientosModule.goToPage(${i}); return false;">${i}</a>
                    </li>
                `;
            }

            html += `
                <li class="page-item ${this.currentPage === totalPages || totalItems === 0 ? 'disabled' : ''}">
                    <a class="page-link" href="#" onclick="MovimientosModule.goToPage(${this.currentPage + 1}); return false;">Siguiente</a>
                </li>
            `;
            paginationContainer.innerHTML = html;
        }
    },

    goToPage(page) {
        const totalPages = Math.ceil(this.filteredMovimientos.length / this.itemsPerPage);
        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.renderTable(this.filteredMovimientos);
        }
    },

    async search(query) {
        if (!query.trim()) {
            this.loadMovimientos();
            return;
        }
        try {
            const response = await fetch('http://localhost:3000/api/movimientos');
            const movimientos = await response.json();
            const lowerQuery = query.toLowerCase();
            this.filteredMovimientos = movimientos.filter(m => 
                m.producto.toLowerCase().includes(lowerQuery) ||
                (m.motivo && m.motivo.toLowerCase().includes(lowerQuery))
            );
            this.currentPage = 1;
            this.renderTable(this.filteredMovimientos);
        } catch (error) {
            console.error(error);
        }
    },

    async filterMovimientos() {
        try {
            const response = await fetch('http://localhost:3000/api/movimientos');
            let movimientos = await response.json();
            
            const tipo = document.getElementById('filterTipo')?.value;
            // Validamos que no se filtre si la opción es "Todos" o está vacía
            if (tipo && tipo !== 'Todos' && tipo.trim() !== '') {
                movimientos = movimientos.filter(m => (m.tipo || '').toLowerCase() === tipo.toLowerCase());
            }

            const fechaInicio = document.getElementById('filterFechaInicio')?.value;
            if (fechaInicio) movimientos = movimientos.filter(m => m.fecha >= fechaInicio);

            const fechaFin = document.getElementById('filterFechaFin')?.value;
            if (fechaFin) movimientos = movimientos.filter(m => m.fecha <= fechaFin);

            this.filteredMovimientos = movimientos;
            this.currentPage = 1;
            this.renderTable(movimientos);
        } catch (error) {
            console.error(error);
        }
    },

    async saveMovimiento() {
        const modal = document.getElementById('movimientoModal');
        const form = modal.querySelector('form');
        
        // Mapeo explícito por exclusión para evitar cruce de índices
        const selects = form.querySelectorAll('select');
        let tipoSelect = null;
        let productoSelect = null;

        selects.forEach(sel => {
            if (sel.innerHTML.includes('producto') || sel.innerHTML.includes('Seleccionar')) {
                productoSelect = sel;
            } else {
                tipoSelect = sel; // El que contiene Entrada, Salida, Ajuste, Merma
            }
        });

        const cantidadInput = form.querySelector('input[type="number"]');
        const motivoInput = form.querySelector('textarea');

        const tipo = tipoSelect?.value;
        const productoId = productoSelect?.value;
        let cantidad = parseInt(cantidadInput?.value) || 0;
        const motivo = motivoInput?.value || '';

        if (!tipo || !productoId || cantidad === 0) {
            Utils.showToast('Por favor completa todos los campos con valores válidos', 'warning');
            return;
        }

        // Factor de conversión para salidas de almacén
        if (tipo === 'Salida' || tipo === 'Merma') {
            cantidad = -Math.abs(cantidad);
        }

        const movimientoPayload = { tipo, id_producto: parseInt(productoId), cantidad, motivo };

        try {
            const response = await Utils.fetchApi('http://localhost:3000/api/movimientos', {
                method: 'POST',
                body: JSON.stringify(movimientoPayload)
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Fallo al procesar el movimiento');
            }

            Utils.showToast('Movimiento registrado correctamente en MySQL', 'success');
            bootstrap.Modal.getInstance(modal).hide();
            this.loadMovimientos();
        } catch (error) {
            console.error(error);
            Utils.showToast(error.message, 'danger');
        }
    },

    async onProductoSeleccionado(selectEl) {
        const id = parseInt(selectEl?.value, 10);
        if (this.productoBloqueadoId && this.productoBloqueadoId !== id) {
            await Utils.liberarBloqueo('producto', this.productoBloqueadoId);
            this.productoBloqueadoId = null;
        }
        if (!id) return;

        const bloqueo = await Utils.adquirirBloqueo('producto', id);
        if (!bloqueo.ok) {
            Utils.showToast(bloqueo.error, 'warning');
            selectEl.value = '';
            return;
        }
        this.productoBloqueadoId = id;
    },

    async resetForm() {
        if (this.productoBloqueadoId) {
            await Utils.liberarBloqueo('producto', this.productoBloqueadoId);
            this.productoBloqueadoId = null;
        }
        const modal = document.getElementById('movimientoModal');
        if (modal) modal.querySelector('form').reset();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('#movimientoModal') || window.location.pathname.includes('movimientos')) {
        MovimientosModule.init();
    }
});

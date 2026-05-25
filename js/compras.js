/* ==========================================================================
   Sistema de Inventario "Las Vaqueras" - Módulo de Compras
   ========================================================================== */

const ComprasModule = {
    productosCompra: [], 
    
    init() {
        this.establecerFechaActual();
        this.loadProveedoresSelect();
        this.loadProductosSelect();
        this.loadCompras();
        this.bindEvents();
        this.checkSelectedProveedor();
    },

    bindEvents() {
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.searchCompras(e.target.value));
        }

        const historialSearch = document.querySelector('.card-header .input-group input');
        if (historialSearch) {
            historialSearch.addEventListener('input', (e) => this.searchCompras(e.target.value));
        }

        const searchBtn = document.querySelector('.card-header .input-group button');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                const input = document.querySelector('.card-header .input-group input');
                if (input) this.searchCompras(input.value);
            });
        }

        const addProductBtn = document.querySelector('button.btn-outline-primary.w-100');
        if (addProductBtn) {
            addProductBtn.addEventListener('click', () => this.addProductToList());
        }

        const submitBtn = document.querySelector('form button[type="submit"]');
        if (submitBtn) {
            submitBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.registrarCompra();
            });
        }
    },

    // Configura la fecha actual en los inputs y bloquea días pasados
    establecerFechaActual() {
        const fechaCompraInput = document.querySelector('input[type="date"]');
        const fechaEntregaInput = document.querySelectorAll('input[type="date"]')[1];
        
        const hoy = new Date();
        const yyyy = hoy.getFullYear();
        const mm = String(hoy.getMonth() + 1).padStart(2, '0');
        const dd = String(hoy.getDate()).padStart(2, '0');
        const fechaFormateada = `${yyyy}-${mm}-${dd}`;

        if (fechaCompraInput) {
            fechaCompraInput.value = fechaFormateada;
            fechaCompraInput.min = fechaFormateada; 
        }

        if (fechaEntregaInput) {
            fechaEntregaInput.min = fechaFormateada; 
            
            if (fechaCompraInput) {
                fechaCompraInput.addEventListener('change', (e) => {
                    fechaEntregaInput.min = e.target.value;
                });
            }
        }
    },

    // Limpia las cadenas ISO de MySQL para dejarlas en formato DD/MM/YYYY limpio
    formatearFechaLimpia(fechaRaw) {
        if (!fechaRaw) return 'S/F';
        const fechaBase = fechaRaw.includes('T') ? fechaRaw.split('T')[0] : fechaRaw;
        const partes = fechaBase.split('-'); 
        if (partes.length === 3) {
            return `${partes[2]}/${partes[1]}/${partes[0]}`;
        }
        return fechaRaw;
    },

    async loadProveedoresSelect() {
        try {
            const response = await fetch('http://localhost:3000/api/proveedores');
            if (!response.ok) throw new Error('Error al cargar proveedores');
            const proveedores = await response.json();

            const select = document.querySelector('form select');
            if (select) {
                select.innerHTML = '<option value="">Seleccionar proveedor...</option>';
                proveedores.forEach(prov => {
                    select.innerHTML += `<option value="${prov.id_proveedor || prov.id}">${prov.nombre}</option>`;
                });
            }
        } catch (error) {
            console.error(error);
        }
    },

    async loadProductosSelect() {
        try {
            const response = await fetch('http://localhost:3000/api/productos');
            if (!response.ok) throw new Error('Error al cargar productos');
            const productos = await response.json();

            const selects = document.querySelectorAll('form select');
            selects.forEach(select => {
                if (select.options[0]?.text.includes('producto') || select.options[0]?.text.includes('Buscar')) {
                    select.innerHTML = '<option value="">Buscar producto...</option>';
                    productos.forEach(prod => {
                        select.innerHTML += `<option value="${prod.id}">${prod.nombre}</option>`;
                    });
                }
            });
        } catch (error) {
            console.error(error);
        }
    },

    checkSelectedProveedor() {
        const selectedProveedor = sessionStorage.getItem('selectedProveedor');
        if (selectedProveedor) {
            const proveedor = JSON.parse(selectedProveedor);
            const select = document.querySelector('form select');
            if (select) {
                select.value = proveedor.id;
            }
            sessionStorage.removeItem('selectedProveedor');
        }
    },

    async loadCompras() {
        try {
            const response = await fetch('http://localhost:3000/api/compras');
            if (!response.ok) throw new Error('Error al obtener compras');
            const compras = await response.json();
            this.renderHistorial(compras);
        } catch (error) {
            console.error(error);
        }
    },

    renderHistorial(compras) {
        const tbody = document.querySelector('.table-responsive tbody');
        if (!tbody) return;

        tbody.innerHTML = compras.map(compra => {
            const statusColors = { 'recibida': 'success', 'pendiente': 'warning', 'Cancelada': 'danger' };
            const statusColor = statusColors[compra.estatus] || 'secondary';

            return `
                <tr data-id="${compra.id}">
                    <td class="fw-medium">${compra.folio}</td>
                    <td>${compra.proveedor}</td>
                    <td>${this.formatearFechaLimpia(compra.fecha)}</td>
                    <td class="fw-semibold">${Utils.formatCurrency(compra.total)}</td>
                    <td><span class="badge bg-${statusColor} ${compra.estatus === 'pendiente' ? 'text-dark' : ''}">${compra.estatus}</span></td>
                    <td>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-secondary" onclick="ComprasModule.viewCompra(${compra.id})" title="Ver detalles"><i class="bi bi-eye"></i></button>
                            ${compra.estatus === 'pendiente' ? `
                                <button class="btn btn-outline-success" onclick="ComprasModule.recibirCompra(${compra.id})" title="Marcar como recibida"><i class="bi bi-check-lg"></i></button>
                                <button class="btn btn-outline-danger" onclick="ComprasModule.cancelarCompra(${compra.id})" title="Cancelar"><i class="bi bi-x-lg"></i></button>
                            ` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },

    async searchCompras(query) {
        if (!query.trim()) {
            this.loadCompras();
            return;
        }
        try {
            const response = await fetch('http://localhost:3000/api/compras');
            const compras = await response.json();
            const lowerQuery = query.toLowerCase();
            const filtradas = compras.filter(c => 
                c.folio.toLowerCase().includes(lowerQuery) ||
                c.proveedor.toLowerCase().includes(lowerQuery)
            );
            this.renderHistorial(filtradas);
        } catch (error) {
            console.error(error);
        }
    },

    async addProductToList() {
        const form = document.querySelector('form');
        const productSelect = form.querySelectorAll('select')[1];
        const cantidadInput = form.querySelector('input[type="number"]');
        const precioInput = form.querySelectorAll('input[type="number"]')[1];
        const loteInput = form.querySelector('input[placeholder="LOT-XX"]');

        const productoId = productSelect?.value;
        const cantidad = parseInt(cantidadInput?.value) || 0;
        const precio = parseFloat(precioInput?.value) || 0;
        const lote = loteInput?.value || '';

        if (!productoId || cantidad <= 0 || precio <= 0) {
            Utils.showToast('Por favor completa los datos del producto', 'warning');
            return;
        }

        try {
            const response = await fetch(`http://localhost:3000/api/productos`);
            const productos = await response.json();
            const prodBD = productos.find(p => p.id === parseInt(productoId));

            if (!prodBD) return;

            this.productosCompra.push({
                id: productoId,
                nombre: prodBD.nombre,
                amount: cantidad,
                cantidad,
                precio,
                lote,
                subtotal: cantidad * precio
            });

            this.renderProductosList();

            if (productSelect) productSelect.value = '';
            if (cantidadInput) cantidadInput.value = '';
            if (precioInput) precioInput.value = '';
            if (loteInput) loteInput.value = '';
            Utils.showToast('Producto agregado a la lista', 'success');
        } catch (error) {
            console.error(error);
        }
    },

    renderProductosList() {
        const listContainer = document.querySelector('.bg-light.rounded.p-3');
        if (!listContainer) return;

        const total = this.productosCompra.reduce((sum, p) => sum + p.subtotal, 0);

        let html = '';
        this.productosCompra.forEach((prod, index) => {
            html += `
                <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                    <span class="small">${prod.nombre} x ${prod.cantidad}</span>
                    <div>
                        <span class="small fw-semibold me-2">${Utils.formatCurrency(prod.subtotal)}</span>
                        <button type="button" class="btn btn-sm btn-link text-danger p-0" onclick="ComprasModule.removeProduct(${index})">
                            <i class="bi bi-x"></i>
                        </button>
                    </div>
                </div>
            `;
        });

        html += `
            <div class="d-flex justify-content-between align-items-center pt-2">
                <span class="fw-semibold">Total:</span>
                <span class="fw-bold text-primary fs-5">${Utils.formatCurrency(total)}</span>
            </div>
        `;
        listContainer.innerHTML = html;
    },

    removeProduct(index) {
        this.productosCompra.splice(index, 1);
        this.renderProductosList();
    },

    async registrarCompra() {
        const form = document.querySelector('form');
        const proveedorSelect = form.querySelector('select');
        const fechaCompra = form.querySelector('input[type="date"]');
        const folioInput = form.querySelector('input[placeholder*="FAC"]');
        const notasInput = form.querySelector('textarea');

        const proveedorId = proveedorSelect?.value;
        if (!proveedorId) {
            Utils.showToast('Selecciona un proveedor', 'warning');
            return;
        }

        if (this.productosCompra.length === 0) {
            Utils.showToast('Agrega al menos un producto', 'warning');
            return;
        }

        const total = this.productosCompra.reduce((sum, p) => sum + p.subtotal, 0);
        const folioVenta = folioInput?.value || `FAC-${Date.now().toString().slice(-6)}`;

        const compraPayload = {
            folio: folioVenta,
            id_proveedor: parseInt(proveedorId),
            fecha: fechaCompra?.value || new Date().toISOString().split('T')[0],
            total,
            notas: notasInput?.value || '', // Sincronizado en español con el backend
            productos: this.productosCompra
        };

        try {
            const response = await fetch('http://localhost:3000/api/compras', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(compraPayload)
            });

            if (!response.ok) throw new Error('Error al registrar compra');

            Utils.showToast('Compra registrada correctamente en MySQL', 'success');
            
            form.reset();
            this.productosCompra = [];
            this.renderProductosList();
            this.establecerFechaActual(); 
            this.loadCompras();
        } catch (error) {
            console.error(error);
            Utils.showToast('Error al guardar la compra en el servidor', 'danger');
        }
    },

    async viewCompra(id) {
        try {
            const response = await fetch(`http://localhost:3000/api/compras/${id}`);
            if (!response.ok) throw new Error('No se pudo obtener detalles');
            const compra = await response.json();

            const modal = document.createElement('div');
            modal.className = 'modal fade';
            modal.innerHTML = `
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header border-0">
                            <h5 class="modal-title fw-semibold">Detalles de Compra</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="d-flex justify-content-between mb-3">
                                <div>
                                    <h6 class="mb-0">${compra.folio}</h6>
                                    <small class="text-muted">${compra.proveedor}</small>
                                </div>
                                <span class="badge bg-${compra.estatus === 'recibida' ? 'success' : compra.estatus === 'pendiente' ? 'warning' : 'danger'} h-fit">${compra.estatus}</span>
                            </div>
                            <div class="mb-3">
                                <small class="text-muted">Fecha:</small>
                                <span class="ms-2">${this.formatearFechaLimpia(compra.fecha)}</span>
                            </div>
                            <h6 class="mb-2">Productos:</h6>
                            <div class="bg-light rounded p-3">
                                ${compra.productos.map(p => `
                                    <div class="d-flex justify-content-between mb-2">
                                        <span class="small">${p.nombre} x ${p.cantidad}</span>
                                        <span class="small fw-semibold">${Utils.formatCurrency(p.cantidad * p.precio)}</span>
                                    </div>
                                `).join('')}
                                <hr>
                                <div class="d-flex justify-content-between">
                                    <span class="fw-semibold">Total:</span>
                                    <span class="fw-bold text-primary">${Utils.formatCurrency(compra.total)}</span>
                                </div>
                            </div>
                            ${compra.notas ? `<div class="mt-3"><small class="text-muted">Notas:</small><p class="mb-0 small">${compra.notas}</p></div>` : ''}
                        </div>
                        <div class="modal-footer border-0">
                            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cerrar</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            const bsModal = new bootstrap.Modal(modal);
            bsModal.show();
            modal.addEventListener('hidden.bs.modal', () => modal.remove());
        } catch (error) {
            console.error(error);
        }
    },

    async recibirCompra(id) {
        const bloqueo = await Utils.adquirirBloqueo('compra', id);
        if (!bloqueo.ok) {
            Utils.showToast(bloqueo.error, 'warning');
            return;
        }
        try {
            const response = await Utils.fetchApi(`http://localhost:3000/api/compras/${id}/recibir`, {
                method: 'PUT'
            });
            if (!response.ok) throw new Error('Error al actualizar estado');

            Utils.showToast('Compra marcada como recibida', 'success');
            this.loadCompras();
        } catch (error) {
            console.error(error);
            Utils.showToast(error.message || 'No se pudo procesar la entrega', 'danger');
        } finally {
            await Utils.liberarBloqueo('compra', id);
        }
    },

    async cancelarCompra(id) {
        const confirmed = await Utils.confirm('¿Estás seguro de cancelar esta compra?');
        if (!confirmed) return;

        const bloqueo = await Utils.adquirirBloqueo('compra', id);
        if (!bloqueo.ok) {
            Utils.showToast(bloqueo.error, 'warning');
            return;
        }

        try {
            const response = await Utils.fetchApi(`http://localhost:3000/api/compras/${id}/cancelar`, {
                method: 'PUT'
            });
            if (!response.ok) throw new Error('Error al cancelar');

            Utils.showToast('Compra cancelada correctamente', 'success');
            this.loadCompras();
        } catch (error) {
            console.error(error);
            Utils.showToast(error.message || 'No se pudo cancelar la orden', 'danger');
        } finally {
            await Utils.liberarBloqueo('compra', id);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('compras')) {
        ComprasModule.init();
    }
});
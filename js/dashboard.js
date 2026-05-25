/* ==========================================================================
   Sistema de Inventario "Las Vaqueras" - Módulo de Dashboard Dinámico
   ========================================================================== */

const DashboardModule = {
    init() {
        this.fetchDashboardData();
        // Sincronización automática del panel cada 30 segundos
        setInterval(() => this.fetchDashboardData(), 30000);
    },

    async fetchDashboardData() {
        try {
            const response = await fetch('http://localhost:3000/api/dashboard');
            if (!response.ok) throw new Error('Error al conectar con la API');
            const data = await response.json();
            
            this.renderCounters(data.totales);
            this.renderAlerts(data.alertas);
            this.renderRecentMovements(data.movimientos);
        } catch (error) {
            console.error("Error cargando el panel de control:", error);
        }
    },

    renderCounters(totales) {
        // Mapeo directo y seguro mediante selectores por ID únicos establecidos en el HTML
        const elemProductos = document.getElementById('dashTotalProductos');
        const elemValor = document.getElementById('dashValorInventario');
        const elemProveedores = document.getElementById('dashTotalProveedores');
        const elemAlertas = document.getElementById('dashAlertasActivas');

        if (elemProductos) elemProductos.textContent = totales.productos.toLocaleString();
        
        if (elemValor) {
            elemValor.textContent = '$' + parseFloat(totales.valorInventario).toLocaleString('es-MX', {
                minimumFractionDigits: 2, maximumFractionDigits: 2
            });
        }
        
        if (elemProveedores) elemProveedores.textContent = totales.proveedores.toLocaleString();
        if (elemAlertas) elemAlertas.textContent = totales.alertasActivas.toLocaleString();
    },

    renderAlerts(alertas) {
        const alertListContainer = document.getElementById('listaAlertasStock');
        if (!alertListContainer) return;

        if (alertas.length === 0) {
            alertListContainer.innerHTML = `<div class="text-center text-muted py-4">Al cien, no hay alertas de existencias bajas.</div>`;
            return;
        }

        alertListContainer.innerHTML = alertas.map(al => {
            const esCritico = (al.tipo || '').toLowerCase() === 'critico';
            const badgeClass = esCritico ? 'bg-danger' : 'bg-warning text-dark';
            const label = esCritico ? 'Crítico' : 'Bajo';

            return `
                <div class="d-flex align-items-center justify-content-between border-bottom py-3">
                    <div class="d-flex align-items-center">
                        <span class="badge ${badgeClass} me-3 px-2 py-1 small fw-semibold" style="min-width: 65px;">${label}</span>
                        <div>
                            <h6 class="mb-0 fw-semibold text-dark">${al.producto}</h6>
                            <small class="text-muted">Stock: <span class="fw-medium">${al.stock}</span> unidades (Mín: ${al.stockMin})</small>
                        </div>
                    </div>
                    <button class="btn btn-sm btn-outline-primary px-3" onclick="window.location.href='compras.html'">Reabastecer</button>
                </div>
            `;
        }).join('');
    },

    renderRecentMovements(movimientos) {
        const movementListContainer = document.getElementById('listaMovimientosRecientes');
        if (!movementListContainer) return;

        if (movimientos.length === 0) {
            movementListContainer.innerHTML = `<div class="text-center text-muted py-4">Sin movimientos recientes asentados.</div>`;
            return;
        }

        const iconConfig = {
            'entrada': { icon: 'bi-arrow-down-circle', color: 'success' },
            'salida': { icon: 'bi-arrow-up-circle', color: 'secondary' },
            'ajuste': { icon: 'bi-pencil-square', color: 'warning' },
            'merma': { icon: 'bi-trash', color: 'danger' }
        };

        movementListContainer.innerHTML = movimientos.map(mov => {
            const tipoLower = (mov.tipo || '').toLowerCase();
            const config = iconConfig[tipoLower] || { icon: 'bi-clock-history', color: 'primary' };
            
            // Limpieza y formateo del campo motivo por si viene estructurado en JSON
            let motivoTexto = mov.motivo || 'Movimiento de almacén';
            if (mov.motivo && mov.motivo.startsWith('{')) {
                try {
                    const parsed = JSON.parse(mov.motivo);
                    motivoTexto = parsed.mensaje || motivoTexto;
                } catch(e) {}
            }

            return `
                <div class="d-flex align-items-start border-bottom py-3">
                    <div class="avatar-sm bg-${config.color}-subtle text-${config.color} rounded-circle me-3 d-flex align-items-center justify-content-center" style="min-width: 40px; height: 40px;">
                        <i class="bi ${config.icon} fs-5"></i>
                    </div>
                    <div class="flex-grow-1">
                        <div class="d-flex justify-content-between align-items-center">
                            <h6 class="mb-0 fw-semibold text-dark" style="text-transform: capitalize;">${tipoLower} de mercancía</h6>
                            <small class="text-muted small">${mov.hora ? mov.hora.split(' ')[0] + ' ' + mov.hora.split(' ').slice(-1) : 'Reciente'}</small>
                        </div>
                        <p class="text-muted small mb-0 mt-1">${mov.cantidad} unidades - ${mov.producto}</p>
                        <small class="text-muted d-block" style="font-style: italic;">${motivoTexto}</small>
                    </div>
                </div>
            `;
        }).join('');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    DashboardModule.init();
});
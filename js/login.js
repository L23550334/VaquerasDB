/* ==========================================================================
   Sistema de Inventario "Las Vaqueras" - Lógica de Login
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault(); 

        const user = document.getElementById('username').value.trim();
        const pass = document.getElementById('password').value;

        if (!user || !pass) {
            mostrarError("Por favor, completa todos los campos.");
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuario: user, contrasena: pass })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Guardar usuario y rol en la sesion
                sessionStorage.setItem('usuarioActivo', data.usuario.username);
                sessionStorage.setItem('usuarioRol', (data.usuario.rol || 'admin').toString().toLowerCase());
                if (data.usuario.id) sessionStorage.setItem('usuarioId', data.usuario.id);
                if (data.usuario.nombre) sessionStorage.setItem('usuarioNombre', data.usuario.nombre);
                
                window.location.href = "index.html"; 
            } else {
                mostrarError(data.mensaje || "Usuario o contraseña incorrectos.");
            }

        } catch (error) {
            console.error('Error de conexión:', error);
            mostrarError("Error crítico: No se pudo conectar con el servidor backend.");
        }
    });
});

function mostrarError(mensaje) {
    const modal = document.getElementById('errorModal');
    const mensajeTexto = document.getElementById('errorMessage');
    
    if (modal && mensajeTexto) {
        mensajeTexto.innerText = mensaje;
        modal.style.display = 'flex'; 
    }
    document.getElementById('password').value = ""; 
}

function cerrarModal() {
    const modal = document.getElementById('errorModal');
    if (modal) modal.style.display = 'none';
}

window.onclick = function(event) {
    const modal = document.getElementById('errorModal');
    if (event.target == modal) cerrarModal();
}
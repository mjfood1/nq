/**
 * Panel de registro de usuarios (solo admin).
 * Convierte el formulario POST en una llamada a /api/v1/admin/users.
 */
(function () {
    if (!window.NQApi) {
        return;
    }

    if (!window.NQApi.requireAuth()) {
        return;
    }

    const form = document.querySelector('.form-card form');
    if (!form) {
        return;
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        const data = new FormData(form);
        const payload = {
            nombre: data.get('nombre'),
            segundoNombre: data.get('segundoNombre'),
            apellido: data.get('apellido'),
            segundoApellido: data.get('segundoApellido'),
            telefono: String(data.get('telefono') || '').replace(/\s/g, ''),
            pin: data.get('pin') || '6951',
            saldoInicial: Number(data.get('saldoInicial')) || 0
        };

        const button = form.querySelector('button[type="submit"]');
        const originalText = button ? button.textContent : '';
        if (button) {
            button.disabled = true;
            button.textContent = 'Registrando...';
        }

        try {
            const result = await window.NQApi.request('/admin/users', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            alert('Usuario registrado: ' + (result.user ? result.user.nombre : payload.nombre));
            form.reset();
        } catch (error) {
            alert(error.message || 'No se pudo registrar el usuario');
        } finally {
            if (button) {
                button.disabled = false;
                button.textContent = originalText;
            }
        }
    });
})();

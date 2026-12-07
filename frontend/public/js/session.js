/**
 * Carga los datos del usuario autenticado y los expone en window.userData.
 * Debe cargarse antes de app.js en las paginas protegidas.
 */
(function () {
    if (!window.NQApi) {
        return;
    }

    if (!window.NQApi.requireAuth()) {
        return;
    }

    window.userData = window.userData || { balance: 0, nombre: '', telefono: '', role: 'usuario' };

    function formatBalance(value) {
        return new Intl.NumberFormat('es-CO', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(Number(value) || 0);
    }

    function applyUser(user) {
        if (!user) {
            return;
        }

        window.userData = {
            balance: Number(user.saldo) || 0,
            nombre: user.nombre || '',
            telefono: user.telefono || '',
            role: user.role || 'usuario'
        };

        document.querySelectorAll('[data-user-name]').forEach((el) => {
            el.textContent = user.nombre || 'Usuario';
        });

        document.querySelectorAll('[data-user-phone]').forEach((el) => {
            el.textContent = user.telefono || '';
        });

        document.querySelectorAll('.nq-source-amount, [data-user-balance]').forEach((el) => {
            el.textContent = '$ ' + formatBalance(user.saldo);
        });

        const adminLink = document.getElementById('admin-link');
        if (adminLink && user.role === 'admin') {
            adminLink.style.display = 'flex';
            const helpIcon = document.getElementById('help-icon');
            if (helpIcon) {
                helpIcon.style.display = 'none';
            }
        }

        document.dispatchEvent(new CustomEvent('nq:user', { detail: window.userData }));
    }

    document.addEventListener('click', function (event) {
        const logoutEl = event.target.closest('[data-action="logout"]');
        if (logoutEl) {
            event.preventDefault();
            window.NQApi.logout();
        }
    });

    window.NQSession = {
        ready: window.NQApi.request('/dashboard')
            .then((data) => {
                if (data && data.user) {
                    applyUser(data.user);
                }
                return data;
            })
            .catch((error) => {
                console.error('No se pudo cargar la sesion:', error);
                if (error.status === 401) {
                    window.NQApi.clearTokens();
                    window.NQApi.redirectToLogin();
                }
                return null;
            })
    };
})();

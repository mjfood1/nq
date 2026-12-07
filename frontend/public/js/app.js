// Inicializar Lucide
lucide.createIcons();

// ============= SONIDO DE TRANSFERENCIA =============
const transferSound = new Audio('/assets/awo.mp3');
transferSound.preload = 'auto';

let transferSoundUnlocked = false;

// Desbloquea el audio con el primer toque/click para que luego pueda sonar
// sin que el navegador lo bloquee por políticas de autoplay.
function unlockTransferSound() {
    if (transferSoundUnlocked) return;
    transferSoundUnlocked = true;

    document.removeEventListener('click', unlockTransferSound);
    document.removeEventListener('touchstart', unlockTransferSound);

    transferSound.muted = true;
    const p = transferSound.play();
    if (p && p.then) {
        p.then(() => {
            transferSound.pause();
            transferSound.currentTime = 0;
            transferSound.muted = false;
        }).catch(() => {
            transferSound.muted = false;
        });
    } else {
        transferSound.muted = false;
    }
}

document.addEventListener('click', unlockTransferSound);
document.addEventListener('touchstart', unlockTransferSound);

function playTransferSound() {
    try {
        transferSound.pause();
        transferSound.currentTime = 0;
        transferSound.volume = 1;
        const p = transferSound.play();
        return p && p.then ? p : Promise.resolve();
    } catch (error) {
        return Promise.reject(error);
    }
}

// Reproduce el sonido y redirige al comprobante cuando termina
// (o después de 4s si el navegador no dispara "ended").
function playTransferSoundAndRedirect(url) {
    let redirected = false;

    const go = () => {
        if (redirected) return;
        redirected = true;
        window.location.href = url;
    };

    playTransferSound().then(() => {
        transferSound.addEventListener('ended', go, { once: true });
        setTimeout(go, 4000);
    }).catch(() => {
        go();
    });
}

// ============= BALANCE =============
function getBalance() {
    return Number(window.userData?.balance) || 0;
}

function getFormattedBalance() {
    return new Intl.NumberFormat("es-CO", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(getBalance());
}

// ============= ANUNCIOS DINAMICOS A PANTALLA COMPLETA =============
// El anuncio se muestra cada vez que el usuario entra a la app mientras
// siga activo en backend.json. Cerrarlo solo lo oculta en esa entrada.
const PROMO_SESSION_KEY = 'nq_promo_seen_session';
const PROMO_RESUME_MS = 30 * 1000;

let promoOverlay = null;
let promoTrack = null;
let promoDots = null;
let promoHiddenAt = 0;

function promoSeenThisSession() {
    try {
        return sessionStorage.getItem(PROMO_SESSION_KEY) === '1';
    } catch (error) {
        return false;
    }
}

function markPromoSeen() {
    try {
        sessionStorage.setItem(PROMO_SESSION_KEY, '1');
    } catch (error) {
        /* ignore */
    }
}

function clearPromoSeen() {
    try {
        sessionStorage.removeItem(PROMO_SESSION_KEY);
    } catch (error) {
        /* ignore */
    }
}

function removePromoOverlay() {
    if (promoOverlay && promoOverlay.parentNode) {
        promoOverlay.parentNode.removeChild(promoOverlay);
    }

    promoOverlay = null;
    promoTrack = null;
    promoDots = null;

    document.body.classList.remove('nq-promo-open');
}

function updatePromoDots() {
    if (!promoTrack || !promoDots) {
        return;
    }

    const index = Math.round(promoTrack.scrollTop / Math.max(promoTrack.clientHeight, 1));
    promoDots.querySelectorAll('.nq-promo-dot').forEach((dot, i) => {
        dot.classList.toggle('is-active', i === index);
    });
}

function buildPromoOverlay(announcements) {
    const overlay = document.createElement('div');
    overlay.className = 'nq-promo-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Anuncios');

    const close = document.createElement('button');
    close.className = 'nq-promo-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Cerrar anuncios');
    close.innerHTML = '&times;';
    close.addEventListener('click', removePromoOverlay);
    overlay.appendChild(close);

    const track = document.createElement('div');
    track.className = 'nq-promo-track';

    announcements.forEach((item) => {
        const slide = document.createElement('section');
        slide.className = 'nq-promo-slide';

        if (item.image) {
            const imageWrap = document.createElement('div');
            imageWrap.className = 'nq-promo-image-wrap';

            const image = document.createElement('img');
            image.className = 'nq-promo-image';
            image.src = item.image;
            image.alt = item.title || 'Anuncio';

            // La imagen tambien lleva al sitio del anuncio, si tiene URL.
            if (item.buttonUrl) {
                const imageLink = document.createElement('a');
                imageLink.className = 'nq-promo-image-link';
                imageLink.href = item.buttonUrl;
                imageLink.target = '_blank';
                imageLink.rel = 'noopener noreferrer';
                imageLink.appendChild(image);
                imageWrap.appendChild(imageLink);
            } else {
                imageWrap.appendChild(image);
            }

            slide.appendChild(imageWrap);
        }

        const body = document.createElement('div');
        body.className = 'nq-promo-body';

        if (item.title) {
            const title = document.createElement('h2');
            title.className = 'nq-promo-title';
            title.textContent = item.title;
            body.appendChild(title);
        }

        if (item.message) {
            const message = document.createElement('p');
            message.className = 'nq-promo-message';
            message.textContent = item.message;
            body.appendChild(message);
        }

        if (item.buttonUrl && item.buttonText) {
            const link = document.createElement('a');
            link.className = 'nq-promo-button';
            link.href = item.buttonUrl;
            link.textContent = item.buttonText;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            body.appendChild(link);
        }

        slide.appendChild(body);
        track.appendChild(slide);
    });

    overlay.appendChild(track);

    if (announcements.length > 1) {
        const dots = document.createElement('div');
        dots.className = 'nq-promo-dots';

        announcements.forEach((_, index) => {
            const dot = document.createElement('button');
            dot.className = 'nq-promo-dot' + (index === 0 ? ' is-active' : '');
            dot.type = 'button';
            dot.setAttribute('aria-label', 'Ver anuncio ' + (index + 1));
            dot.addEventListener('click', () => {
                track.scrollTo({ top: track.clientHeight * index, behavior: 'smooth' });
            });
            dots.appendChild(dot);
        });

        overlay.appendChild(dots);
        track.addEventListener('scroll', updatePromoDots, { passive: true });
    }

    return { overlay, track, dots: overlay.querySelector('.nq-promo-dots') };
}

function renderAnnouncements() {
    const container = document.getElementById('nq-announcements');

    if (!container || promoOverlay || promoSeenThisSession()) {
        return;
    }

    const announcements = window.NQApi && typeof window.NQApi.getAnnouncements === 'function'
        ? window.NQApi.getAnnouncements()
        : [];

    if (!announcements.length) {
        return;
    }

    const built = buildPromoOverlay(announcements);

    promoOverlay = built.overlay;
    promoTrack = built.track;
    promoDots = built.dots;

    document.body.appendChild(promoOverlay);
    document.body.classList.add('nq-promo-open');
    markPromoSeen();
}

document.addEventListener('DOMContentLoaded', async function () {
    if (window.NQSession && window.NQSession.ready) {
        try {
            await window.NQSession.ready;
        } catch (error) {
            /* ignore */
        }
    }

    renderAnnouncements();
});

document.addEventListener('nq:config', function () {
    const announcements = window.NQApi && typeof window.NQApi.getAnnouncements === 'function'
        ? window.NQApi.getAnnouncements()
        : [];

    // Si el administrador desactivo el anuncio, se cierra aunque ya este abierto.
    if (promoOverlay && !announcements.length) {
        removePromoOverlay();
        clearPromoSeen();
        return;
    }

    renderAnnouncements();
});

// Si el usuario sale de la app y vuelve despues de un rato, se considera
// una nueva entrada y el anuncio activo se muestra otra vez.
document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
        promoHiddenAt = Date.now();
        return;
    }

    if (document.visibilityState === 'visible' && promoHiddenAt) {
        const away = Date.now() - promoHiddenAt;
        promoHiddenAt = 0;

        if (away >= PROMO_RESUME_MS) {
            clearPromoSeen();
            renderAnnouncements();
        }
    }
});

let visible = false;

function toggleBalance() {
    visible = !visible;

    const balMain = document.getElementById("bal-main");
    const balTotal = document.getElementById("bal-total");
    const eyeBtn = document.getElementById("eye-btn");

    if (!balMain || !balTotal) return;

    if (visible) {
        balMain.innerText = getFormattedBalance();
        balTotal.innerText = getFormattedBalance();
        if (eyeBtn) eyeBtn.innerHTML = '<i data-lucide="eye-off" class="w-4 h-4"></i>';
    } else {
        balMain.innerText = "*****";
        balTotal.innerText = "*****";
        if (eyeBtn) eyeBtn.innerHTML = '<i data-lucide="eye" class="w-4 h-4"></i>';
    }
    lucide.createIcons();
}

document.addEventListener("DOMContentLoaded", function () {
    const balMain = document.getElementById("bal-main");
    const balTotal = document.getElementById("bal-total");
    
    if (balMain) balMain.innerText = "*****";
    if (balTotal) balTotal.innerText = "*****";
});

// ============= MODALES =============
function openMainModal() {
    const modal = document.getElementById("modal-main");
    if (modal) {
        modal.classList.add("show");
        document.body.style.overflow = "hidden";
    }
}

function closeMainModal() {
    const modal = document.getElementById("modal-main");
    if (modal) {
        modal.classList.remove("show");
        document.body.style.overflow = "";
    }
}

function openSendModal() {
    closeMainModal();
    const modal = document.getElementById("modal-send");
    if (modal) {
        modal.classList.add("show");
        document.body.style.overflow = "hidden";
    }
}
function openQrModal() {
    closeMainModal();
    const modal = document.getElementById("modal-qr");
    if (modal) {
        modal.classList.add("show");
        document.body.style.overflow = "hidden";
    }
}

function closeSendModal() {
    const modal = document.getElementById("modal-send");
    if (modal) {
        modal.classList.remove("show");
        document.body.style.overflow = "";
    }
}
function closeQrModal() {
    const modal = document.getElementById("modal-qr");
    if (modal) {
        modal.classList.remove("show");
        document.body.style.overflow = "";
    }
}

function openSendWallet() {
    closeSendModal();
    const view = document.getElementById('wallet-send-view');
    if (view) {
        view.classList.add('active');
        document.body.style.overflow = "hidden";
        
        const sourceBalance = document.getElementById('source-balance');
        if (sourceBalance) {
            sourceBalance.innerText = '$ ' + getFormattedBalance();
        }
        
        document.getElementById('send-form').reset();
        document.getElementById('input-phone').value = '';
        document.getElementById('input-amount').value = '';
        document.getElementById('input-msg').value = '';
        
        document.querySelectorAll('.nq-input-group').forEach(g => g.classList.remove('label-top'));
    }
}

function closeSendWallet() {
    const view = document.getElementById('wallet-send-view');
    if (view) {
        view.classList.remove('active');
        document.body.style.overflow = "";
    }
}
function closeSendBreb() {
    const view = document.getElementById('breb-send-view');
    if (view) {
        view.classList.remove('active');
        document.body.style.overflow = "";
    }
}

function closeConfirmModal() {
    document.getElementById('wallet-confirm-modal').classList.remove('show');
}

function closeCreateUserModal() {
    document.getElementById('wallet-create-user-modal').classList.remove('show');
    document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
}

document.addEventListener("DOMContentLoaded", function() {
    document.querySelectorAll(".modal-overlay, .nq-modal-overlay, .nq-modal-overlay-nq").forEach(overlay => {
        overlay.addEventListener("click", function (e) {
            if (e.target === this) {
                this.classList.remove("show", "active");
                document.body.style.overflow = "";
            }
        });
    });
});

// ============= FORMATEO DE MONEDA =============
const amountInput = document.getElementById('input-amount');
if (amountInput) {
    amountInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        
        if (value === '') {
            e.target.value = '';
            return;
        }
        
        const numberValue = parseInt(value, 10);
        e.target.value = new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            maximumFractionDigits: 0 
        }).format(numberValue).replace('$', '').trim();
    });
}

// ============= VALIDACIÓN TELÉFONO =============
async function showConfirmModal() {
    if (window.NQSession && window.NQSession.ready) {
        await window.NQSession.ready;
    }

    const phone = document.getElementById('input-phone').value.replace(/\s/g, '');
    const amount = document.getElementById('input-amount').value.replace(/[^\d]/g, '');
    const mensaje = document.getElementById('input-msg').value;
    
    if (phone.length !== 10 || !/^3\d{9}$/.test(phone)) {
        showToast('Ingresa un número de teléfono válido');
        return;
    }

    if (!amount) {
        showToast('Ingresa un valor a enviar');
        return;
    }

    const amountNumber = parseInt(amount, 10);

    if (amountNumber < 100) {
        showToast('El monto mínimo es $100');
        return;
    }

    if (amountNumber > window.userData.balance) {
        showToast('Saldo insuficiente');
        return;
    }

    buscarDestinatario(phone, amountNumber, mensaje);
}

// ============= VALIDACIÓN TELÉFONO EN TIEMPO REAL =============
document.addEventListener('DOMContentLoaded', () => {
    const phoneInput = document.getElementById('input-phone');
    const helperText = document.getElementById('phone-helper');

    if (phoneInput) {
        phoneInput.addEventListener('input', function (e) {
            let rawValue = e.target.value.replace(/\D/g, '');

            if (rawValue.length > 0 && rawValue[0] !== '3') {
                helperText.textContent = 'El número debe empezar por 3';
                helperText.classList.add('error');
                rawValue = rawValue.substring(0, 10);
            } else if (rawValue.length > 10) {
                helperText.textContent = 'El número no puede tener más de 10 dígitos';
                helperText.classList.add('error');
                rawValue = rawValue.substring(0, 10);
            } else {
                helperText.textContent = 'Revisa bien el número para enviarle a la persona correcta';
                helperText.classList.remove('error');
            }

            rawValue = rawValue.substring(0, 10);
            
            let formattedValue = "";
            
            if (rawValue.length > 6) {
                formattedValue = `${rawValue.slice(0, 3)} ${rawValue.slice(3, 6)} ${rawValue.slice(6)}`;
            } else if (rawValue.length > 3) {
                formattedValue = `${rawValue.slice(0, 3)} ${rawValue.slice(3)}`;
            } else {
                formattedValue = rawValue;
            }

            e.target.value = formattedValue;
        });

        phoneInput.addEventListener('blur', function() {
            let rawValue = this.value.replace(/\D/g, '');
            
            if (rawValue.length > 0 && rawValue.length < 10) {
                helperText.textContent = 'El número está incompleto';
                helperText.classList.add('error');
            }
        });
    }
});

// ============= FLOATING LABELS =============
function initFloatingLabels() {
    const inputGroups = document.querySelectorAll('.nq-input-group');
    
    inputGroups.forEach(group => {
        const input = group.querySelector('input, textarea');
        
        if (input) {
            if (input.value.trim() !== '') {
                group.classList.add('label-top');
            }
            
            input.addEventListener('input', function() {
                if (this.value.trim() !== '') {
                    group.classList.add('label-top');
                } else if (document.activeElement !== this) {
                    group.classList.remove('label-top');
                }
            });
            
            input.addEventListener('focus', function() {
                group.classList.add('label-top');
            });
            
            input.addEventListener('blur', function() {
                if (this.value.trim() === '') {
                    group.classList.remove('label-top');
                }
            });
        }
    });
}

document.addEventListener('DOMContentLoaded', initFloatingLabels);

// ============= VARIABLES GLOBALES =============
let pendingTransfer = null;

// ============= FUNCIONES DE TRANSFERENCIA =============
async function buscarDestinatario(telefono, monto, mensaje) {
    try {
        let data;

        try {
            data = await window.NQApi.request('/users/search', {
                method: 'POST',
                body: JSON.stringify({ telefono })
            });
        } catch (error) {
            if (error.status === 404) {
                data = { success: false };
            } else {
                throw error;
            }
        }

        if (data.success && data.user && data.user.nombre) {
            mostrarConfirmacionExistente(data.user, telefono, monto, mensaje);
        } else {
            pendingTransfer = { telefono, monto, mensaje };
            mostrarFormularioCreacion(telefono, monto, mensaje);
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al buscar el usuario');
    }
}

function mostrarConfirmacionExistente(usuario, telefono, monto, mensaje) {
    const formattedPhone = telefono.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
    
    const primerNombre = usuario.nombre || '';
    const primerApellido = usuario.apellido || '';
    
    const nombreEnmascarado = primerNombre.length <= 3 ? primerNombre : 
        primerNombre.substring(0, 3) + '*'.repeat(primerNombre.length - 3);
    const apellidoEnmascarado = primerApellido.length <= 3 ? primerApellido : 
        primerApellido.substring(0, 3) + '*'.repeat(primerApellido.length - 3);
    
    const nombreCompleto = `${nombreEnmascarado} ${apellidoEnmascarado}`;

    document.getElementById('conf-phone').innerText = formattedPhone;
    document.getElementById('conf-amount').innerText = new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    }).format(monto);
    document.getElementById('conf-name').innerText = nombreCompleto;
    
    document.getElementById('confirm-actions').innerHTML = `
      <button onclick="executeTransaction()" id="btn-confirm-send" class="nq-btn-primary">Enviar</button>
      <button onclick="closeConfirmModal()" class="nq-btn-outline">Corregir datos</button>
    `;

    window.transactionData = { telefonoDestino: telefono, monto, mensaje };
    document.getElementById('wallet-confirm-modal').classList.add('show');
}

function mostrarFormularioCreacion(telefono, monto, mensaje) {
    closeConfirmModal();
    
    pendingTransfer = { telefono, monto, mensaje };
    
    document.getElementById('new-user-phone').value = telefono.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
    document.getElementById('pending-amount').innerText = new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    }).format(monto);
    document.getElementById('pending-message').innerText = mensaje ? `"${mensaje}"` : 'Sin mensaje';
    
    document.getElementById('new-user-nombre').value = '';
    document.getElementById('new-user-segundoNombre').value = '';
    document.getElementById('new-user-apellido').value = '';
    document.getElementById('new-user-segundoApellido').value = '';
    
    document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
    
    document.getElementById('wallet-create-user-modal').classList.add('show');
}

async function createNewUser() {
    const nombre = document.getElementById('new-user-nombre').value.trim();
    const apellido = document.getElementById('new-user-apellido').value.trim();
    
    if (!nombre) {
        showToast('El primer nombre es obligatorio');
        document.getElementById('new-user-nombre').classList.add('error');
        return;
    }
    
    if (!apellido) {
        showToast('El primer apellido es obligatorio');
        document.getElementById('new-user-apellido').classList.add('error');
        return;
    }
    
    if (!pendingTransfer) {
        showToast('Error: Datos de transferencia no encontrados');
        return;
    }
    
    const btn = document.querySelector('#wallet-create-user-modal .bg-\\[\\#00A884\\]');
    const originalText = btn.innerText;
    
    btn.innerHTML = '<span class="loader"></span> Creando...';
    btn.disabled = true;
    
    try {
        const userData = {
            telefono: pendingTransfer.telefono,
            nombre: nombre,
            segundoNombre: document.getElementById('new-user-segundoNombre').value.trim() || '',
            apellido: apellido,
            segundoApellido: document.getElementById('new-user-segundoApellido').value.trim() || ''
        };
        
        const data = await window.NQApi.request('/users/transfer-recipient', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
        
        if (data.success) {
            closeCreateUserModal();
            
            window.transactionData = {
                telefonoDestino: pendingTransfer.telefono,
                monto: pendingTransfer.monto,
                mensaje: pendingTransfer.mensaje
            };
            
            showToast('✅ Usuario creado. Procesando transferencia...');
            await executeTransaction();
            pendingTransfer = null;
        } else {
            showToast(data.message || 'Error al crear el usuario');
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al crear el usuario');
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

async function performTransfer(transactionData) {
    const data = await window.NQApi.request('/transfers', {
        method: 'POST',
        body: JSON.stringify({
            telefonoDestino: transactionData.telefonoDestino,
            monto: transactionData.monto,
            mensaje: transactionData.mensaje || ''
        })
    });

    if (data.balance !== undefined && window.userData) {
        window.userData.balance = Number(data.balance);
    }

    const referencia = data.transfer && data.transfer.referencia;
    return '/comprobante.html?ref=' + encodeURIComponent(referencia || '') + '&origen=transferencia';
}

async function executeTransaction() {
    const btn = document.getElementById('btn-confirm-send');
    
    if (!btn) {
        return ejecutarTransferenciaDirecta();
    }
    
    const originalText = btn.innerText;
    
    if (!window.transactionData || !window.transactionData.telefonoDestino || !window.transactionData.monto) {
        showToast('Error: Datos de transacción incompletos');
        closeConfirmModal();
        return;
    }

    if (!navigator.onLine) {
        await savePendingTransaction(window.transactionData);
        closeConfirmModal();
        showToast('Transferencia guardada. Se procesará cuando tengas conexión');
        return;
    }

    btn.innerHTML = '<span class="loader"></span> Procesando...';
    btn.disabled = true;

    try {
        const redirectUrl = await performTransfer(window.transactionData);
        playTransferSoundAndRedirect(redirectUrl);
    } catch (error) {
        console.error('Error en executeTransaction:', error);
        
        if (!navigator.onLine) {
            await savePendingTransaction(window.transactionData);
            showToast('Transferencia guardada. Se procesará cuando tengas conexión');
        } else {
            showToast(error.message || 'Error al procesar la transferencia. Intenta de nuevo.');
        }
        
        btn.innerHTML = originalText;
        btn.disabled = false;
        closeConfirmModal();
    }
}

async function ejecutarTransferenciaDirecta() {
    if (!window.transactionData) return;

    try {
        const redirectUrl = await performTransfer(window.transactionData);
        playTransferSoundAndRedirect(redirectUrl);
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al procesar la transferencia');
    }
}

document.addEventListener('input', function(e) {
    if (e.target.classList.contains('error')) {
        e.target.classList.remove('error');
    }
});

// ============= TOAST =============
function showToast(message) {
    let toastContainer = document.querySelector('.toast-container');
    
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container';
        toastContainer.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 9999;
            text-align: center;
        `;
        document.body.appendChild(toastContainer);
    }
    
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.style.cssText = `
        background: #333;
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        margin-bottom: 10px;
        animation: slideIn 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        min-width: 200px;
    `;
    toast.textContent = message;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (toastContainer.contains(toast)) {
                toastContainer.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

// ============= SOPORTE OFFLINE =============
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

function updateOnlineStatus() {
    if (navigator.onLine) {
        document.body.classList.remove('offline-mode');
        showToast('Conexión restablecida');
        syncPendingTransactions();
    } else {
        document.body.classList.add('offline-mode');
        showToast('Modo sin conexión');
    }
}

async function savePendingTransaction(transactionData) {
    try {
        const pendingTransactions = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
        pendingTransactions.push({
            ...transactionData,
            timestamp: new Date().toISOString(),
            id: Date.now()
        });
        localStorage.setItem('pendingTransactions', JSON.stringify(pendingTransactions));
    } catch (error) {
        console.error('Error guardando transacción pendiente:', error);
    }
}

async function syncPendingTransactions() {
    if (!navigator.onLine) return;
    
    try {
        const pendingTransactions = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
        if (pendingTransactions.length === 0) return;
        
        for (const transaction of pendingTransactions) {
            try {
                await window.NQApi.request('/transfers', {
                    method: 'POST',
                    body: JSON.stringify({
                        telefonoDestino: transaction.telefonoDestino,
                        monto: transaction.monto,
                        mensaje: transaction.mensaje || ''
                    })
                });
                
                showToast('✅ Transferencia pendiente completada');
            } catch (error) {
                console.error('Error syncing transaction:', error);
            }
        }
        
        localStorage.removeItem('pendingTransactions');
    } catch (error) {
        console.error('Error syncing pending transactions:', error);
    }
}

// ============= QR SCANNER =============
let qrScannerActive = false;
let detectedQRData = null;
let currentCamera = 'environment';
let stream = null;
let scanInterval = null;
let qrActivoTransferencia = null;

function closeQRRegisterModal(tipo) {
    if (tipo === 'wallet') {
        document.getElementById('qr-register-wallet-modal').classList.remove('show');
    } else {
        document.getElementById('qr-register-breb-modal').classList.remove('show');
    }
}

async function procesarQRTransferencia(tipo) {
    let formData;
    
    if (tipo === 'wallet') {
        const nombre = document.getElementById('qr-wallet-nombre').value.trim();
        const monto = document.getElementById('qr-wallet-monto').value.replace(/[^\d]/g, '');
        const mensaje = document.getElementById('qr-wallet-mensaje').value;
        const qrData = document.getElementById('qr-wallet-code').value;
        
        if (!nombre) {
            showToast('El nombre es obligatorio');
            return;
        }
        
        if (!monto || parseInt(monto) < 100) {
            showToast('Ingresa un monto válido (mínimo $100)');
            return;
        }
        
        formData = {
            tipo: 'wallet',
            qrData,
            nombre,
            monto: parseInt(monto),
            mensaje,
            telefono: '00002'
        };
        
    } else {
        const nombre = document.getElementById('qr-breb-nombre').value.trim();
        const llave = document.getElementById('qr-breb-llave').value.trim();
        const banco = document.getElementById('qr-breb-banco').value.trim();
        const emisor = document.getElementById('qr-breb-emisor').value.trim();
        const monto = document.getElementById('qr-breb-monto').value.replace(/[^\d]/g, '');
        const mensaje = document.getElementById('qr-breb-mensaje').value;
        const qrData = document.getElementById('qr-breb-code').value;
        
        if (!nombre || !llave || !banco) {
            showToast('Completa todos los campos obligatorios');
            return;
        }
        
        if (!monto || parseInt(monto) < 100) {
            showToast('Ingresa un monto válido (mínimo $100)');
            return;
        }
        
        formData = {
            tipo: 'breb',
            qrData,
            nombre,
            llave,
            bancoDestino: banco,
            numeroEmisor: emisor,
            monto: parseInt(monto),
            mensaje
        };
    }
    
    closeQRRegisterModal(tipo);
    
    const btn = document.querySelector(`#qr-register-${tipo}-modal button.bg-\\[\\#00A884\\]`);
    const originalText = btn.innerText;
    btn.innerHTML = '<span class="loader"></span> Procesando...';
    btn.disabled = true;
    
    try {
        const registerData = await window.NQApi.request('/qr', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        
        if (!registerData.success) {
            showToast(registerData.message || 'Error al registrar QR');
            btn.innerHTML = originalText;
            btn.disabled = false;
            return;
        }
        
        const transferData = await window.NQApi.request('/transfers/qr', {
            method: 'POST',
            body: JSON.stringify({
                tipo: formData.tipo,
                monto: formData.monto,
                mensaje: formData.mensaje || '',
                qrId: registerData.qrId,
                ...(tipo === 'wallet' ? { telefono: '00002' } : {
                    llave: formData.llave,
                    bancoDestino: formData.bancoDestino,
                    numeroEmisor: formData.numeroEmisor
                })
            })
        });
        
        if (transferData.success) {
            if (transferData.balance !== undefined && window.userData) {
                window.userData.balance = Number(transferData.balance);
            }
            const referencia = transferData.transfer && transferData.transfer.referencia;
            showToast('✅ Transferencia exitosa');
            playTransferSoundAndRedirect('/comprobante-qr.html?ref=' + encodeURIComponent(referencia || '') + '&origen=transferencia');
        } else {
            showToast(transferData.error || 'Error en la transferencia');
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
        
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al procesar la transferencia');
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

function openQRScanner() {
    const modal = document.getElementById('qr-scanner-modal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    setTimeout(() => {
        startCamera();
    }, 300);
}

function closeQRScanner() {
    const modal = document.getElementById('qr-scanner-modal');
    modal.classList.remove('show');
    document.body.style.overflow = '';
    
    stopCamera();
    ocultarResultado();
    detectedQRData = null;
    qrScannerActive = false;
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => {
            track.stop();
        });
        stream = null;
    }
    
    if (scanInterval) {
        clearInterval(scanInterval);
        scanInterval = null;
    }
}

async function startCamera() {
    try {
        const video = document.getElementById('qr-video');
        if (!video) return;
        
        stopCamera();
        
        const constraints = {
            video: { 
                facingMode: currentCamera,
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        };
        
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = stream;
        video.setAttribute('playsinline', true);
        
        video.onloadedmetadata = () => {
            console.log('Video metadata cargada');
            video.play().then(() => {
                console.log('Video reproduciendo');
                console.log('Video dimensions después de play:', video.videoWidth, 'x', video.videoHeight);
                startScanning();
            }).catch(err => {
                console.error('Error al reproducir video:', err);
            });
        };
        
        const track = stream.getVideoTracks()[0];
        const capabilities = track.getCapabilities ? track.getCapabilities() : {};
        const flashBtn = document.getElementById('qr-flash-btn');
        if (capabilities.torch) {
            flashBtn.classList.remove('hidden');
        } else {
            flashBtn.classList.add('hidden');
        }
        
    } catch (error) {
        console.error('Error con la cámara:', error);

        let message = 'No se pudo acceder a la cámara';

        if (error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) {
            message = 'Permiso de cámara denegado. Actívalo en Ajustes > Apps > Billetera NQ > Permisos.';
        } else if (error && error.name === 'NotFoundError') {
            message = 'No se encontró una cámara en este dispositivo.';
        } else if (error && error.name === 'NotReadableError') {
            message = 'La cámara está siendo usada por otra aplicación.';
        }

        showToast(message);
        
        const panel = document.getElementById('qr-result-panel');
        const content = document.getElementById('qr-result-content');
        panel.classList.add('show');
        content.innerHTML = `
            <div class="text-center text-red-500 p-4">
                ${message}
            </div>
            <div class="qr-action-buttons">
                <button onclick="abrirGaleria()" class="qr-action-btn primary">
                    Seleccionar de galería
                </button>
                <button onclick="ocultarResultado()" class="qr-action-btn secondary">
                    Cerrar
                </button>
            </div>
        `;
    }
}

function startScanning() {
    const video = document.getElementById('qr-video');
    if (!video) {
        console.log('No se puede iniciar escaneo: video no encontrado');
        return;
    }
    
    console.log('Iniciando escaneo con requestAnimationFrame');
    qrScannerActive = true;
    
    function scan() {
        if (!qrScannerActive) return;
        
        if (!stream || video.readyState !== video.HAVE_ENOUGH_DATA || video.videoWidth === 0) {
            requestAnimationFrame(scan);
            return;
        }
        
        scanFrame();
        requestAnimationFrame(scan);
    }
    
    scan();
}

function scanFrame() {
    const video = document.getElementById('qr-video');
    if (!video) {
        console.log('Video no encontrado');
        return;
    }
    
    console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);
    
    if (video.videoWidth === 0 || video.videoHeight === 0) {
        console.log('Video no listo aún');
        return;
    }
    
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    try {
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        console.log('ImageData obtenido, tamaño:', imageData.data.length);
        
        const code = jsQR(imageData.data, canvas.width, canvas.height, {
            inversionAttempts: 'dontInvert'
        });
        
        if (code) {
            console.log('✅ QR Detectado:', code.data);
            if (navigator.vibrate) navigator.vibrate(200);
            
            qrScannerActive = false;
            if (scanInterval) {
                clearInterval(scanInterval);
                scanInterval = null;
            }
            
            handleQRDetected(code.data);
        } else {
            console.log('No se detectó QR en este frame');
        }
    } catch (error) {
        console.error('Error escaneando QR:', error);
    }
}

async function switchCamera() {
    currentCamera = currentCamera === 'environment' ? 'user' : 'environment';
    stopCamera();
    await startCamera();
}

async function toggleFlash() {
    if (!stream) return;
    
    try {
        const track = stream.getVideoTracks()[0];
        const capabilities = track.getCapabilities ? track.getCapabilities() : {};
        
        if (capabilities.torch) {
            flashEnabled = !flashEnabled;
            await track.applyConstraints({
                advanced: [{ torch: flashEnabled }]
            });
        }
    } catch (error) {
        console.error('Error con flash:', error);
    }
}

function abrirGaleria() {
    document.getElementById('qr-file-input').click();
}

document.getElementById('qr-file-input').addEventListener('change', async function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    console.log('Archivo seleccionado:', file.name);
    
    const panel = document.getElementById('qr-result-panel');
    const content = document.getElementById('qr-result-content');
    
    content.innerHTML = `
        <div class="qr-loading">
            <div class="qr-spinner"></div>
            <p>Procesando imagen...</p>
        </div>
    `;
    panel.classList.add('show');
    
    try {
        const imageUrl = URL.createObjectURL(file);
        const img = new Image();
        
        img.onload = function() {
            console.log('Imagen cargada, dimensiones:', img.width, 'x', img.height);
            
            const canvas = document.createElement('canvas');
            const maxSize = 800;
            let width = img.width;
            let height = img.height;
            
            if (width > maxSize || height > maxSize) {
                if (width > height) {
                    height = Math.round(height * (maxSize / width));
                    width = maxSize;
                } else {
                    width = Math.round(width * (maxSize / height));
                    height = maxSize;
                }
            }
            
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            
            try {
                const imageData = ctx.getImageData(0, 0, width, height);
                console.log('ImageData obtenido');
                
                const code = jsQR(imageData.data, width, height, {
                    inversionAttempts: 'dontInvert'
                });
                
                if (code) {
                    console.log('✅ QR encontrado en imagen:', code.data);
                    handleQRDetected(code.data);
                } else {
                    console.log('No se encontró QR en la imagen');
                    content.innerHTML = `
                        <div class="text-center text-red-500 p-4">
                            No se encontró ningún código QR en la imagen
                        </div>
                        <div class="qr-action-buttons">
                            <button onclick="ocultarResultado()" class="qr-action-btn secondary">
                                Cerrar
                            </button>
                            <button onclick="abrirGaleria()" class="qr-action-btn primary">
                                Intentar otra imagen
                            </button>
                        </div>
                    `;
                }
            } catch (error) {
                console.error('Error procesando imagen:', error);
                content.innerHTML = `
                    <div class="text-center text-red-500 p-4">
                        Error al procesar la imagen
                    </div>
                    <div class="qr-action-buttons">
                        <button onclick="ocultarResultado()" class="qr-action-btn secondary">
                            Cerrar
                        </button>
                    </div>
                `;
            }
            
            URL.revokeObjectURL(imageUrl);
        };
        
        img.onerror = function() {
            console.error('Error cargando imagen');
            content.innerHTML = `
                <div class="text-center text-red-500 p-4">
                    Error al cargar la imagen
                </div>
                <div class="qr-action-buttons">
                    <button onclick="ocultarResultado()" class="qr-action-btn secondary">
                        Cerrar
                    </button>
                </div>
            `;
            URL.revokeObjectURL(imageUrl);
        };
        
        img.src = imageUrl;
        
    } catch (error) {
        console.error('Error:', error);
        content.innerHTML = `
            <div class="text-center text-red-500 p-4">
                Error al procesar la imagen
            </div>
            <div class="qr-action-buttons">
                <button onclick="ocultarResultado()" class="qr-action-btn secondary">
                    Cerrar
                </button>
            </div>
        `;
    }
    
    e.target.value = '';
});

function mostrarLoading(mensaje = 'Procesando...') {
    const panel = document.getElementById('qr-result-panel');
    const content = document.getElementById('qr-result-content');
    
    content.innerHTML = `
        <div class="qr-loading">
            <div class="qr-spinner"></div>
            <p>${mensaje}</p>
        </div>
    `;
    
    panel.classList.add('show');
}

function ocultarLoading() {
    const panel = document.getElementById('qr-result-panel');
    panel.classList.remove('show');
}

async function handleQRDetected(qrData) {
    console.log('QR Detectado:', qrData);
    if (detectedQRData === qrData) return;
    detectedQRData = qrData;
    
    qrScannerActive = false;
    if (scanInterval) clearInterval(scanInterval);
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    mostrarLoaderGlobal();
    
    try {
        const data = await window.NQApi.request('/qr/search', {
            method: 'POST',
            body: JSON.stringify({ qrData })
        });
        
        ocultarLoaderGlobal();
        
        if (data.success) {
            if (data.registered) {
                qrActivoTransferencia = data.qr;
                abrirFormularioTransferenciaQR();
            } else {
                const panel = document.getElementById('qr-result-panel');
                panel.classList.add('show');
                mostrarOpcionesRegistro(qrData); 
            }
        } else {
            throw new Error(data.message || 'Error en el servidor');
        }
    } catch (error) {
        console.error('Error:', error);
        ocultarLoaderGlobal();
        showToast(error.message || 'Error al verificar QR. Intenta de nuevo.');
    }
}

function ocultarResultado() {
    const panel = document.getElementById('qr-result-panel');
    detectedQRData = null;
   
    const modal = document.getElementById('qr-scanner-modal');
    if (modal.classList.contains('show')) {
        console.log('Reiniciando escaneo...');
        
        if (scanInterval) {
            clearInterval(scanInterval);
            scanInterval = null;
        }
        
        startCamera();
    }
}

function mostrarQRRegistrado(qr, qrData) {
    const content = document.getElementById('qr-result-content');
    
    qrActivoTransferencia = qr; 
    
    let infoHTML = `
        <div class="bg-green-50 p-4 rounded-lg mb-4">
            <p class="font-semibold text-green-700 mb-2">✅ QR encontrado</p>
            <p class="text-sm mb-1"><span class="font-medium">Tipo:</span> ${qr.tipo === 'wallet' ? 'Wallet' : 'Bre-B'}</p>
            <p class="text-sm mb-1"><span class="font-medium">Destinatario:</span> ${qr.nombre}</p>
    `;
    
    if (qr.tipo === 'wallet') {
        infoHTML += `<p class="text-sm"><span class="font-medium">Teléfono:</span> 00002</p>`;
    } else {
        infoHTML += `
            <p class="text-sm mb-1"><span class="font-medium">Llave:</span> ${qr.brebData?.llave || ''}</p>
            <p class="text-sm"><span class="font-medium">Banco:</span> ${qr.brebData?.bancoDestino || ''}</p>
        `;
    }
    infoHTML += `</div>`;
    
    infoHTML += `
        <div class="qr-action-buttons">
            <button onclick="ocultarResultado()" class="qr-action-btn secondary">
                Seguir escaneando
            </button>
            <button onclick="abrirFormularioTransferenciaQR()" class="qr-action-btn primary">
                Transferir
            </button>
        </div>
    `;
    content.innerHTML = infoHTML;
}


function mostrarOpcionesRegistro(qrData) {
    const content = document.getElementById('qr-result-content');
    
    content.innerHTML = `
        <div class="bg-yellow-50 p-4 rounded-lg mb-4">
            <p class="font-semibold text-yellow-700 mb-2">📱 QR no registrado</p>
            <p class="text-sm">Selecciona el tipo de QR para registrarlo:</p>
        </div>
        <div class="grid grid-cols-2 gap-3">
            <button onclick="abrirRegistroQR('wallet', '${qrData}')" 
                    class="p-4 bg-[#00A884] text-white rounded-xl font-semibold hover:bg-[#008f6f] transition-colors">
                Wallet
            </button>
            <button onclick="abrirRegistroQR('breb', '${qrData}')" 
                    class="p-4 bg-[#0047AB] text-white rounded-xl font-semibold hover:bg-[#003580] transition-colors">
                Bre-B
            </button>
        </div>
        <div class="mt-3">
            <button onclick="ocultarResultado()" class="w-full p-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors">
                Cancelar
            </button>
        </div>
    `;
    
    console.log('Panel actualizado con opciones de registro');
}

function mostrarOpcionesRegistro(qrData) {
    const content = document.getElementById('qr-result-content');
    
    content.innerHTML = `
        <div class="bg-yellow-50 p-4 rounded-lg mb-4">
            <p class="font-semibold text-yellow-700 mb-2">📱 QR no registrado</p>
            <p class="text-sm">Selecciona el tipo de QR para registrarlo:</p>
        </div>
        <div class="grid grid-cols-2 gap-3">
            <button onclick="abrirRegistroQR('wallet', '${qrData}')" 
                    class="p-4 bg-[#00A884] text-white rounded-xl font-semibold hover:bg-[#008f6f] transition-colors">
                Wallet
            </button>
            <button onclick="abrirRegistroQR('breb', '${qrData}')" 
                    class="p-4 bg-[#0047AB] text-white rounded-xl font-semibold hover:bg-[#003580] transition-colors">
                Bre-B
            </button>
        </div>
        <div class="mt-3">
            <button onclick="ocultarResultado()" class="w-full p-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors">
                Cancelar
            </button>
        </div>
    `;
    
    console.log('Panel actualizado con opciones de registro');
}

function abrirRegistroQR(tipo, qrData) {
    closeQRScanner();
    
    if (tipo === 'wallet') {
        document.getElementById('qr-wallet-code').value = qrData;
        document.getElementById('qr-register-wallet-modal').classList.add('show');
    } else {
        document.getElementById('qr-breb-code').value = qrData;
        document.getElementById('qr-register-breb-modal').classList.add('show');
    }
}

function formatearMonedaInput(input) {
    let valor = input.value.replace(/\D/g, '');
    if (valor === '') {
        input.value = '';
        return;
    }
    let numero = parseInt(valor, 10);
    input.value = '$ ' + numero.toLocaleString('es-CO');
}
function formatearNombre(nombre) {
    return nombre.split(' ')
        .map(palabra => {
            const primeraLetra = palabra.charAt(0).toUpperCase();
            
            if (palabra.length <= 1) {
                return primeraLetra;
            } else if (palabra.length === 2) {
                return primeraLetra + palabra.charAt(1).toLowerCase();
            } else {
                const segundasDos = palabra.slice(1, 3).toLowerCase();
                const asteriscos = '*'.repeat(palabra.length - 3);
                return primeraLetra + segundasDos + asteriscos;
            }
        })
        .join(' ');
}

function abrirFormularioTransferenciaQR() {
    closeQRScanner();
    
    if (!qrActivoTransferencia) return;

    const modal = document.getElementById('qr-transfer-view');
    
    document.getElementById('qr-transfer-amount').value = '';
    document.getElementById('qr-transfer-msg').value = '';

    
    if (qrActivoTransferencia.tipo === 'wallet') {
        document.getElementById('qr-transfer-title').innerText = 'Envía plata a Wallet';
        document.getElementById('qr-input-name').innerHTML = `
          <div class="qr-input-group">
            <label style="margin-bottom: 4px; display: block; top: 16px; font-size: 14px; color: #da0081">Nombre</label>
            <div class="qr-input-row">
              <input type="text" style="color: #636363;" value="${qrActivoTransferencia.nombre}" readonly>
            </div>
          </div>`;
        document.getElementById('qr-transfer-amount-label').innerText = 'Cuanto';
        /*
        document.getElementById('qr-transfer-key-label').innerText = 'Número de celular';
        document.getElementById('qr-transfer-key').value = '00002';
        */
    } else {
        document.getElementById('qr-transfer-title').innerText = 'Envía plata con llaves de Bre-B';
        document.getElementById('qr-transfer-text').innerText = 'Con llaves de Bre-B, tu plata llega inmediatamente.';
        document.getElementById('qr-input-name').innerHTML = `
          <div class="qr-input-group">
            <label style="margin-bottom: 4px; display: block; top: 16px; font-size: 14px;">Vas a enviar plata al negocio</label>
            <div class="qr-input-row">
              <input type="text" style="color: #636363;" value="${qrActivoTransferencia.nombre}" readonly>
            </div>
          </div>`;
        document.getElementById('qr-transfer-amount-label').innerText = '¿Cuánto?';
        document.getElementById('breb-input-key').innerHTML = `
          <div class="qr-input-group">
            <label style="margin-bottom: 4px; display: block; top: 16px; font-size: 14px;">Vas a enviar plata a la llave</label>
            <div class="qr-input-row">
              <input type="text" id="qr-transfer-key" style="color: #636363;" value="${qrActivoTransferencia.brebData?.llave || ''}" readonly>
            </div>
          </div>`;
    }

    modal.classList.add('active');
    document.body.style.overflow = "hidden";
}

function cerrarTransferenciaQR() {
    const modal = document.getElementById('qr-transfer-view');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = "";
    }
}

function mostrarConfirmacionQR() {
    const montoText = document.getElementById('qr-transfer-amount').value;
    const montoNumerico = parseInt(montoText.replace(/\D/g, ''));

    if (!montoNumerico || montoNumerico < 100) {
        showToast('Ingresa un monto válido (mínimo $100)');
        return;
    }

    document.getElementById('qr-conf-amount').innerText = `${montoText},00`;

    if (qrActivoTransferencia.tipo === 'wallet') {
        document.getElementById('qr-conf-name').innerText = qrActivoTransferencia.nombre;
        document.getElementById('qr-conf-key-label').innerText = 'Número de celular';
        document.getElementById('qr-conf-key').innerText = '00002';
        document.getElementById('qr-conf-banco-container').style.display = 'none';
    } else {
        document.getElementById('qr-conf-name').innerText = formatearNombre(qrActivoTransferencia.nombre);
        document.getElementById('qr-conf-key-label').innerText = 'A la llave';
        document.getElementById('qr-conf-key').innerText = qrActivoTransferencia.brebData?.llave || '';
        document.getElementById('qr-conf-banco-container').style.display = 'block';
        document.getElementById('qr-conf-banco').innerText = qrActivoTransferencia.brebData?.bancoDestino || '';
    }
    
    document.getElementById('qr-confirm-actions').innerHTML = `
        <button onclick="ejecutarTransferenciaQR()" id="btn-ejecutar-qr" class="nq-btn-primary">Confirmar</button>
        <button onclick="cerrarConfirmacionQR()" class="nq-btn-outline">Corrige algo</button>
    `;

    document.getElementById('qr-confirm-modal').classList.add('show');
}

function cerrarConfirmacionQR() {
    document.getElementById('qr-confirm-modal').classList.remove('show');
}

async function ejecutarTransferenciaQR() {
    const btn = document.getElementById('btn-ejecutar-qr');
    btn.disabled = true;
    mostrarLoaderGlobal();
    
    const montoText = document.getElementById('qr-transfer-amount').value;
    const monto = parseInt(montoText.replace(/\D/g, ''));
    const mensaje = document.getElementById('qr-transfer-msg').value;

    const payload = {
        tipo: qrActivoTransferencia.tipo,
        monto: monto,
        mensaje: mensaje,
        qrId: qrActivoTransferencia._id,
        ...(qrActivoTransferencia.tipo === 'wallet' ? { telefono: '00002' } : {
            llave: qrActivoTransferencia.brebData.llave,
            bancoDestino: qrActivoTransferencia.brebData.bancoDestino,
            numeroEmisor: qrActivoTransferencia.brebData.numeroEmisor || ''
        })
    };

    try {
        const data = await window.NQApi.request('/transfers/qr', {
            method: 'POST',
            body: JSON.stringify(payload)
        });

        if (data.success) {
            if (data.balance !== undefined && window.userData) {
                window.userData.balance = Number(data.balance);
            }
            const referencia = data.transfer && data.transfer.referencia;
            playTransferSoundAndRedirect('/comprobante-qr.html?ref=' + encodeURIComponent(referencia || '') + '&origen=transferencia');
        } else {
            showToast(data.error || 'Error en la transferencia');
            btn.disabled = false;
            if (window.ocultarLoaderGlobal) window.ocultarLoaderGlobal();
        }
    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al procesar la transferencia');
        btn.disabled = false;
        if (window.ocultarLoaderGlobal) window.ocultarLoaderGlobal();
    }
}
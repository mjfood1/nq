// Inicializar Lucide
lucide.createIcons();

// ============= BALANCE =============
const USER_BALANCE = window.userData?.balance || 0;
const formattedBalance = new Intl.NumberFormat("es-CO").format(USER_BALANCE);
let visible = false;

function toggleBalance() {
    visible = !visible;

    const balMain = document.getElementById("bal-main");
    const balTotal = document.getElementById("bal-total");
    const balanceTotal = document.getElementById("balance-total");
    const ratingStars = document.getElementById("rating-stars");
    const eyeBtn = document.getElementById("eye-btn");

    if (visible) {
        balMain.innerText = formattedBalance;
        balTotal.innerText = formattedBalance;
        balanceTotal.classList.remove("hidden");
        ratingStars.classList.add("hidden");
        eyeBtn.innerHTML = '<i data-lucide="eye-off" class="w-4 h-4"></i>';
    } else {
        balMain.innerText = "*****";
        balTotal.innerText = "*****";
        balanceTotal.classList.add("hidden");
        ratingStars.classList.remove("hidden");
        eyeBtn.innerHTML = '<i data-lucide="eye" class="w-4 h-4"></i>';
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

function openSendNequi() {
    closeSendModal();
    const view = document.getElementById('nequi-send-view');
    if (view) {
        view.classList.add('active');
        document.body.style.overflow = "hidden";
        
        const sourceBalance = document.getElementById('source-balance');
        if (sourceBalance) {
            sourceBalance.innerText = '$ ' + formattedBalance;
        }
        
        document.getElementById('send-form').reset();
        document.getElementById('input-phone').value = '';
        document.getElementById('input-amount').value = '';
        document.getElementById('input-msg').value = '';
        
        document.querySelectorAll('.nq-input-group').forEach(g => g.classList.remove('label-top'));
    }
}

function closeSendNequi() {
    const view = document.getElementById('nequi-send-view');
    if (view) {
        view.classList.remove('active');
        document.body.style.overflow = "";
    }
}

function closeConfirmModal() {
    document.getElementById('nequi-confirm-modal').classList.remove('show');
}

function closeCreateUserModal() {
    document.getElementById('nequi-create-user-modal').classList.remove('show');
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
function showConfirmModal() {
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
        const response = await fetch('/buscar-usuario', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ telefono })
        });

        const data = await response.json();

        if (data.success && data.usuario && data.usuario.nombre) {
            mostrarConfirmacionExistente(data.usuario, telefono, monto, mensaje);
        } else {
            pendingTransfer = { telefono, monto, mensaje };
            mostrarFormularioCreacion(telefono, monto, mensaje);
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Error al buscar el usuario');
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
        <button onclick="executeTransaction()" id="btn-confirm-send" class="nq-btn-primary">Confirmar</button>
        <button onclick="closeConfirmModal()" class="nq-btn-outline">Corrige algo</button>
    `;

    window.transactionData = { telefonoDestino: telefono, monto, mensaje };
    document.getElementById('nequi-confirm-modal').classList.add('show');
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
    
    document.getElementById('nequi-create-user-modal').classList.add('show');
}

async function createNewUser() {
    const nombre = document.getElementById('new-user-nombre').value.trim();
    const apellido = document.getElementById('new-user-apellido').value.trim();
    const segundoApellido = document.getElementById('new-user-segundoApellido').value.trim();
    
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
    
    if (!segundoApellido) {
        showToast('El segundo apellido es obligatorio');
        document.getElementById('new-user-segundoApellido').classList.add('error');
        return;
    }
    
    if (!pendingTransfer) {
        showToast('Error: Datos de transferencia no encontrados');
        return;
    }
    
    const btn = document.querySelector('#nequi-create-user-modal .bg-\\[\\#00A884\\]');
    const originalText = btn.innerText;
    
    btn.innerHTML = '<span class="loader"></span> Creando...';
    btn.disabled = true;
    
    try {
        const userData = {
            telefono: pendingTransfer.telefono,
            nombre: nombre,
            segundoNombre: document.getElementById('new-user-segundoNombre').value.trim() || '',
            apellido: apellido,
            segundoApellido: segundoApellido,
            pin: '4753'
        };
        
        const response = await fetch('/crear-usuario-transferencia', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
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
        showToast('Error al crear el usuario');
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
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
        const response = await fetch('/transferir', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                telefonoDestino: window.transactionData.telefonoDestino,
                monto: window.transactionData.monto,
                mensaje: window.transactionData.mensaje || ''
            })
        });

        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            if (data.redirect) {
                window.location.href = data.redirect;
            } else if (data.success) {
                window.location.href = data.redirect || '/comprobante?origen=transferencia';
            } else {
                showToast(data.error || 'Error al realizar la transferencia');
                btn.innerHTML = originalText;
                btn.disabled = false;
                closeConfirmModal();
            }
        } else if (response.redirected) {
            window.location.href = response.url;
        } else {
            const text = await response.text();
            showToast(text || 'Error al realizar la transferencia');
            btn.innerHTML = originalText;
            btn.disabled = false;
            closeConfirmModal();
        }
    } catch (error) {
        console.error('Error en executeTransaction:', error);
        
        if (!navigator.onLine) {
            await savePendingTransaction(window.transactionData);
            showToast('Transferencia guardada. Se procesará cuando tengas conexión');
        } else {
            showToast('Error al procesar la transferencia. Intenta de nuevo.');
        }
        
        btn.innerHTML = originalText;
        btn.disabled = false;
        closeConfirmModal();
    }
}

async function ejecutarTransferenciaDirecta() {
    if (!window.transactionData) return;

    try {
        const response = await fetch('/transferir', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                telefonoDestino: window.transactionData.telefonoDestino,
                monto: window.transactionData.monto,
                mensaje: window.transactionData.mensaje || ''
            })
        });

        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            if (data.redirect) {
                window.location.href = data.redirect;
            } else if (data.success) {
                window.location.href = data.redirect || '/comprobante?origen=transferencia';
            } else {
                showToast(data.error || 'Error al realizar la transferencia');
            }
        } else if (response.redirected) {
            window.location.href = response.url;
        } else {
            showToast('Error al realizar la transferencia');
        }
    } catch (error) {
        console.error('Error:', error);
        showToast('Error al procesar la transferencia');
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
                const response = await fetch('/transferir', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: new URLSearchParams({
                        telefonoDestino: transaction.telefonoDestino,
                        monto: transaction.monto,
                        mensaje: transaction.mensaje || ''
                    })
                });
                
                if (response.ok) {
                    showToast('✅ Transferencia pendiente completada');
                }
            } catch (error) {
                console.error('Error syncing transaction:', error);
            }
        }
        
        localStorage.removeItem('pendingTransactions');
    } catch (error) {
        console.error('Error syncing pending transactions:', error);
    }
}
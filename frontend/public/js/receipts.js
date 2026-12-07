/**
 * Hidrata los comprobantes (transferencia y QR) desde la API.
 * La pagina define window.RECEIPT_KIND = 'transfer' | 'qr'.
 */
(function () {
    if (!window.NQApi) {
        return;
    }

    if (!window.NQApi.requireAuth()) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref') || params.get('referencia');
    const origen = params.get('origen') || 'movimientos';
    const kind = window.RECEIPT_KIND || (document.getElementById('main-llave') ? 'qr' : 'transfer');

    function formatFecha(fecha) {
        if (!fecha) {
            return '';
        }
        return `${fecha.dia} de ${fecha.mes} de ${fecha.año} a las ${fecha.horas}:${fecha.minutos} ${fecha.ampm}`;
    }

    function setText(id, value) {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = value == null ? '' : String(value);
        }
    }

    function updateQrImages(referencia) {
        let base64 = '';
        try {
            base64 = btoa('Ref:' + referencia);
        } catch (error) {
            base64 = referencia;
        }
        const url = 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data='
            + encodeURIComponent(base64) + '&ecc=H';
        document.querySelectorAll('img[alt="QR"]').forEach((img) => {
            img.src = url;
        });
    }

    function applyStatus(tipo, esRecibido) {
        document.querySelectorAll('.status-text').forEach((el) => {
            el.textContent = tipo;
            el.classList.remove('color-out', 'color-in');
            el.classList.add(esRecibido ? 'color-in' : 'color-out');
        });

        document.querySelectorAll('.status-icon').forEach((el) => {
            el.classList.remove('border-out', 'border-in');
            el.classList.add(esRecibido ? 'border-in' : 'border-out');
        });

        document.querySelectorAll('.status-icon i[data-lucide]').forEach((el) => {
            el.setAttribute('data-lucide', esRecibido ? 'arrow-up' : 'arrow-down');
            el.classList.remove('color-out', 'color-in');
            el.classList.add(esRecibido ? 'color-in' : 'color-out');
        });

        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function hideProblema(show) {
        document.querySelectorAll('.ticket-content p.underline').forEach((p) => {
            const wrapper = p.closest('.flex');
            if (wrapper) {
                wrapper.style.display = show ? '' : 'none';
            }
        });
    }

    function addListoButton() {
        if (document.getElementById('btn-listo-dynamic')) {
            return;
        }
        const wrapper = document.querySelector('.ticket-wrapper');
        if (!wrapper) {
            return;
        }
        const btn = document.createElement('button');
        btn.id = 'btn-listo-dynamic';
        btn.className = 'btn-listo';
        btn.textContent = 'Listo';
        btn.addEventListener('click', () => {
            window.location.href = '/dashboard.html';
        });
        wrapper.appendChild(btn);
    }

    function fillRows(list, rows) {
        if (!list) {
            return;
        }
        list.innerHTML = rows.map(([label, value]) => `
            <div class="detail-item" style="margin-bottom: -15px;">
                <span class="detail-label">${label}</span>
                <span class="detail-value">${value == null ? '' : value}</span>
            </div>
        `).join('');
    }

    function updateQRShareModal(receipt, esWallet) {
        const list = document.querySelector('#share-qr-modal .share-details');
        if (!list) {
            return;
        }

        const monto = window.NQApi.formatCOP(receipt.monto, 2);
        const fecha = formatFecha(receipt.fecha);

        if (esWallet) {
            fillRows(list, [
                ['Para', receipt.nombre],
                ['¿Cuánto?', monto],
                ['Número de celular', receipt.telefono || '00002'],
                ['Fecha', fecha],
                ['Referencia', receipt.referencia]
            ]);
        } else {
            fillRows(list, [
                ['Para', receipt.nombre],
                ['Llave', receipt.llave || ''],
                ['Banco destino', receipt.bancoDestino || ''],
                ['Fecha', fecha],
                ['¿Cuánto?', monto],
                ['Referencia', receipt.referencia],
                ['¿Desde dónde se hizo el envío?', window.NQApi.formatPhone(receipt.emisor)]
            ]);
        }
    }

    function injectBreb(receipt) {
        const list = document.querySelector('.ticket-content .details-list');
        if (!list || document.getElementById('main-llave')) {
            return;
        }

        const phoneItem = document.getElementById('main-numero');
        if (phoneItem) {
            const item = phoneItem.closest('.detail-item');
            if (item) {
                item.style.display = 'none';
            }
        }

        const anchor = list.lastElementChild;
        const rows = [
            ['Llave', receipt.llave || '', 'main-llave'],
            ['Banco destino', receipt.bancoDestino || '', 'main-banco'],
            ['¿Desde dónde se hizo el envío?', window.NQApi.formatPhone(receipt.emisor), 'main-emisor']
        ];

        rows.forEach(([label, value, id]) => {
            const item = document.createElement('div');
            item.className = 'detail-item';
            item.innerHTML = `<span class="detail-label">${label}</span><span id="${id}" class="detail-value">${value}</span>`;
            list.insertBefore(item, anchor);
        });
    }

    async function loadTransfer() {
        const data = await window.NQApi.request('/receipts/' + encodeURIComponent(ref));
        const receipt = data.receipt;
        const esRecibido = receipt.de === 'De' || String(receipt.tipo || '').toLowerCase().includes('recibido');

        applyStatus(receipt.tipo, esRecibido);

        setText('main-para', receipt.nombre);
        const paraLabel = document.querySelector('#main-para');
        if (paraLabel && paraLabel.previousElementSibling) {
            paraLabel.previousElementSibling.textContent = receipt.de;
        }
        setText('main-monto', window.NQApi.formatCOP(receipt.monto, 2));
        setText('main-numero', window.NQApi.formatPhone(receipt.telefono));
        setText('main-fecha', formatFecha(receipt.fecha));
        setText('main-ref', receipt.referencia);

        updateQrImages(receipt.referencia);
        hideProblema(origen === 'movimientos');

        if (origen === 'transferencia') {
            addListoButton();
        }
    }

    async function loadQR() {
        const data = await window.NQApi.request('/receipts/qr/' + encodeURIComponent(ref));
        const receipt = data.receipt;
        const esWallet = receipt.tipo === 'wallet';

        applyStatus(esWallet ? 'Envío realizado' : 'Pago realizado', false);

        setText('main-para', receipt.nombre);
        setText('main-monto', window.NQApi.formatCOP(receipt.monto, 2));
        setText('main-fecha', formatFecha(receipt.fecha));
        setText('main-ref', receipt.referencia);

        if (esWallet) {
            setText('main-numero', receipt.telefono || '00002');
        } else {
            injectBreb(receipt);
        }

        updateQrImages(receipt.referencia);
        updateQRShareModal(receipt, esWallet);
        hideProblema(origen === 'movimientos');

        if (origen === 'transferencia') {
            addListoButton();
        }
    }

    if (!ref) {
        window.location.href = '/movimientos.html';
        return;
    }

    if (window.mostrarLoaderGlobal) {
        window.mostrarLoaderGlobal();
    }

    (kind === 'qr' ? loadQR() : loadTransfer())
        .catch((error) => {
            console.error('Error cargando comprobante:', error);
            const container = document.querySelector('.ticket-wrapper');
            if (container) {
                const msg = document.createElement('p');
                msg.style.cssText = 'text-align:center;color:#c94c65;padding:24px;font-size:14px;';
                msg.textContent = error.message || 'No se pudo cargar el comprobante';
                container.prepend(msg);
            }
        })
        .finally(() => {
            if (window.ocultarLoaderGlobal) {
                window.ocultarLoaderGlobal();
            }
        });
})();

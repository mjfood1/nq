lucide.createIcons();

if (window.NQApi && !window.NQApi.requireAuth()) {
    throw new Error('Sesion requerida');
}

let currentFilter = "today";
let currentSearch = "";
let currentPage = 1;
let allLoadedMovements = [];

const container = document.getElementById("movements-container");
const filterToday = document.getElementById("filter-today");
const filterAll = document.getElementById("filter-all");
const searchInput = document.getElementById("search-input");

// ============= LLAMADA A LA API =============
async function fetchMovements(page = 1, reset = false) {
    if (reset) {
        container.innerHTML = '<div class="text-center py-6 text-gray-400 font-medium">Buscando movimientos...</div>';
        allLoadedMovements = [];
        currentPage = 1;
    } else {
        const btn = document.getElementById('btn-cargar-mas');
        if (btn) btn.innerText = 'Cargando...';
    }

    try {
        const data = await window.NQApi.request(`/movements?page=${page}&filter=${currentFilter}&search=${encodeURIComponent(currentSearch)}`);

        if (data.success) {
            allLoadedMovements = [...allLoadedMovements, ...data.movements];
            renderMovements(allLoadedMovements, data.hasMore);
        }
    } catch (error) {
        console.error('Error obteniendo movimientos:', error);
        container.innerHTML = '<div class="text-center text-[#da0081] py-4">' + (error.message || 'Error de conexión') + '</div>';
    }
}

// ============= EVENT LISTENERS =============
document.addEventListener("DOMContentLoaded", () => {
    fetchMovements(1, true);

    if (filterToday) {
        filterToday.addEventListener("click", function() {
            currentFilter = "today";
            this.className = "btn-filter-magenta flex-1 py-2 rounded-md font-semibold text-[13px] shadow-sm";
            if (filterAll) filterAll.className = "btn-filter-white flex-1 py-2 rounded-md font-semibold text-[13px]";
            fetchMovements(1, true);
        });
    }

    if (filterAll) {
        filterAll.addEventListener("click", function() {
            currentFilter = "all";
            this.className = "btn-filter-magenta flex-1 py-2 rounded-md font-semibold text-[13px] shadow-sm";
            if (filterToday) filterToday.className = "btn-filter-white flex-1 py-2 rounded-md font-semibold text-[13px]";
            fetchMovements(1, true);
        });
    }

    if (searchInput) {
        let timeout = null;
        searchInput.addEventListener("input", function(e) {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                currentSearch = e.target.value;
                fetchMovements(1, true);
            }, 400); 
        });
    }
});

// ============= AGRUPACIÓN Y RENDER =============
function groupMovementsByDate(movementsList) {
    const groups = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    movementsList.forEach(m => {
        const date = new Date(m.fecha);
        date.setHours(0, 0, 0, 0);

        let groupKey;
        if (date.getTime() === today.getTime()) groupKey = "Hoy";
        else if (date.getTime() === yesterday.getTime()) groupKey = "Ayer";
        else {
            groupKey = date.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
            groupKey = groupKey.charAt(0).toUpperCase() + groupKey.slice(1);
        }
        if (!groups[groupKey]) groups[groupKey] = [];
        groups[groupKey].push(m);
    });
    return groups;
}

function renderMovements(movementsToRender, hayMas) {
    if (movementsToRender.length === 0) {
        container.innerHTML = '<div class="no-movements text-center py-6 text-gray-500">No se encontraron movimientos</div>';
        return;
    }

    const grouped = groupMovementsByDate(movementsToRender);
    let html = "";

    Object.keys(grouped).forEach(dateGroup => {
        html += `<div class="movement-date-header">${dateGroup.toUpperCase()}</div>`;

        grouped[dateGroup].forEach(m => {
            const esEnvio = m.direccion === 'enviado';
            const colorClass = esEnvio ? "color-out" : "color-in";
            const borderClass = esEnvio ? "border-out" : "border-in";
            const iconName = esEnvio ? "arrow-down" : "arrow-up";
            const sign = esEnvio ? "- " : "+ ";
            let subtitulo = m.tipoQR === 'breb' ? 'PAGO EN QR BRE-B' : (esEnvio ? "Para" : "De");

            html += `
                <div class="movement-card" onclick="verComprobante('${m.referencia}', ${m.esQR})" style="cursor: pointer;">
                    <div class="flex items-center gap-3">
                        <div class="w-4 h-4 rounded-full border-[1.5px] ${borderClass} flex items-center justify-center shrink-0">
                            <i data-lucide="${iconName}" class="w-5 h-5 stroke-[2.5] ${colorClass}"></i>
                        </div>
                        
                        <div class="flex flex-col">
                            <h3 class="text-main">${m.nombreContacto}</h3>
                            <p class="text-sub">${subtitulo}</p>
                        </div>
                    </div>

                    <div class="flex flex-col items-end">
                        <span class="${colorClass} font-bold text-[12px]">
                            ${sign}$ ${new Intl.NumberFormat("es-CO").format(m.monto)}<span class="text-[10px]">,00</span>
                        </span>
                    </div>
                </div>
            `;
        });
    });
    
    if (hayMas) {
        html += `
            <div class="flex justify-center mt-5 mb-8">
                <button id="btn-cargar-mas" onclick="cargarMas()" class="nq-btn-outline">
                    Cargar más
                </button>
            </div>
        `;
    }

    container.innerHTML = html;
    lucide.createIcons();
}

function cargarMas() {
    currentPage++;
    fetchMovements(currentPage, false);
}

function verComprobante(referencia, esQR) {
    const page = esQR ? '/comprobante-qr.html' : '/comprobante.html';
    window.location.href = `${page}?ref=${encodeURIComponent(referencia)}&origen=movimientos`;
}
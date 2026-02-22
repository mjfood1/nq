lucide.createIcons();

const movements = window.movementsData || [];
const userPhone = window.userData?.telefono || '';
let currentFilter = "today";
let currentSearch = "";

// ============= FUNCIONES DE AGRUPACIÓN =============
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
            groupKey = date.toLocaleDateString("es-CO", {
                weekday: "long",
                day: "numeric",
                month: "long"
            });
            groupKey = groupKey.charAt(0).toUpperCase() + groupKey.slice(1);
        }

        if (!groups[groupKey]) groups[groupKey] = [];
        groups[groupKey].push(m);
    });
    
    return groups;
}

// ============= RENDERIZADO =============
function renderMovements(movementsToRender) {
    const container = document.getElementById("movements-container");
    if (!container) return;
    
    if (movementsToRender.length === 0) {
        container.innerHTML = '<div class="no-movements">No hay movimientos</div>';
        return;
    }

    const grouped = groupMovementsByDate(movementsToRender);
    let html = "";

    Object.keys(grouped).forEach(dateGroup => {
        html += `<div class="movement-date-header">${dateGroup.toUpperCase()}</div>`;

        grouped[dateGroup].forEach(m => {
            const esEnvio = m.emisor === userPhone;
            
            const colorClass = esEnvio ? "color-out" : "color-in";
            const borderClass = esEnvio ? "border-out" : "border-in";
            const iconName = esEnvio ? "arrow-down" : "arrow-up";
            const sign = esEnvio ? "- " : "+ ";
            
            let subtitulo = m.referencia || '';
            if (!subtitulo) {
                subtitulo = esEnvio ? "Envío realizado" : "Envío recibido";
            }

            html += `
                <div class="movement-card" onclick="verComprobante('${m.referencia}')" style="cursor: pointer;">
                    <div class="flex items-center gap-3">
                        <div class="w-4 h-4 rounded-full border-[1.5px] ${borderClass} flex items-center justify-center shrink-0">
                            <i data-lucide="${iconName}" class="w-5 h-5 stroke-[2.5] ${colorClass}"></i>
                        </div>
                        
                        <div class="flex flex-col">
                            <h3 class="text-main">${m.nombreContacto}</h3>
                            <p class="text-sub">${m.reference || (esEnvio ? "Para" : "De")}</p>
                        </div>
                    </div>

                    <div class="flex flex-col items-end">
                        <span class="${colorClass} font-bold text-[15px]">
                            ${sign}$ ${new Intl.NumberFormat("es-CO").format(m.monto)}<span class="text-[13px]">,00</span>
                        </span>
                    </div>
                </div>
            `;
        });
    });

    container.innerHTML = html;
    lucide.createIcons();
}

function verComprobante(referencia) {
    const container = document.getElementById('movements-container');
    const originalHTML = container.innerHTML;
    window.location.href = `/comprobante/${referencia}`;
}

// ============= FILTROS =============
function filterMovements() {
    let filtered = [...movements];
    
    if (currentFilter === "today") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        filtered = filtered.filter(m => {
            const date = new Date(m.fecha);
            date.setHours(0, 0, 0, 0);
            return date.getTime() === today.getTime();
        });
    }
    
    if (currentSearch.trim() !== "") {
        const searchLower = currentSearch.toLowerCase();
        filtered = filtered.filter(m => {
            const nombreContacto = (m.emisor === userPhone) ? m.receptorNombre : m.emisorNombre;
            return nombreContacto.toLowerCase().includes(searchLower) ||
                   (m.referencia && m.referencia.toLowerCase().includes(searchLower));
        });
    }
    
    renderMovements(filtered);
}

// ============= EVENT LISTENERS =============
document.addEventListener("DOMContentLoaded", function() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMovements = movements.filter(m => {
        const date = new Date(m.fecha);
        date.setHours(0, 0, 0, 0);
        return date.getTime() === today.getTime();
    });
    renderMovements(todayMovements);

    const filterToday = document.getElementById("filter-today");
    const filterAll = document.getElementById("filter-all");
    
    if (filterToday) {
        filterToday.addEventListener("click", function() {
            currentFilter = "today";
            
            this.className = "btn-filter-magenta flex-1 py-2 rounded-md font-semibold text-[13px] shadow-sm";
            if (filterAll) {
                filterAll.className = "btn-filter-white flex-1 py-2 rounded-md font-semibold text-[13px]";
            }
            
            filterMovements();
        });
    }

    if (filterAll) {
        filterAll.addEventListener("click", function() {
            currentFilter = "all";
            
            this.className = "btn-filter-magenta flex-1 py-2 rounded-md font-semibold text-[13px] shadow-sm";
            if (filterToday) {
                filterToday.className = "btn-filter-white flex-1 py-2 rounded-md font-semibold text-[13px]";
            }
            
            filterMovements();
        });
    }

    const searchInput = document.getElementById("search-input");
    if (searchInput) {
        searchInput.addEventListener("input", function(e) {
            currentSearch = e.target.value;
            filterMovements();
        });
    }

    let touchStartY = 0;
    window.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
    });

    window.addEventListener('touchmove', (e) => {
        if (window.scrollY === 0 && e.touches[0].clientY > touchStartY + 50) {
        }
    });
});
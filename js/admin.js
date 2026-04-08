

document.addEventListener('DOMContentLoaded', () => {

    // 1. Lógica de Navegación del Menú Lateral
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    const views = document.querySelectorAll('.admin-view');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();

            navItems.forEach(nav => nav.classList.remove('active'));
            views.forEach(view => view.classList.remove('active-view'));

            item.classList.add('active');
            const target = item.dataset.target;
            const targetId = `view-${target}`;
            const targetElement = document.getElementById(targetId);
            if (targetElement) {
                targetElement.classList.add('active-view');

                // Scroll al top en mobile (el main-content puede estar scrolleado)
                const mainContent = document.querySelector('.main-content');
                if (mainContent) mainContent.scrollTop = 0;

                // ====== LAZY REFRESH POR MÓDULO ======
                switch(target) {
                    case 'dashboard':
                        if (typeof window.updateDashboardUI === 'function') window.updateDashboardUI();
                        break;
                    case 'owners':
                        if (typeof fetchOwnersLedger === 'function') fetchOwnersLedger();
                        break;
                    case 'finanzas':
                        if (typeof fetchFinanzas === 'function') fetchFinanzas();
                        break;
                    case 'calendario':
                        if (typeof renderCalendar === 'function') renderCalendar();
                        break;
                    case 'mensajes':
                        if (typeof fetchSeguimientos === 'function') fetchSeguimientos();
                        break;
                    case 'reportes':
                        if (typeof fetchReportes === 'function') fetchReportes();
                        break;
                    case 'cotizaciones':
                        if (typeof fetchQuotes === 'function') fetchQuotes();
                        break;
                    case 'clientes':
                        if (typeof fetchClientes === 'function') fetchClientes();
                        break;
                }
            }
        });
    });

    // 2. Lógica del Modal "Cabañas" (PMS)
    const btnNewCabin = document.getElementById('btn-new-cabin');
    const modalNewCabin = document.getElementById('modal-new-cabin');
    const btnCloseModal = document.getElementById('close-cabin-modal');

    if(btnNewCabin) {
        btnNewCabin.addEventListener('click', () => {
            modalNewCabin.classList.add('visible');
        });
    }

    if(btnCloseModal) {
        btnCloseModal.addEventListener('click', () => {
            modalNewCabin.classList.remove('visible');
        });
    }

    // Tabs logic for Cabins attached locally
    const cabTabBtns = document.querySelectorAll('#cabin-tabs-nav .tab-btn');
    const cabTabContents = document.querySelectorAll('#modal-new-cabin .tab-content');

    window.switchCabinTab = function(targetId) {
        // Functional Architect: Prevenir avance si hay campos requeridos vacíos en la pestaña actual
        const currentActiveTab = document.querySelector('#modal-new-cabin .tab-content.active');
        if (currentActiveTab) {
            const inputs = currentActiveTab.querySelectorAll('input:required, select:required, textarea:required');
            let isValid = true;
            for(let input of inputs) {
                if(!input.reportValidity()) {
                    isValid = false;
                    break;
                }
            }
            if(!isValid) return; // Bloquear si falla la validación
        }

        cabTabBtns.forEach(b => b.classList.remove('active'));
        cabTabContents.forEach(c => c.classList.remove('active'));
        
        const targetBtn = document.querySelector(`#cabin-tabs-nav .tab-btn[data-tab="${targetId}"]`);
        const targetTab = document.getElementById(targetId);
        
        if (targetBtn && targetTab) {
            targetBtn.classList.add('active');
            targetTab.classList.add('active');
        }
    };

    cabTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            window.switchCabinTab(btn.dataset.tab);
        });
    });

    // Cargar cabañas desde Supabase
    fetchAdminCabins();
    // 4. Lógica de Guardado Avanzada (Insertar o Actualizar)
    window.currentEditingCabinId = null;
    const formNewCabin = document.getElementById('form-new-cabin');
    const btnSaveFinal = document.getElementById('btn-save-cabin-final');

    if(formNewCabin) {
        formNewCabin.addEventListener('submit', async (e) => {
            e.preventDefault(); // Evitamos recarga
            
            btnSaveFinal.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Guardando...`;
            btnSaveFinal.disabled = true;

            try {
                const cab_data = {
                    name: document.getElementById('cab-name').value,
                    location: document.getElementById('cab-location').value,
                    property_type: document.getElementById('cab-type').value,
                    max_capacity: parseInt(document.getElementById('cab-capacity').value || 2),
                    short_description: document.getElementById('cab-desc').value,
                    publish_status: document.getElementById('cab-estado').value,
                    owner_base_price: parseFloat(document.getElementById('cab-cost').value || 0),
                    sell_price: parseFloat(document.getElementById('cab-sell').value || 0),
                    min_nights: parseInt(document.getElementById('cab-min-nights').value || 1),
                    cleaning_fee: parseFloat(document.getElementById('cab-cleaning').value || 0),
                    owner_info: document.getElementById('cab-owner-notes').value,
                    image_url: document.getElementById('cab-main-img').value,
                    gallery: document.getElementById('cab-gallery').value,
                    check_in_time: document.getElementById('cab-checkin').value,
                    check_out_time: document.getElementById('cab-checkout').value,
                    amenities: document.getElementById('cab-amenities').value,
                    special_rules: document.getElementById('cab-rules').value,
                    calendar_link: document.getElementById('cab-calendar').value,
                    sync_status: document.getElementById('cab-calendar').value ? 'Verde' : 'Naranja'
                };

                if (window.currentEditingCabinId) {
                    const { error } = await window.miBaseDeDatos.from('cabins').update(cab_data).eq('id', window.currentEditingCabinId);
                    if (error) throw error;
                    window.showToast('Propiedad actualizada correctamente', 'success');
                } else {
                    const { error } = await window.miBaseDeDatos.from('cabins').insert([cab_data]);
                    if (error) throw error;
                    window.showToast('Propiedad creada exitosamente', 'success');
                }

                formNewCabin.reset();
                window.currentEditingCabinId = null;
                btnSaveFinal.innerText = "Guardar Cabaña en el PMS";
                modalNewCabin.classList.remove('visible');
                fetchAdminCabins();

            } catch (err) {
                console.error('Error guardando cabaña:', err);
                window.showToast('Error al guardar: ' + (err.message || 'Intenta de nuevo'), 'error');
                btnSaveFinal.innerHTML = `<i class="ph ph-warning"></i> Error — Reintentar`;
                btnSaveFinal.disabled = false;
            } finally {
                // Solo re-enable si no fue el catch el que lo hizo
                if (btnSaveFinal.disabled) {
                    btnSaveFinal.innerText = 'Guardar Cabaña en el PMS';
                    btnSaveFinal.disabled = false;
                }
            }
        });
    }

    // ==========================================
    // LÓGICA DEL MODAL CRM DE RESERVAS (TABS)
    // ==========================================
    const modalReserva = document.getElementById('modal-reserva');
    const btnOpenResModal = document.getElementById('btn-open-res-modal');
    const btnCloseResModal = document.getElementById('close-res-modal');

    if(btnOpenResModal) {
        btnOpenResModal.addEventListener('click', () => {
            modalReserva.classList.add('visible');
        });
    }

    if(btnCloseResModal) {
        btnCloseResModal.addEventListener('click', () => {
            modalReserva.classList.remove('visible');
        });
    }

    // Navegación de Tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    window.switchReservaTab = function(targetId) {
        // Functional Architect: Obligar a rellenar campos requeridos antes de cambiar de tab
        const currentActiveTab = document.querySelector('#modal-reserva .tab-content.active');
        if (currentActiveTab) {
            const inputs = currentActiveTab.querySelectorAll('input:required, select:required, textarea:required');
            let isValid = true;
            for(let input of inputs) {
                if(!input.reportValidity()) {
                    isValid = false;
                    break;
                }
            }
            if(!isValid) return; // Detener flujo
        }

        // Apagamos todo
        tabBtns.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));

        // Prendemos el objetivo
        const targetBtn = document.querySelector(`.tab-btn[data-tab="${targetId}"]`);
        const targetContent = document.getElementById(targetId);

        if(targetBtn && targetContent) {
            targetBtn.classList.add('active');
            targetContent.classList.add('active');
        }
    };

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => window.switchReservaTab(btn.dataset.tab));
    });

    // Botones "Siguiente" dentro del formulario
    document.querySelectorAll('.btn-next-tab').forEach(btn => {
        btn.addEventListener('click', () => window.switchReservaTab(btn.dataset.next));
    });

    // Calculadora automática: Días y Precio Total
    const dtIn = document.getElementById('res-checkin');
    const dtOut = document.getElementById('res-checkout');
    const inputNoches = document.getElementById('res-noches');
    const inputPrecio = document.getElementById('res-precionoche');
    const inputTotal = document.getElementById('res-valortotal');
    const errFechas = document.getElementById('error-fechas');

    function calcularCostoYFechas() {
        if(!dtIn.value || !dtOut.value) return;

        const date1 = new Date(dtIn.value);
        const date2 = new Date(dtOut.value);
        
        // Diferencia en ms -> días
        const diffDías = (date2 - date1) / (1000 * 60 * 60 * 24);

        if(diffDías <= 0) {
            errFechas.style.display = 'block';
            inputNoches.value = 0;
            inputTotal.value = window.formatCOP(0);
            document.getElementById('res-comision').value = 0;
        } else {
            errFechas.style.display = 'none';
            inputNoches.value = diffDías;
            
            let totalNumerico = 0;
            if(inputPrecio.value) {
                totalNumerico = diffDías * parseFloat(inputPrecio.value);
                inputTotal.value = window.formatCOP(totalNumerico);
            } else {
                inputTotal.value = window.formatCOP(0);
            }

            // Calculo Automágico de Múltiplo (Comisión)
            const inputCab = document.getElementById('res-cabana');
            let costNeto = 0;
            if(window.adminCabinsCache && inputCab && inputCab.value) {
                const myCab = window.adminCabinsCache.find(x => x.id === inputCab.value);
                if(myCab && myCab.owner_base_price) costNeto = diffDías * parseFloat(myCab.owner_base_price);
            }
            const comisionReal = totalNumerico - costNeto;
            document.getElementById('res-comision').value = (comisionReal > 0) ? comisionReal : 0;
        }
    }

    if(dtIn) dtIn.addEventListener('change', calcularCostoYFechas);
    if(dtOut) dtOut.addEventListener('change', calcularCostoYFechas);
    if(inputPrecio) inputPrecio.addEventListener('input', calcularCostoYFechas);
    const cb = document.getElementById('res-cabana');
    if(cb) cb.addEventListener('change', calcularCostoYFechas);

});

async function fetchAdminCabins() {
    const tableBody = document.getElementById('admin-cabins-list');
    
    const { data: cabins, error } = await window.miBaseDeDatos
        .from('cabins')
        .select('*')
        .order('id', { ascending: false });

    if (error) {
        console.error("Error cargando tabla PMS:", error);
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Error buscando cabañas.</td></tr>';
        return;
    }

    tableBody.innerHTML = '';
    window.adminCabinsCache = cabins; // Global Data Store

    if(cabins.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px;">Inventario vacío. Añade tu primera propiedad.</td></tr>';
        return;
    }

    cabins.forEach(c => {
        // Dinero
        const price = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(c.sell_price || 0);
        let margenHTML = "";
        if (c.sell_price && c.cost_price) {
            const margin = c.sell_price - c.cost_price;
            margenHTML = `<span class="guest-subtitle">Margen: ${new Intl.NumberFormat('es-CL', {style:'currency', currency:'CLP'}).format(margin)}</span>`;
        }

        // Estado Venta Badge
        let badgePub = `<span class="badge badge-draft">Borrador</span>`;
        if(c.publish_status === 'Publicada') badgePub = `<span class="badge badge-published">Publicada</span>`;
        else if (c.publish_status === 'Pausada') badgePub = `<span class="badge badge-draft">Pausada</span>`;
        else if (c.publish_status === 'Archivada') badgePub = `<span class="badge badge-archived">Archivada</span>`;

        // Sync Status HTML
        let syncIcon = `<div class="badge-sync-orange"><i class="ph-fill ph-warning-circle"></i> Manual</div>`;
        if(c.sync_status === 'Verde') syncIcon = `<div class="badge-sync-green"><i class="ph-fill ph-check-circle"></i> Sincronizada</div>`;
        else if(c.sync_status === 'Rojo') syncIcon = `<div class="badge-sync-red"><i class="ph-fill ph-x-circle"></i> Fallo</div>`;

        const typeStr = c.property_type || 'Cabaña';
        const capStr = c.max_capacity ? (c.max_capacity + ' Huéspedes') : '-';

        const row = `
            <tr>
                <td data-label="Cabaña"><strong>${c.name}</strong><span class="guest-subtitle"><i class="ph ph-map-pin"></i> ${c.location}</span></td>
                <td data-label="Capacidad y Tipo">${capStr}<span class="guest-subtitle">${typeStr}</span></td>
                <td data-label="Precio Venta"><strong>${price}</strong>${margenHTML}</td>
                <td data-label="Estado Publicación">${badgePub}</td>
                <td data-label="Estado Sync">${syncIcon}</td>
                <td data-label="Acciones" class="action-td">
                    <button class="action-btn" onclick="toggleMenu('menu-${c.id}')"><i class="ph-bold ph-dots-three-vertical"></i></button>
                    <div class="action-menu" id="menu-${c.id}">
                        <button onclick="actionViewWeb('${c.id}')"><i class="ph ph-eye"></i> Ver en web</button>
                        <button onclick="actionEditCabin('${c.id}')"><i class="ph ph-pencil-simple"></i> Editar ficha</button>
                        <button onclick="actionDuplicateCabin('${c.id}', event)"><i class="ph ph-copy"></i> Duplicar</button>
                        <button onclick="actionForceSync('${c.id}', event)"><i class="ph ph-arrows-clockwise"></i> Forzar sync</button>
                        <button class="text-danger" onclick="actionArchiveCabin('${c.id}')"><i class="ph ph-archive"></i> Archivar</button>
                    </div>
                </td>
            </tr>
        `;
        tableBody.insertAdjacentHTML('beforeend', row);
    });
}

// Global UI Function for row actions
window.toggleMenu = function(menuId) {
    document.querySelectorAll('.action-menu.show').forEach(m => {
        if(m.id !== menuId) m.classList.remove('show');
    });
    const menu = document.getElementById(menuId);
    if(menu) menu.classList.toggle('show');
};

// ACTIONS LOGIC
window.actionViewWeb = function(id) {
    // Redirige al frontend (Idealmente pasando un #id)
    window.open(`index.html`, '_blank');
};

window.actionEditCabin = function(id) {
    const cab = window.adminCabinsCache.find(c => String(c.id) === String(id));
    if(!cab) return;

    window.currentEditingCabinId = id;
    
    document.getElementById('cab-name').value = cab.name || '';
    document.getElementById('cab-location').value = cab.location || '';
    document.getElementById('cab-type').value = cab.property_type || 'Cabaña';
    document.getElementById('cab-capacity').value = cab.max_capacity || 2;
    document.getElementById('cab-desc').value = cab.short_description || '';
    document.getElementById('cab-estado').value = cab.publish_status || 'Borrador';
    document.getElementById('cab-cost').value = cab.owner_base_price || 0;
    document.getElementById('cab-sell').value = cab.sell_price || 0;
    document.getElementById('cab-min-nights').value = cab.min_nights || 1;
    document.getElementById('cab-cleaning').value = cab.cleaning_fee || 0;
    document.getElementById('cab-owner-notes').value = cab.owner_info || '';
    document.getElementById('cab-main-img').value = cab.image_url || '';
    document.getElementById('cab-gallery').value = cab.gallery || '';
    document.getElementById('cab-checkin').value = cab.check_in_time || '15:00';
    document.getElementById('cab-checkout').value = cab.check_out_time || '11:00';
    document.getElementById('cab-amenities').value = cab.amenities || '';
    document.getElementById('cab-rules').value = cab.special_rules || '';
    document.getElementById('cab-calendar').value = cab.calendar_link || '';

    // Modificar UI del botón
    document.getElementById('btn-save-cabin-final').innerText = "Actualizar Propiedad";
    document.getElementById('modal-new-cabin').classList.add('visible');
};

window.actionDuplicateCabin = async function(id, e) {
    const btn = e.currentTarget;
    btn.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Clonando...`;
    
    let cab = window.adminCabinsCache.find(c => String(c.id) === String(id));
    if(!cab) return;
    
    // Preparar clon
    let clon = { ...cab };
    delete clon.id;
    delete clon.created_at;
    clon.name = clon.name + " (Copia)";
    clon.publish_status = 'Borrador';

    try {
        const { error } = await window.miBaseDeDatos.from('cabins').insert([clon]);
        if(error) throw error;
        fetchAdminCabins();
    } catch(err) {
        console.error("Error duplicando:", err);
        btn.innerHTML = `<i class="ph ph-warning"></i> Error`;
    }
};

window.actionForceSync = async function(id, e) {
    const btn = e.currentTarget;
    const originalText = btn.innerHTML;
    btn.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Sincronizando...`;
    
    // Simular retraso de red
    setTimeout(async () => {
        const statuses = ['Verde', 'Rojo'];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        await window.miBaseDeDatos.from('cabins').update({sync_status: randomStatus}).eq('id', id);
        fetchAdminCabins();
    }, 1500);
};

window.actionArchiveCabin = function(id) {
    window.showConfirmDialog(
        '¿Archivar esta cabaña?',
        'La propiedad quedará archivada y no visible públicamente. Puedes revertirlo editando la ficha.',
        async () => {
            const { error } = await window.miBaseDeDatos.from('cabins').update({publish_status: 'Archivada'}).eq('id', id);
            if (error) { window.showToast('Error al archivar: ' + error.message, 'error'); return; }
            window.showToast('Cabaña archivada correctamente', 'success');
            fetchAdminCabins();
        }
    );
};


window.actionEditReserva = function(id) {
    if(!window.adminReservationsCache) return;
    const res = window.adminReservationsCache.find(r => String(r.id) === String(id));
    if(!res) return;

    window.currentEditingResId = id;
    
    // Poblar Formulario
    document.getElementById('res-nombre').value = res.client_name || '';
    document.getElementById('res-apellido').value = res.client_lastname || '';
    document.getElementById('res-cedula').value = res.client_id_number || '';
    document.getElementById('res-telefono').value = res.client_phone || '';
    document.getElementById('res-ciudad').value = res.client_city || '';
    document.getElementById('res-correo').value = res.client_email || '';
    document.getElementById('res-emergencia').value = res.emergency_contact || '';
    document.getElementById('res-fuente').value = res.source_channel || 'Directo';
    document.getElementById('res-cabana').value = res.cabin_id || '';
    document.getElementById('res-personas').value = res.guests_count || 1;
    document.getElementById('res-checkin').value = res.check_in || '';
    document.getElementById('res-checkout').value = res.check_out || '';
    
    // Forzar recalculo oculto o poblar manual
    document.getElementById('res-noches').value = res.total_nights || 0;
    document.getElementById('res-precionoche').value = res.price_per_night || 0;
    document.getElementById('res-valortotal').value = window.formatCOP(res.total_value);
    document.getElementById('res-comision').value = res.expected_commission || 0;

    document.getElementById('res-notas').value = res.special_requests || '';
    document.getElementById('res-estado').value = res.operational_status || 'Confirmada';
    
    // UI Ajustes de Modo Creación/Edición
    document.getElementById('group-abono-inicial').style.display = 'none'; // ocultar campo inicial
    document.getElementById('msg-caja-nueva').style.display = 'none';
    document.getElementById('caja-history-container').style.display = 'block';

    // Poblar Finanzas y Abonos Históricos
    const totalV = res.total_value || 0;
    let pagado = 0;
    const payListWrap = document.getElementById('caja-payments-list');
    payListWrap.innerHTML = '';

    if(res.payments && res.payments.length > 0) {
        res.payments.forEach(p => {
            pagado += Number(p.amount);
            // Ya que no tenemos fecha automática en la DB, mostramos un genérico o el ID de la transacción
            const fDate = p.created_at ? new Date(p.created_at).toLocaleDateString('es-CO') : `Pago Ref. #${p.id || 'N/A'}`;
            
            payListWrap.innerHTML += `
                <tr>
                    <td style="color:var(--text-muted);">${fDate}</td>
                    <td style="font-weight:bold; color:var(--accent);">${window.formatCOP(p.amount)}</td>
                </tr>
            `;
        });
    } else {
        payListWrap.innerHTML = `<tr><td colspan="2" style="text-align:center; color:var(--text-muted);">Sin abonos registrados aún.</td></tr>`;
    }

    const owing = totalV - pagado;
    document.getElementById('fin-total-display').innerText = window.formatCOP(totalV);
    document.getElementById('fin-paid-display').innerText = window.formatCOP(pagado);
    document.getElementById('fin-owing-display').innerText = window.formatCOP(owing);
    document.getElementById('fin-owing-display').style.color = owing > 0 ? "var(--danger)" : "var(--accent)";

    // Wire-up Quick Add
    document.getElementById('btn-quick-add-payment').onclick = function() {
        document.getElementById('modal-reserva').classList.remove('visible');
        window.actionAddPaymentUI(id);
    };

    document.getElementById('btn-save-reservation').innerText = "Actualizar Registro";
    document.getElementById('modal-reserva').classList.add('visible');
    
    // Switch to first tab
    if(window.switchReservaTab) window.switchReservaTab('res-tab-1');
};

window.actionAddPaymentUI = function(id) {
    document.getElementById('pay-res-id').value = id;
    document.getElementById('pay-amount').value = '';
    document.getElementById('btn-submit-payment').innerText = "Confirmar Pago";
    document.getElementById('modal-payment').classList.add('visible');
};

window.actionChat = function(id) {
    if(!window.adminReservationsCache) return;
    const res = window.adminReservationsCache.find(r => String(r.id) === String(id));
    if(!res || !res.client_phone) return;
    
    // Limpiar basura del télefono exceptuando el signo +
    const cleanPhone = res.client_phone.replace(/[^\d+]/g, '');
    window.open(`https://wa.me/${cleanPhone}`, '_blank');
};

window.actionQuickConfirm = async function(id) {
    document.getElementById('res-'+id).classList.remove('show');
    const { error } = await window.miBaseDeDatos.from('reservations').update({ operational_status: 'Confirmada' }).eq('id', id);
    if(error) alert('Error: ' + error.message);
    else fetchReservations();
};

window.actionCancelReserva = function(id) {
    document.getElementById('res-'+id).classList.remove('show');
    window.showConfirmDialog('¿Cancelar esta reserva?', 'Pasará al archivo como Cancelada permanentemente.', async () => {
        const { error } = await window.miBaseDeDatos.from('reservations').update({ operational_status: 'Cancelada' }).eq('id', id);
        if(error) alert('Error: ' + error.message);
        else fetchReservations();
    });
};

// Cerrar menús clickeando afuera
window.addEventListener('click', function(e) {
    if (!e.target.closest('.action-td')) {
        document.querySelectorAll('.action-menu.show').forEach(m => m.classList.remove('show'));
    }
});

// ==========================================
// CÓDIGO NUEVO (FASE 3): CRM RESERVAS
// ==========================================

// --- Variables Globales MasterGrid ---
window.filterResTab = 'Todas';
window.filterResGrid = { cliente: '', cabana: '', estado: '', canal: '', fecha: '', monto: 0 };

async function fetchCabinsForSelect() {
    const selects = [document.getElementById('res-cabana'), document.getElementById('filter-cabana'), document.getElementById('drawer-cabana')];
    const { data: cabins } = await window.miBaseDeDatos.from('cabins').select('id, name');
    window.adminCabinsCache = cabins; // Cache for commission calc
    
    selects.forEach(s => {
        if(!s) return;
        if(s.id === 'filter-cabana' || s.id === 'drawer-cabana') s.innerHTML = '<option value="">Todas las Cabañas</option>';
        else s.innerHTML = '<option value="">Seleccione una cabaña...</option>';
        if (cabins) {
            cabins.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.textContent = c.name;
                s.appendChild(opt);
            });
        }
    });
}

// Escuchadores de Filtros (Segmented Control + Drawer)
function setupMasterGridListeners() {
    // Segmented Control (reemplaza las viejas filter-tabs)
    document.querySelectorAll('.seg-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            window.filterResTab = e.currentTarget.getAttribute('data-status');
            applyMasterFilters();
        });
    });

    // Búsqueda inline (toolbar-search)
    const searchInput = document.getElementById('filter-cliente');
    if(searchInput) searchInput.addEventListener('input', (e) => {
        window.filterResGrid.cliente = e.target.value.toLowerCase();
        applyMasterFilters();
    });

    // Filter Drawer: Open / Close / Apply / Clear
    const drawer = document.getElementById('filter-drawer');
    const overlay = document.getElementById('filter-overlay');
    const btnOpen = document.getElementById('btn-open-filters');
    const btnClose = document.getElementById('btn-close-drawer');
    const btnApply = document.getElementById('btn-apply-filters');
    const btnClear = document.getElementById('btn-clear-filters');

    function openDrawer() {
        drawer.classList.add('open');
        overlay.classList.add('open');
    }
    function closeDrawer() {
        drawer.classList.remove('open');
        overlay.classList.remove('open');
    }

    if(btnOpen) btnOpen.addEventListener('click', openDrawer);
    if(btnClose) btnClose.addEventListener('click', closeDrawer);
    if(overlay) overlay.addEventListener('click', closeDrawer);

    if(btnApply) btnApply.addEventListener('click', () => {
        // Transfer drawer values to the hidden legacy filter elements
        window.filterResGrid.cabana = document.getElementById('drawer-cabana').value;
        window.filterResGrid.estado = document.getElementById('drawer-estado').value.toLowerCase();
        window.filterResGrid.canal = document.getElementById('drawer-canal').value.toLowerCase();
        window.filterResGrid.fecha = document.getElementById('drawer-fecha').value;
        window.filterResGrid.monto = parseFloat(document.getElementById('drawer-monto').value || 0);
        
        // Update filter button visual indicator
        const hasActive = window.filterResGrid.cabana || window.filterResGrid.estado || 
                          window.filterResGrid.canal || window.filterResGrid.fecha || window.filterResGrid.monto > 0;
        if(btnOpen) btnOpen.classList.toggle('has-filters', hasActive);
        
        applyMasterFilters();
        closeDrawer();
    });

    if(btnClear) btnClear.addEventListener('click', () => {
        document.getElementById('drawer-cabana').value = '';
        document.getElementById('drawer-estado').value = '';
        document.getElementById('drawer-canal').value = '';
        document.getElementById('drawer-fecha').value = '';
        document.getElementById('drawer-monto').value = '';
        window.filterResGrid = { cliente: window.filterResGrid.cliente, cabana: '', estado: '', canal: '', fecha: '', monto: 0 };
        if(btnOpen) btnOpen.classList.remove('has-filters');
        applyMasterFilters();
        closeDrawer();
    });
}

async function fetchReservations() {
    const tbody = document.getElementById('admin-reservas-list');
    if(!tbody) return;

    // Actualizado: Extraemos la columna expected_commission
    const { data: resList, error } = await window.miBaseDeDatos
        .from('reservations')
        .select(`
            *,
            cabins ( name ),
            payments ( id, amount )
        `)
        .order('created_at', { ascending: false });

    if (error) {
        tbody.innerHTML = `<tr><td colspan="13" style="text-align:center; color:red;">Error BD: ${error.message}</td></tr>`;
        return;
    }

    window.adminReservationsCache = resList; // Global cache master
    
    // Build global payments cache from nested data
    window.adminPaymentsCache = [];
    resList.forEach(r => {
        if (r.payments && Array.isArray(r.payments)) {
            r.payments.forEach(p => {
                window.adminPaymentsCache.push({ ...p, reservation_id: r.id });
            });
        }
    });
    
    setupMasterGridListeners(); // Iniciar escuchadores
    applyMasterFilters(); // Ejecuta render
}

function applyMasterFilters() {
    if(!window.adminReservationsCache) return;
    
    let filtered = window.adminReservationsCache.filter(r => {
        // Filtro por Tab
        if(window.filterResTab !== 'Todas') {
            if(window.filterResTab === 'Historial' && r.operational_status !== 'Check-Out') return false;
            // "Activas" consideramos sólo cuando está hospedado "Check-In" o genérico
            else if(window.filterResTab === 'Activas' && r.operational_status !== 'Check-In') return false;
            else if(window.filterResTab !== 'Historial' && window.filterResTab !== 'Activas' && r.operational_status !== window.filterResTab) return false;
        }

        // Filtro por Grid
        const f = window.filterResGrid;
        if(f.monto > 0 && r.total_value < f.monto) return false;
        if(f.cabana && r.cabin_id !== f.cabana) return false;
        if(f.estado && r.operational_status !== f.estado) return false;
        if(f.canal && r.source_channel !== f.canal) return false;
        if(f.fecha && r.check_in !== f.fecha) return false;
        
        // Cliente o código
        if(f.cliente) {
            const searchStr = `${r.client_name} ${r.client_lastname} ${r.id}`.toLowerCase();
            if(!searchStr.includes(f.cliente)) return false;
        }

        return true;
    });

    renderReservationsTable(filtered);
}

function renderReservationsTable(dataList) {
    const tbody = document.getElementById('admin-reservas-list');
    if(!tbody) return;

    if (dataList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="13" style="text-align:center; color:var(--text-muted); padding:30px;">No se encontraron reservas con esos filtros.</td></tr>`;
        return;
    }

    tbody.innerHTML = '';
    dataList.forEach(r => {
        // Dinero
        const total = r.total_value || 0;
        let p = 0;
        if(r.payments) r.payments.forEach(px => p += Number(px.amount));
        const owing = total - p;
        const comm = r.expected_commission || 0;

        // Operativo Badge
        let badgeOp = `<span class="badge badge-draft">${r.operational_status}</span>`;
        if(r.operational_status === 'Confirmada') badgeOp = `<span class="badge badge-published">Confirmada</span>`;
        else if(r.operational_status === 'Check-In') badgeOp = `<span class="badge" style="background:#55c5001a; border: 1px solid #55c50050; color:#55c500;">En Cabaña</span>`;
        else if(r.operational_status === 'Cancelada') badgeOp = `<span class="badge badge-archived">Cancelada</span>`;
        else if(r.operational_status === 'Check-Out') badgeOp = `<span class="badge" style="background:#000; color:#fff;">Historial (Fuera)</span>`;

        // Utilidades UI
        const formatDate = (ds) => { if(!ds) return '-'; const pd = ds.split('-'); return `${pd[2]}/${pd[1]}/${pd[0]}`; };
        const cabinName = r.cabins ? r.cabins.name : 'Sin Asignar';
        const hashCod = r.id ? String(r.id).split('-')[0].substring(0,5).toUpperCase() : 'N/A';
        
        // Acciones WhatsApp
        const cleanPhone = r.client_phone ? r.client_phone.replace(/[^\d+]/g, '') : '';
        const wapLink = cleanPhone ? `https://wa.me/${cleanPhone}` : '#';
        const waText = encodeURIComponent(`Hola ${r.client_name}, te saludamos de Nature CRM. Te contactamos por tu reserva a la cabaña ${cabinName} del ${formatDate(r.check_in)}.`);

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong style="color:var(--text-muted);">#${hashCod}</strong></td>
            <td><strong>${r.client_name} ${r.client_lastname}</strong><br><span style="color:var(--text-muted); font-size:0.8rem;">${r.client_phone}</span></td>
            <td>${cabinName}</td>
            <td>${formatDate(r.check_in)}</td>
            <td>${formatDate(r.check_out)}</td>
            <td>${r.total_nights || 0} n</td>
            <td><strong>${window.formatCOP(total)}</strong></td>
            <td style="color:var(--accent);">${window.formatCOP(p)}</td>
            <td style="color:${owing > 0 ? 'var(--danger)' : 'var(--text-muted)'}">${window.formatCOP(owing)}</td>
            <td style="color:var(--text-muted);">${window.formatCOP(comm)}</td>
            <td>${badgeOp}</td>
            <td>${r.source_channel || '-'}</td>
            <td class="action-td">
                <button class="action-btn" onclick="toggleMenu('res-${r.id}')"><i class="ph-bold ph-dots-three-vertical"></i></button>
                <div class="action-menu" id="res-${r.id}">
                    <button onclick="actionEditReserva('${r.id}')"><i class="ph ph-eye"></i> Ficha Completa</button>
                    <button onclick="actionQuickConfirm('${r.id}')"><i class="ph ph-check-circle" style="color:var(--accent)"></i> Aprobar (A Confirmada)</button>
                    <button onclick="window.open('${wapLink}?text=${waText}', '_blank')"><i class="ph ph-paper-plane-right"></i> Enviar Confirmación WS</button>
                    <button onclick="actionAddPaymentUI('${r.id}')"><i class="ph ph-money"></i> Añadir Pago</button>
                    ${r.operational_status !== 'Cancelada' ? `<button class="text-danger" onclick="actionCancelReserva('${r.id}')"><i class="ph ph-x"></i> Cancelar</button>` : ''}
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });

    if(window.updateDashboardUI) window.updateDashboardUI();
}

// ==========================================
// MÓDULO COMISIONES — REGISTRO FINANCIERO INFORMATIVO
// (Sin gestión de pagos — pagos se manejan fuera del CRM)
// ==========================================
async function fetchOwnersLedger() {
    const grid = document.getElementById('owners-ledger-grid');
    if(!grid) return;
    grid.innerHTML = '<div style="padding:20px; color:var(--text-dim);">Calculando resumen financiero...</div>';

    // 1. Traemos la caché si existe
    let cList = window.adminCabinsCache;
    if(!cList) { const {data: cab} = await window.miBaseDeDatos.from('cabins').select('*'); cList = cab; window.adminCabinsCache = cab; }
    
    let rList = window.adminReservationsCache;
    if(!rList) { const {data: res} = await window.miBaseDeDatos.from('reservations').select('*, cabins(name)'); rList = res; window.adminReservationsCache = res; }

    if(!cList || cList.length === 0) {
        grid.innerHTML = '<div style="padding:20px; color:var(--text-dim);">No hay cabañas registradas.</div>';
        return;
    }

    // KPIs GLOBALES
    let totalReservasGlobal = 0;
    let totalVentasGlobal = 0;
    let totalComisionGlobal = 0;
    let totalPropietariosGlobal = 0;

    grid.innerHTML = '';
    
    cList.forEach(cab => {
        // Reservas válidas (Confirmada, Check-In, Check-Out = servicio prestado o por prestar)
        const myRes = rList.filter(r => r.cabin_id === cab.id && 
            (r.operational_status === 'Confirmada' || r.operational_status === 'Check-In' || r.operational_status === 'Check-Out'));
        
        // Cálculos financieros
        let totalNoches = 0;
        let totalVentas = 0;
        let totalComision = 0;

        myRes.forEach(r => {
            totalNoches += (r.total_nights || 0);
            totalVentas += (r.total_value || 0);
            totalComision += (r.expected_commission || 0);
        });

        const costoPropietario = totalNoches * (cab.owner_base_price || 0);
        
        // Acumular globales
        totalReservasGlobal += myRes.length;
        totalVentasGlobal += totalVentas;
        totalComisionGlobal += totalComision;
        totalPropietariosGlobal += costoPropietario;

        // Tabla de reservas dentro de la card
        let reservasHtml = '';
        if (myRes.length > 0) {
            reservasHtml = '<div class="ledger-detail-table"><table style="width:100%; font-size:0.75rem; margin-top:8px;"><thead><tr><th>Cliente</th><th>Noches</th><th>Venta</th><th>Comisión</th></tr></thead><tbody>';
            myRes.forEach(r => {
                reservasHtml += `<tr>
                    <td>${r.client_name} ${r.client_lastname || ''}</td>
                    <td>${r.total_nights}n</td>
                    <td>${window.formatCOP(r.total_value)}</td>
                    <td>${window.formatCOP(r.expected_commission)}</td>
                </tr>`;
            });
            reservasHtml += '</tbody></table></div>';
        } else {
            reservasHtml = '<div style="font-size:0.75rem; color:var(--text-dim); margin-top:8px; text-align:center;">Sin reservas activas</div>';
        }

        // Montar HTML Card INFORMATIVA
        grid.innerHTML += `
            <div class="ledger-card">
                <div class="ledger-card-header">
                    <h3>${cab.name}</h3>
                    <span style="font-size:0.75rem; background:rgba(255,255,255,0.06); padding:3px 8px; border-radius:10px; color:var(--text-muted);">Base: ${window.formatCOP(cab.owner_base_price)}/noche</span>
                </div>
                <div class="ledger-metric">
                    <span class="ledger-metric-label">Reservas:</span>
                    <span class="ledger-metric-value">${myRes.length}</span>
                </div>
                <div class="ledger-metric">
                    <span class="ledger-metric-label">Noches Totales:</span>
                    <span class="ledger-metric-value">${totalNoches}n</span>
                </div>
                <div class="ledger-metric">
                    <span class="ledger-metric-label">Ingreso por Ventas:</span>
                    <span class="ledger-metric-value">${window.formatCOP(totalVentas)}</span>
                </div>
                <div class="ledger-metric success">
                    <span class="ledger-metric-label">Tu Comisión:</span>
                    <span class="ledger-metric-value" style="color:#30D158; font-weight:600;">${window.formatCOP(totalComision)}</span>
                </div>
                <div class="ledger-metric" style="margin-top:8px; border-top:1px solid var(--border-color); padding-top:8px;">
                    <span class="ledger-metric-label"><strong>Corresponde al Propietario:</strong></span>
                    <span class="ledger-metric-value" style="color:#FF9F0A; font-weight:600;">${window.formatCOP(costoPropietario)}</span>
                </div>
                ${reservasHtml}
            </div>
        `;
    });

    // Actualizar KPIs globales
    const elRes = document.getElementById('com-kpi-reservas');
    const elVen = document.getElementById('com-kpi-ventas');
    const elCom = document.getElementById('com-kpi-comision');
    const elPro = document.getElementById('com-kpi-propietarios');
    if(elRes) elRes.innerText = totalReservasGlobal;
    if(elVen) elVen.innerText = window.formatCOP(totalVentasGlobal);
    if(elCom) elCom.innerText = window.formatCOP(totalComisionGlobal);
    if(elPro) elPro.innerText = window.formatCOP(totalPropietariosGlobal);
}

document.addEventListener('DOMContentLoaded', () => {
    // Funcionalidad global de cierre de modales (Patrón Arquitectónico)
    document.querySelectorAll('.btn-close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if(modal) modal.classList.remove('visible');
        });
    });

});

// --- Funciones Globales de UI ---
window.formatCOP = function(value) {
    if(!value || isNaN(value)) value = 0;
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0,
        minimumFractionDigits: 0
    }).format(value).replace(/,/g, '.'); // Asegura punto de miles
};

// === TOAST NOTIFICATION SYSTEM ===
window.showToast = function(message, type = 'success', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const iconMap = { success: 'ph-check-circle', error: 'ph-warning-circle', info: 'ph-info' };
    const colorMap = { success: '#30D158', error: '#FF453A', info: '#E5A93D' };
    const icon = iconMap[type] || iconMap.info;
    const color = colorMap[type] || colorMap.info;

    const toast = document.createElement('div');
    toast.style.cssText = `
        background: var(--bg-elevated);
        border: 1px solid ${color}44;
        color: var(--text-base);
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 0.82rem;
        display: flex;
        align-items: center;
        gap: 8px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        pointer-events: none;
        animation: toastIn 0.25s ease forwards;
        min-width: 220px;
        max-width: 340px;
        text-align: center;
        justify-content: center;
    `;
    toast.innerHTML = `<i class="ph-fill ${icon}" style="color:${color}; font-size:1rem;"></i> ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 320);
    }, duration);
};

// Inyectar animación del toast
if (!document.getElementById('toast-style')) {
    const s = document.createElement('style');
    s.id = 'toast-style';
    s.textContent = `@keyframes toastIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }`;
    document.head.appendChild(s);
}

// === CONFIRM DIALOG (reemplaza alert) ===
window.showConfirmDialog = function(title, body, onConfirm) {
    const modal = document.getElementById('modal-confirm');
    if (!modal) { if (confirm(title + '\n' + body)) onConfirm(); return; }

    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-body').innerText = body;
    modal.classList.add('visible');

    // Limpiar listeners anteriores clonando nodos
    const replaceBtn = (id) => {
        const old = document.getElementById(id);
        if (!old) return null;
        const fresh = old.cloneNode(true);
        old.parentNode.replaceChild(fresh, old);
        return fresh;
    };

    const btnOk = replaceBtn('btn-confirm-ok');
    const btnCancel = replaceBtn('btn-confirm-cancel');
    const btnCancel2 = replaceBtn('btn-confirm-cancel2');

    const close = () => modal.classList.remove('visible');
    if (btnCancel) btnCancel.onclick = close;
    if (btnCancel2) btnCancel2.onclick = close;
    if (btnOk) {
        btnOk.onclick = async () => {
            const original = btnOk.innerHTML;
            btnOk.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Ejecutando...`;
            btnOk.disabled = true;
            try {
                await onConfirm();
            } finally {
                btnOk.innerHTML = original;
                btnOk.disabled = false;
                close();
            }
        };
    }
};



window.updateDashboardUI = function() {
    const cCache = window.adminCabinsCache || [];
    const rCache = window.adminReservationsCache || [];

    // === 1. TARJETAS KPI ===
    const publicCabins = cCache.filter(c => c.publish_status === 'Publicada').length;
    const elKpiCab = document.getElementById('dash-kpi-cabins');
    if(elKpiCab) elKpiCab.innerText = publicCabins;

    const tStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD local format reliable
    const future30 = new Date();
    future30.setDate(future30.getDate() + 30);
    const fStr = future30.toLocaleDateString('en-CA');

    const activeRes = rCache.filter(r => {
        if(r.operational_status === 'Cancelada' || r.operational_status === 'Borrador') return false;
        return (r.check_in >= tStr && r.check_in <= fStr) || (r.check_in <= tStr && r.check_out >= tStr);
    });
    const elKpiRes = document.getElementById('dash-kpi-res');
    if(elKpiRes) elKpiRes.innerText = activeRes.length;

    const currentMonth = tStr.slice(0,7);
    let mesIngresos = 0;
    rCache.forEach(r => {
        if(r.operational_status !== 'Cancelada' && r.check_in && r.check_in.startsWith(currentMonth)) {
            mesIngresos += (r.total_value || 0);
        }
    });
    const elKpiRev = document.getElementById('dash-kpi-rev');
    if(elKpiRev) elKpiRev.innerText = window.formatCOP(mesIngresos);

    // === 2. OPERATIVA DE HOY (Logística) ===
    const listOps = document.getElementById('dash-list-ops');
    if(listOps) {
        listOps.innerHTML = '';
        let opsCount = 0;
        rCache.forEach(r => {
            if(r.operational_status === 'Cancelada') return;
            const cabName = r.cabins && r.cabins.name ? r.cabins.name : 'Propiedad';
            const cabBase = cCache.find(x => x.id === r.cabin_id);
            const inTime = cabBase?.check_in_time || '15:00';
            const outTime = cabBase?.check_out_time || '11:00';

            if(r.check_in === tStr) {
                listOps.innerHTML += `
                    <li>
                        <div>
                            <span class="dash-badge" style="background:rgba(85, 197, 0, 0.1); color:#55c500;">Entrada</span> 
                            <strong style="margin-left:5px;">${inTime}</strong>
                            <div style="font-size:0.85rem; color:var(--text-muted); margin-top:5px;">${r.client_name} ${r.client_lastname} &rsaquo; ${cabName}</div>
                        </div>
                    </li>`;
                opsCount++;
            }
            if(r.check_out === tStr) {
                listOps.innerHTML += `
                    <li>
                        <div>
                            <span class="dash-badge" style="background:rgba(255, 74, 74, 0.1); color:#ff4a4a;">Salida</span> 
                            <strong style="margin-left:5px;">${outTime}</strong>
                            <div style="font-size:0.85rem; color:var(--text-muted); margin-top:5px;">${r.client_name} ${r.client_lastname} &rsaquo; ${cabName}</div>
                        </div>
                    </li>`;
                opsCount++;
            }
        });
        if(opsCount === 0) listOps.innerHTML = '<li class="dash-empty">Día libre. Sin Check-in ni Check-out programados.</li>';
    }

    // === 3. RADAR FINANCIERO (Deudas) ===
    const listFin = document.getElementById('dash-list-fin');
    if(listFin) {
        listFin.innerHTML = '';
        let finCount = 0;
        rCache.forEach(r => {
            if(r.operational_status === 'Cancelada' || r.operational_status === 'Borrador') return;
            const total = r.total_value || 0;
            let p = 0;
            if(r.payments) r.payments.forEach(px => p += Number(px.amount));
            const owing = total - p;
            
            // Evaluamos si debe dinero y faltan pocos días para que llegue o ya está acá
            if(owing > 0 && r.check_in <= fStr) {
                const cleanPhone = r.client_phone ? r.client_phone.replace(/[^\d+]/g, '') : '';
                const wapBtn = cleanPhone ? `<a href="https://wa.me/${cleanPhone}" target="_blank" style="color:#25D366; font-size:1.8rem; background:rgba(37, 211, 102, 0.1); padding:5px; border-radius:50%; display:flex; align-items:center; justify-content:center;"><i class="ph ph-whatsapp-logo"></i></a>` : '';
                
                listFin.innerHTML += `
                    <li>
                        <div>
                            <strong style="font-size: 0.95rem;">${r.client_name} ${r.client_lastname}</strong>
                            <div style="font-size:0.85rem; color:var(--text-muted); margin-top:3px;">
                                Faltan <span style="color:var(--danger); font-weight:bold;">${window.formatCOP(owing)}</span>
                            </div>
                        </div>
                        ${wapBtn}
                    </li>`;
                finCount++;
            }
        });
        if(finCount === 0) listFin.innerHTML = '<li class="dash-empty">Todo al día. No hay morosidad próxima.</li>';
    }

    // === 4. KPIs PRO (nuevos) ===
    // Comisión del Mes
    let mesComision = 0;
    rCache.forEach(r => {
        if (r.operational_status !== 'Cancelada' && r.check_in && r.check_in.startsWith(currentMonth)) {
            mesComision += (r.expected_commission || 0);
        }
    });
    const elComm = document.getElementById('dash-kpi-comm');
    if (elComm) elComm.innerText = window.formatCOP(mesComision);

    // Cotizaciones Abiertas
    const qCache = window.adminQuotesCache || [];
    const openQuotes = qCache.filter(q => q.status !== 'Ganada' && q.status !== 'Perdida').length;
    const elQuotes = document.getElementById('dash-kpi-quotes');
    if (elQuotes) elQuotes.innerText = openQuotes;

    // Tasa de Conversión
    const totalQ = qCache.length;
    const ganadas = qCache.filter(q => q.status === 'Ganada').length;
    const convRate = totalQ > 0 ? Math.round((ganadas / totalQ) * 100) : 0;
    const elConv = document.getElementById('dash-kpi-conv');
    if (elConv) {
        elConv.innerText = convRate + '%';
        elConv.style.color = convRate >= 50 ? '#30D158' : convRate >= 25 ? '#FF9F0A' : 'var(--danger)';
    }

    // === 5. LEADS RECIENTES ===
    const listLeads = document.getElementById('dash-list-leads');
    if (listLeads) {
        listLeads.innerHTML = '';
        const recentLeads = qCache.filter(q => q.status !== 'Perdida').slice(0, 5);
        if (recentLeads.length === 0) {
            listLeads.innerHTML = '<li class="dash-empty">Sin cotizaciones recientes.</li>';
        } else {
            recentLeads.forEach(q => {
                const statusColor = q.status === 'Ganada' ? '#30D158' : q.status === 'Seguimiento' ? '#FF9F0A' : 'var(--accent)';
                const dateStr = q.created_at ? new Date(q.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }) : '';
                listLeads.innerHTML += `
                    <li>
                        <div>
                            <strong style="font-size:0.85rem;">${q.client_name}</strong>
                            <div style="font-size:0.75rem; color:var(--text-muted);">${q.cabin_interest || 'Sin cabaña'} · ${dateStr}</div>
                        </div>
                        <span class="dash-badge" style="background:${statusColor}22; color:${statusColor};">${q.status || 'Nueva'}</span>
                    </li>`;
            });
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    fetchCabinsForSelect();
    fetchReservations();
    
    // Al guardar el form manual de CRM
    window.currentEditingResId = null;
    const formResv = document.getElementById('form-nueva-reserva');
    if(formResv) {
        formResv.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-save-reservation');
            btn.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Registrando...`;
            btn.disabled = true;

            try {
                const diffDias = parseInt(document.getElementById('res-noches').value || 0);
                const pNoche = parseFloat(document.getElementById('res-precionoche').value || 0);
                const totalValue = diffDias * pNoche;

                const resData = {
                    client_name: document.getElementById('res-nombre').value,
                    client_lastname: document.getElementById('res-apellido').value,
                    client_id_number: document.getElementById('res-cedula').value,
                    client_phone: document.getElementById('res-telefono').value,
                    client_city: document.getElementById('res-ciudad').value,
                    client_email: document.getElementById('res-correo').value,
                    emergency_contact: document.getElementById('res-emergencia').value,
                    source_channel: document.getElementById('res-fuente').value,
                    cabin_id: document.getElementById('res-cabana').value,
                    guests_count: parseInt(document.getElementById('res-personas').value || 1),
                    check_in: document.getElementById('res-checkin').value,
                    check_out: document.getElementById('res-checkout').value,
                    total_nights: diffDias,
                    price_per_night: pNoche,
                    total_value: totalValue,
                    expected_commission: Number(document.getElementById('res-comision').value) || 0,
                    special_requests: document.getElementById('res-notas').value.trim(),
                    operational_status: document.getElementById('res-estado').value
                };

                if (window.currentEditingResId) {
                    const { error } = await window.miBaseDeDatos.from('reservations').update(resData).eq('id', window.currentEditingResId);
                    if(error) throw error;
                    console.log("¡Reserva Actualizada!");
                } else {
                    const { data: newRes, error } = await window.miBaseDeDatos.from('reservations').insert([resData]).select();
                    if(error) throw error;
                    
                    // Procesar Abono Inicial INMEDIATO
                    const amntIni = parseFloat(document.getElementById('res-abono-inicial').value || 0);
                    if (amntIni > 0 && newRes && newRes.length > 0) {
                        const { error: pErr } = await window.miBaseDeDatos.from('payments').insert([
                            { reservation_id: newRes[0].id, amount: amntIni }
                        ]);
                        if(pErr) console.warn("Error guardando abono inicial", pErr);
                    }
                    console.log("¡Reserva Creada!");
                }
               
               formResv.reset();
               window.currentEditingResId = null;
               document.getElementById('modal-reserva').classList.remove('visible');
               fetchReservations(); // Recargar tabla

            } catch (err) {
                console.error(err);
                btn.innerHTML = `<i class="ph ph-warning"></i> Error`;
                setTimeout(() => { btn.innerText = "Reintentar Registro"; btn.disabled = false; }, 3000);
            } finally {
                if(!btn.disabled) {
                    btn.innerText = "Guardar Registro de Reserva";
                    btn.disabled = false;
                }
            }
        });
    }

    // Modal Pago Lógica
    const formPay = document.getElementById('form-add-payment');
    const modalPay = document.getElementById('modal-payment');
    const closePay = document.getElementById('close-payment-modal');

    if(closePay) closePay.addEventListener('click', () => modalPay.classList.remove('visible'));
    
    if(formPay) {
        formPay.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnP = document.getElementById('btn-submit-payment');
            btnP.innerHTML = `<i class="ph ph-spinner ph-spin"></i> Registrando Pago...`;
            btnP.disabled = true;

            try {
                const res_id = document.getElementById('pay-res-id').value;
                const amt = parseFloat(document.getElementById('pay-amount').value);
                
                const { error } = await window.miBaseDeDatos.from('payments').insert([
                    { reservation_id: res_id, amount: amt } // Usará auth en backend futuro, status 'Completado' por db_default
                ]);
                if(error) throw error;

                formPay.reset();
                modalPay.classList.remove('visible');
                fetchReservations();
            } catch(e) {
                console.error(e);
                btnP.innerHTML = "Error al Guardar";
            } finally {
                btnP.innerHTML = "Confirmar Pago";
                btnP.disabled = false;
            }
        });
    }
});

// ==========================================
// FASE 2: MÓDULO COTIZACIONES / LEADS
// ==========================================

window.adminQuotesCache = [];
window.currentEditingQuoteId = null;
window.filterQuoteTab = 'Todas';
window.filterQuoteSearch = '';

// Tab navigation for Quote modal
window.switchQuoteTab = function(targetId) {
    const currentActive = document.querySelector('#modal-quote .tab-content.active');
    if (currentActive) {
        const inputs = currentActive.querySelectorAll('input:required');
        for (let input of inputs) {
            if (!input.reportValidity()) return;
        }
    }
    document.querySelectorAll('#quote-tabs-nav .tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#modal-quote .tab-content').forEach(c => c.classList.remove('active'));
    const btn = document.querySelector(`#quote-tabs-nav .tab-btn[data-tab="${targetId}"]`);
    const tab = document.getElementById(targetId);
    if (btn && tab) { btn.classList.add('active'); tab.classList.add('active'); }
};

// Also wire up tab-btn clicks within the quote modal
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#quote-tabs-nav .tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchQuoteTab(btn.dataset.tab));
    });
});

// Populate cabin select for quotes
function populateQuoteCabinSelect() {
    const sel = document.getElementById('quote-cabin');
    if (!sel || !window.adminCabinsCache) return;
    sel.innerHTML = '<option value="">Sin preferencia</option>';
    window.adminCabinsCache.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.name || c.id;
        opt.textContent = c.name;
        sel.appendChild(opt);
    });
}

// Fetch Quotes from Supabase
async function fetchQuotes() {
    const tbody = document.getElementById('quotes-list');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center; padding:20px; color:var(--text-dim);">Cargando cotizaciones...</td></tr>';

    try {
        const { data, error } = await window.miBaseDeDatos
            .from('quotes')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        window.adminQuotesCache = data || [];
    } catch (err) {
        console.warn('Tabla quotes no encontrada o error:', err.message);
        window.adminQuotesCache = [];
        tbody.innerHTML = '<tr><td colspan="11" class="empty-state"><i class="ph ph-warning-circle"></i><span>Tabla "quotes" no encontrada en Supabase. Ejecuta el SQL de creación.</span></td></tr>';
        return;
    }

    setupQuoteListeners();
    applyQuoteFilters();
}

// Setup listeners for quote segmented control + search
function setupQuoteListeners() {
    // Segmented Control
    document.querySelectorAll('#seg-quotes .seg-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('#seg-quotes .seg-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            window.filterQuoteTab = e.currentTarget.getAttribute('data-status');
            applyQuoteFilters();
        });
    });

    // Search
    const searchInput = document.getElementById('filter-quote');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            window.filterQuoteSearch = e.target.value.toLowerCase();
            applyQuoteFilters();
        });
    }
}

// Filter + Render
function applyQuoteFilters() {
    let filtered = window.adminQuotesCache.filter(q => {
        // Tab filter
        if (window.filterQuoteTab !== 'Todas' && q.status !== window.filterQuoteTab) return false;
        // Search filter
        if (window.filterQuoteSearch) {
            const searchStr = `${q.client_name} ${q.client_phone} ${q.client_email}`.toLowerCase();
            if (!searchStr.includes(window.filterQuoteSearch)) return false;
        }
        return true;
    });
    renderQuotesTable(filtered);
}

function renderQuotesTable(dataList) {
    const tbody = document.getElementById('quotes-list');
    if (!tbody) return;

    if (dataList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" class="empty-state"><i class="ph ph-chat-circle-dots"></i><span>No hay cotizaciones con esos filtros.</span></td></tr>';
        return;
    }

    const formatDate = (ds) => {
        if (!ds) return '—';
        const pd = ds.split('-');
        return `${pd[2]}/${pd[1]}/${pd[0]}`;
    };

    tbody.innerHTML = '';
    dataList.forEach(q => {
        // Status badge
        let badge = '';
        switch (q.status) {
            case 'Nueva': badge = '<span class="badge badge-draft">Nueva</span>'; break;
            case 'Seguimiento': badge = '<span class="badge badge-published">Seguimiento</span>'; break;
            case 'Ganada': badge = '<span class="badge" style="background:rgba(48,209,88,0.12); border:1px solid rgba(48,209,88,0.3); color:#30D158;">Ganada</span>'; break;
            case 'Perdida': badge = '<span class="badge badge-archived">Perdida</span>'; break;
            default: badge = `<span class="badge badge-draft">${q.status}</span>`;
        }

        const cleanPhone = q.client_phone ? q.client_phone.replace(/[^\d+]/g, '') : '';
        const wapLink = cleanPhone ? `https://wa.me/${cleanPhone}` : '#';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${q.client_name}</strong></td>
            <td>${q.client_phone || '—'}</td>
            <td>${q.source_channel || '—'}</td>
            <td>${formatDate(q.check_in_desired)}</td>
            <td>${formatDate(q.check_out_desired)}</td>
            <td>${q.guests || '—'}</td>
            <td>${q.cabin_interest || '—'}</td>
            <td>${q.budget ? window.formatCOP(q.budget) : '—'}</td>
            <td>${badge}</td>
            <td>${formatDate(q.next_followup)}</td>
            <td class="action-td">
                <button class="action-btn" onclick="toggleMenu('quote-${q.id}')"><i class="ph-bold ph-dots-three-vertical"></i></button>
                <div class="action-menu" id="quote-${q.id}">
                    <button onclick="actionEditQuote('${q.id}')"><i class="ph ph-pencil-simple"></i> Editar</button>
                    <button onclick="window.open('${wapLink}', '_blank')"><i class="ph ph-whatsapp-logo" style="color:#25D366;"></i> WhatsApp</button>
                    <button onclick="actionRegisterAbono('${q.id}')"><i class="ph ph-money" style="color:var(--accent);"></i> Registrar Abono → Reserva</button>
                    <button onclick="actionChangeQuoteStatus('${q.id}', 'Seguimiento')"><i class="ph ph-clock" style="color:#FF9F0A;"></i> Marcar Seguimiento</button>
                    <button class="text-danger" onclick="actionChangeQuoteStatus('${q.id}', 'Perdida')"><i class="ph ph-x-circle"></i> Marcar Perdida</button>
                </div>
            </td>`;
        tbody.appendChild(row);
    });
}

// Open Quote Modal (New)
document.addEventListener('DOMContentLoaded', () => {
    const btnNewQuote = document.getElementById('btn-new-quote');
    const modalQuote = document.getElementById('modal-quote');
    const btnCloseQuote = document.getElementById('close-quote-modal');

    if (btnNewQuote) {
        btnNewQuote.addEventListener('click', () => {
            window.currentEditingQuoteId = null;
            document.getElementById('form-new-quote').reset();
            document.getElementById('quote-modal-title').innerText = 'Nueva Cotización';
            document.getElementById('btn-save-quote').innerHTML = '<i class="ph ph-floppy-disk"></i> Guardar Cotización';
            populateQuoteCabinSelect();
            switchQuoteTab('tab-quote-lead');
            modalQuote.classList.add('visible');
        });
    }

    if (btnCloseQuote) {
        btnCloseQuote.addEventListener('click', () => modalQuote.classList.remove('visible'));
    }

    // Save Quote
    const formQuote = document.getElementById('form-new-quote');
    if (formQuote) {
        formQuote.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-save-quote');
            btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Guardando...';
            btn.disabled = true;

            try {
                const quoteData = {
                    client_name: document.getElementById('quote-name').value,
                    client_phone: document.getElementById('quote-phone').value,
                    client_email: document.getElementById('quote-email').value,
                    source_channel: document.getElementById('quote-channel').value,
                    check_in_desired: document.getElementById('quote-checkin').value || null,
                    check_out_desired: document.getElementById('quote-checkout').value || null,
                    guests: parseInt(document.getElementById('quote-guests').value || 2),
                    cabin_interest: document.getElementById('quote-cabin').value || null,
                    budget: parseFloat(document.getElementById('quote-budget').value || 0),
                    status: document.getElementById('quote-status').value,
                    next_followup: document.getElementById('quote-followup').value || null,
                    advisor: document.getElementById('quote-advisor').value || null,
                    notes: document.getElementById('quote-notes').value || null
                };

                if (window.currentEditingQuoteId) {
                    const { error } = await window.miBaseDeDatos.from('quotes').update(quoteData).eq('id', window.currentEditingQuoteId);
                    if (error) throw error;
                } else {
                    const { error } = await window.miBaseDeDatos.from('quotes').insert([quoteData]);
                    if (error) throw error;
                }

                formQuote.reset();
                window.currentEditingQuoteId = null;
                modalQuote.classList.remove('visible');
                fetchQuotes();

            } catch (err) {
                console.error('Error guardando cotización:', err);
                btn.innerHTML = '<i class="ph ph-warning"></i> Error';
                setTimeout(() => { btn.innerHTML = 'Reintentar'; btn.disabled = false; }, 3000);
            } finally {
                if (!btn.disabled) {
                    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Guardar Cotización';
                    btn.disabled = false;
                }
            }
        });
    }

    // Init quotes on load
    fetchQuotes();
});

// Edit Quote
window.actionEditQuote = function(id) {
    const q = window.adminQuotesCache.find(x => String(x.id) === String(id));
    if (!q) return;

    window.currentEditingQuoteId = id;
    document.getElementById('quote-name').value = q.client_name || '';
    document.getElementById('quote-phone').value = q.client_phone || '';
    document.getElementById('quote-email').value = q.client_email || '';
    document.getElementById('quote-channel').value = q.source_channel || 'WhatsApp';
    document.getElementById('quote-checkin').value = q.check_in_desired || '';
    document.getElementById('quote-checkout').value = q.check_out_desired || '';
    document.getElementById('quote-guests').value = q.guests || 2;
    document.getElementById('quote-budget').value = q.budget || 0;
    document.getElementById('quote-status').value = q.status || 'Nueva';
    document.getElementById('quote-followup').value = q.next_followup || '';
    document.getElementById('quote-advisor').value = q.advisor || '';
    document.getElementById('quote-notes').value = q.notes || '';

    populateQuoteCabinSelect();
    if (q.cabin_interest) document.getElementById('quote-cabin').value = q.cabin_interest;

    document.getElementById('quote-modal-title').innerText = 'Editar Cotización';
    document.getElementById('btn-save-quote').innerHTML = '<i class="ph ph-floppy-disk"></i> Actualizar Cotización';
    switchQuoteTab('tab-quote-lead');
    document.getElementById('modal-quote').classList.add('visible');
};

// Change Quote Status
window.actionChangeQuoteStatus = async function(id, newStatus) {
    // Close action menu
    const menu = document.querySelector(`#quote-${id}`);
    if (menu) menu.classList.remove('show');

    try {
        const { error } = await window.miBaseDeDatos.from('quotes').update({ status: newStatus }).eq('id', id);
        if (error) throw error;
        fetchQuotes();
    } catch (err) {
        console.error('Error cambiando estado:', err);
    }
};

// ==========================================
// REGISTRAR ABONO → AUTO-CREAR RESERVA + CLIENTE
// ==========================================

// Open the abono modal for a quote
window.actionRegisterAbono = function(quoteId) {
    const q = window.adminQuotesCache.find(x => String(x.id) === String(quoteId));
    if (!q) return;

    // Close action menu
    const menu = document.querySelector(`#quote-${quoteId}`);
    if (menu) menu.classList.remove('show');

    // Fill subtitle
    const subtitle = document.getElementById('abono-quote-subtitle');
    if (subtitle) subtitle.innerHTML = `Cliente: <strong>${q.client_name}</strong> · ${q.check_in_desired || 'Sin fechas'} → ${q.check_out_desired || ''}`;

    // Populate cabin select
    const cabSel = document.getElementById('abono-cabin');
    if (cabSel && window.adminCabinsCache) {
        cabSel.innerHTML = '<option value="">Seleccionar cabaña...</option>';
        window.adminCabinsCache.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.name;
            cabSel.appendChild(opt);
        });
        // Pre-select if quote has cabin interest
        if (q.cabin_interest) {
            const match = window.adminCabinsCache.find(c => c.name === q.cabin_interest);
            if (match) cabSel.value = match.id;
        }
    }

    // Store quote ID
    document.getElementById('abono-quote-id').value = quoteId;
    document.getElementById('abono-amount').value = '';
    document.getElementById('abono-price-night').value = '';
    document.getElementById('abono-commission').value = '';

    document.getElementById('modal-quote-abono').classList.add('visible');
};

// Handle abono form submit
document.addEventListener('DOMContentLoaded', () => {
    const formAbono = document.getElementById('form-quote-abono');
    const closeAbono = document.getElementById('close-quote-abono-modal');

    if (closeAbono) {
        closeAbono.addEventListener('click', () => document.getElementById('modal-quote-abono').classList.remove('visible'));
    }

    if (formAbono) {
        formAbono.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-confirm-abono');
            btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Procesando...';
            btn.disabled = true;

            try {
                const quoteId = document.getElementById('abono-quote-id').value;
                const q = window.adminQuotesCache.find(x => String(x.id) === String(quoteId));
                if (!q) throw new Error('Cotización no encontrada');

                const cabinId = document.getElementById('abono-cabin').value;
                const priceNight = parseFloat(document.getElementById('abono-price-night').value || 0);
                const abonoAmount = parseFloat(document.getElementById('abono-amount').value || 0);
                const commission = parseFloat(document.getElementById('abono-commission').value || 0);

                // Calculate nights
                let totalNights = 0;
                if (q.check_in_desired && q.check_out_desired) {
                    const d1 = new Date(q.check_in_desired);
                    const d2 = new Date(q.check_out_desired);
                    totalNights = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
                }

                const totalValue = totalNights * priceNight;
                const nameParts = (q.client_name || '').split(' ');

                // 1. CREATE RESERVATION
                const resData = {
                    client_name: nameParts[0] || q.client_name,
                    client_lastname: nameParts.slice(1).join(' ') || '',
                    client_phone: q.client_phone || '',
                    client_email: q.client_email || '',
                    source_channel: q.source_channel || 'WhatsApp',
                    cabin_id: cabinId,
                    guests_count: q.guests || 2,
                    check_in: q.check_in_desired || null,
                    check_out: q.check_out_desired || null,
                    total_nights: totalNights,
                    price_per_night: priceNight,
                    total_value: totalValue,
                    expected_commission: commission,
                    special_requests: q.notes || '',
                    operational_status: 'Confirmada'
                };

                const { data: newRes, error: resErr } = await window.miBaseDeDatos
                    .from('reservations').insert([resData]).select();
                if (resErr) throw resErr;

                // 2. REGISTER INITIAL PAYMENT
                if (abonoAmount > 0 && newRes && newRes.length > 0) {
                    await window.miBaseDeDatos.from('payments').insert([
                        { reservation_id: newRes[0].id, amount: abonoAmount }
                    ]);
                }

                // 3. AUTO-CREATE/UPDATE CLIENT
                await autoCreateClient({
                    name: nameParts[0] || q.client_name,
                    lastname: nameParts.slice(1).join(' ') || '',
                    phone: q.client_phone,
                    email: q.client_email
                });

                // 4. MARK QUOTE AS GANADA
                await window.miBaseDeDatos.from('quotes').update({ status: 'Ganada' }).eq('id', quoteId);

                // Close modal and refresh
                document.getElementById('modal-quote-abono').classList.remove('visible');
                formAbono.reset();

                // Refresh data
                fetchQuotes();
                if (window.fetchReservations) window.fetchReservations();
                if (window.fetchClients) fetchClients();

                // Navigate to Reservas
                document.querySelectorAll('.nav-item[data-target]').forEach(nav => nav.classList.remove('active'));
                document.querySelectorAll('.admin-view').forEach(v => v.classList.remove('active-view'));
                const crmNav = document.querySelector('.nav-item[data-target="crm"]');
                const crmView = document.getElementById('view-crm');
                if (crmNav) crmNav.classList.add('active');
                if (crmView) crmView.classList.add('active-view');

            } catch (err) {
                console.error('Error registrando abono:', err);
                btn.innerHTML = '<i class="ph ph-warning"></i> Error';
                setTimeout(() => { btn.innerHTML = 'Reintentar'; btn.disabled = false; }, 3000);
                return;
            } finally {
                btn.innerHTML = '<i class="ph ph-check-circle"></i> Confirmar Abono y Crear Reserva';
                btn.disabled = false;
            }
        });
    }
});

// Auto-create or update client from reservation/quote data
async function autoCreateClient(data) {
    if (!data.phone && !data.email) return; // Need at least one identifier

    try {
        // Check if client already exists by phone
        let existing = null;
        if (data.phone) {
            const { data: found } = await window.miBaseDeDatos
                .from('clients')
                .select('*')
                .eq('phone', data.phone)
                .limit(1);
            if (found && found.length > 0) existing = found[0];
        }

        if (existing) {
            // Update only empty fields
            const updates = {};
            if (!existing.email && data.email) updates.email = data.email;
            if (!existing.lastname && data.lastname) updates.lastname = data.lastname;
            if (Object.keys(updates).length > 0) {
                await window.miBaseDeDatos.from('clients').update(updates).eq('id', existing.id);
            }
        } else {
            // Create new client
            await window.miBaseDeDatos.from('clients').insert([{
                name: data.name,
                lastname: data.lastname || null,
                phone: data.phone || null,
                email: data.email || null,
                city: data.city || null,
                id_number: data.id_number || null
            }]);
        }
    } catch (err) {
        console.warn('Auto-create client error (non-blocking):', err.message);
    }
}

// Sync existing reservations into clients table (run once or on demand)
window.syncClientsFromReservations = async function() {
    if (!window.adminReservationsCache) return;

    let synced = 0;
    for (const r of window.adminReservationsCache) {
        if (!r.client_phone) continue;
        await autoCreateClient({
            name: r.client_name,
            lastname: r.client_lastname,
            phone: r.client_phone,
            email: r.client_email,
            city: r.client_city,
            id_number: r.client_id_number
        });
        synced++;
    }
    console.log(`Sync completado: ${synced} reservas procesadas`);
    fetchClients();
};

// ==========================================
// FASE 8: REPORTES Y ANALÍTICA
// ==========================================

function fetchReportes() {
    const quotes = window.adminQuotesCache || [];
    const reservations = window.adminReservationsCache || [];
    const payments = window.adminPaymentsCache || [];
    const cabins = window.adminCabinsCache || [];

    // KPIs
    const totalQuotes = quotes.length;
    const totalRes = reservations.length;
    const ganadas = quotes.filter(q => q.status === 'Ganada').length;
    const conversion = totalQuotes > 0 ? Math.round((ganadas / totalQuotes) * 100) : 0;
    const totalRevenue = payments.reduce((s, p) => s + Number(p.amount || 0), 0);

    const elQ = document.getElementById('rep-kpi-quotes');
    const elB = document.getElementById('rep-kpi-bookings');
    const elC = document.getElementById('rep-kpi-conversion');
    const elR = document.getElementById('rep-kpi-revenue');
    if (elQ) elQ.innerText = totalQuotes;
    if (elB) elB.innerText = totalRes;
    if (elC) {
        elC.innerText = conversion + '%';
        elC.style.color = conversion >= 50 ? '#30D158' : conversion >= 25 ? '#FF9F0A' : 'var(--danger)';
    }
    if (elR) elR.innerText = window.formatCOP(totalRevenue);

    // TABLE: Rendimiento por Cabaña
    const tbody = document.getElementById('report-cabin-table');
    if (tbody && cabins.length > 0) {
        const daysInYear = 365;
        let html = '';
        cabins.forEach(cab => {
            const cabRes = reservations.filter(r => r.cabin_id === cab.id && r.operational_status !== 'Cancelada');
            const totalNights = cabRes.reduce((s, r) => s + (r.total_nights || 0), 0);
            const totalIncome = cabRes.reduce((s, r) => s + (r.total_value || 0), 0);
            const totalComm = cabRes.reduce((s, r) => s + (r.expected_commission || 0), 0);
            const occupancy = Math.min(100, Math.round((totalNights / daysInYear) * 100));

            const occColor = occupancy >= 70 ? '#30D158' : occupancy >= 40 ? '#FF9F0A' : 'var(--danger)';

            html += `<tr>
                <td><strong>${cab.name}</strong></td>
                <td>${cabRes.length}</td>
                <td>${totalNights}</td>
                <td style="color:#30D158; font-weight:600;">${window.formatCOP(totalIncome)}</td>
                <td style="color:#FF9F0A;">${window.formatCOP(totalComm)}</td>
                <td><span style="color:${occColor}; font-weight:600;">${occupancy}%</span></td>
            </tr>`;
        });
        tbody.innerHTML = html || '<tr><td colspan="6" style="text-align:center; color:var(--text-dim);">Sin datos</td></tr>';
    }
}

// EXPORT CSV
document.addEventListener('DOMContentLoaded', () => {
    const btnCSV = document.getElementById('btn-export-csv');
    if (btnCSV) {
        btnCSV.addEventListener('click', () => {
            const res = window.adminReservationsCache || [];
            if (res.length === 0) return alert('Sin reservas para exportar');

            let csv = 'Código,Cliente,Teléfono,Cabaña,Check-In,Check-Out,Noches,Total,Abonado,Saldo,Estado,Canal\n';
            res.forEach(r => {
                const cabName = (r.cabins && r.cabins.name) ? r.cabins.name : '—';
                const paid = (r.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0);
                const balance = (r.total_value || 0) - paid;
                csv += `"${r.id.slice(0,8)}","${r.client_name} ${r.client_lastname || ''}","${r.client_phone || ''}","${cabName}","${r.check_in || ''}","${r.check_out || ''}",${r.total_nights || 0},${r.total_value || 0},${paid},${balance},"${r.operational_status || ''}","${r.source_channel || ''}"\n`;
            });

            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `reporte_reservas_${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    // Init reportes
    setTimeout(() => fetchReportes(), 2500);
});

// ==========================================
// FASE 7: SEGUIMIENTO Y RECORDATORIOS
// ==========================================

function fetchSeguimientos() {
    const todayStr = new Date().toISOString().split('T')[0];
    const today = new Date(todayStr + 'T00:00:00');

    // PANEL 1: Leads por contactar (from quotes with followup dates)
    const quotes = window.adminQuotesCache || [];
    const activeQuotes = quotes.filter(q => q.status !== 'Ganada' && q.status !== 'Perdida');
    
    let overdue = [];
    let todayFollowups = [];
    let upcoming = [];
    
    activeQuotes.forEach(q => {
        if (q.next_followup) {
            const fDate = new Date(q.next_followup + 'T00:00:00');
            if (fDate < today) overdue.push(q);
            else if (q.next_followup === todayStr) todayFollowups.push(q);
            else upcoming.push(q);
        } else {
            // No followup set = needs attention
            overdue.push(q);
        }
    });

    // PANEL 2: Cobros pendientes (reservations with balance > 0)
    const reservations = window.adminReservationsCache || [];
    const payments = window.adminPaymentsCache || [];
    
    const cobros = [];
    reservations.forEach(r => {
        if (r.operational_status === 'Cancelada') return;
        const paid = payments.filter(p => p.reservation_id === r.id).reduce((s, p) => s + Number(p.amount || 0), 0);
        const balance = (r.total_value || 0) - paid;
        if (balance > 0) {
            cobros.push({ ...r, paid, balance });
        }
    });

    // Update KPIs
    const elOverdue = document.getElementById('msg-kpi-overdue');
    const elToday = document.getElementById('msg-kpi-today');
    const elCobros = document.getElementById('msg-kpi-cobros');
    if (elOverdue) { elOverdue.innerText = overdue.length; elOverdue.style.color = overdue.length > 0 ? 'var(--danger)' : '#30D158'; }
    if (elToday) elToday.innerText = todayFollowups.length;
    if (elCobros) { elCobros.innerText = cobros.length; elCobros.style.color = cobros.length > 0 ? '#FF9F0A' : '#30D158'; }

    // RENDER LEADS PANEL
    const followContainer = document.getElementById('msg-followups-container');
    if (followContainer) {
        const allLeads = [...overdue, ...todayFollowups, ...upcoming];
        if (allLeads.length === 0) {
            followContainer.innerHTML = '<div style="padding:16px; text-align:center; color:var(--text-dim); font-size:0.8rem;"><i class="ph ph-check-circle" style="font-size:1.5rem; color:#30D158; display:block; margin-bottom:6px;"></i>Sin seguimientos pendientes</div>';
        } else {
            let html = '';
            allLeads.forEach(q => {
                const isOverdue = overdue.includes(q);
                const isToday = todayFollowups.includes(q);
                const borderColor = isOverdue ? 'var(--danger)' : isToday ? 'var(--accent)' : 'var(--border-color)';
                const tag = isOverdue ? '<span style="font-size:0.6rem; background:rgba(255,69,58,0.15); color:var(--danger); padding:1px 6px; border-radius:8px;">VENCIDO</span>' : 
                            isToday ? '<span style="font-size:0.6rem; background:rgba(218,165,32,0.15); color:var(--accent); padding:1px 6px; border-radius:8px;">HOY</span>' : 
                            '<span style="font-size:0.6rem; background:rgba(48,209,88,0.1); color:#30D158; padding:1px 6px; border-radius:8px;">PRÓXIMO</span>';
                
                const followDate = q.next_followup ? new Date(q.next_followup + 'T12:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }) : 'Sin fecha';
                const wapLink = q.client_phone ? `https://wa.me/${q.client_phone.replace(/\D/g, '')}` : '#';

                html += `<div style="padding:10px 12px; border-left:3px solid ${borderColor}; background:var(--bg-card); border-radius:0 var(--radius-sm) var(--radius-sm) 0; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-weight:600; font-size:0.82rem; color:var(--text-base);">${q.client_name} ${tag}</div>
                        <div style="font-size:0.7rem; color:var(--text-dim);">${q.cabin_interest || 'Sin cabaña'} · ${followDate} · ${q.status || 'Nueva'}</div>
                    </div>
                    <a href="${wapLink}" target="_blank" style="color:#25D366; font-size:1.2rem;"><i class="ph ph-whatsapp-logo"></i></a>
                </div>`;
            });
            followContainer.innerHTML = html;
        }
    }

    // RENDER COBROS PANEL
    const cobrosContainer = document.getElementById('msg-cobros-container');
    if (cobrosContainer) {
        if (cobros.length === 0) {
            cobrosContainer.innerHTML = '<div style="padding:16px; text-align:center; color:var(--text-dim); font-size:0.8rem;"><i class="ph ph-check-circle" style="font-size:1.5rem; color:#30D158; display:block; margin-bottom:6px;"></i>Todos los saldos están al día</div>';
        } else {
            let html = '';
            cobros.forEach(r => {
                const wapLink = r.client_phone ? `https://wa.me/${r.client_phone.replace(/\D/g, '')}` : '#';
                const cabName = window.adminCabinsCache ? (window.adminCabinsCache.find(c => c.id === r.cabin_id)?.name || '—') : '—';
                
                html += `<div style="padding:10px 12px; border-left:3px solid #FF9F0A; background:var(--bg-card); border-radius:0 var(--radius-sm) var(--radius-sm) 0; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-weight:600; font-size:0.82rem; color:var(--text-base);">${r.client_name} ${r.client_lastname || ''}</div>
                        <div style="font-size:0.7rem; color:var(--text-dim);">${cabName} · Faltan <strong style="color:var(--danger);">${window.formatCOP(r.balance)}</strong></div>
                    </div>
                    <a href="${wapLink}" target="_blank" style="color:#25D366; font-size:1.2rem;"><i class="ph ph-whatsapp-logo"></i></a>
                </div>`;
            });
            cobrosContainer.innerHTML = html;
        }
    }
}

// Auto-run after data loads
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => fetchSeguimientos(), 2500);
});

// ==========================================
// FASE 6: CALENDARIO DE OCUPACIÓN
// ==========================================

window.calCurrentYear = new Date().getFullYear();
window.calCurrentMonth = new Date().getMonth(); // 0-indexed
window.calCabinFilter = 'all';

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    if (!grid) return;

    const year = window.calCurrentYear;
    const month = window.calCurrentMonth;
    const today = new Date();

    // Update label
    const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const label = document.getElementById('cal-month-label');
    if (label) label.innerText = `${monthNames[month]} ${year}`;

    // Populate cabin filter
    const cabFilter = document.getElementById('cal-cabin-filter');
    if (cabFilter && cabFilter.options.length <= 1 && window.adminCabinsCache) {
        window.adminCabinsCache.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.name;
            cabFilter.appendChild(opt);
        });
    }

    // Get first day of month and total days
    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Get reservations for this month
    let reservations = window.adminReservationsCache || [];
    if (window.calCabinFilter !== 'all') {
        reservations = reservations.filter(r => r.cabin_id === window.calCabinFilter);
    }

    // Build a map: day → [events]
    const dayEvents = {};
    reservations.forEach(r => {
        if (!r.check_in || !r.check_out || r.operational_status === 'Cancelada') return;
        const ci = new Date(r.check_in + 'T12:00:00');
        const co = new Date(r.check_out + 'T12:00:00');

        // Iterate through each day of the reservation
        let cursor = new Date(ci);
        while (cursor <= co) {
            if (cursor.getFullYear() === year && cursor.getMonth() === month) {
                const dayNum = cursor.getDate();
                if (!dayEvents[dayNum]) dayEvents[dayNum] = [];
                
                const cabName = window.adminCabinsCache ? 
                    (window.adminCabinsCache.find(c => c.id === r.cabin_id)?.name || '?') : '?';
                const shortName = cabName.length > 12 ? cabName.substring(0, 12) + '…' : cabName;

                // Determine status class
                let stClass = 'st-confirmada';
                const status = (r.operational_status || '').toLowerCase();
                if (status.includes('check-in') || status.includes('checkin')) stClass = 'st-checkin';
                else if (status.includes('check-out') || status.includes('checkout')) stClass = 'st-checkout';
                else if (status.includes('pendiente')) stClass = 'st-pendiente';
                else if (status.includes('cancelada')) stClass = 'st-cancelada';

                dayEvents[dayNum].push({
                    name: `${shortName}`,
                    guest: r.client_name,
                    stClass: stClass
                });
            }
            cursor.setDate(cursor.getDate() + 1);
        }
    });

    // Build HTML
    let html = '<div class="cal-grid">';
    
    // Day headers
    const dayLabels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    dayLabels.forEach(d => html += `<div class="cal-header">${d}</div>`);

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
        html += '<div class="cal-cell empty"></div>';
    }

    // Day cells
    for (let d = 1; d <= daysInMonth; d++) {
        const isToday = (d === today.getDate() && month === today.getMonth() && year === today.getFullYear());
        html += `<div class="cal-cell ${isToday ? 'today' : ''}">`;
        html += `<div class="cal-day-num">${d}</div>`;
        
        if (dayEvents[d]) {
            // Deduplicate by cabin name
            const seen = new Set();
            dayEvents[d].forEach(ev => {
                const key = ev.name + ev.stClass;
                if (!seen.has(key)) {
                    seen.add(key);
                    html += `<div class="cal-event ${ev.stClass}" title="${ev.guest} — ${ev.name}">${ev.name}</div>`;
                }
            });
        }
        html += '</div>';
    }

    html += '</div>';
    grid.innerHTML = html;
}

// Calendar listeners
document.addEventListener('DOMContentLoaded', () => {
    const btnPrev = document.getElementById('cal-prev');
    const btnNext = document.getElementById('cal-next');
    const cabFilter = document.getElementById('cal-cabin-filter');

    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            window.calCurrentMonth--;
            if (window.calCurrentMonth < 0) { window.calCurrentMonth = 11; window.calCurrentYear--; }
            renderCalendar();
        });
    }
    if (btnNext) {
        btnNext.addEventListener('click', () => {
            window.calCurrentMonth++;
            if (window.calCurrentMonth > 11) { window.calCurrentMonth = 0; window.calCurrentYear++; }
            renderCalendar();
        });
    }
    if (cabFilter) {
        cabFilter.addEventListener('change', (e) => {
            window.calCabinFilter = e.target.value;
            renderCalendar();
        });
    }

    // Initial render (after data loads)
    setTimeout(() => renderCalendar(), 2000);
});

// ==========================================
// FASE 4: MÓDULO FINANZAS
// ==========================================

window.adminExpensesCache = [];
window.finSelectedMonth = '';

async function fetchFinanzas() {
    const now = new Date();
    const monthInput = document.getElementById('fin-month-filter');
    
    // Set default month to current
    if (!window.finSelectedMonth) {
        window.finSelectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        if (monthInput) monthInput.value = window.finSelectedMonth;
    }

    const [year, month] = window.finSelectedMonth.split('-').map(Number);
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endMonth = month === 12 ? 1 : month + 1;
    const endYear = month === 12 ? year + 1 : year;
    const endDate = `${endYear}-${String(endMonth).padStart(2, '0')}-01`;

    // 1. FETCH PAYMENTS (ingresos) for the month
    let payments = [];
    try {
        const { data, error } = await window.miBaseDeDatos
            .from('payments')
            .select('*, reservations(client_name, client_lastname, cabin_id, cabins(name))')
            .gte('created_at', startDate)
            .lt('created_at', endDate)
            .order('created_at', { ascending: false });
        if (!error) payments = data || [];
    } catch (e) { console.warn('Error fetching payments:', e); }

    // 2. FETCH EXPENSES for the month
    try {
        const { data, error } = await window.miBaseDeDatos
            .from('expenses')
            .select('*')
            .gte('expense_date', startDate)
            .lt('expense_date', endDate)
            .order('expense_date', { ascending: false });
        if (!error) window.adminExpensesCache = data || [];
        else window.adminExpensesCache = [];
    } catch (e) { 
        console.warn('Tabla expenses no encontrada:', e);
        window.adminExpensesCache = [];
    }

    // 3. FETCH COMMISSIONS for the month (from reservations)
    let totalCommission = 0;
    try {
        const { data: resMonth } = await window.miBaseDeDatos
            .from('reservations')
            .select('expected_commission, check_in')
            .gte('check_in', startDate)
            .lt('check_in', endDate);
        if (resMonth) {
            resMonth.forEach(r => totalCommission += (r.expected_commission || 0));
        }
    } catch (e) { console.warn('Error fetching commissions:', e); }

    // CALCULATE KPIs
    const totalIngresos = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const totalGastos = window.adminExpensesCache.reduce((s, e) => s + Number(e.amount || 0), 0);
    const utilidad = totalIngresos - totalGastos;

    // Update KPIs
    const elI = document.getElementById('fin-kpi-income');
    const elE = document.getElementById('fin-kpi-expenses');
    const elP = document.getElementById('fin-kpi-profit');
    const elC = document.getElementById('fin-kpi-commission');
    if (elI) elI.innerText = window.formatCOP(totalIngresos);
    if (elE) elE.innerText = window.formatCOP(totalGastos);
    if (elP) {
        elP.innerText = window.formatCOP(utilidad);
        elP.style.color = utilidad >= 0 ? '#30D158' : 'var(--danger)';
    }
    if (elC) elC.innerText = window.formatCOP(totalCommission);

    // RENDER INCOME TABLE
    const incTbody = document.getElementById('fin-income-list');
    if (incTbody) {
        if (payments.length === 0) {
            incTbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:var(--text-dim); padding:12px;">Sin ingresos en este periodo</td></tr>';
        } else {
            incTbody.innerHTML = '';
            payments.forEach(p => {
                const date = new Date(p.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
                const clientName = p.reservations ? `${p.reservations.client_name} ${p.reservations.client_lastname || ''}`.trim() : '—';
                const cabinName = (p.reservations && p.reservations.cabins) ? p.reservations.cabins.name : '—';
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${date}</td>
                    <td>${clientName}</td>
                    <td>${cabinName}</td>
                    <td style="color:#30D158; font-weight:600;">${window.formatCOP(p.amount)}</td>`;
                incTbody.appendChild(row);
            });
        }
    }

    // RENDER EXPENSES TABLE
    const expTbody = document.getElementById('fin-expense-list');
    if (expTbody) {
        if (window.adminExpensesCache.length === 0) {
            expTbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-dim); padding:12px;">Sin gastos en este periodo</td></tr>';
        } else {
            expTbody.innerHTML = '';
            window.adminExpensesCache.forEach(e => {
                const date = e.expense_date ? new Date(e.expense_date + 'T12:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }) : '—';
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${date}</td>
                    <td>${e.concept}</td>
                    <td><span class="badge badge-draft" style="font-size:0.65rem;">${e.category || 'Otro'}</span></td>
                    <td style="color:var(--danger); font-weight:600;">${window.formatCOP(e.amount)}</td>
                    <td><button class="action-btn" onclick="actionDeleteExpense('${e.id}')" title="Eliminar"><i class="ph ph-trash" style="color:var(--danger);"></i></button></td>`;
                expTbody.appendChild(row);
            });
        }
    }
}

// Month filter listener
document.addEventListener('DOMContentLoaded', () => {
    const monthInput = document.getElementById('fin-month-filter');
    if (monthInput) {
        monthInput.addEventListener('change', (e) => {
            window.finSelectedMonth = e.target.value;
            fetchFinanzas();
        });
    }

    // Expense Modal
    const btnNewExp = document.getElementById('btn-new-expense');
    const modalExp = document.getElementById('modal-expense');
    const closeExp = document.getElementById('close-expense-modal');

    if (btnNewExp) {
        btnNewExp.addEventListener('click', () => {
            document.getElementById('form-new-expense').reset();
            document.getElementById('exp-date').value = new Date().toISOString().split('T')[0];
            modalExp.classList.add('visible');
        });
    }
    if (closeExp) {
        closeExp.addEventListener('click', () => modalExp.classList.remove('visible'));
    }

    // Save Expense
    const formExp = document.getElementById('form-new-expense');
    if (formExp) {
        formExp.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-save-expense');
            btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Guardando...';
            btn.disabled = true;

            try {
                const expData = {
                    concept: document.getElementById('exp-concept').value,
                    amount: parseFloat(document.getElementById('exp-amount').value),
                    category: document.getElementById('exp-category').value,
                    expense_date: document.getElementById('exp-date').value || null,
                    notes: document.getElementById('exp-notes').value || null
                };

                const { error } = await window.miBaseDeDatos.from('expenses').insert([expData]);
                if (error) throw error;

                formExp.reset();
                modalExp.classList.remove('visible');
                fetchFinanzas();

            } catch (err) {
                console.error('Error guardando gasto:', err);
                btn.innerHTML = '<i class="ph ph-warning"></i> Error';
                setTimeout(() => { btn.innerHTML = 'Reintentar'; btn.disabled = false; }, 3000);
            } finally {
                btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Guardar Gasto';
                btn.disabled = false;
            }
        });
    }

    // Init finanzas
    fetchFinanzas();
});

// Delete Expense
window.actionDeleteExpense = async function(id) {
    if (!confirm('¿Eliminar este gasto?')) return;
    try {
        const { error } = await window.miBaseDeDatos.from('expenses').delete().eq('id', id);
        if (error) throw error;
        fetchFinanzas();
    } catch (err) {
        console.error('Error eliminando gasto:', err);
    }
};

// ==========================================
// FASE 3: MÓDULO CLIENTES
// ==========================================

window.adminClientsCache = [];
window.currentEditingClientId = null;
window.filterClientSearch = '';

// Fetch Clients from Supabase
async function fetchClients() {
    const tbody = document.getElementById('clients-list');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--text-dim);">Cargando clientes...</td></tr>';

    try {
        const { data, error } = await window.miBaseDeDatos
            .from('clients')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        window.adminClientsCache = data || [];
    } catch (err) {
        console.warn('Tabla clients no encontrada:', err.message);
        window.adminClientsCache = [];
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="ph ph-warning-circle"></i><span>Tabla "clients" no encontrada. Ejecuta el SQL de creación.</span></td></tr>';
        return;
    }

    setupClientListeners();
    applyClientFilters();
}

function setupClientListeners() {
    const searchInput = document.getElementById('filter-client');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            window.filterClientSearch = e.target.value.toLowerCase();
            applyClientFilters();
        });
    }
}

function applyClientFilters() {
    let filtered = window.adminClientsCache;
    if (window.filterClientSearch) {
        filtered = filtered.filter(c => {
            const searchStr = `${c.name} ${c.lastname} ${c.phone} ${c.email}`.toLowerCase();
            return searchStr.includes(window.filterClientSearch);
        });
    }
    renderClientsTable(filtered);
    updateClientKPIs();
}

function countClientReservations(clientPhone) {
    if (!clientPhone || !window.adminReservationsCache) return 0;
    const cleanPhone = clientPhone.replace(/[^\d]/g, '');
    return window.adminReservationsCache.filter(r => {
        const rPhone = (r.client_phone || '').replace(/[^\d]/g, '');
        return rPhone === cleanPhone && cleanPhone.length > 5;
    }).length;
}

function updateClientKPIs() {
    const total = window.adminClientsCache.length;
    let conReservas = 0;
    let soloLeads = 0;

    window.adminClientsCache.forEach(c => {
        const resCount = countClientReservations(c.phone);
        if (resCount > 0) conReservas++;
        else soloLeads++;
    });

    const elTotal = document.getElementById('cli-kpi-total');
    const elRes = document.getElementById('cli-kpi-reservas');
    const elLeads = document.getElementById('cli-kpi-leads');
    if (elTotal) elTotal.innerText = total;
    if (elRes) elRes.innerText = conReservas;
    if (elLeads) elLeads.innerText = soloLeads;
}

function renderClientsTable(dataList) {
    const tbody = document.getElementById('clients-list');
    if (!tbody) return;

    if (dataList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="ph ph-users"></i><span>No hay clientes con esos filtros.</span></td></tr>';
        return;
    }

    tbody.innerHTML = '';
    dataList.forEach(c => {
        const fullName = `${c.name} ${c.lastname || ''}`.trim();
        const cleanPhone = c.phone ? c.phone.replace(/[^\d+]/g, '') : '';
        const wapLink = cleanPhone ? `https://wa.me/${cleanPhone}` : '#';
        const resCount = countClientReservations(c.phone);

        // Tags badges
        let tagsHtml = '—';
        if (c.tags) {
            const tagArr = c.tags.split(',').map(t => t.trim()).filter(t => t);
            tagsHtml = tagArr.map(t => `<span class="badge badge-draft" style="font-size:0.65rem; margin:1px;">${t}</span>`).join(' ');
        }

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${fullName}</strong></td>
            <td>${c.phone || '—'}</td>
            <td>${c.email || '—'}</td>
            <td>${c.city || '—'}</td>
            <td>${c.id_number || '—'}</td>
            <td>${resCount > 0 ? `<span class="badge" style="background:rgba(48,209,88,0.12); border:1px solid rgba(48,209,88,0.3); color:#30D158;">${resCount}</span>` : '<span style="color:var(--text-dim);">0</span>'}</td>
            <td>${tagsHtml}</td>
            <td class="action-td">
                <button class="action-btn" onclick="toggleMenu('cli-${c.id}')"><i class="ph-bold ph-dots-three-vertical"></i></button>
                <div class="action-menu" id="cli-${c.id}">
                    <button onclick="actionEditClient('${c.id}')"><i class="ph ph-pencil-simple"></i> Editar</button>
                    <button onclick="window.open('${wapLink}', '_blank')"><i class="ph ph-whatsapp-logo" style="color:#25D366;"></i> WhatsApp</button>
                    <button class="text-danger" onclick="actionDeleteClient('${c.id}')"><i class="ph ph-trash"></i> Eliminar</button>
                </div>
            </td>`;
        tbody.appendChild(row);
    });
}

// Open Client Modal (New)
document.addEventListener('DOMContentLoaded', () => {
    const btnNewClient = document.getElementById('btn-new-client');
    const modalClient = document.getElementById('modal-client');
    const btnCloseClient = document.getElementById('close-client-modal');

    if (btnNewClient) {
        btnNewClient.addEventListener('click', () => {
            window.currentEditingClientId = null;
            document.getElementById('form-new-client').reset();
            document.getElementById('client-modal-title').innerText = 'Nuevo Cliente';
            document.getElementById('btn-save-client').innerHTML = '<i class="ph ph-floppy-disk"></i> Guardar Cliente';
            modalClient.classList.add('visible');
        });
    }

    if (btnCloseClient) {
        btnCloseClient.addEventListener('click', () => modalClient.classList.remove('visible'));
    }

    // Save Client
    const formClient = document.getElementById('form-new-client');
    if (formClient) {
        formClient.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-save-client');
            btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Guardando...';
            btn.disabled = true;

            try {
                const clientData = {
                    name: document.getElementById('cli-name').value,
                    lastname: document.getElementById('cli-lastname').value || null,
                    phone: document.getElementById('cli-phone').value || null,
                    email: document.getElementById('cli-email').value || null,
                    city: document.getElementById('cli-city').value || null,
                    id_number: document.getElementById('cli-idnumber').value || null,
                    tags: document.getElementById('cli-tags').value || null,
                    notes: document.getElementById('cli-notes').value || null
                };

                if (window.currentEditingClientId) {
                    const { error } = await window.miBaseDeDatos.from('clients').update(clientData).eq('id', window.currentEditingClientId);
                    if (error) throw error;
                } else {
                    const { error } = await window.miBaseDeDatos.from('clients').insert([clientData]);
                    if (error) throw error;
                }

                formClient.reset();
                window.currentEditingClientId = null;
                modalClient.classList.remove('visible');
                fetchClients();

            } catch (err) {
                console.error('Error guardando cliente:', err);
                btn.innerHTML = '<i class="ph ph-warning"></i> Error';
                setTimeout(() => { btn.innerHTML = 'Reintentar'; btn.disabled = false; }, 3000);
            } finally {
                if (!btn.disabled) {
                    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Guardar Cliente';
                    btn.disabled = false;
                }
            }
        });
    }

    // Init clients on load
    fetchClients();
});

// Edit Client
window.actionEditClient = function(id) {
    const c = window.adminClientsCache.find(x => String(x.id) === String(id));
    if (!c) return;

    window.currentEditingClientId = id;
    document.getElementById('cli-name').value = c.name || '';
    document.getElementById('cli-lastname').value = c.lastname || '';
    document.getElementById('cli-phone').value = c.phone || '';
    document.getElementById('cli-email').value = c.email || '';
    document.getElementById('cli-city').value = c.city || '';
    document.getElementById('cli-idnumber').value = c.id_number || '';
    document.getElementById('cli-tags').value = c.tags || '';
    document.getElementById('cli-notes').value = c.notes || '';

    document.getElementById('client-modal-title').innerText = 'Editar Cliente';
    document.getElementById('btn-save-client').innerHTML = '<i class="ph ph-floppy-disk"></i> Actualizar Cliente';
    document.getElementById('modal-client').classList.add('visible');
};

// Delete Client
window.actionDeleteClient = async function(id) {
    if (!confirm('¿Seguro que quieres eliminar este cliente?')) return;

    const menu = document.querySelector(`#cli-${id}`);
    if (menu) menu.classList.remove('show');

    try {
        const { error } = await window.miBaseDeDatos.from('clients').delete().eq('id', id);
        if (error) throw error;
        fetchClients();
    } catch (err) {
        console.error('Error eliminando cliente:', err);
    }
};



document.addEventListener('DOMContentLoaded', () => {
    // Navegación Móvil (UI/UX Surgeon)
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navLinksMenu = document.getElementById('nav-links-menu');
    
    if (mobileMenuBtn && navLinksMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            navLinksMenu.classList.toggle('menu-open');
        });
        
        // Cerrar menú si se hace click en alguna opción en modo móvil
        navLinksMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinksMenu.classList.remove('menu-open');
            });
        });
    }

    // Al cargar la página, vamos a buscar las cabañas reales
    fetchAndRenderCabins();
});

let flatpickrInstance = null;
const whatsappNumber = "+56912345678"; // Aquí irá tu número, se puede cambiar luego

async function fetchAndRenderCabins() {
    const grid = document.getElementById('cabins-grid');
    
    // Leemos las cabañas de la base de datos de Supabase
    const { data: cabins, error } = await window.miBaseDeDatos.from('cabins').select('*');
        
    if (error) {
        console.error('Error buscando cabañas:', error);
        grid.innerHTML = '<p style="color:white;text-align:center;width:100%;">Hubo un error conectando con la base de datos.</p>';
        return;
    }

    grid.innerHTML = '';
    window.cabinsData = cabins; // Guardamos globalmente

    if (cabins.length === 0) {
        grid.innerHTML = '<p style="color:var(--clr-text-muted); text-align:center; width: 100%;">Por ahora no hay cabañas publicadas. ¡Añade una desde el Panel de Admin!</p>';
        return;
    }

    cabins.forEach(cabin => {
        // Formatear el precio
        const priceFormatted = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(cabin.sell_price || 0);
        
        let statusBadge = '';
        if(cabin.status === 'Borrador') {
            statusBadge = `<div style="position:absolute; top:15px; right:15px; background:rgba(0,0,0,0.7); color:#fff; padding:4px 10px; border-radius:50px; font-size:0.8rem;">Próximamente</div>`;
        }

        const cardHTML = `
            <div class="cabin-card" style="cursor:pointer; position:relative;" onclick="openDetailView(${cabin.id})">
                ${statusBadge}
                <div class="cabin-img-wrapper">
                    <img src="${cabin.image_url || 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?q=80&w=2070&auto=format&fit=crop'}" alt="${cabin.name}" class="cabin-img">
                </div>
                <div class="cabin-info">
                    <h4 class="cabin-title">${cabin.name}</h4>
                    <p class="cabin-location"><i class="ph ph-map-pin"></i> ${cabin.location || 'Ubicación no especificada'}</p>
                    <span class="cabin-price">${priceFormatted} <span style="font-size:0.9rem;font-weight:normal;color:var(--clr-text-muted)">/ noche</span></span>
                </div>
            </div>
        `;
        grid.insertAdjacentHTML('beforeend', cardHTML);
    });

    // Event listener para el botón de volver
    document.getElementById('btn-back-catalog').addEventListener('click', closeDetailView);
}

// =========================================
// VISTA DE DETALLE (SPA PARADIGM)
// =========================================

function openDetailView(id) {
    const cabin = window.cabinsData.find(c => c.id == id);
    if(!cabin) return;

    // 1. Mostrar/Ocultar Vistas
    document.querySelector('.hero').style.display = 'none';
    document.getElementById('destinos').style.display = 'none';
    const detailView = document.getElementById('cabin-detail-view');
    detailView.style.display = 'block';
    
    // Subir scroll arriba
    window.scrollTo({ top: 0, behavior: 'instant' });

    // 2. Llenar Información Principal
    document.getElementById('det-name').innerText = cabin.name;
    document.getElementById('det-location').innerHTML = `<i class="ph ph-map-pin"></i> ${cabin.location || 'No especificada'}`;
    document.getElementById('det-capacity').innerHTML = `<i class="ph ph-users"></i> ${cabin.capacity || 2} personas`;
    document.getElementById('det-type').innerHTML = `<i class="ph ph-house"></i> ${cabin.type || 'Cabaña'}`;
    
    document.getElementById('det-desc').innerText = cabin.notes || 'Un paraíso privado rodeado de naturaleza. Disfruta de la tranquilidad y el máximo confort.';
    
    // 3. Galería (Imágenes principales + Dummy imgs para grid si no hay galería)
    const mainImg = cabin.image_url || 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?q=80&w=2070&auto=format&fit=crop';
    document.getElementById('det-img-main').src = mainImg;
    
    // Asignar fotos secundarias
    let gal = [];
    try { gal = typeof cabin.gallery === 'string' ? JSON.parse(cabin.gallery) : cabin.gallery; } catch(e){}
    
    // Mockups premium si faltan fotos para llegar a las 4 requeridas
    const dummyImages = [
        "https://images.unsplash.com/photo-1499696010180-025ef6e1a8f9?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1510798831971-661eb04b3739?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1449844908441-8829872d2607?q=80&w=800&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1518780664697-55e3ad937233?q=80&w=800&auto=format&fit=crop"
    ];

    let gridHtml = '';
    for(let i=0; i<4; i++) {
        let srcTag = (gal && gal[i]) ? gal[i] : dummyImages[i];
        let borderRadius = '';
        if(i === 1) borderRadius = 'border-radius: 0 var(--radius-lg) 0 0;';
        if(i === 3) borderRadius = 'border-radius: 0 0 var(--radius-lg) 0;';
        gridHtml += `<img src="${srcTag}" class="gallery-sub-img" style="${borderRadius}">`;
    }
    document.getElementById('det-gallery-grid').innerHTML = gridHtml;

    // 4. Badges / Tags
    let tagsHtml = '';
    if (cabin.capacity > 4) tagsHtml += `<span>Ideal para grupos</span>`;
    else tagsHtml += `<span>Ideal para parejas</span>`;
    tagsHtml += `<span>Inmersión natural</span>`;
    document.getElementById('det-tags').innerHTML = tagsHtml;

    // 5. Amenidades
    // En BD tienes "amenities" como JSON. Si existe lo parseamos, sino ponemos básicos
    let amList = [];
    try { 
        amList = typeof cabin.amenities === 'string' ? JSON.parse(cabin.amenities) : cabin.amenities; 
    } catch(e){}
    
    if(!amList || amList.length === 0) {
        amList = ['WiFi Rápido', 'Cocina equipada', 'Parqueadero Privado', 'Zona BBQ']; // Fallback
    }
    
    // Mapeo básico de iconos para amenidades comunes
    const getIcon = (name) => {
        const n = name.toLowerCase();
        if(n.includes('wifi') || n.includes('internet')) return 'ph-wifi-high';
        if(n.includes('piscina') || n.includes('agua')) return 'ph-swimming-pool';
        if(n.includes('jacuzzi') || n.includes('tina')) return 'ph-drop';
        if(n.includes('cocina')) return 'ph-cooking-pot';
        if(n.includes('parqueo') || n.includes('estacionamiento') || n.includes('parqueadero')) return 'ph-car';
        if(n.includes('bbq') || n.includes('asador')) return 'ph-fire';
        if(n.includes('aire') || n.includes('ac')) return 'ph-wind';
        if(n.includes('tv') || n.includes('televisión')) return 'ph-television';
        return 'ph-check-circle';
    };

    let amHtml = '';
    amList.forEach(am => {
        if(am.trim() !== '') amHtml += `<div class="amenity-item"><i class="ph ${getIcon(am)}"></i> ${am}</div>`;
    });
    document.getElementById('det-amenities').innerHTML = amHtml;

    // 6. Sidebar (Precio y Pagos)
    const basePrice = parseFloat(cabin.sell_price || 0);
    const minNights = parseInt(cabin.min_nights || 1);
    const cleaningFee = parseFloat(cabin.cleaning_fee || 0);

    const formatCLP = (val) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(val);
    
    document.getElementById('det-price').innerText = formatCLP(basePrice);
    document.getElementById('det-min-nights').innerText = `Mínimo ${minNights} noche${minNights>1?'s':''}`;
    
    const calcBox = document.getElementById('booking-total-calc');
    const calcNightsText = document.getElementById('calc-nights-text');
    const calcNightsVal = document.getElementById('calc-nights-val');
    const calcCleaningRow = document.getElementById('calc-cleaning-row');
    const calcCleaningVal = document.getElementById('calc-cleaning-val');
    const calcTotalVal = document.getElementById('calc-total-val');
    
    const btnWsp = document.getElementById('btn-whatsapp');
    const wspHint = document.getElementById('whatsapp-hint');
    
    // Reset estado de botones calculadores
    calcBox.style.display = 'none';
    btnWsp.style.display = 'none';
    wspHint.style.display = 'block';

    // 7. Configurar Flatpickr
    const dpickerObj = document.getElementById('calendar-picker');
    if(flatpickrInstance) flatpickrInstance.destroy();
    
    const isMobile = window.innerWidth <= 900;
    
    flatpickrInstance = flatpickr(dpickerObj, {
        locale: "es",           
        mode: "range",          
        minDate: "today",       
        inline: true,
        showMonths: isMobile ? 1 : 2,
        onChange: function(selectedDates, dateStr, instance) {
            if (selectedDates.length === 2) {
                const checkIn = instance.formatDate(selectedDates[0], "d/m/Y");
                const checkOut = instance.formatDate(selectedDates[1], "d/m/Y");
                
                const msPerDay = 1000 * 60 * 60 * 24;
                const noches = Math.round((selectedDates[1] - selectedDates[0]) / msPerDay);
                
                if(noches < minNights) {
                    alert(`Esta cabaña requiere un mínimo de ${minNights} noches.`);
                    instance.clear();
                    calcBox.style.display = 'none';
                    btnWsp.style.display = 'none';
                    wspHint.style.display = 'block';
                    return;
                }

                // Hacer cálculos de tarjeta visual
                const subtNights = noches * basePrice;
                const total = subtNights + cleaningFee;

                calcNightsText.innerText = `${formatCLP(basePrice)} x ${noches} noches`;
                calcNightsVal.innerText = formatCLP(subtNights);
                
                if(cleaningFee > 0) {
                    calcCleaningRow.style.display = 'flex';
                    calcCleaningVal.innerText = formatCLP(cleaningFee);
                } else {
                    calcCleaningRow.style.display = 'none';
                }
                
                calcTotalVal.innerText = formatCLP(total);
                
                calcBox.style.display = 'block';
                btnWsp.style.display = 'block';
                wspHint.style.display = 'none';

                // WhatsApp Link
                const msg = `¡Hola! Quisiera reservar la cabaña *${cabin.name}*.\n\n`+
                            `📍 *Check-in:* ${checkIn}\n`+
                            `📍 *Check-out:* ${checkOut}\n`+
                            `🌙 *Total estadía:* ${noches} noche(s)\n`+
                            `💰 *Presupuesto arrojado:* ${formatCLP(total)}\n\n`+
                            `¿Aún está disponible para cerrar la reserva?`;

                const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
                btnWsp.onclick = () => window.open(url, '_blank');
            } else {
                calcBox.style.display = 'none';
                btnWsp.style.display = 'none';
                wspHint.style.display = 'block';
            }
        }
    });

    // 8. Cargar Cabañas Recomendadas (Otras del inventario limitadas a 3)
    renderRecommendedCabins(cabin.id);
}

function renderRecommendedCabins(currentId) {
    const recGrid = document.getElementById('cabins-recommended-grid');
    recGrid.innerHTML = '';
    
    // Filtrar la actual, y tomar las primeras 3 (idealmente ordenarias por location/ciudad en BD real)
    const recommendations = window.cabinsData.filter(c => c.id != currentId).slice(0, 3);
    
    if(recommendations.length === 0) {
        document.querySelector('.recommended-section').style.display = 'none';
        return;
    }
    document.querySelector('.recommended-section').style.display = 'block';

    recommendations.forEach(cabin => {
        const priceFormatted = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(cabin.sell_price || 0);
        
        const cardHTML = `
            <div class="cabin-card" style="cursor:pointer;" onclick="openDetailView(${cabin.id})">
                <div class="cabin-img-wrapper" style="height: 180px;">
                    <img src="${cabin.image_url || 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?q=80&w=2070&auto=format&fit=crop'}" alt="${cabin.name}" class="cabin-img">
                </div>
                <div class="cabin-info" style="padding: 15px;">
                    <h4 class="cabin-title" style="font-size:1.1rem; margin-bottom:4px;">${cabin.name}</h4>
                    <span style="font-weight:600; color:var(--clr-accent);">${priceFormatted} <span style="font-size:0.8rem; font-weight:normal; color:var(--clr-text-muted);">/ noche</span></span>
                </div>
            </div>
        `;
        recGrid.insertAdjacentHTML('beforeend', cardHTML);
    });
}

function closeDetailView() {
    document.getElementById('cabin-detail-view').style.display = 'none';
    document.querySelector('.hero').style.display = 'flex';
    document.getElementById('destinos').style.display = 'block';
    
    // Destruir calendario para evitar leaks
    if(flatpickrInstance) flatpickrInstance.destroy();
    
    // Bajar hacia la sección destinos
    document.getElementById('destinos').scrollIntoView({ behavior: 'smooth' });
}

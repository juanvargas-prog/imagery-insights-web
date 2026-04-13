// Configuración de Mapas Base
const baseMapsConfig = {
    'carto-dark': L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
    }),
    'carto-light': L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
    }),
    'satellite': L.tileLayer('http://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 20, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'], attribution: 'Google'
    }),
    'osm': L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
    })
};

// Inicializar Mapa centrado en Colombia
const map = L.map('map', {
    zoomControl: false,
    layers: [baseMapsConfig['carto-dark']]
}).setView([4.6097, -74.0817], 6);

L.control.zoom({ position: 'bottomright' }).addTo(map);

// Capas
let viasLayer = L.geoJSON(null);
let barriosLayer = L.geoJSON(null);

let allViasData = null;
let allBarriosData = null;
let currentCity = 'ALL';

// Estilos de vías
function getStyle(estado) {
    switch (estado) {
        case 'Bueno': return { color: '#34A853', weight: 4, opacity: 0.9 };
        case 'Regular': return { color: '#FBBC05', weight: 4, opacity: 0.9 };
        case 'Malo': return { color: '#EA4335', weight: 5, opacity: 1 };
        case 'Sin Imagen': return { color: '#666666', weight: 3, opacity: 0.6, dashArray: '5, 5' };
        default: return { color: '#BDBDBD', weight: 2, opacity: 0.5 };
    }
}

// Cargar Barrios
fetch('/api/barrios')
    .then(r => r.json())
    .then(data => {
        allBarriosData = data;
        renderBarrios();
    }).catch(e => console.error("Error cargando barrios:", e));

// Cargar Vías
fetch('/api/geojson')
    .then(r => r.json())
    .then(data => {
        allViasData = data;
        
        // Extraer ciudades únicas para el select
        const cities = new Set();
        data.features.forEach(f => {
            if(f.properties && f.properties.ciudad_map) cities.add(f.properties.ciudad_map);
        });
        
        const citySelect = document.getElementById('city-filter-select');
        cities.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = c;
            citySelect.appendChild(opt);
        });

        renderVias();
        
        if (data.features.length > 0) {
            map.fitBounds(viasLayer.getBounds());
        }
    }).catch(e => console.error("Error cargando vías:", e));


function renderBarrios() {
    if(map.hasLayer(barriosLayer)) map.removeLayer(barriosLayer);
    
    if(!allBarriosData) return;
    
    const isDark = document.documentElement.dataset.theme === 'dark';
    const bColor = isDark ? '#4285F4' : '#1a73e8';

    barriosLayer = L.geoJSON(allBarriosData, {
        filter: (feature) => {
            if(currentCity === 'ALL') return true;
            return feature.properties.ciudad_map === currentCity;
        },
        style: {
            color: bColor,
            weight: 1.5,
            fillOpacity: 0.08,
            dashArray: '3'
        },
        onEachFeature: (feature, layer) => {
            let bName = feature.properties.barrio || feature.properties.NOMBRE_BAR || feature.properties.BARRIO || 'Barrio Sin Nombre';
            layer.bindTooltip(`<b>${bName}</b>`, { sticky: true, className: 'glass-tooltip' });
            
            layer.on('mouseover', function() { this.setStyle({fillOpacity: 0.2}); });
            layer.on('mouseout', function() { barriosLayer.resetStyle(this); });
        }
    });

    if(document.getElementById('barrios-toggle').checked) {
        barriosLayer.addTo(map);
    }
}

function renderVias() {
    if(map.hasLayer(viasLayer)) map.removeLayer(viasLayer);
    if(!allViasData) return;

    viasLayer = L.geoJSON(allViasData, {
        filter: (feature) => {
            if(currentCity === 'ALL') return true;
            return feature.properties.ciudad_map === currentCity;
        },
        style: (f) => getStyle(f.properties.estado),
        onEachFeature: (feature, layer) => {
            const props = feature.properties;
            const estadoClass = props.estado ? props.estado.toLowerCase().replace(' ', '-') : 'desconocido';
            const lat = feature.properties.img_lat;
            const lon = feature.properties.img_lon;
            const barrio = props.barrio || props.NOMBRE_BAR || props.BARRIO || props.barrio_simulado || 'Desconocido';

            const popupContent = `
                <div class="custom-popup">
                    <h4>ID Vía: ${props.id || props.ID || props.FID || 'N/A'}</h4>
                    <p><b>Barrio:</b> ${barrio}</p>
                    <p><b>Estado:</b> <span class="badge ${estadoClass}">${props.estado}</span></p>
                    <p><b>IA:</b> ${props.justificacion}</p>
                    <hr style="margin:8px 0; border:0; border-top:1px solid rgba(128,128,128,0.2);">
                    ${(lat && lon && props.estado !== 'Sin Imagen') ? `<img src="/api/streetview/${lat}/${lon}" class="preview-img" onerror="this.style.display='none'">` : ''}
                    ${(lat && lon) ? `<a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}" target="_blank" style="display:block; text-align:center; color:#4285F4; text-decoration:none; margin-top:5px; font-weight:bold;">📍 Ver en Street View</a>` : ''}
                </div>
            `;
            layer.bindPopup(popupContent, { maxWidth: 320 });

            layer.on('click', function (e) {
                // Highlight interactivo opcional aquí
            });
        }
    }).addTo(map);
}

// ---- Eventos de la Interfaz UI ----

document.getElementById('theme-toggle').addEventListener('change', (e) => {
    document.documentElement.dataset.theme = e.target.checked ? 'dark' : 'light';
    renderBarrios(); // Refrescar color si es necesario
});

document.getElementById('barrios-toggle').addEventListener('change', (e) => {
    if(e.target.checked) {
        map.addLayer(barriosLayer);
    } else {
        map.removeLayer(barriosLayer);
    }
});

let currentBase = 'carto-dark';
document.getElementById('basemap-select').addEventListener('change', (e) => {
    map.removeLayer(baseMapsConfig[currentBase]);
    currentBase = e.target.value;
    map.addLayer(baseMapsConfig[currentBase]);
});

document.getElementById('city-filter-select').addEventListener('change', (e) => {
    currentCity = e.target.value;
    renderBarrios();
    renderVias();
    
    // Auto-zoom a la ciudad seleccionada
    if(currentCity !== 'ALL' && map.hasLayer(viasLayer)) {
        const bounds = viasLayer.getBounds();
        if(bounds.isValid()) map.fitBounds(bounds);
    }
});


// ---- Lógica del Chat ----
const chatBox = document.getElementById('chat-box');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');

function addMessage(text, isUser = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
    
    if (isUser) {
        msgDiv.textContent = text;
    } else {
        msgDiv.innerHTML = text.replace(/\ng/g, '<br>'); // Simple Markdown a HTML br
    }
    
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    addMessage(text, true);
    chatInput.value = '';

    const typingMsg = document.createElement('div');
    typingMsg.className = 'message ai-message';
    typingMsg.innerHTML = '<span style="opacity: 0.5;">Analizando datos... ⏳</span>';
    chatBox.appendChild(typingMsg);
    chatBox.scrollTop = chatBox.scrollHeight;

    fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
    })
    .then(r => r.json())
    .then(data => {
        chatBox.removeChild(typingMsg);
        addMessage(data.response);
    })
    .catch(e => {
        chatBox.removeChild(typingMsg);
        addMessage("⚠️ Error de conexión con el IA en el servidor.");
        console.error(e);
    });
}

sendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

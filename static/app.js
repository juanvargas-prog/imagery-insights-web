// Función principal que se ejecuta cuando Leaflet está listo
function initMapApplication() {
    // Verificar que Leaflet esté disponible
    if (typeof L === 'undefined') {
        console.error('Leaflet (L) no está definido. Reintentando en 1 segundo...');
        setTimeout(initMapApplication, 1000);
        return;
    }
    
    console.log('Leaflet cargado, iniciando aplicación del mapa...');
    
    // Verificar que la configuración de mapas base esté disponible
    if (typeof window.BASEMAPS_CONFIG === 'undefined' || typeof window.DEFAULT_BASEMAP_ID === 'undefined') {
        console.error('Configuración de mapas base no disponible. Cargando configuración por defecto...');
        setTimeout(initMapApplication, 500);
        return;
    }
    
    const BASEMAPS_CONFIG = window.BASEMAPS_CONFIG;
    const DEFAULT_BASEMAP_ID = window.DEFAULT_BASEMAP_ID;
    const createBasemapLayer = window.createBasemapLayer || function(basemap) {
        return L.tileLayer(basemap.url, {
            attribution: basemap.attribution,
            maxZoom: basemap.maxZoom || 19,
            detectRetina: basemap.detectRetina || true
        });
    };
    
    // Crear capas Leaflet a partir de la configuración
    const baseMapsConfig = {};
    const baseMapsControl = {};
    
    Object.values(BASEMAPS_CONFIG).forEach(basemap => {
        const layer = createBasemapLayer(basemap);
        
        baseMapsConfig[basemap.id] = layer;
        baseMapsControl[`${basemap.icon} ${basemap.label}`] = layer;
        
        console.log(`Capa de mapa base creada: ${basemap.label}`);
    });
    
    // Mapas de respaldo alternativos
    const fallbackMapsConfig = {
        'stadia-alidade': L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap, © Stadia Maps',
            maxZoom: 20
        }),
        'stadia-dark': L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap, © Stadia Maps',
            maxZoom: 20
        })
    };

    // Inicializar Mapa centrado en Colombia
    const map = L.map('map', {
        zoomControl: false,
        layers: [baseMapsConfig[DEFAULT_BASEMAP_ID]],
        // Opciones adicionales para prevenir mapa negro
        worldCopyJump: true,
        maxBounds: [[-90, -180], [90, 180]],
        maxBoundsViscosity: 1.0
    }).setView([4.6097, -74.0817], 6);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Añadir control de capas al mapa
    const layersControl = L.control.layers(baseMapsControl, null, { 
        position: 'topleft',
        collapsed: true
    }).addTo(map);

    // Añadir mapas de respaldo como capas adicionales
    Object.entries(fallbackMapsConfig).forEach(([key, layer]) => {
        baseMapsControl[`🔄 ${key}`] = layer;
        layersControl.addBaseLayer(layer, `🔄 ${key}`);
    });

    // Capa de respaldo para prevenir mapa negro
    let fallbackIndex = 0;
    const fallbackKeys = Object.keys(fallbackMapsConfig);
    let fallbackTileLayer = fallbackMapsConfig[fallbackKeys[fallbackIndex]];

    // Función para cambiar a la siguiente capa de respaldo
    function activateNextFallback() {
        fallbackIndex = (fallbackIndex + 1) % fallbackKeys.length;
        const nextFallbackKey = fallbackKeys[fallbackIndex];
        const nextFallbackLayer = fallbackMapsConfig[nextFallbackKey];
        
        // Remover capa de respaldo actual
        if (map.hasLayer(fallbackTileLayer)) {
            map.removeLayer(fallbackTileLayer);
        }
        
        // Activar nueva capa de respaldo
        fallbackTileLayer = nextFallbackLayer;
        fallbackTileLayer.addTo(map);
        
        // Actualizar control de capas
        baseMapsControl[`🔄 ${nextFallbackKey}`] = fallbackTileLayer;
        layersControl.addBaseLayer(fallbackTileLayer, `🔄 ${nextFallbackKey}`);
        
        showMapError(`Activando capa de respaldo: ${nextFallbackKey}`);
        setTimeout(hideMapError, 3000);
        
        return nextFallbackKey;
    }

    // Función para cambiar a un mapa base específico por ID
    function changeBasemap(basemapId) {
        if (!baseMapsConfig[basemapId]) {
            console.error(`Mapa base no encontrado: ${basemapId}`);
            return false;
        }
        
        // Remover capa actual
        if (baseMapsConfig[currentBase]) {
            map.removeLayer(baseMapsConfig[currentBase]);
        }
        
        // Añadir nueva capa
        currentBase = basemapId;
        map.addLayer(baseMapsConfig[basemapId]);
        
        // Actualizar selector
        const basemapSelect = document.getElementById('basemap-select');
        if (basemapSelect) {
            basemapSelect.value = basemapId;
        }
        
        const basemapConfig = window.BASEMAPS_CONFIG ? window.BASEMAPS_CONFIG[basemapId] : BASEMAPS_CONFIG[basemapId];
        console.log(`Mapa base cambiado a: ${basemapConfig.label}`);
        return true;
    }

    // Añadir listener de error al mapa para usar capa de respaldo
    map.on('tileerror', function(e) {
        console.error('Error cargando tiles:', e);
        if (!map.hasLayer(fallbackTileLayer)) {
            console.log('Activando capa de respaldo...');
            const fallbackKey = activateNextFallback();
            console.log(`Capa de respaldo activada: ${fallbackKey}`);
        }
    });

    // Sistema de verificación periódica de tiles
    setInterval(function() {
        if (!map.hasLayer(fallbackTileLayer)) {
            const tilesLoaded = document.querySelector('.leaflet-tile-loaded');
            if (!tilesLoaded) {
                console.warn('No hay tiles cargados, activando respaldo');
                activateNextFallback();
            }
        }
    }, 5000); // Verificar cada 5 segundos

    // Función para manejar mensajes del mapa
    function hideMapLoading() {
        const loadingEl = document.getElementById('map-loading');
        if (loadingEl) {
            loadingEl.style.display = 'none';
        }
    }

    function showMapError(message) {
        const errorEl = document.getElementById('map-error');
        if (errorEl) {
            errorEl.innerHTML = `<div class="error-icon">⚠️</div><p>${message}</p>`;
            errorEl.style.display = 'block';
        }
    }

    function hideMapError() {
        const errorEl = document.getElementById('map-error');
        if (errorEl) {
            errorEl.style.display = 'none';
        }
    }

    // Añadir listener para cuando el mapa esté listo
    map.whenReady(function() {
        console.log('Mapa cargado correctamente');
        hideMapLoading();
        
        // Verificar si las capas están cargando
        setTimeout(function() {
            const tilesLoaded = document.querySelector('.leaflet-tile-loaded');
            if (!tilesLoaded) {
                console.warn('No hay tiles cargados después de 2 segundos, activando respaldo');
                showMapError('Error cargando el mapa base. Intentando con otro mapa...');
                
                // Intentar con otro mapa base disponible
                const basemapIds = Object.keys(window.BASEMAPS_CONFIG || BASEMAPS_CONFIG);
                const currentIndex = basemapIds.indexOf(currentBase);
                const nextIndex = (currentIndex + 1) % basemapIds.length;
                const nextBasemapId = basemapIds[nextIndex];
                
                if (changeBasemap(nextBasemapId)) {
                    const basemapConfig = window.BASEMAPS_CONFIG ? window.BASEMAPS_CONFIG[nextBasemapId] : BASEMAPS_CONFIG[nextBasemapId];
                    console.log(`Cambiado a mapa base alternativo: ${basemapConfig.label}`);
                }
                
                // Ocultar error después de 3 segundos
                setTimeout(hideMapError, 3000);
            }
        }, 2000);
    });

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
    let currentBase = DEFAULT_BASEMAP_ID;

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

    // Actualizar el selector HTML con las opciones de mapas base
    function updateBasemapSelector() {
        const basemapSelect = document.getElementById('basemap-select');
        if (!basemapSelect) return;
        
        // Limpiar opciones existentes
        basemapSelect.innerHTML = '';
        
        // Agregar opciones desde la configuración
        Object.values(BASEMAPS_CONFIG).forEach(basemap => {
            const option = document.createElement('option');
            option.value = basemap.id;
            option.textContent = `${basemap.icon} ${basemap.label}`;
            if (basemap.id === DEFAULT_BASEMAP_ID) {
                option.selected = true;
            }
            basemapSelect.appendChild(option);
        });
    }

    // Inicializar selector
    updateBasemapSelector();

    // Event listener para cambiar mapa base
    document.getElementById('basemap-select').addEventListener('change', (e) => {
        const newBasemapId = e.target.value;
        if (baseMapsConfig[newBasemapId]) {
            // Remover capa actual si existe
            if (baseMapsConfig[currentBase]) {
                map.removeLayer(baseMapsConfig[currentBase]);
            }
            
            // Añadir nueva capa
            currentBase = newBasemapId;
            map.addLayer(baseMapsConfig[currentBase]);
            
            console.log(`Mapa base cambiado a: ${BASEMAPS_CONFIG[newBasemapId].label}`);
        }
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
}

// Intentar inicializar la aplicación cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(initMapApplication, 100); // Pequeño delay para asegurar que todo esté listo
    });
} else {
    // El DOM ya está cargado
    setTimeout(initMapApplication, 100);
}
/**
 * Configuración de Mapas Base para Google Imagery Insights
 * Este archivo contiene todas las definiciones de mapas base disponibles
 */

// Objeto global para acceder a la configuración
window.BASEMAPS_CONFIG = {
  googleHybrid: {
    id: 'googleHybrid',
    label: 'Google Hybrid',
    icon: '🗺️',
    url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    attribution: '&copy; Google',
    maxZoom: 21,
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
  },
  osm: {
    id: 'osm',
    label: 'OpenStreetMap',
    icon: '🗺️',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
    subdomains: 'abc'
  },
  cartoLight: {
    id: 'cartoLight',
    label: 'Claro',
    icon: '☀️',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    overlayUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a> — Source: Esri, HERE, Garmin',
    maxZoom: 16,
    detectRetina: true
  },
  cartoDark: {
    id: 'cartoDark',
    label: 'Oscuro',
    icon: '🌙',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &mdash; Source: Esri',
    maxZoom: 19,
    detectRetina: true
  },
  satellite: {
    id: 'satellite',
    label: 'Satélite',
    icon: '🛰️',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 19,
    detectRetina: true
  },
  topo: {
    id: 'topo',
    label: 'Topográfico',
    icon: '⛰️',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    maxZoom: 17,
    subdomains: 'abc'
  }
};

// Mapa base por defecto
window.DEFAULT_BASEMAP_ID = 'googleHybrid';

// Función para crear capa Leaflet a partir de configuración
window.createBasemapLayer = function(basemapConfig) {
  const options = {
    attribution: basemapConfig.attribution,
    maxZoom: basemapConfig.maxZoom || 19,
    detectRetina: basemapConfig.detectRetina || false
  };
  
  if (basemapConfig.subdomains) {
    options.subdomains = basemapConfig.subdomains;
  }
  
  return L.tileLayer(basemapConfig.url, options);
};

// Función para obtener lista de mapas base como array
window.getBasemapsList = function() {
  return Object.values(window.BASEMAPS_CONFIG);
};

// Función para obtener mapa base por ID
window.getBasemapById = function(id) {
  return window.BASEMAPS_CONFIG[id];
};

// Función para crear todas las capas Leaflet
window.createAllBasemapLayers = function() {
  const layers = {};
  Object.values(window.BASEMAPS_CONFIG).forEach(basemap => {
    layers[basemap.id] = window.createBasemapLayer(basemap);
  });
  return layers;
};

console.log('Configuración de mapas base cargada');
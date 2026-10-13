# Google Imagery Insights Pro

Aplicación web para visualización y análisis de datos de infraestructura vial utilizando imágenes de Google Street View y análisis de IA con Gemini.

## 🚀 Características

- Visualización interactiva de mapas con Leaflet
- Análisis de estado del pavimento mediante IA (Google Gemini)
- Integración con Google Street View
- Panel de chat con asistente IA
- Filtrado por ciudades y barrios
- Temas claro/oscuro

## 🛠️ Tecnologías

- **Backend**: FastAPI (Python)
- **Frontend**: HTML5, CSS3, JavaScript (Leaflet.js)
- **IA**: Google Gemini 2.5 Flash
- **Mapas**: Google Maps API, OpenStreetMap
- **Despliegue**: Render.com

## 📁 Estructura del proyecto

```
imagery-insights-web/
├── main.py              # Servidor FastAPI
├── requirements.txt     # Dependencias de desarrollo
├── requirements_prod.txt # Dependencias de producción
├── render.yaml          # Configuración de Render.com
├── static/              # Archivos estáticos
│   ├── index.html       # Página principal
│   ├── style.css        # Estilos CSS
│   └── app.js          # Lógica JavaScript
├── data/                # Datos GeoJSON
│   ├── vias_analizadas.geojson
│   └── barrios_unificados.geojson
├── .env.example         # Variables de entorno de ejemplo
└── test_server.py       # Script de prueba
```

## 🔧 Instalación local

1. Clonar el repositorio:
```bash
git clone <tu-repositorio>
cd imagery-insights-web
```

2. Crear entorno virtual e instalar dependencias:
```bash
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
```

3. Configurar variables de entorno:
```bash
copy .env.example .env
# Editar .env con tus API Keys
```

4. Iniciar servidor de desarrollo:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

5. Abrir en el navegador:
```
http://localhost:8000
```

## 🌐 Despliegue en Render.com

### Requisitos previos
- Cuenta en [Render.com](https://render.com)
- API Keys de Google:
  - Google Maps API Key
  - Gemini API Key

### Pasos para desplegar

1. **Subir el proyecto a GitHub**

2. **Crear nuevo servicio Web en Render**
   - Conectar repositorio de GitHub
   - Seleccionar "Python" como entorno
   - Render usará automáticamente el archivo `render.yaml`

3. **Configurar variables de entorno en Render**
   Ir a Environment → Add Environment Variable:
   ```
   GEMINI_API_KEY: tu_api_key_de_gemini
   GOOGLE_MAPS_API_KEY: tu_api_key_de_google_maps
   ```

4. **Desplegar**
   - Render construirá automáticamente la aplicación
   - La URL estará disponible en el dashboard

### Solución de problemas comunes

#### 1. Página en negro
- Verificar que `main.py` esté configurado correctamente
- Revisar que las rutas estáticas estén bien configuradas
- Comprobar logs de Render para errores

#### 2. Errores de CORS
- El servidor ya incluye configuración CORS
- Si persisten, verificar configuración de orígenes permitidos

#### 3. APIs no funcionan
- Verificar que las API Keys estén configuradas correctamente
- Comprobar que los endpoints `/api/*` estén accesibles

## 🔍 Pruebas

Para verificar que todo funciona localmente:
```bash
python test_server.py
```

## 📊 Endpoints API

- `GET /` - Página principal
- `GET /health` - Health check
- `GET /api/geojson` - Datos de vías
- `GET /api/barrios` - Datos de barrios
- `GET /api/streetview/{lat}/{lon}` - Imágenes de Street View
- `POST /api/chat` - Chat con IA

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama de características (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Distribuido bajo la licencia MIT. Ver `LICENSE` para más información.

## 📞 Soporte

Para problemas con el despliegue:
- Revisar logs en Render.com
- Verificar configuración de variables de entorno
- Probar localmente primero con `python test_server.py`
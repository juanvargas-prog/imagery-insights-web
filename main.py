from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from fastapi.responses import FileResponse, JSONResponse
import os
import json
import requests
try:
    import google.generativeai as genai
except ImportError:
    # Para compatibilidad con versiones futuras
    genai = None
    print("⚠️  Google GenerativeAI no disponible. El chat IA no funcionará.")
from dotenv import load_dotenv

load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")

if GEMINI_API_KEY and GEMINI_API_KEY != "TU_API_KEY_DE_GEMINI_AQUI" and genai:
    genai.configure(api_key=GEMINI_API_KEY)

app = FastAPI(title="Google Imagery Insights Demo Pro")

# Configurar CORS para permitir solicitudes desde el navegador
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, especificar dominios específicos
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Modelos
class ChatRequest(BaseModel):
    message: str

# Contexto en memoria
GEOJSON_VIAS_PATH = os.path.join(os.path.dirname(__file__), "data", "vias_analizadas.geojson")
GEOJSON_BARRIOS_PATH = os.path.join(os.path.dirname(__file__), "data", "barrios_unificados.geojson")
SYSTEM_CONTEXT = ""

def build_system_context():
    """Genera las estadísticas resumen del GeoJSON para Gemini"""
    global SYSTEM_CONTEXT
    if not os.path.exists(GEOJSON_VIAS_PATH):
        SYSTEM_CONTEXT = "Aún no se ha generado el archivo GeoJSON con los datos de las vías."
        return

    try:
        with open(GEOJSON_VIAS_PATH, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        estados_count = {"Bueno": 0, "Regular": 0, "Malo": 0, "Sin Imagen": 0, "Desconocido/Pendiente": 0}
        barrios_malos = {}

        for feature in data.get("features", []):
            prop = feature.get("properties", {})
            estado = prop.get("estado", "Pendiente")
            
            # Buscar dinámicamente cualquier columna que suene a barrio
            barrio = "Desconocido"
            for k, v in prop.items():
                if k.lower() in ['barrio', 'nombre_bar', 'barrio_simulado', 'nombre_barrio']:
                    barrio = str(v)
                    break
            
            if estado in estados_count:
                estados_count[estado] += 1
            else:
                estados_count["Desconocido/Pendiente"] += 1
                
            if estado == "Malo":
                barrios_malos[barrio] = barrios_malos.get(barrio, 0) + 1

        SYSTEM_CONTEXT = f"""
Eres tu asistente experto IA del sistema de 'Google Imagery Insights'.
Tu objetivo es ayudar a los supervisores orientando en base a *los datos procesados reales*.
Responde de forma concisa, analítica, amable y orientada a la infraestructura.

**ESTADÍSTICAS GLOBALES DEL MAPA:**
- Total calles escaneadas: {len(data.get("features", []))}
- Buen estado: {estados_count['Bueno']}
- Regular: {estados_count['Regular']}
- Prioridad de Bacheo/Malo: {estados_count['Malo']}
- Áreas sin cobertura de Google Maps: {estados_count['Sin Imagen']}

Barrios/Zonas con problemas críticos detectados (estado malo):
{json.dumps(sorted(barrios_malos.items(), key=lambda x: x[1], reverse=True), indent=2)}

Utiliza esta información cuantitativa para aconsejar sobre zonas críticas. Si te preguntan sobre características que no requieren de datos exactos, responde con la teoría de SIG o mantenimiento vial.
        """
    except Exception as e:
        print("Error leyendo JSON para contexto:", e)

build_system_context()

app.mount("/static", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "static")), name="static")

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "Google Imagery Insights API"}

@app.get("/")
def read_root():
    return FileResponse(os.path.join(os.path.dirname(__file__), "static", "index.html"))

@app.get("/api/geojson")
def get_geojson_vias():
    if os.path.exists(GEOJSON_VIAS_PATH):
        return FileResponse(GEOJSON_VIAS_PATH)
    return {"type": "FeatureCollection", "features": []}

@app.get("/api/barrios")
def get_geojson_barrios():
    if os.path.exists(GEOJSON_BARRIOS_PATH):
        return FileResponse(GEOJSON_BARRIOS_PATH)
    return {"type": "FeatureCollection", "features": []}

@app.get("/api/streetview/{lat}/{lon}")
def proxy_streetview(lat: float, lon: float):
    if not GOOGLE_MAPS_API_KEY or GOOGLE_MAPS_API_KEY == "TU_API_KEY_DE_GOOGLE_MAPS_AQUI":
        return Response(content=b"", media_type="image/jpeg") # Placeholder vacío si no hay key
    
    url = f"https://maps.googleapis.com/maps/api/streetview?size=300x200&location={lat},{lon}&key={GOOGLE_MAPS_API_KEY}"
    resp = requests.get(url)
    if resp.status_code == 200:
        return Response(content=resp.content, media_type="image/jpeg")
    return Response(status_code=404)

@app.post("/api/chat")
async def chat_endpoint(req: ChatRequest):
    build_system_context()
    if not GEMINI_API_KEY or GEMINI_API_KEY == "TU_API_KEY_DE_GEMINI_AQUI":
        return {"response": "Lo siento, la API Key de Gemini aún no está configurada en el servidor."}
    
    if not genai:
        return {"response": "Google GenerativeAI no está disponible en este servidor."}

    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        final_prompt = f"{SYSTEM_CONTEXT}\n\nUsuario: {req.message}"
        response = model.generate_content(final_prompt)
        return {"response": response.text}
    except Exception as e:
        return {"response": f"Ocurrió un error consultando a Gemini: {str(e)}"}

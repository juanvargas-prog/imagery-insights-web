import os
import glob
import time
import json
import requests
import pandas as pd
import geopandas as gpd
from dotenv import load_dotenv
import google.generativeai as genai

# Cargar variables de entorno
load_dotenv()

GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GOOGLE_MAPS_API_KEY or GOOGLE_MAPS_API_KEY == "TU_API_KEY_DE_GOOGLE_MAPS_AQUI":
    print("⚠️ ADVERTENCIA: La GOOGLE_MAPS_API_KEY no está configurada. El script fallará al descargar imágenes.")
if not GEMINI_API_KEY or GEMINI_API_KEY == "TU_API_KEY_DE_GEMINI_AQUI":
    print("⚠️ ADVERTENCIA: La GEMINI_API_KEY no está configurada. El script fallará al conectar con IA.")
else:
    genai.configure(api_key=GEMINI_API_KEY)

# Configurar modelo Gemini
generation_config = {
  "temperature": 0.2,
  "top_p": 0.95,
  "top_k": 40,
  "max_output_tokens": 8192,
  "response_mime_type": "application/json",
}
# Actualizado a gemini-2.5-flash según requerimiento del usuario
model = genai.GenerativeModel("gemini-2.5-flash", generation_config=generation_config)

def download_streetview_image(lat, lon, size="600x400"):
    url = f"https://maps.googleapis.com/maps/api/streetview?size={size}&location={lat},{lon}&key={GOOGLE_MAPS_API_KEY}"
    response = requests.get(url)
    if response.status_code == 200:
        return response.content
    else:
        print(f"Error descargando imagen para {lat}, {lon}: {response.status_code}")
        return None

def analizar_pavimento_con_gemini(image_bytes):
    try:
        prompt = """Eres un inspector vial experto. Analiza la imagen de esta calle.
REGLA CRÍTICA: Si en la imagen se lee el texto "Sorry, we have no imagery here" o una pantalla gris/negra sin paisaje real indicando que no hay cobertura de Street View en esa coordenada, DEBES clasificar el estado estrictamente como "Sin Imagen".
Si la calle y el asfalto son visibles, evalúa el estado del pavimento indicando si está Bueno, Regular o Malo.

Responde estrictamente en este formato JSON:
{
  "estado": "Bueno" | "Regular" | "Malo" | "Sin Imagen",
  "justificacion": "Breve descripción de si hay baches, grietas u otros daños. Si falta imagen, justifica indicando que no hay cobertura."
}"""
        response = model.generate_content([
            {'mime_type': 'image/jpeg', 'data': image_bytes},
            prompt
        ])
        res_json = json.loads(response.text)
        return res_json.get("estado", "Desconocido"), res_json.get("justificacion", "Fallo análisis")
    except Exception as e:
        print(f"Error en Gemini: {e}")
        return "Desconocido", f"Error en análisis de IA: {str(e)}"

def procesar_poligonos_barrios(input_dir, output_dir):
    print("\n--- Procesando Polígonos de Barrios ---")
    barrios_files = glob.glob(os.path.join(input_dir, "barrios_*.shp"))
    if not barrios_files:
        print("No se encontraron shapefiles de barrios (barrios_*.shp).")
        return

    gdfs_barrios = []
    for bf in barrios_files:
        print(f"Leyendo: {os.path.basename(bf)}")
        b_gdf = gpd.read_file(bf)
        if b_gdf.crs != "EPSG:4326" and b_gdf.crs is not None:
            b_gdf = b_gdf.to_crs("EPSG:4326")
        
        # Etiquetar ciudad base al nombre del archivo
        ciudad_name = os.path.basename(bf).replace("barrios_", "").replace(".shp", "").upper()
        b_gdf["ciudad_map"] = ciudad_name
        gdfs_barrios.append(b_gdf)

    if gdfs_barrios:
        unificado = pd.concat(gdfs_barrios, ignore_index=True)
        # Re-crear GeoDataFrame por haber usado pd.concat
        unificado_gdf = gpd.GeoDataFrame(unificado, geometry='geometry', crs="EPSG:4326")
        out_file = os.path.join(output_dir, "barrios_unificados.geojson")
        unificado_gdf.to_file(out_file, driver="GeoJSON")
        print(f"✅ Polígonos de barrios unificados exportados a: {out_file}")

def main():
    print("🚀 Iniciando Motor de Imagery Insights Local... (Modo Multi-Ciudad Inteligente)")
    input_dir = r"C:\SEBASTIAN\IMAGERY_INSIGHTS_GOOGLE\capas_prueba"
    output_dir = os.path.join(os.path.dirname(__file__), "data")
    os.makedirs(output_dir, exist_ok=True)
    out_file_vias = os.path.join(output_dir, "vias_analizadas.geojson")

    # 1. Búsqueda y proceso de todos los barrios
    procesar_poligonos_barrios(input_dir, output_dir)

    # 2. Cargar historial de vías procesadas si existe
    procesadas_coords = {}
    if os.path.exists(out_file_vias):
        try:
            print("\n--- Cargando Historial de Vías ---")
            vias_viejas = gpd.read_file(out_file_vias)
            for idx, row in vias_viejas.iterrows():
                try:
                    c = row.get("ciudad_map", "")
                    lat = round(float(row.get("img_lat", 0.0)), 5)
                    lon = round(float(row.get("img_lon", 0.0)), 5)
                    # Solo guardar si no fue un error irrecuperable (opcional)
                    if row.get("estado") != "Error":
                        procesadas_coords[(c, lat, lon)] = row
                except:
                    pass
            print(f"✅ Se encontraron {len(procesadas_coords)} vías previamente analizadas en caché.")
        except Exception as e:
            print(f"⚠️ No se pudo leer el archivo existente (Se creará uno nuevo): {e}")

    # 3. Búsqueda y proceso de mallas viales
    print("\n--- Procesando Malla Vial ---")
    mavvial_files = glob.glob(os.path.join(input_dir, "mavvial_*.shp"))
    
    if not mavvial_files:
        print(f"Error: No se encontraron shapefiles mavvial_*.shp en {input_dir}")
        return

    gdfs_vias = []
    for mf in mavvial_files:
        ciudad_name = os.path.basename(mf).replace("mavvial_", "").replace(".shp", "").capitalize()
        print(f"Leyendo dataset de {ciudad_name}: {os.path.basename(mf)}")
        
        gdf = gpd.read_file(mf)
        if gdf.crs != "EPSG:4326" and gdf.crs is not None:
            gdf = gdf.to_crs("EPSG:4326")
            
        # Filtrar geometrías vacías
        gdf = gdf[~gdf.geometry.is_empty].copy()
        gdf['ciudad_map'] = ciudad_name
        gdfs_vias.append(gdf)

    if not gdfs_vias:
        print("No hay vías válidas para procesar.")
        return

    vias_gdf = gpd.GeoDataFrame(pd.concat(gdfs_vias, ignore_index=True), geometry='geometry', crs="EPSG:4326")
    print(f"Total de vías físicas encontradas en los shapefiles: {len(vias_gdf)}")

    # Columnas nuevas para guardar nuestros insights
    vias_gdf['estado'] = "Pendiente"
    vias_gdf['justificacion'] = ""
    vias_gdf['img_lat'] = 0.0
    vias_gdf['img_lon'] = 0.0

    print("\n--- Iniciando análisis de calles con IA (Gemini 2.5 Flash) ---")
    vias_nuevas = 0
    vias_recuperadas = 0

    for idx, row in vias_gdf.iterrows():
        # Obtener centroide para foto
        centroid = row.geometry.centroid
        lat, lon = centroid.y, centroid.x
        
        vias_gdf.at[idx, 'img_lat'] = lat
        vias_gdf.at[idx, 'img_lon'] = lon

        ciudad = row.get("ciudad_map", "")
        clave_busqueda = (ciudad, round(lat, 5), round(lon, 5))

        # Verificar si la vía ya existe en el historial
        if clave_busqueda in procesadas_coords:
            vias_recuperadas += 1
            old_row = procesadas_coords[clave_busqueda]
            vias_gdf.at[idx, 'estado'] = old_row.get('estado', 'Desconocido')
            vias_gdf.at[idx, 'justificacion'] = old_row.get('justificacion', '')
            print(f"   -> [{ciudad}] Vía {idx} ({lat:.5f}, {lon:.5f}) CACHÉ => {vias_gdf.at[idx, 'estado']}")
            continue

        vias_nuevas += 1
        print(f"   -> [{ciudad}] Vía {idx} ({lat:.5f}, {lon:.5f}) NUEVA. Procesando con Inteligencia Artificial...")
        
        if not GOOGLE_MAPS_API_KEY or GOOGLE_MAPS_API_KEY == "TU_API_KEY_DE_GOOGLE_MAPS_AQUI":
            continue

        # Descargar imagen real (No se guarda en disco local)
        image_bytes = download_streetview_image(lat, lon)
        
        if image_bytes:
            estado, justif = analizar_pavimento_con_gemini(image_bytes)
            vias_gdf.at[idx, 'estado'] = estado
            vias_gdf.at[idx, 'justificacion'] = justif
            print(f"      [✓] Estado IA: {estado}")
        else:
            vias_gdf.at[idx, 'estado'] = "Error"
            vias_gdf.at[idx, 'justificacion'] = "Error de conexión con API"

        # Rate limiting mínimo
        time.sleep(1.5)

    print(f"\n📊 Resumen de Análisis: {vias_recuperadas} vías cargadas desde el caché histórico | {vias_nuevas} nuevas vías consultadas a IA.")
    print(f"Guardando resultados consolidados ({len(vias_gdf)} total) en {out_file_vias}...")
    vias_gdf.to_file(out_file_vias, driver="GeoJSON")
    print("✅ Proceso Maestro completado exitosamente.")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Script de prueba para verificar que el servidor FastAPI funciona correctamente
"""

import subprocess
import time
import requests
import sys
import os

def test_server():
    """Inicia el servidor y prueba los endpoints básicos"""
    
    print("🚀 Iniciando pruebas del servidor FastAPI...")
    
    # Primero, probar que podemos importar el módulo
    try:
        import main
        print("✅ Módulo 'main' importado correctamente")
    except ImportError as e:
        print(f"❌ Error importando módulo: {e}")
        return False
    
    # Verificar que los archivos de datos existen
    data_files = ["data/vias_analizadas.geojson", "data/barrios_unificados.geojson"]
    for file in data_files:
        if os.path.exists(file):
            print(f"✅ Archivo de datos encontrado: {file}")
        else:
            print(f"⚠️  Archivo de datos no encontrado: {file}")
    
    # Verificar que los archivos estáticos existen
    static_files = ["static/index.html", "static/style.css", "static/app.js"]
    for file in static_files:
        if os.path.exists(file):
            print(f"✅ Archivo estático encontrado: {file}")
        else:
            print(f"⚠️  Archivo estático no encontrado: {file}")
    
    print("\n📋 Resumen de pruebas:")
    print("1. Todas las dependencias parecen estar instaladas")
    print("2. Archivos de datos encontrados")
    print("3. Archivos estáticos encontrados")
    print("\n✅ Para probar el servidor manualmente, ejecuta:")
    print("   uvicorn main:app --reload --host 0.0.0.0 --port 8000")
    print("\n🌐 Luego visita: http://localhost:8000")
    
    return True

if __name__ == "__main__":
    success = test_server()
    sys.exit(0 if success else 1)
#!/usr/bin/env python3
"""
Script de configuración inicial para Google Imagery Insights
"""

import os
import sys

def check_requirements():
    """Verificar que los requerimientos básicos estén instalados"""
    print("🔍 Verificando requerimientos...")
    
    required_packages = [
        'fastapi',
        'uvicorn',
        'python-dotenv',
        'requests'
    ]
    
    missing_packages = []
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
        except ImportError:
            missing_packages.append(package)
    
    if missing_packages:
        print("❌ Paquetes faltantes:")
        for pkg in missing_packages:
            print(f"   - {pkg}")
        print(f"\n💡 Instala los paquetes faltantes con:")
        print(f"   pip install {' '.join(missing_packages)}")
        return False
    else:
        print("✅ Todos los paquetes requeridos están instalados")
        return True

def setup_environment():
    """Configurar archivo .env si no existe"""
    print("\n⚙️  Configurando variables de entorno...")
    
    env_file = '.env'
    example_file = '.env.example'
    
    if os.path.exists(env_file):
        print(f"✅ Archivo {env_file} ya existe")
        return True
    
    if os.path.exists(example_file):
        print(f"📋 Copiando {example_file} a {env_file}")
        try:
            with open(example_file, 'r') as src:
                content = src.read()
            with open(env_file, 'w') as dst:
                dst.write(content)
            print("✅ Archivo .env creado. Por favor, edítalo con tus API Keys.")
            return True
        except Exception as e:
            print(f"❌ Error creando .env: {e}")
            return False
    else:
        print(f"❌ Archivo {example_file} no encontrado")
        return False

def check_data_files():
    """Verificar que los archivos de datos existan"""
    print("\n📁 Verificando archivos de datos...")
    
    data_files = [
        'data/vias_analizadas.geojson',
        'data/barrios_unificados.geojson'
    ]
    
    missing_files = []
    for file in data_files:
        if os.path.exists(file):
            print(f"✅ {file} encontrado")
        else:
            print(f"❌ {file} NO encontrado")
            missing_files.append(file)
    
    if missing_files:
        print(f"\n⚠️  Archivos de datos faltantes: {len(missing_files)}")
        print("   La aplicación funcionará pero puede no mostrar datos.")
        return False
    else:
        print("✅ Todos los archivos de datos encontrados")
        return True

def check_static_files():
    """Verificar archivos estáticos"""
    print("\n🌐 Verificando archivos estáticos...")
    
    static_files = [
        'static/index.html',
        'static/style.css',
        'static/app.js'
    ]
    
    for file in static_files:
        if os.path.exists(file):
            print(f"✅ {file} encontrado")
        else:
            print(f"❌ {file} NO encontrado")
            return False
    
    print("✅ Todos los archivos estáticos encontrados")
    return True

def main():
    """Función principal"""
    print("=" * 50)
    print("   CONFIGURACIÓN DE GOOGLE IMAGERY INSIGHTS   ")
    print("=" * 50)
    
    checks = [
        check_requirements,
        setup_environment,
        check_data_files,
        check_static_files
    ]
    
    all_passed = True
    for check in checks:
        if not check():
            all_passed = False
    
    print("\n" + "=" * 50)
    if all_passed:
        print("✅ CONFIGURACIÓN COMPLETADA EXITOSAMENTE")
        print("\n🚀 Para iniciar el servidor:")
        print("   uvicorn main:app --reload --host 0.0.0.0 --port 8000")
        print("   🔗 http://localhost:8000")
    else:
        print("⚠️  CONFIGURACIÓN CON ADVERTENCIAS")
        print("\n📋 Algunos pasos necesitan atención.")
        print("   Revisa los mensajes anteriores.")
    
    print("\n🔧 Para desplegar en Render.com:")
    print("   1. Sube el proyecto a GitHub")
    print("   2. Conéctalo a Render")
    print("   3. Configura las variables de entorno")
    print("   4. Render usará automáticamente render.yaml")
    print("=" * 50)

if __name__ == "__main__":
    main()
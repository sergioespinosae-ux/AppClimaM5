# 🌤 ClimaApp — Módulo 5

App de clima desarrollada con **POO, ES6+ y consumo de API externa**, como parte del Módulo 5 del curso Front-End.

---

## 📋 Descripción

ClimaApp permite consultar el clima actual y el pronóstico de 7 días para cualquier ciudad del mundo. Incluye:

- **Home**: buscador con autocompletado, geolocalización y grilla de 5 ciudades predefinidas.
- **Detalle**: pronóstico extendido, estadísticas semanales (mínima, máxima, promedio, tipos de clima) y alertas automáticas.
- Toggle de **tema oscuro/claro** y **unidad °C / °F**, persistidos en `localStorage`.

---

## 🗂 Estructura del proyecto

```
Modulo_5_Clima/
├── index.html          # Vista Home
├── detalle.html        # Vista Detalle de ciudad
├── css/
│   └── styles.css      # Estilos globales (variables, navbar, cards, responsive)
└── js/
    ├── ApiClient.js    # Clase: cliente de API (fetch, geocoding, conversión)
    ├── LugarClima.js   # Clase: modelo de un lugar con su clima
    ├── WeatherApp.js   # Clase principal: gestión de lugares, estadísticas y alertas
    ├── main.js         # Lógica del Home (buscador, grilla de ciudades)
    └── detalle.js      # Lógica de la vista Detalle
```

---

## 🏗 Estructura de clases

### `ApiClient`
Cliente de la API de clima. Responsabilidades:
- `buscarCiudad(query)` → Autocompletado de ciudades via geocoding API.
- `obtenerClima(lat, lon)` → Clima actual + pronóstico 7 días + próximas 12 horas.
- `reverseGeocode(lat, lon)` → Nombre de ciudad desde coordenadas GPS.
- `convertirTemp(valor, unidad)` → Conversión °C ↔ °F.
- Incluye **datos mock de fallback** si la API no responde.

### `LugarClima`
Modelo de datos de un lugar. Responsabilidades:
- Almacena `nombre`, `pais`, `lat`, `lon` y el objeto `clima` cargado.
- Propiedades computadas: `nombreCompleto`, `temperaturaActual`, `iconoActual`.
- Estados: `cargando`, `error`.
- Método estático `LugarClima.desdeResultadoGeo(resultado)` para crear instancias desde la API.

### `WeatherApp` *(clase principal)*
Orquesta toda la aplicación. Responsabilidades:
- `cargarLugares(onUpdate)` → Inicializa las 5 ciudades y las carga en paralelo.
- `cargarDetalleLugar(lat, lon, nombre)` → Carga clima para una ciudad buscada.
- `calcularEstadisticas(pronostico)` → Calcula min, max, promedio y conteo de tipos de clima de los 7 días.
- `generarAlertas(stats, pronostico)` → Aplica reglas y devuelve array de alertas.
- `toggleTema()` / `toggleUnidad()` → Gestiona preferencias persistidas en `localStorage`.

---

## 🌐 API de clima utilizada

| Campo | Detalle |
|---|---|
| **Nombre** | Open-Meteo |
| **URL base forecast** | `https://api.open-meteo.com/v1/forecast` |
| **URL base geocoding** | `https://geocoding-api.open-meteo.com/v1/search` |
| **Documentación** | https://open-meteo.com/en/docs |
| **Costo** | Gratuito, sin API key requerida |
| **Geocoding inverso** | Nominatim (OpenStreetMap) — `https://nominatim.openstreetmap.org/reverse` |

**Datos obtenidos:**
- Temperatura actual, sensación térmica, humedad, velocidad del viento, código WMO.
- Pronóstico horario (próximas 12 horas).
- Pronóstico diario máxima/mínima (7 días).

---

## 📊 Cálculo de estadísticas

Las estadísticas se calculan en `WeatherApp.calcularEstadisticas(pronostico)` a partir del array de 7 días devuelto por la API:

| Estadística | Cómo se calcula |
|---|---|
| **Temperatura mínima** | `Math.min()` sobre todas las temperaturas mínimas diarias |
| **Temperatura máxima** | `Math.max()` sobre todas las temperaturas máximas diarias |
| **Temperatura promedio** | Media aritmética de todos los valores max+min de los 7 días |
| **Tipos de clima** | Conteo de días por categoría, clasificando el ícono WMO |

### Reglas de alertas (`generarAlertas`)

| Condición | Alerta |
|---|---|
| Promedio semanal > 32 °C | 🌡️ Alerta de calor extremo |
| Temperatura mínima < 0 °C | ❄️ Temperaturas bajo cero |
| ≥ 3 días de lluvia o tormenta | 🌧️ Semana lluviosa |
| ≥ 2 días de nieve | 🌨️ Posibles nevadas |
| Sin ninguna condición | ✅ Sin alertas esta semana |

---

## 🚀 Cómo ejecutar

1. Abrir `index.html` directamente en el navegador **o** servir con un servidor local:
   ```bash
   # Con VS Code Live Server, o con npx:
   npx serve .
   ```
2. Buscar una ciudad en el buscador o hacer clic en una de las ciudades destacadas.
3. Desde el detalle, ver estadísticas y alertas de la semana.

> **Nota**: la API Open-Meteo funciona directamente desde el navegador sin configuración adicional. Si hay problemas de red, la app usa datos de ejemplo automáticamente.

---

## 🔗 Repositorio

> _[Enlace al repositorio público de GitHub del proyecto](https://github.com/sergioespinosae-ux/AppClimaM5.git)_


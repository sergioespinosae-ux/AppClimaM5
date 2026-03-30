// ═══════════════════════════════════════════════
//  ApiClient.js – Consume Open-Meteo (sin API key)
// ═══════════════════════════════════════════════

const GEO_API     = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';
const REVERSE_GEO = 'https://nominatim.openstreetmap.org/reverse';

// Mapeo de códigos WMO → descripción e ícono emoji
const WMO_CODES = {
  0:  { desc: 'Despejado',             icono: '☀️' },
  1:  { desc: 'Mayormente despejado',  icono: '🌤️' },
  2:  { desc: 'Parcialmente nublado',  icono: '⛅' },
  3:  { desc: 'Nublado',               icono: '☁️' },
  45: { desc: 'Niebla',                icono: '🌫️' },
  48: { desc: 'Niebla con escarcha',   icono: '🌫️' },
  51: { desc: 'Llovizna leve',         icono: '🌦️' },
  53: { desc: 'Llovizna moderada',     icono: '🌦️' },
  55: { desc: 'Llovizna intensa',      icono: '🌧️' },
  61: { desc: 'Lluvia leve',           icono: '🌧️' },
  63: { desc: 'Lluvia moderada',       icono: '🌧️' },
  65: { desc: 'Lluvia intensa',        icono: '🌧️' },
  71: { desc: 'Nieve leve',            icono: '🌨️' },
  73: { desc: 'Nieve moderada',        icono: '❄️' },
  75: { desc: 'Nieve intensa',         icono: '❄️' },
  80: { desc: 'Chubascos leves',       icono: '🌦️' },
  81: { desc: 'Chubascos moderados',   icono: '🌧️' },
  82: { desc: 'Chubascos intensos',    icono: '⛈️' },
  95: { desc: 'Tormenta',              icono: '⛈️' },
  99: { desc: 'Tormenta con granizo',  icono: '🌩️' },
};

// Datos de fallback si la API no responde
const MOCK_WEATHER = {
  temperatura: 18,
  sensacion: 16,
  humedad: 65,
  viento: 12,
  descripcion: 'Parcialmente nublado',
  icono: '⛅',
  max: 22,
  min: 14,
  pronostico: [
    { dia: 'Lun', max: 22, min: 14, icono: '⛅' },
    { dia: 'Mar', max: 19, min: 12, icono: '🌧️' },
    { dia: 'Mié', max: 16, min: 10, icono: '🌦️' },
    { dia: 'Jue', max: 21, min: 13, icono: '☀️' },
    { dia: 'Vie', max: 24, min: 15, icono: '☀️' },
    { dia: 'Sáb', max: 20, min: 14, icono: '🌤️' },
    { dia: 'Dom', max: 17, min: 11, icono: '🌧️' },
  ],
  pronosticoHoras: Array.from({ length: 12 }, (_, i) => ({
    hora: (new Date().getHours() + i) % 24,
    temperatura: 18 + Math.round(Math.sin(i / 3) * 4),
    icono: i < 4 ? '⛅' : i < 8 ? '☀️' : '🌤️',
  })),
};

class ApiClient {
  constructor() {
    this.geoApi     = GEO_API;
    this.weatherApi = WEATHER_API;
    this.reverseApi = REVERSE_GEO;
  }

  // Retorna info WMO para un código dado
  _getWMO(code) {
    return WMO_CODES[code] || { desc: 'Desconocido', icono: '🌡️' };
  }

  // Nombre corto del día a partir de una fecha ISO
  _getDayName(dateStr) {
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return days[new Date(dateStr).getDay()];
  }

  // Busca ciudades por nombre → devuelve array de sugerencias
  async buscarCiudad(query) {
    const url = `${this.geoApi}?name=${encodeURIComponent(query)}&count=5&language=es&format=json`;
    const res  = await fetch(url);
    if (!res.ok) throw new Error('Error buscando ciudad');
    const data = await res.json();
    return data.results || [];
  }

  // Geocodificación inversa (lat/lon → nombre ciudad)
  async reverseGeocode(lat, lon) {
    try {
      const url = `${this.reverseApi}?lat=${lat}&lon=${lon}&format=json&accept-language=es`;
      const res  = await fetch(url, { headers: { 'Accept-Language': 'es' } });
      if (!res.ok) return null;
      const data = await res.json();
      const addr   = data.address || {};
      const ciudad = addr.city || addr.town || addr.village || addr.municipality || addr.county || '';
      const pais   = addr.country || '';
      return ciudad ? `${ciudad}, ${pais}` : null;
    } catch {
      return null;
    }
  }

  // Obtiene clima actual + pronóstico 7 días + próximas 12 horas
  async obtenerClima(lat, lon) {
    try {
      const params = new URLSearchParams({
        latitude:     lat,
        longitude:    lon,
        current:      'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
        hourly:       'temperature_2m,weather_code',
        daily:        'temperature_2m_max,temperature_2m_min,weather_code',
        timezone:     'auto',
        forecast_days: 7,
      });

      const res = await fetch(`${this.weatherApi}?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const c   = data.current;
      const d   = data.daily;
      const h   = data.hourly;
      const wmo = this._getWMO(c.weather_code);

      // Próximas 12 horas desde ahora
      const ahora = new Date(c.time);
      const pronosticoHoras = h.time
        .map((t, i) => ({
          hora:        new Date(t).getHours(),
          temperatura: Math.round(h.temperature_2m[i]),
          icono:       this._getWMO(h.weather_code[i]).icono,
          timeObj:     new Date(t),
        }))
        .filter(x => x.timeObj >= ahora)
        .slice(0, 12);

      return {
        temperatura:  Math.round(c.temperature_2m),
        sensacion:    Math.round(c.apparent_temperature),
        humedad:      c.relative_humidity_2m,
        viento:       Math.round(c.wind_speed_10m),
        descripcion:  wmo.desc,
        icono:        wmo.icono,
        max:          Math.round(d.temperature_2m_max[0]),
        min:          Math.round(d.temperature_2m_min[0]),
        pronostico:   d.time.slice(0, 7).map((fecha, i) => ({
          dia:  this._getDayName(fecha),
          max:  Math.round(d.temperature_2m_max[i]),
          min:  Math.round(d.temperature_2m_min[i]),
          icono: this._getWMO(d.weather_code[i]).icono,
        })),
        pronosticoHoras,
      };
    } catch (err) {
      console.warn('API no disponible, usando datos mock:', err.message);
      return { ...MOCK_WEATHER };
    }
  }

  // Convierte °C a °F
  celsius2fahrenheit(c) {
    return Math.round((c * 9) / 5 + 32);
  }

  // Convierte temperatura según unidad activa ('C' | 'F')
  convertirTemp(valor, unidad = 'C') {
    return unidad === 'F' ? this.celsius2fahrenheit(valor) : valor;
  }
}

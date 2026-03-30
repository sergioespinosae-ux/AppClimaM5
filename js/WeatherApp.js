// ═══════════════════════════════════════════════
//  WeatherApp.js – Clase principal de la aplicación
// ═══════════════════════════════════════════════

class WeatherApp {
  /**
   * @param {ApiClient} apiClient - Instancia del cliente de API
   */
  constructor(apiClient) {
    this.apiClient  = apiClient;
    this.lugares    = [];    // array de LugarClima (ciudades predefinidas del home)
    this.unidad     = localStorage.getItem('wapp-unidad') || 'C';
    this.tema       = localStorage.getItem('wapp-tema')   || 'dark';

    // Aplicar tema guardado al cargar
    this._aplicarTema();
  }

  // ── Lugares predefinidos ──────────────────────────

  // Lista de 5 ciudades por defecto (coordenadas reales)
  static get CIUDADES_DEFAULT() {
    return [
      { id: 'curico',     nombre: 'Curicó',      pais: 'Chile',        codigoPais: 'CL', lat: -34.9833, lon: -71.2333 },
      { id: 'santiago',   nombre: 'Santiago',    pais: 'Chile',        codigoPais: 'CL', lat: -33.4569, lon: -70.6483 },
      { id: 'buenosaires',nombre: 'Buenos Aires',pais: 'Argentina',    codigoPais: 'AR', lat: -34.6131, lon: -58.3772 },
      { id: 'madrid',     nombre: 'Madrid',      pais: 'España',       codigoPais: 'ES', lat: 40.4168,  lon: -3.7038  },
      { id: 'tokyo',      nombre: 'Tokio',       pais: 'Japón',        codigoPais: 'JP', lat: 35.6762,  lon: 139.6503 },
    ];
  }

  // Inicializa los lugares y dispara la carga del clima de cada uno
  async cargarLugares(onUpdate = null) {
    this.lugares = WeatherApp.CIUDADES_DEFAULT.map(cfg => new LugarClima(cfg));

    // Carga en paralelo, notificando tras cada respuesta
    const promesas = this.lugares.map(async (lugar) => {
      try {
        const clima = await this.apiClient.obtenerClima(lugar.lat, lugar.lon);
        lugar.setClima(clima);
      } catch (err) {
        lugar.setError('No se pudo cargar');
      }
      if (typeof onUpdate === 'function') onUpdate(lugar);
    });

    await Promise.allSettled(promesas);
    return this.lugares;
  }

  // Carga el clima para una ciudad buscada por el usuario
  async cargarDetalleLugar(lat, lon, nombre = '') {
    const lugar = new LugarClima({
      id: `busqueda-${Date.now()}`,
      nombre,
      lat,
      lon,
    });

    try {
      const clima = await this.apiClient.obtenerClima(lat, lon);
      lugar.setClima(clima);
    } catch {
      lugar.setError('Error al obtener el clima');
    }

    return lugar;
  }

  // ── Estadísticas semanales ────────────────────────

  /**
   * Calcula estadísticas a partir del pronóstico de 7 días
   * @param {Array} pronostico - Array de {dia, max, min, icono}
   * @returns {object} estadísticas
   */
  calcularEstadisticas(pronostico = []) {
    if (!pronostico.length) return null;

    const maximas  = pronostico.map(d => d.max);
    const minimas  = pronostico.map(d => d.min);
    const todas    = [...maximas, ...minimas];
    const promedio = Math.round(todas.reduce((s, v) => s + v, 0) / todas.length);

    // Conteo por tipo de clima (basado en ícono)
    const conteoTipos = {};
    pronostico.forEach(d => {
      const tipo = this._clasificarIcono(d.icono);
      conteoTipos[tipo] = (conteoTipos[tipo] || 0) + 1;
    });

    return {
      tempMin:    Math.min(...minimas),
      tempMax:    Math.max(...maximas),
      tempPromedio: promedio,
      tipos:      conteoTipos,
    };
  }

  // Clasifica un ícono en categoría de clima
  _clasificarIcono(icono) {
    if (icono.includes('☀') || icono.includes('🌤')) return 'Soleado';
    if (icono.includes('⛅') || icono.includes('☁'))  return 'Nublado';
    if (icono.includes('🌫'))                          return 'Niebla';
    if (icono.includes('🌦') || icono.includes('🌧'))  return 'Lluvia';
    if (icono.includes('🌨') || icono.includes('❄'))   return 'Nieve';
    if (icono.includes('⛈') || icono.includes('🌩'))   return 'Tormenta';
    return 'Otro';
  }

  // ── Alertas de clima ──────────────────────────────

  /**
   * Genera alertas simples a partir de las estadísticas
   * @param {object} stats - resultado de calcularEstadisticas()
   * @param {Array}  pronostico - para contar días de lluvia/nieve
   * @returns {Array} alertas [{tipo, icono, mensaje}]
   */
  generarAlertas(stats, pronostico = []) {
    const alertas = [];
    if (!stats) return alertas;

    // Alerta de calor extremo
    if (stats.tempPromedio > 32) {
      alertas.push({ tipo: 'warning', icono: '🌡️', mensaje: `Alerta de calor: promedio de ${stats.tempPromedio}°C esta semana.` });
    }

    // Alerta de frío extremo
    if (stats.tempMin < 0) {
      alertas.push({ tipo: 'cold', icono: '❄️', mensaje: `Temperaturas bajo cero: mínima de ${stats.tempMin}°C.` });
    }

    // Semana lluviosa (≥ 3 días de lluvia)
    const diasLluvia = (stats.tipos['Lluvia'] || 0) + (stats.tipos['Tormenta'] || 0);
    if (diasLluvia >= 3) {
      alertas.push({ tipo: 'rain', icono: '🌧️', mensaje: `Semana lluviosa: ${diasLluvia} días de lluvia o tormenta.` });
    }

    // Semana de nieve
    const diasNieve = stats.tipos['Nieve'] || 0;
    if (diasNieve >= 2) {
      alertas.push({ tipo: 'cold', icono: '🌨️', mensaje: `Posibles nevadas: ${diasNieve} días con nieve.` });
    }

    return alertas;
  }

  // ── Preferencias ─────────────────────────────────

  toggleUnidad() {
    this.unidad = this.unidad === 'C' ? 'F' : 'C';
    localStorage.setItem('wapp-unidad', this.unidad);
  }

  toggleTema() {
    this.tema = this.tema === 'dark' ? 'light' : 'dark';
    localStorage.setItem('wapp-tema', this.tema);
    this._aplicarTema();
  }

  _aplicarTema() {
    document.body.classList.toggle('light', this.tema === 'light');
  }

  // Convierte temperatura según unidad activa
  convertir(valor) {
    return this.apiClient.convertirTemp(valor, this.unidad);
  }
}

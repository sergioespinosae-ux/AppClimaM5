// ═══════════════════════════════════════════════
//  LugarClima.js – Modelo de un lugar con clima
// ═══════════════════════════════════════════════

class LugarClima {
  /**
   * @param {object} params
   * @param {string} params.id        - Identificador único
   * @param {string} params.nombre    - Nombre de la ciudad
   * @param {string} params.pais      - Nombre del país
   * @param {string} params.codigoPais - Código ISO del país (ej: 'CL')
   * @param {number} params.lat       - Latitud
   * @param {number} params.lon       - Longitud
   */
  constructor({ id, nombre, pais = '', codigoPais = '', lat, lon }) {
    this.id          = id;
    this.nombre      = nombre;
    this.pais        = pais;
    this.codigoPais  = codigoPais;
    this.lat         = lat;
    this.lon         = lon;
    this.clima       = null; // se carga asincrónicamente
    this.cargando    = true;
    this.error       = null;
  }

  // Nombre completo "Ciudad, País"
  get nombreCompleto() {
    return this.pais ? `${this.nombre}, ${this.pais}` : this.nombre;
  }

  // Temperatura actual formateada
  get temperaturaActual() {
    return this.clima ? this.clima.temperatura : '--';
  }

  // Ícono actual
  get iconoActual() {
    return this.clima ? this.clima.icono : '🌡️';
  }

  // Descripción actual
  get descripcionActual() {
    return this.clima ? this.clima.descripcion : 'Cargando...';
  }

  // Asigna los datos de clima obtenidos de la API
  setClima(data) {
    this.clima    = data;
    this.cargando = false;
    this.error    = null;
  }

  // Marca el lugar con error de carga
  setError(msg) {
    this.error    = msg;
    this.cargando = false;
  }

  // Crea una instancia desde el resultado de la geocoding API
  static desdeResultadoGeo(resultado) {
    return new LugarClima({
      id:          resultado.id || `${resultado.latitude}-${resultado.longitude}`,
      nombre:      resultado.name,
      pais:        resultado.country || '',
      codigoPais:  resultado.country_code || '',
      lat:         resultado.latitude,
      lon:         resultado.longitude,
    });
  }
}

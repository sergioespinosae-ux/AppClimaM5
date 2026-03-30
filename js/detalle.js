// ═══════════════════════════════════════════════
//  detalle.js – Lógica de la vista Detalle
// ═══════════════════════════════════════════════

// ── Instancias ───────────────────────────────────
const apiClient = new ApiClient();
const app       = new WeatherApp(apiClient);

// ── Parámetros de URL ────────────────────────────
const params = new URLSearchParams(window.location.search);
const lat     = parseFloat(params.get('lat'));
const lon     = parseFloat(params.get('lon'));
const nombre  = decodeURIComponent(params.get('nombre') || 'Ciudad');

// ── Referencias DOM ──────────────────────────────
const navbar      = document.getElementById('navbar');
const themeToggle = document.getElementById('themeToggle');
const unitToggle  = document.getElementById('unitToggle');
const pageTitle   = document.getElementById('pageTitle');
const pageSubtitle= document.getElementById('pageSubtitle');
const weatherCard = document.getElementById('weatherCard');
const statsContent= document.getElementById('statsContent');
const alertsContent= document.getElementById('alertsContent');

// ── Tema y unidad ────────────────────────────────
let lugar = null; // se guarda para re-render al cambiar unidad/tema

function actualizarBotones() {
  themeToggle.textContent = app.tema === 'dark' ? '☀️' : '🌙';
  unitToggle.textContent  = `°${app.unidad === 'C' ? 'F' : 'C'}`;
}

themeToggle.addEventListener('click', () => {
  app.toggleTema();
  actualizarBotones();
  if (lugar) renderizarTodo(lugar);
});

unitToggle.addEventListener('click', () => {
  app.toggleUnidad();
  actualizarBotones();
  if (lugar) renderizarTodo(lugar);
});

// ── Scroll navbar ────────────────────────────────
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

// ── Helpers ──────────────────────────────────────

function detectarTemaClima(icono = '') {
  if (icono.includes('☀') || icono.includes('🌤')) return 'wt-sunny';
  if (icono.includes('⛅') || icono.includes('☁'))  return 'wt-cloudy';
  if (icono.includes('🌫'))                          return 'wt-foggy';
  if (icono.includes('🌦') || icono.includes('🌧'))  return 'wt-rainy';
  if (icono.includes('🌨') || icono.includes('❄'))   return 'wt-snowy';
  if (icono.includes('⛈') || icono.includes('🌩'))   return 'wt-stormy';
  return '';
}

function renderizarPronostico(pronostico = []) {
  if (!pronostico.length) return '';

  const maximas   = pronostico.map(d => d.max);
  const minimas   = pronostico.map(d => d.min);
  const globalMin = Math.min(...minimas);
  const globalMax = Math.max(...maximas);
  const rango     = globalMax - globalMin || 1;

  return pronostico.map(dia => {
    const bottom = ((dia.min - globalMin) / rango) * 100;
    const height = Math.max(((dia.max - dia.min) / rango) * 100, 8);
    return `
      <div class="forecast-day">
        <span class="f-day">${dia.dia}</span>
        <span class="f-icon">${dia.icono}</span>
        <div class="f-bars">
          <div class="f-bar-bg">
            <div class="f-bar-fill" style="bottom:${bottom}%;height:${height}%"></div>
          </div>
        </div>
        <span class="f-max">${app.convertir(dia.max)}°</span>
        <span class="f-min">${app.convertir(dia.min)}°</span>
      </div>
    `;
  }).join('');
}

// ── Renderizado WeatherCard ───────────────────────
function renderizarWeatherCard(l) {
  const c  = l.clima;
  const u  = app.unidad;
  const tema = detectarTemaClima(c.icono);

  weatherCard.className = `weather-card ${tema}`;
  weatherCard.innerHTML = `
    <div class="wc-header">
      <div>
        <div class="wc-city">${l.nombre}</div>
        <div class="wc-desc">${c.descripcion}</div>
      </div>
      <div class="wc-icon">${c.icono}</div>
    </div>

    <div class="wc-temp">
      ${app.convertir(c.temperatura)}<span class="wc-unit">°${u}</span>
    </div>

    <div class="wc-details">
      <div class="detail-item">
        <span class="detail-label">Sensación</span>
        <span class="detail-value">${app.convertir(c.sensacion)}°${u}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Humedad</span>
        <span class="detail-value">${c.humedad}%</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Viento</span>
        <span class="detail-value">${c.viento} km/h</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Máx / Mín</span>
        <span class="detail-value">${app.convertir(c.max)}° / ${app.convertir(c.min)}°</span>
      </div>
    </div>

    ${c.pronosticoHoras && c.pronosticoHoras.length ? `
    <div class="wc-hourly">
      <div class="section-label">Próximas horas</div>
      <div class="hourly-scroll">
        ${c.pronosticoHoras.map(h => `
          <div class="hour-item">
            <span class="h-time">${String(h.hora).padStart(2, '0')}:00</span>
            <span class="h-icon">${h.icono}</span>
            <span class="h-temp">${app.convertir(h.temperatura)}°</span>
          </div>
        `).join('')}
      </div>
    </div>` : ''}

    <div class="wc-forecast">
      ${renderizarPronostico(c.pronostico)}
    </div>
  `;
}

// ── Renderizado Estadísticas ──────────────────────
function renderizarEstadisticas(stats, unidad) {
  if (!stats) {
    statsContent.innerHTML = `<p class="no-alerts">Sin datos suficientes.</p>`;
    return;
  }

  const u = unidad;
  const min  = app.convertir(stats.tempMin);
  const max  = app.convertir(stats.tempMax);
  const prom = app.convertir(stats.tempPromedio);

  // Tipos de clima ordenados por frecuencia
  const tipos = Object.entries(stats.tipos)
    .sort((a, b) => b[1] - a[1]);

  // Íconos representativos por tipo
  const iconosTipo = {
    'Soleado': '☀️', 'Nublado': '☁️', 'Lluvia': '🌧️',
    'Tormenta': '⛈️', 'Nieve': '❄️', 'Niebla': '🌫️', 'Otro': '🌡️',
  };

  statsContent.innerHTML = `
    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-value">${min}°</div>
        <div class="stat-label">Mínima</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${max}°</div>
        <div class="stat-label">Máxima</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${prom}°</div>
        <div class="stat-label">Promedio</div>
      </div>
    </div>

    <div class="weather-types">
      ${tipos.map(([tipo, count]) => `
        <div class="weather-type-item">
          <span>${iconosTipo[tipo] || '🌡️'}</span>
          <span>${tipo}</span>
          <span class="wt-count">${count} día${count !== 1 ? 's' : ''}</span>
        </div>
      `).join('')}
    </div>
  `;
}

// ── Renderizado Alertas ───────────────────────────
function renderizarAlertas(alertas) {
  if (!alertas.length) {
    alertsContent.innerHTML = `
      <div class="alert-item alert-ok">
        ✅ Sin alertas esta semana. ¡Buen clima!
      </div>
    `;
    return;
  }

  const clasesPorTipo = {
    warning: 'alert-warning',
    rain:    'alert-rain',
    cold:    'alert-cold',
  };

  alertsContent.innerHTML = alertas.map(a => `
    <div class="alert-item ${clasesPorTipo[a.tipo] || 'alert-warning'}">
      <span>${a.icono}</span>
      <span>${a.mensaje}</span>
    </div>
  `).join('');
}

// ── Render completo (usado también al cambiar unidad) ─
function renderizarTodo(l) {
  renderizarWeatherCard(l);

  const stats   = app.calcularEstadisticas(l.clima.pronostico);
  const alertas = app.generarAlertas(stats, l.clima.pronostico);

  renderizarEstadisticas(stats);
  renderizarAlertas(alertas);
}

// ── Inicialización ────────────────────────────────
(async () => {
  actualizarBotones();

  // Validar parámetros
  if (isNaN(lat) || isNaN(lon)) {
    pageTitle.textContent = 'Ciudad no encontrada';
    weatherCard.className = 'weather-card';
    weatherCard.innerHTML = `<div class="wc-error">⚠ Parámetros de URL inválidos. <a href="index.html" style="color:var(--accent)">Volver al inicio</a></div>`;
    statsContent.innerHTML = '';
    alertsContent.innerHTML = '';
    return;
  }

  // Título inmediato
  pageTitle.textContent   = nombre;
  pageSubtitle.textContent = `Pronóstico extendido · 7 días`;

  // Carga de datos
  lugar = await app.cargarDetalleLugar(lat, lon, nombre);

  if (lugar.error) {
    weatherCard.className = 'weather-card';
    weatherCard.innerHTML = `<div class="wc-error">⚠ ${lugar.error}</div>`;
    statsContent.innerHTML  = `<p class="no-alerts">No se pudieron cargar las estadísticas.</p>`;
    alertsContent.innerHTML = `<p class="no-alerts">No se pudieron cargar las alertas.</p>`;
    return;
  }

  // Render completo
  renderizarTodo(lugar);

  // Actualizar título con coordenadas como subtítulo
  pageSubtitle.textContent = `Pronóstico extendido · 7 días · ${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
})();

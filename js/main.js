// ═══════════════════════════════════════════════
//  main.js – Lógica del Home (index.html)
// ═══════════════════════════════════════════════

// ── Instancias globales ──────────────────────────
const apiClient = new ApiClient();
const app       = new WeatherApp(apiClient);

// ── Referencias DOM ──────────────────────────────
const navbar        = document.getElementById('navbar');
const themeToggle   = document.getElementById('themeToggle');
const unitToggle    = document.getElementById('unitToggle');
const searchInput   = document.getElementById('searchInput');
const clearBtn      = document.getElementById('clearBtn');
const geoBtn        = document.getElementById('geoBtn');
const suggestionsEl = document.getElementById('suggestions');
const weatherSection= document.getElementById('weatherSection');
const weatherCard   = document.getElementById('weatherCard');
const citiesGrid    = document.getElementById('citiesGrid');

// ── Tema y unidad ────────────────────────────────

function actualizarBotones() {
  themeToggle.textContent = app.tema === 'dark' ? '☀️' : '🌙';
  unitToggle.textContent  = `°${app.unidad === 'C' ? 'F' : 'C'}`;
}

themeToggle.addEventListener('click', () => {
  app.toggleTema();
  actualizarBotones();
  // Re-renderizar ciudades con nueva unidad visual
  renderizarCiudades();
  if (weatherSection.style.display !== 'none') {
    const lugar = app._lastSearchResult;
    if (lugar) renderizarWeatherCard(lugar);
  }
});

unitToggle.addEventListener('click', () => {
  app.toggleUnidad();
  actualizarBotones();
  renderizarCiudades();
  if (weatherSection.style.display !== 'none') {
    const lugar = app._lastSearchResult;
    if (lugar) renderizarWeatherCard(lugar);
  }
});

// ── Navbar scroll ────────────────────────────────
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

// ── Buscador ─────────────────────────────────────
let debounceTimer = null;
let focusIndex    = -1;
let sugerencias   = [];

searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim();
  clearBtn.classList.toggle('hidden', !q);
  focusIndex = -1;

  clearTimeout(debounceTimer);
  if (q.length < 2) { ocultarSugerencias(); return; }

  debounceTimer = setTimeout(async () => {
    try {
      sugerencias = await apiClient.buscarCiudad(q);
      renderizarSugerencias(sugerencias);
    } catch {
      ocultarSugerencias();
    }
  }, 350);
});

searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const idx = focusIndex >= 0 ? focusIndex : 0;
    if (sugerencias[idx]) seleccionarCiudad(sugerencias[idx]);
  }
  if (e.key === 'ArrowDown') { e.preventDefault(); moverFoco(1); }
  if (e.key === 'ArrowUp')   { e.preventDefault(); moverFoco(-1); }
  if (e.key === 'Escape')    { ocultarSugerencias(); }
});

clearBtn.addEventListener('click', () => {
  searchInput.value = '';
  clearBtn.classList.add('hidden');
  ocultarSugerencias();
  weatherSection.style.display = 'none';
  sugerencias = [];
});

// Cerrar sugerencias al hacer click fuera
document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) ocultarSugerencias();
});

function renderizarSugerencias(items) {
  if (!items.length) { ocultarSugerencias(); return; }

  suggestionsEl.innerHTML = items.map((s, i) => `
    <button class="suggestion-item" data-idx="${i}">
      <span class="sug-name">${s.name}</span>
      <span class="sug-meta">${s.admin1 ? s.admin1 + ', ' : ''}${s.country || ''}</span>
    </button>
  `).join('');

  suggestionsEl.querySelectorAll('.suggestion-item').forEach(btn => {
    btn.addEventListener('click', () => {
      seleccionarCiudad(sugerencias[parseInt(btn.dataset.idx)]);
    });
  });

  suggestionsEl.classList.remove('hidden');
}

function ocultarSugerencias() {
  suggestionsEl.classList.add('hidden');
  suggestionsEl.innerHTML = '';
}

function moverFoco(dir) {
  if (!sugerencias.length) return;
  focusIndex = (focusIndex + dir + sugerencias.length) % sugerencias.length;
  suggestionsEl.querySelectorAll('.suggestion-item').forEach((btn, i) => {
    btn.classList.toggle('focused', i === focusIndex);
  });
}

// ── Selección de ciudad desde buscador ───────────
async function seleccionarCiudad(ciudad) {
  const nombre = `${ciudad.name}${ciudad.country ? ', ' + ciudad.country : ''}`;
  searchInput.value = nombre;
  clearBtn.classList.remove('hidden');
  ocultarSugerencias();

  weatherSection.style.display = 'block';
  mostrarSkeletonCard();

  const lugar = await app.cargarDetalleLugar(ciudad.latitude, ciudad.longitude, nombre);
  app._lastSearchResult = lugar;

  renderizarWeatherCard(lugar);
  weatherSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Geolocalización ───────────────────────────────
geoBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    alert('Tu navegador no soporta geolocalización.');
    return;
  }
  geoBtn.textContent = '⏳';
  geoBtn.disabled    = true;

  navigator.geolocation.getCurrentPosition(
    async ({ coords: { latitude: lat, longitude: lon } }) => {
      try {
        const nombre = await apiClient.reverseGeocode(lat, lon)
          || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
        searchInput.value = nombre;
        clearBtn.classList.remove('hidden');

        weatherSection.style.display = 'block';
        mostrarSkeletonCard();

        const lugar = await app.cargarDetalleLugar(lat, lon, nombre);
        app._lastSearchResult = lugar;
        renderizarWeatherCard(lugar);
        weatherSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } finally {
        geoBtn.textContent = '📍';
        geoBtn.disabled    = false;
      }
    },
    (err) => {
      geoBtn.textContent = '📍';
      geoBtn.disabled    = false;
      alert(err.code === 1 ? 'Permiso de ubicación denegado.' : 'No se pudo obtener tu ubicación.');
    },
    { timeout: 8000 }
  );
});

// ── Renderizado del WeatherCard ───────────────────
function mostrarSkeletonCard() {
  weatherCard.className = 'weather-card loading';
  weatherCard.innerHTML = `
    <div class="wc-skeleton">
      <div class="sk-header">
        <div class="sk-block sk-city"></div>
        <div class="sk-block sk-icon-circle"></div>
      </div>
      <div class="sk-block sk-temp"></div>
      <div class="sk-details">
        ${Array(4).fill('<div class="sk-block sk-detail"></div>').join('')}
      </div>
      <div class="sk-forecast">
        ${Array(7).fill('<div class="sk-block sk-fday"></div>').join('')}
      </div>
    </div>
  `;
}

function renderizarWeatherCard(lugar) {
  if (lugar.error) {
    weatherCard.className = 'weather-card';
    weatherCard.innerHTML = `<div class="wc-error">⚠ ${lugar.error}</div>`;
    return;
  }

  const c  = lugar.clima;
  const u  = app.unidad;
  const tema = detectarTemaClima(c.icono);

  weatherCard.className = `weather-card ${tema}`;
  weatherCard.innerHTML = `
    <!-- Header -->
    <div class="wc-header">
      <div>
        <div class="wc-city">${lugar.nombreCompleto || lugar.nombre}</div>
        <div class="wc-desc">${c.descripcion}</div>
      </div>
      <div class="wc-icon">${c.icono}</div>
    </div>

    <!-- Temperatura -->
    <div class="wc-temp">
      ${app.convertir(c.temperatura)}<span class="wc-unit">°${u}</span>
    </div>

    <!-- Detalles -->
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

    <!-- Próximas horas -->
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

    <!-- Pronóstico 7 días -->
    <div class="wc-forecast">
      ${renderizarPronostico(c.pronostico)}
    </div>

    <!-- Link a detalle -->
    <a href="detalle.html?lat=${lugar.lat}&lon=${lugar.lon}&nombre=${encodeURIComponent(lugar.nombreCompleto || lugar.nombre)}"
       class="btn btn-ghost" style="align-self:flex-start;">
      Ver detalle completo →
    </a>
  `;
}

function renderizarPronostico(pronostico = []) {
  if (!pronostico.length) return '';

  const maximas  = pronostico.map(d => d.max);
  const minimas  = pronostico.map(d => d.min);
  const globalMin = Math.min(...minimas);
  const globalMax = Math.max(...maximas);
  const rango    = globalMax - globalMin || 1;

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

function detectarTemaClima(icono = '') {
  if (icono.includes('☀') || icono.includes('🌤')) return 'wt-sunny';
  if (icono.includes('⛅') || icono.includes('☁'))  return 'wt-cloudy';
  if (icono.includes('🌫'))                          return 'wt-foggy';
  if (icono.includes('🌦') || icono.includes('🌧'))  return 'wt-rainy';
  if (icono.includes('🌨') || icono.includes('❄'))   return 'wt-snowy';
  if (icono.includes('⛈') || icono.includes('🌩'))   return 'wt-stormy';
  return '';
}

// ── Ciudades predefinidas ─────────────────────────
function renderizarCiudades() {
  citiesGrid.innerHTML = app.lugares.map(lugar => `
    <a href="detalle.html?lat=${lugar.lat}&lon=${lugar.lon}&nombre=${encodeURIComponent(lugar.nombreCompleto)}"
       class="city-card${lugar.cargando ? ' loading' : ''}">
      <div class="city-card-header">
        <div>
          <div class="city-name">${lugar.nombre}</div>
          <div class="city-country">${lugar.pais}</div>
        </div>
        <div class="city-icon">${lugar.iconoActual}</div>
      </div>
      ${lugar.error
        ? `<div style="color:var(--danger);font-size:.8rem;">⚠ ${lugar.error}</div>`
        : `<div class="city-temp">${lugar.cargando ? '–' : app.convertir(lugar.temperaturaActual)}°</div>
           <div class="city-desc">${lugar.descripcionActual}</div>`
      }
    </a>
  `).join('');
}

// ── Inicialización ────────────────────────────────
(async () => {
  actualizarBotones();

  // Render inicial con skeletons
  citiesGrid.innerHTML = WeatherApp.CIUDADES_DEFAULT.map(c => `
    <div class="city-card loading">
      <div class="city-card-header">
        <div>
          <div class="city-name">${c.nombre}</div>
          <div class="city-country">${c.pais}</div>
        </div>
        <div class="city-icon">🌡️</div>
      </div>
      <div class="city-temp" style="opacity:.15">–°</div>
      <div class="city-desc" style="opacity:.15">Cargando...</div>
    </div>
  `).join('');

  // Carga real, actualizando cada tarjeta al llegar
  await app.cargarLugares(() => renderizarCiudades());
  renderizarCiudades(); // render final
})();

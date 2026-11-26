const origemAtual = window.location.origin;
const API_BASE = (origemAtual && origemAtual.startsWith('http') && origemAtual.includes(':8000'))
  ? origemAtual
  : 'http://127.0.0.1:8000';

let locaisPublicos = [];
let filtroAtual = 'TODOS';

function mostrarToast(msg) {
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}

function atualizarStatus(online) {
  const badge = document.getElementById('badge-modo');
  if (online) {
    badge.className = 'badge online';
    badge.textContent = 'API Online';
  } else {
    badge.className = 'badge offline';
    badge.textContent = 'API Offline';
  }
}

function traduzirCodigoClima(code) {
  if (code === 0) return 'Céu Limpo e Ensolarado';
  if (code === 1 || code === 2) return 'Parcialmente Nublado';
  if (code === 3) return 'Céu Encoberto';
  if (code >= 45 && code <= 48) return 'Neblina / Nevoeiro';
  if (code >= 51 && code <= 57) return 'Garoa Leve';
  if (code >= 61 && code <= 67) return 'Chuva Moderada';
  if (code >= 80 && code <= 82) return 'Pancadas de Chuva';
  if (code >= 95) return 'Tempestade com Raios';
  return 'Tempo Estável';
}

function direcaoRosaDosVentos(graus) {
  if (graus == null) return '';
  const direcoes = ['Norte', 'Nordeste', 'Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'];
  const indice = Math.round(graus / 45) % 8;
  return direcoes[indice];
}

function calcularIndicePesca(vento, chuvaProb, pressao, codigo) {
  if (codigo >= 95 || vento > 32) {
    return 'Condição para Pesca: Desfavorável (Vento forte ou tempestade)';
  }
  if (pressao >= 1012 && pressao <= 1022 && vento < 20 && chuvaProb < 40) {
    return 'Condição para Pesca: Excelente (Pressão estável e vento calmo)';
  }
  return 'Condição para Pesca: Boa / Moderada';
}

async function usarMinhaLocalizacao() {
  if (!navigator.geolocation) {
    mostrarToast('Seu navegador não suporta geolocalização.');
    return;
  }
  mostrarToast('Obtendo sua localização atual...');
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = Number(pos.coords.latitude.toFixed(4));
      const lng = Number(pos.coords.longitude.toFixed(4));
      let nomeLocal = 'Minha Localização Atual';
      try {
        const rev = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=pt`);
        if (rev.ok) {
          const dadosGeo = await rev.json();
          const cidade = dadosGeo.city || dadosGeo.locality || '';
          const estado = dadosGeo.principalSubdivisionCode ? dadosGeo.principalSubdivisionCode.replace('BR-', '') : '';
          if (cidade) nomeLocal = `${cidade}${estado ? ' - ' + estado : ''} (Local Atual)`;
        }
      } catch (e) {}
      carregarPrevisaoCompleta(lat, lng, nomeLocal);
      mostrarToast(`Clima carregado para ${nomeLocal}`);
    },
    () => {
      mostrarToast('Permissão de localização negada. Usando Maringá - PR.');
      carregarPrevisaoCompleta(-23.4209, -51.9331, 'Maringá - PR');
    }
  );
}

async function buscarCidade() {
  const termo = document.getElementById('input-busca-cidade').value.trim();
  if (!termo) return;
  try {
    const resp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(termo)}&count=1&language=pt&format=json`);
    const dados = await resp.json();
    if (!dados.results || !dados.results.length) {
      mostrarToast('Cidade não encontrada.');
      return;
    }
    const local = dados.results[0];
    const nome = `${local.name}${local.admin1 ? ' - ' + local.admin1 : ''}`;
    carregarPrevisaoCompleta(local.latitude, local.longitude, nome);
    mostrarToast(`Previsão atualizada para ${nome}`);
  } catch (e) {
    mostrarToast('Erro ao buscar cidade.');
  }
}

function selecionarPontoRapido(valor) {
  if (!valor) return;
  const partes = valor.split(',');
  const lat = parseFloat(partes[0]);
  const lng = parseFloat(partes[1]);
  const nome = partes.slice(2).join(',');
  carregarPrevisaoCompleta(lat, lng, nome);
}

function selecionarLocalDaLista(lat, lng, nome) {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  carregarPrevisaoCompleta(lat, lng, nome);
  mostrarToast(`Previsão carregada para ${nome}`);
}

async function carregarPrevisaoCompleta(lat, lng, nome) {
  document.getElementById('clima-nome-local').textContent = nome;
  document.getElementById('clima-coords-local').textContent = `Coordenadas GPS: Latitude ${lat} | Longitude ${lng}`;
  document.getElementById('clima-condicao-atual').textContent = 'Atualizando dados meteorológicos...';

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,precipitation_probability,wind_speed_10m,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=America%2FSao_Paulo&forecast_days=7`;

  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('Erro na API Open-Meteo');
    const dados = await resp.json();
    const c = dados.current;
    const d = dados.daily;
    const h = dados.hourly;

    document.getElementById('clima-temp-atual').textContent = `${Math.round(c.temperature_2m)}°C`;
    document.getElementById('clima-condicao-atual').textContent = traduzirCodigoClima(c.weather_code);
    document.getElementById('clima-maxmin-hoje').textContent = `Hoje: Máx ${Math.round(d.temperature_2m_max[0])}°C | Mín ${Math.round(d.temperature_2m_min[0])}°C`;
    document.getElementById('clima-hora-atualizacao').textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;

    const probHoje = d.precipitation_probability_max[0] ?? 0;
    document.getElementById('clima-indice-pesca').textContent = calcularIndicePesca(c.wind_speed_10m, probHoje, c.surface_pressure, c.weather_code);

    document.getElementById('det-sensacao').textContent = `${Math.round(c.apparent_temperature)}°C`;
    document.getElementById('det-sensacao-sub').textContent = c.apparent_temperature > 28 ? 'Calor intenso' : 'Temperatura agradável';

    const dirTexto = direcaoRosaDosVentos(c.wind_direction_10m);
    document.getElementById('det-vento').textContent = `${c.wind_speed_10m} km/h (${dirTexto})`;
    document.getElementById('det-rajada').textContent = `Rajadas de até ${c.wind_gusts_10m} km/h`;

    const pressao = Math.round(c.surface_pressure);
    document.getElementById('det-pressao').textContent = `${pressao} hPa`;
    document.getElementById('det-pressao-sub').textContent = (pressao >= 1012 && pressao <= 1022) ? 'Ideal para atividade dos peixes' : 'Variação barométrica';

    document.getElementById('det-umidade').textContent = `${c.relative_humidity_2m}%`;
    document.getElementById('det-nuvens').textContent = `Cobertura de nuvens: ${c.cloud_cover}%`;

    document.getElementById('det-chuva-mm').textContent = `${d.precipitation_sum[0] ?? 0} mm`;
    document.getElementById('det-chuva-prob').textContent = `Probabilidade hoje: ${probHoje}%`;

    const uv = d.uv_index_max[0] ?? 0;
    document.getElementById('det-uv').textContent = uv.toFixed(1);
    document.getElementById('det-uv-sub').textContent = uv >= 6 ? 'Alto (Use proteção solar)' : 'Moderado / Baixo';

    const visKm = h.visibility && h.visibility[0] ? (h.visibility[0] / 1000).toFixed(1) : '10.0';
    document.getElementById('det-visibilidade').textContent = `${visKm} km`;

    const nascer = (d.sunrise[0] || '').split('T')[1] || '--:--';
    const por = (d.sunset[0] || '').split('T')[1] || '--:--';
    document.getElementById('det-sol').textContent = `${nascer} / ${por}`;

    const horaAtualIso = new Date().toISOString().slice(0, 13);
    let idxInicio = h.time.findIndex(t => t.startsWith(horaAtualIso));
    if (idxInicio < 0) idxInicio = 0;

    const fatiaHoras = h.time.slice(idxInicio, idxInicio + 8);
    document.getElementById('grid-horario').innerHTML = fatiaHoras.map((tempoStr, i) => {
      const idx = idxInicio + i;
      const hora = tempoStr.split('T')[1];
      const temp = Math.round(h.temperature_2m[idx]);
      const chuva = h.precipitation_probability[idx] ?? 0;
      const vento = Math.round(h.wind_speed_10m[idx]);
      return `
        <div class="hourly-item">
          <div style="font-size:12px; font-weight:700; color:#0284c7;">${hora}</div>
          <div style="font-size:20px; font-weight:800; color:#0f172a; margin:6px 0;">${temp}°C</div>
          <div style="font-size:11px; color:#0369a1; font-weight:600;">Chuva: ${chuva}%</div>
          <div style="font-size:11px; color:#64748b;">Vento: ${vento} km/h</div>
        </div>
      `;
    }).join('');

    const nomesDias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    document.getElementById('grid-previsao-dias').innerHTML = d.time.map((dataStr, idx) => {
      const dataObj = new Date(dataStr + 'T12:00:00');
      const diaSemana = idx === 0 ? 'Hoje' : nomesDias[dataObj.getDay()];
      const dataCurta = dataStr.split('-').reverse().slice(0, 2).join('/');
      const max = Math.round(d.temperature_2m_max[idx]);
      const min = Math.round(d.temperature_2m_min[idx]);
      const prob = d.precipitation_probability_max[idx] ?? 0;
      const somaChuva = d.precipitation_sum[idx] ?? 0;
      const ventoMax = Math.round(d.wind_speed_10m_max[idx] ?? 0);
      const cond = traduzirCodigoClima(d.weather_code[idx]);
      return `
        <div class="forecast-day">
          <div style="font-size:13px; font-weight:800; color:#0284c7;">${diaSemana} (${dataCurta})</div>
          <div style="font-size:19px; font-weight:800; color:#0f172a; margin:8px 0;">${max}°C <span style="color:#64748b; font-weight:500;">/ ${min}°C</span></div>
          <div style="font-size:11px; font-weight:700; color:#0369a1;">Chuva: ${prob}% (${somaChuva}mm)</div>
          <div style="font-size:11px; color:#64748b; margin-top:3px;">Vento máx: ${ventoMax} km/h</div>
          <div style="font-size:11px; color:#334155; margin-top:6px; font-weight:600;">${cond}</div>
        </div>
      `;
    }).join('');
  } catch (e) {
    document.getElementById('clima-condicao-atual').textContent = 'Não foi possível consultar a previsão do tempo.';
  }
}

async function carregarLocaisDoBackend() {
  try {
    const resp = await fetch(`${API_BASE}/api/locais`);
    if (!resp.ok) throw new Error('Offline');
    const dados = await resp.json();
    locaisPublicos = Array.isArray(dados) ? dados : [];
    atualizarStatus(true);
    popularSelectComLocaisDoBanco();
  } catch (e) {
    locaisPublicos = [];
    atualizarStatus(false);
  }
  renderizarVitrine();
}

function popularSelectComLocaisDoBanco() {
  const select = document.getElementById('select-local-rapido');
  const doBanco = locaisPublicos.map(l =>
    `<option value="${l.latitude},${l.longitude},${l.nome_area}">${l.nome_area}</option>`
  );
  select.innerHTML = '<option value="">Selecione um local cadastrado...</option>' + doBanco.join('');
}

function filtrarSituacao(situacao, botao) {
  filtroAtual = situacao;
  document.querySelectorAll('.pill').forEach(b => b.classList.remove('active'));
  if (botao) botao.classList.add('active');
  renderizarVitrine();
}

function classeSituacao(situacao) {
  const s = (situacao || 'Liberado').toLowerCase();
  if (s.includes('liberad')) return 'badge online';
  if (s.includes('monitorad')) return 'badge warning';
  return 'badge offline';
}

function renderizarVitrine() {
  const total = locaisPublicos.length;
  const liberados = locaisPublicos.filter(l => (l.situacao || 'Liberado').toLowerCase().includes('liberad')).length;

  document.getElementById('pub-total').textContent = total;
  document.getElementById('pub-liberados').textContent = liberados;

  const termo = (document.getElementById('busca-publica')?.value || '').toLowerCase();
  const filtrados = locaisPublicos.filter(l => {
    const sit = l.situacao || 'Liberado';
    const bateTexto = (l.nome_area || '').toLowerCase().includes(termo) ||
                      (l.descricao || '').toLowerCase().includes(termo);
    const bateFiltro = filtroAtual === 'TODOS' || sit === filtroAtual;
    return bateTexto && bateFiltro;
  });

  const grid = document.getElementById('grid-locais-publicos');
  if (!filtrados.length) {
    grid.innerHTML = '<div class="card"><p style="color:#64748b; font-size:14px;">Nenhum local de pesca encontrado.</p></div>';
    return;
  }

  grid.innerHTML = filtrados.map(l => {
    const situacao = l.situacao || 'Liberado';
    const linkMapa = `https://www.google.com/maps?q=${l.latitude},${l.longitude}`;
    const nomeSeguro = (l.nome_area || '').replace(/'/g, '');
    return `
      <div class="spot-card">
        <div>
          <div class="spot-header">
            <div class="spot-title">${l.nome_area}</div>
            <span class="${classeSituacao(situacao)}">${situacao}</span>
          </div>
          <div class="spot-coords" style="margin-top:6px;">
            Latitude: ${l.latitude} | Longitude: ${l.longitude}
          </div>
          <p class="spot-desc" style="margin-top:10px;">
            ${l.descricao || 'Área de pesca monitorada pelo sistema Wave.'}
          </p>
        </div>
        <div style="padding-top:12px; border-top:1px solid #e2e8f0; display:flex; gap:8px;">
          <button onclick="selecionarLocalDaLista(${l.latitude}, ${l.longitude}, '${nomeSeguro}')" class="btn btn-primary" style="flex:1;">
            Ver Clima Deste Local
          </button>
          <a href="${linkMapa}" target="_blank" class="btn btn-white" style="flex:1; text-align:center;">
            Mapa GPS
          </a>
        </div>
      </div>
    `;
  }).join('');
}

window.addEventListener('DOMContentLoaded', () => {
  carregarLocaisDoBackend();
  usarMinhaLocalizacao();
});

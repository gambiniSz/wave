const origemAtual = window.location.origin;
let API_BASE = (origemAtual && origemAtual.startsWith('http') && origemAtual.includes(':8000'))
  ? origemAtual
  : 'http://127.0.0.1:8000';

document.getElementById('input-api-url').value = API_BASE;

let estado = {
  online: false,
  pescadores: [],
  locais: [],
  equipamentos: []
};

function mostrarToast(msg) {
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}

function atualizarUrlBase(novaUrl) {
  API_BASE = novaUrl.trim().replace(/\/+$/, '');
  sincronizarTudo();
}

async function chamarApi(rota, opcoes = {}) {
  const url = `${API_BASE}${rota}`;
  const resp = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(opcoes.headers || {}) },
    ...opcoes
  });
  if (resp.status === 204) return null;
  const dados = await resp.json().catch(() => null);
  if (!resp.ok) {
    throw new Error((dados && dados.detail) ? JSON.stringify(dados.detail) : `Erro ${resp.status}`);
  }
  return dados;
}

function atualizarBadgeStatus(online) {
  estado.online = online;
  const badge = document.getElementById('badge-modo');
  if (online) {
    badge.className = 'badge online';
    badge.textContent = 'Online';
  } else {
    badge.className = 'badge offline';
    badge.textContent = 'Offline';
  }
}

async function sincronizarTudo() {
  try {
    const [pescadores, locais, equipamentos] = await Promise.all([
      chamarApi('/pescadores'),
      chamarApi('/api/locais'),
      chamarApi('/api/equipamentos')
    ]);
    estado.pescadores = Array.isArray(pescadores) ? pescadores : [];
    estado.locais = Array.isArray(locais) ? locais : [];
    estado.equipamentos = Array.isArray(equipamentos) ? equipamentos : [];
    atualizarBadgeStatus(true);
  } catch (e) {
    estado.pescadores = [];
    estado.locais = [];
    estado.equipamentos = [];
    atualizarBadgeStatus(false);
  }
  renderizarTudo();
}

function renderizarTudo() {
  document.getElementById('count-pescadores').textContent = estado.pescadores.length;
  document.getElementById('count-locais').textContent = estado.locais.length;
  document.getElementById('count-equipamentos').textContent = estado.equipamentos.length;

  renderizarDashboard();
  renderizarPescadores();
  renderizarLocais();
  renderizarEquipamentos();
}

function renderizarDashboard() {
  document.getElementById('kpi-pescadores').textContent = estado.pescadores.length;
  document.getElementById('kpi-locais').textContent = estado.locais.length;
  const liberados = estado.locais.filter(l => (l.situacao || 'Liberado').toLowerCase().includes('liberad')).length;
  document.getElementById('kpi-liberados').textContent = liberados;
  document.getElementById('kpi-equipamentos').textContent = estado.equipamentos.length;

  const boxLocais = document.getElementById('lista-resumo-locais');
  if (!estado.locais.length) {
    boxLocais.innerHTML = '<p style="font-size:13px; color:#64748b;">Nenhum local cadastrado.</p>';
  } else {
    boxLocais.innerHTML = estado.locais.map(l => `
      <div style="padding:10px 0; border-bottom:1px solid #e2e8f0; font-size:13px; display:flex; justify-content:space-between;">
        <span><strong>${l.nome_area}</strong> (${l.latitude}, ${l.longitude})</span>
        <span class="badge online">${l.situacao || 'Liberado'}</span>
      </div>
    `).join('');
  }

  const boxEquip = document.getElementById('lista-resumo-equipamentos');
  if (!estado.equipamentos.length) {
    boxEquip.innerHTML = '<p style="font-size:13px; color:#64748b;">Nenhum equipamento cadastrado.</p>';
  } else {
    boxEquip.innerHTML = estado.equipamentos.map(eq => `
      <div style="padding:10px 0; border-bottom:1px solid #e2e8f0; font-size:13px;">
        <strong>${eq.nome}</strong> — <span style="color:#0284c7;">${eq.tipo || 'Geral'}</span>
      </div>
    `).join('');
  }
}

function renderizarPescadores() {
  const termo = (document.getElementById('busca-pescador')?.value || '').toLowerCase();
  const filtrados = estado.pescadores.filter(p =>
    (p.nome || '').toLowerCase().includes(termo) ||
    (p.email || '').toLowerCase().includes(termo)
  );
  const tbody = document.getElementById('tabela-pescadores');
  if (!filtrados.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhum registro encontrado.</td></tr>';
    return;
  }
  tbody.innerHTML = filtrados.map(p => `
    <tr>
      <td>#${p.id_pescador}</td>
      <td><strong>${p.nome}</strong></td>
      <td>${p.email}</td>
      <td>${p.telefone || '-'}</td>
      <td>${p.endereco || '-'}</td>
      <td>
        <button onclick="editarPescador(${p.id_pescador})" class="btn btn-secondary">Editar</button>
        <button onclick="excluirPescador(${p.id_pescador})" class="btn btn-danger">Excluir</button>
      </td>
    </tr>
  `).join('');
}

function renderizarLocais() {
  const termo = (document.getElementById('busca-local')?.value || '').toLowerCase();
  const filtrados = estado.locais.filter(l =>
    (l.nome_area || '').toLowerCase().includes(termo) ||
    (l.situacao || '').toLowerCase().includes(termo)
  );
  const tbody = document.getElementById('tabela-locais');
  if (!filtrados.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhum registro encontrado.</td></tr>';
    return;
  }
  tbody.innerHTML = filtrados.map(l => `
    <tr>
      <td>#${l.id_local}</td>
      <td><strong>${l.nome_area}</strong></td>
      <td>${l.latitude}, ${l.longitude}</td>
      <td><span class="badge online">${l.situacao || 'Liberado'}</span></td>
      <td>${l.descricao || '-'}</td>
      <td>
        <button onclick="editarLocal(${l.id_local})" class="btn btn-secondary">Editar</button>
        <button onclick="excluirLocal(${l.id_local})" class="btn btn-danger">Excluir</button>
      </td>
    </tr>
  `).join('');
}

function renderizarEquipamentos() {
  const termo = (document.getElementById('busca-equipamento')?.value || '').toLowerCase();
  const filtrados = estado.equipamentos.filter(eq =>
    (eq.nome || '').toLowerCase().includes(termo) ||
    (eq.tipo || '').toLowerCase().includes(termo)
  );
  const tbody = document.getElementById('tabela-equipamentos');
  if (!filtrados.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum registro encontrado.</td></tr>';
    return;
  }
  tbody.innerHTML = filtrados.map(eq => `
    <tr>
      <td>#${eq.id_equipamento}</td>
      <td><strong>${eq.nome}</strong></td>
      <td>${eq.tipo || '-'}</td>
      <td>${eq.descricao || '-'}</td>
      <td>
        <button onclick="editarEquipamento(${eq.id_equipamento})" class="btn btn-secondary">Editar</button>
        <button onclick="excluirEquipamento(${eq.id_equipamento})" class="btn btn-danger">Excluir</button>
      </td>
    </tr>
  `).join('');
}

function mudarAba(aba) {
  const abas = ['dashboard', 'pescadores', 'locais', 'equipamentos'];
  abas.forEach(a => {
    document.getElementById(`sec-${a}`).classList.toggle('hidden', a !== aba);
    document.getElementById(`nav-${a}`).classList.toggle('active', a === aba);
  });
}

function fecharModais() {
  ['modal-pescador', 'modal-local', 'modal-equipamento'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
}

function abrirModalPescador(p = null) {
  document.getElementById('pescador-id').value = p ? p.id_pescador : '';
  document.getElementById('pescador-nome').value = p ? p.nome : '';
  document.getElementById('pescador-email').value = p ? p.email : '';
  document.getElementById('pescador-telefone').value = p ? (p.telefone || '') : '';
  document.getElementById('pescador-endereco').value = p ? (p.endereco || '') : '';
  document.getElementById('modal-pescador').classList.remove('hidden');
}

function editarPescador(id) {
  const p = estado.pescadores.find(x => Number(x.id_pescador) === Number(id));
  if (p) abrirModalPescador(p);
}

async function salvarPescador(e) {
  e.preventDefault();
  const id = document.getElementById('pescador-id').value;
  const payload = {
    nome: document.getElementById('pescador-nome').value.trim(),
    email: document.getElementById('pescador-email').value.trim(),
    telefone: document.getElementById('pescador-telefone').value.trim() || null,
    endereco: document.getElementById('pescador-endereco').value.trim() || null
  };
  try {
    if (id) {
      await chamarApi(`/pescadores/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await chamarApi('/pescadores', { method: 'POST', body: JSON.stringify(payload) });
    }
    mostrarToast('Pescador salvo com sucesso!');
    fecharModais();
    await sincronizarTudo();
  } catch (err) {
    mostrarToast('Erro ao salvar pescador.');
  }
}

async function excluirPescador(id) {
  try {
    await chamarApi(`/pescadores/${id}`, { method: 'DELETE' });
    mostrarToast('Pescador excluído!');
    await sincronizarTudo();
  } catch (err) {
    mostrarToast('Erro ao excluir pescador.');
  }
}

function abrirModalLocal(l = null) {
  document.getElementById('local-id').value = l ? l.id_local : '';
  document.getElementById('local-nome-area').value = l ? l.nome_area : '';
  document.getElementById('local-latitude').value = l ? l.latitude : '';
  document.getElementById('local-longitude').value = l ? l.longitude : '';
  document.getElementById('local-situacao').value = l ? (l.situacao || 'Liberado') : 'Liberado';
  document.getElementById('local-descricao').value = l ? (l.descricao || '') : '';
  document.getElementById('modal-local').classList.remove('hidden');
}

function editarLocal(id) {
  const l = estado.locais.find(x => Number(x.id_local) === Number(id));
  if (l) abrirModalLocal(l);
}

async function salvarLocal(e) {
  e.preventDefault();
  const id = document.getElementById('local-id').value;
  const payload = {
    nome_area: document.getElementById('local-nome-area').value.trim(),
    latitude: parseFloat(document.getElementById('local-latitude').value),
    longitude: parseFloat(document.getElementById('local-longitude').value),
    situacao: document.getElementById('local-situacao').value,
    descricao: document.getElementById('local-descricao').value.trim() || null
  };
  try {
    if (id) {
      await chamarApi(`/api/locais/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await chamarApi('/api/locais', { method: 'POST', body: JSON.stringify(payload) });
    }
    mostrarToast('Local de pesca salvo!');
    fecharModais();
    await sincronizarTudo();
  } catch (err) {
    mostrarToast('Erro ao salvar local.');
  }
}

async function excluirLocal(id) {
  try {
    await chamarApi(`/api/locais/${id}`, { method: 'DELETE' });
    mostrarToast('Local excluído!');
    await sincronizarTudo();
  } catch (err) {
    mostrarToast('Erro ao excluir local.');
  }
}

function abrirModalEquipamento(eq = null) {
  document.getElementById('equipamento-id').value = eq ? eq.id_equipamento : '';
  document.getElementById('equipamento-nome').value = eq ? eq.nome : '';
  document.getElementById('equipamento-tipo').value = eq ? (eq.tipo || '') : '';
  document.getElementById('equipamento-descricao').value = eq ? (eq.descricao || '') : '';
  document.getElementById('modal-equipamento').classList.remove('hidden');
}

function editarEquipamento(id) {
  const eq = estado.equipamentos.find(x => Number(x.id_equipamento) === Number(id));
  if (eq) abrirModalEquipamento(eq);
}

async function salvarEquipamento(e) {
  e.preventDefault();
  const id = document.getElementById('equipamento-id').value;
  const payload = {
    nome: document.getElementById('equipamento-nome').value.trim(),
    tipo: document.getElementById('equipamento-tipo').value.trim() || null,
    descricao: document.getElementById('equipamento-descricao').value.trim() || null
  };
  try {
    if (id) {
      await chamarApi(`/api/equipamentos/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await chamarApi('/api/equipamentos', { method: 'POST', body: JSON.stringify(payload) });
    }
    mostrarToast('Equipamento salvo!');
    fecharModais();
    await sincronizarTudo();
  } catch (err) {
    mostrarToast('Erro ao salvar equipamento.');
  }
}

async function excluirEquipamento(id) {
  try {
    await chamarApi(`/api/equipamentos/${id}`, { method: 'DELETE' });
    mostrarToast('Equipamento excluído!');
    await sincronizarTudo();
  } catch (err) {
    mostrarToast('Erro ao excluir equipamento.');
  }
}

window.addEventListener('DOMContentLoaded', sincronizarTudo);

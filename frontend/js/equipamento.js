/* Retirada e devolução de equipamentos — portal do usuário.
   Se o usuario.js já define a URL da API, use a mesma aqui. */
   (function () {
    const API = (window.API_URL || window.API_BASE || 'http://127.0.0.1:8000').replace(/\/$/, '');
  
    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (d) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  
    function toast(msg) {
      const t = $('toast'), m = $('toast-msg');
      if (!t || !m) return alert(msg);
      m.textContent = msg;
      t.classList.remove('hidden');
      setTimeout(() => t.classList.add('hidden'), 3500);
    }
  
    async function req(path, opts) {
      let r;
      try {
        r = await fetch(API + path, { headers: { 'Content-Type': 'application/json' }, ...opts });
      } catch (e) {
        const err = new Error('Servidor fora do ar (' + API + ')');
        err.path = path; err.status = 0;
        throw err;
      }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const err = new Error(typeof j.detail === 'string' ? j.detail : 'Verifique os dados informados');
        err.path = path; err.status = r.status;
        throw err;
      }
      return j;
    }
  
    // Relógio ao vivo (apenas informativo; o horário oficial vem do servidor)
    function relogio() {
      $('ret-relogio').textContent = new Date().toLocaleString('pt-BR');
    }
  
    // Usa só rotas que já existem: lista os equipamentos e tira os que estão em uso
    async function carregarDisponiveis() {
      const sel = $('ret-equipamento');
      try {
        const [todos, abertos] = await Promise.all([
          req('/api/equipamentos'),
          req('/api/emprestimos?status=em_uso'),
        ]);
        // filtra no front também: só conta como "em uso" quem ainda não foi devolvido
        const ocupados = new Set(abertos.filter((e) => !e.devolvido_em).map((e) => String(e.id_equipamento)));
        const lista = todos.filter((e) => !ocupados.has(String(e.id_equipamento)));
        if (lista.length) {
          sel.innerHTML = '<option value="">Selecione...</option>' +
            lista.map((e) => `<option value="${e.id_equipamento}">${esc(e.nome)}${e.tipo ? ' — ' + esc(e.tipo) : ''}</option>`).join('');
        } else {
          sel.innerHTML = todos.length
            ? '<option value="">Todos os equipamentos estão em uso</option>'
            : '<option value="">Nenhum equipamento cadastrado</option>';
        }
      } catch (e) {
        console.error('Falha ao carregar equipamentos:', e.status, e.path, e.message);
        sel.innerHTML = `<option value="">Erro ${e.status || ''} em ${esc(e.path || '')}</option>`;
        toast(`Erro ao carregar equipamentos: ${e.message} [${e.status} ${e.path}]`);
      }
    }
  
    async function retirar(ev) {
      ev.preventDefault();
      try {
        const r = await req('/api/emprestimos/retirar', {
          method: 'POST',
          body: JSON.stringify({
            pescador_nome: $('ret-nome').value,
            equipamento_id: Number($('ret-equipamento').value),
            local_uso: $('ret-local').value,
            observacao_retirada: $('ret-obs').value || null,
          }),
        });
        toast(`Retirada registrada em ${fmt(r.retirado_em)}`);
        $('dev-nome').value = $('ret-nome').value;
        $('form-retirada-usuario').reset();
        carregarDisponiveis();
        minhasRetiradas();
      } catch (e) { toast(e.message); }
    }
  
    async function minhasRetiradas() {
      const nome = $('dev-nome').value.trim().toLowerCase();
      const box = $('lista-minhas-retiradas');
      if (nome.length < 2) { box.innerHTML = ''; return; }
      try {
        const abertas = await req('/api/emprestimos?status=em_uso');
        const minhas = abertas.filter((e) => (e.pescador_nome || '').toLowerCase().includes(nome));
        box.innerHTML = minhas.length
          ? minhas.map((e) => `
            <div class="card" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; margin-bottom:8px;">
              <div>
                <strong>${esc(e.equipamento_nome)}</strong><br>
                <span style="font-size:13px; color:#64748b;">
                  ${esc(e.pescador_nome)} · Local: ${esc(e.local_uso || '—')} · Retirado em ${fmt(e.retirado_em)}
                </span>
              </div>
              <button class="btn btn-primary" data-devolver="${e.id_emprestimo}">Devolver Agora</button>
            </div>`).join('')
          : '<p style="color:#64748b; font-size:14px;">Nenhum equipamento pendente de devolução para este nome.</p>';
        box.querySelectorAll('[data-devolver]').forEach((b) => (b.onclick = () => devolver(+b.dataset.devolver)));
      } catch (e) { toast(e.message); }
    }
  
    async function devolver(id) {
      if (!confirm('Confirmar a devolução deste equipamento agora?')) return;
      try {
        const r = await req(`/api/emprestimos/${id}/devolver`, { method: 'PUT', body: JSON.stringify({}) });
        toast(`Devolução registrada em ${fmt(r.devolvido_em)}`);
        carregarDisponiveis();
        minhasRetiradas();
      } catch (e) { toast(e.message); }
    }
  
    function iniciar() {
      relogio();
      setInterval(relogio, 1000);
      carregarDisponiveis();
      $('form-retirada-usuario').addEventListener('submit', retirar);
      $('btn-buscar-retiradas').addEventListener('click', minhasRetiradas);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
  })();
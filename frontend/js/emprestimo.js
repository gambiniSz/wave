/* Aba "Retiradas" do painel admin (somente visualização).
   O HTML já está no admin.html; aqui fica só a lógica. Carregar DEPOIS do script.js. */
   (function () {
    const $ = (id) => document.getElementById(id);
    const api = () => ($('input-api-url')?.value || 'http://127.0.0.1:8000').replace(/\/$/, '');
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (d) => (d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
  
    function duracao(ini, fim) {
      const ms = new Date(fim || Date.now()) - new Date(ini);
      const min = Math.max(0, Math.floor(ms / 60000));
      const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
      return (d ? d + 'd ' : '') + (h || d ? h + 'h ' : '') + m + 'min';
    }
  
    let lista = [];
  
    window.carregarEmprestimos = async function () {
      try {
        const r = await fetch(api() + '/api/emprestimos');
        if (!r.ok) throw new Error();
        lista = await r.json();
      } catch (e) {
        lista = [];
      }
      const emUso = lista.filter((e) => !e.devolvido_em).length;
      if ($('count-emprestimos')) $('count-emprestimos').textContent = emUso;
      if ($('kpi-em-uso')) $('kpi-em-uso').textContent = emUso;
      window.renderizarEmprestimos();
    };
  
    window.renderizarEmprestimos = function () {
      const termo = ($('busca-emprestimo').value || '').toLowerCase();
      const filtro = $('filtro-emprestimo').value;
      const linhas = lista.filter((e) => {
        if (filtro === 'em_uso' && e.devolvido_em) return false;
        if (filtro === 'devolvido' && !e.devolvido_em) return false;
        return `${e.pescador_nome} ${e.equipamento_nome} ${e.local_uso}`.toLowerCase().includes(termo);
      });
      $('tabela-emprestimos').innerHTML = linhas.length
        ? linhas.map((e) => `
          <tr>
            <td>${e.id_emprestimo}</td>
            <td>${esc(e.pescador_nome)}</td>
            <td>${esc(e.equipamento_nome)}</td>
            <td>${esc(e.local_uso || '—')}</td>
            <td>${fmt(e.retirado_em)}</td>
            <td>${fmt(e.devolvido_em)}</td>
            <td>${duracao(e.retirado_em, e.devolvido_em)}</td>
            <td><strong style="color:${e.devolvido_em ? '#16a34a' : '#d97706'}">${e.devolvido_em ? 'Devolvido' : 'Em uso'}</strong></td>
          </tr>`).join('')
        : '<tr><td colspan="8" style="text-align:center; color:#64748b;">Nenhuma retirada registrada.</td></tr>';
    };
  
    // Integra com a navegação existente sem alterar o script.js
    function integrar() {
      const outras = ['dashboard', 'pescadores', 'locais', 'equipamentos'];
      const original = window.mudarAba;
      window.mudarAba = function (aba) {
        if (aba === 'emprestimos') {
          outras.forEach((a) => {
            $('sec-' + a)?.classList.add('hidden');
            $('nav-' + a)?.classList.remove('active');
          });
          $('sec-emprestimos').classList.remove('hidden');
          $('nav-emprestimos').classList.add('active');
          $('titulo-pagina').textContent = 'Retiradas de Equipamentos';
          $('subtitulo-pagina').textContent = 'Veja quem retirou, onde vai usar, quando retirou e quando devolveu.';
          window.carregarEmprestimos();
        } else {
          $('sec-emprestimos').classList.add('hidden');
          $('nav-emprestimos').classList.remove('active');
          if (original) original(aba);
        }
      };
    }
  
    function iniciar() {
      integrar();
      window.carregarEmprestimos();
      setInterval(window.carregarEmprestimos, 30000); // atualiza sozinho a cada 30s
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
  })();
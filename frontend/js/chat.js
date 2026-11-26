const origemAtual = window.location.origin;
const API_CHAT = (origemAtual && origemAtual.startsWith("http") && origemAtual.includes(":8000"))
  ? origemAtual
  : "http://127.0.0.1:8000";

const form = document.querySelector("#chat-form");
const seletor = document.querySelector("#chat-pergunta");
const botao = document.querySelector("#chat-enviar");
const statusChat = document.querySelector("#chat-status");
const resposta = document.querySelector("#chat-resposta");
const lista = document.querySelector("#chat-dados");
const aviso = document.querySelector("#chat-aviso");

async function carregarPerguntas() {
  statusChat.textContent = "Carregando perguntas…";
  try {
    const retorno = await fetch(API_CHAT + "/chat/perguntas");
    if (!retorno.ok) throw new Error("Falha ao buscar perguntas.");
    const perguntas = await retorno.json();
    seletor.replaceChildren(new Option("Selecione uma pergunta", ""));
    for (const pergunta of perguntas) {
      seletor.add(new Option(pergunta, pergunta));
    }
    seletor.disabled = perguntas.length === 0;
    botao.disabled = perguntas.length === 0;
    statusChat.textContent = perguntas.length ? "" : "Sem perguntas cadastradas.";
  } catch {
    statusChat.textContent = "Confira a API e recarregue a página.";
  }
}

function formatarResultado(dados) {
  if (dados === null || dados === undefined) {
    return ["Nenhum resultado para esta pergunta."];
  }
  if (Array.isArray(dados)) {
    return dados.length
      ? dados.map(item => `${item.nome_area} (${item.situacao}) — Lat: ${item.latitude}, Lng: ${item.longitude}`)
      : ["Nenhum local encontrado nesta categoria."];
  }
  const linhas = [];
  if ("total_pescadores" in dados) {
    linhas.push("Total de pescadores: " + dados.total_pescadores);
  }
  if ("total_locais" in dados) {
    linhas.push("Total de locais de pesca: " + dados.total_locais);
  }
  if ("total_equipamentos" in dados) {
    linhas.push("Total de equipamentos: " + dados.total_equipamentos);
  }
  if (Array.isArray(dados.por_situacao)) {
    for (const item of dados.por_situacao) {
      linhas.push(`${item.situacao}: ${item.total} locais`);
    }
  }
  if (Array.isArray(dados.por_tipo)) {
    for (const item of dados.por_tipo) {
      linhas.push(`${item.tipo}: ${item.total} equipamentos`);
    }
  }
  return linhas.length ? linhas : ["Adapte a tela ao formato desta consulta."];
}

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const pergunta = seletor.value;
  if (!pergunta || botao.disabled) return;
  botao.disabled = true;
  resposta.hidden = true;
  statusChat.textContent = "Consultando os dados…";
  try {
    const retorno = await fetch(API_CHAT + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pergunta }),
    });
    if (!retorno.ok) throw new Error("HTTP " + retorno.status);
    const dados = await retorno.json();
    document.querySelector("#chat-enunciado").textContent = pergunta;
    lista.replaceChildren();
    for (const linha of formatarResultado(dados.resultado)) {
      const item = document.createElement("li");
      item.textContent = linha;
      lista.append(item);
    }
    document.querySelector("#chat-explicacao").textContent =
      dados.explicacao || "Explicação indisponível.";
    aviso.textContent = dados.aviso || "";
    aviso.hidden = !dados.aviso;
    resposta.hidden = false;
    statusChat.textContent = "Resposta disponível abaixo.";
  } catch {
    statusChat.textContent = "A consulta falhou. Confira a API e tente novamente.";
  } finally {
    botao.disabled = false;
  }
});

carregarPerguntas();

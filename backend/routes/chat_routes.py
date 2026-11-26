import json
import os
import httpx
from collections import Counter
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from database import db_listar

router = APIRouter(prefix="/chat", tags=["Chat IA"])

PERGUNTAS = [
    "Quantos pescadores, locais de pesca e equipamentos estão cadastrados?",
    "Quantos locais de pesca existem por situação?",
    "Quais locais de pesca estão liberados no momento?",
    "Quais locais de pesca estão monitorados ou restritos?",
    "Quantos equipamentos existem por tipo?",
]

class PerguntaEntrada(BaseModel):
    pergunta: str

def calcular_resultado(pergunta: str):
    if pergunta == PERGUNTAS[0]:
        pescadores = db_listar("pescador", "id_pescador")
        locais = db_listar("local_pesca", "id_local")
        equipamentos = db_listar("equipamento", "id_equipamento")
        return {
            "total_pescadores": len(pescadores),
            "total_locais": len(locais),
            "total_equipamentos": len(equipamentos),
        }

    if pergunta == PERGUNTAS[1]:
        locais = db_listar("local_pesca", "id_local")
        contagem = Counter((l.get("situacao") or "Liberado") for l in locais)
        return {
            "total_locais": len(locais),
            "por_situacao": [
                {"situacao": sit, "total": qtd}
                for sit, qtd in contagem.items()
            ],
        }

    if pergunta == PERGUNTAS[2]:
        locais = db_listar("local_pesca", "id_local")
        liberados = [
            {
                "nome_area": l.get("nome_area"),
                "situacao": l.get("situacao") or "Liberado",
                "latitude": l.get("latitude"),
                "longitude": l.get("longitude"),
            }
            for l in locais
            if "liberad" in (l.get("situacao") or "Liberado").lower()
        ]
        return liberados

    if pergunta == PERGUNTAS[3]:
        locais = db_listar("local_pesca", "id_local")
        restritos = [
            {
                "nome_area": l.get("nome_area"),
                "situacao": l.get("situacao") or "Monitorado",
                "latitude": l.get("latitude"),
                "longitude": l.get("longitude"),
            }
            for l in locais
            if "liberad" not in (l.get("situacao") or "Liberado").lower()
        ]
        return restritos

    if pergunta == PERGUNTAS[4]:
        equipamentos = db_listar("equipamento", "id_equipamento")
        contagem = Counter((e.get("tipo") or "Sem tipo") for e in equipamentos)
        return {
            "total_equipamentos": len(equipamentos),
            "por_tipo": [
                {"tipo": tipo, "total": qtd}
                for tipo, qtd in contagem.items()
            ],
        }

    raise HTTPException(status_code=400, detail="Pergunta não reconhecida.")

def gerar_explicacao_ollama(pergunta: str, resultado):
    chave = os.getenv("OLLAMA_API_KEY", "").strip()
    modelo = os.getenv("OLLAMA_MODEL", "gpt-oss:120b").strip()
    url_base = os.getenv("OLLAMA_URL", "https://ollama.com/api/chat").strip()

    if not chave:
        return None, "Chave OLLAMA_API_KEY não configurada no backend. Exibindo apenas os resultados calculados."

    prompt = (
        f"Você é o assistente do sistema de gestão pesqueira Wave. "
        f"Responda em português do Brasil, de forma curta, clara e objetiva (máximo 3 frases), "
        f"baseando-se apenas nos dados abaixo.\n\n"
        f"Pergunta: {pergunta}\n"
        f"Dados calculados: {json.dumps(resultado, ensure_ascii=False)}"
    )

    try:
        resp = httpx.post(
            url_base,
            headers={
                "Authorization": f"Bearer {chave}",
                "Content-Type": "application/json",
            },
            json={
                "model": modelo,
                "messages": [{"role": "user", "content": prompt}],
                "stream": False,
            },
            timeout=20.0,
        )
        resp.raise_for_status()
        corpo = resp.json()
        texto = (
            corpo.get("message", {}).get("content")
            or corpo.get("response")
            or ""
        ).strip()
        if not texto:
            return None, "A IA retornou uma resposta vazia. Confira os dados calculados acima."
        return texto, None
    except Exception:
        return None, "Ollama Cloud indisponível no momento. Exibindo apenas os dados calculados."

@router.get("/perguntas", response_model=list[str])
def listar_perguntas():
    return PERGUNTAS

@router.post("")
@router.post("/", include_in_schema=False)
def responder_chat(entrada: PerguntaEntrada):
    resultado = calcular_resultado(entrada.pergunta)
    explicacao, aviso = gerar_explicacao_ollama(entrada.pergunta, resultado)
    return {
        "pergunta": entrada.pergunta,
        "resultado": resultado,
        "explicacao": explicacao,
        "aviso": aviso,
    }

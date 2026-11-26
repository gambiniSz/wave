import os
import logging
from pathlib import Path
from dotenv import load_dotenv
from supabase import Client, create_client

logger = logging.getLogger("uvicorn.error")

caminho_env = Path(__file__).with_name(".env")
load_dotenv(caminho_env, override=True)

url = os.getenv("SUPABASE_URL") or "https://hpawgifxvtfumgwxklky.supabase.co"
chave = os.getenv("SUPABASE_KEY") or "sb_publishable_jbXJHrkokPbuSt4gc6MEqA_JOCrf6R7"

supabase: Client = create_client(url, chave)

def db_listar(tabela: str, pk: str) -> list[dict]:
    try:
        resposta = supabase.table(tabela).select("*").order(pk).execute()
        return resposta.data or []
    except Exception as e:
        logger.error("Erro ao listar %s: %s", tabela, e)
        return []

def db_buscar_por_id(tabela: str, pk: str, valor_id: int) -> dict | None:
    resposta = supabase.table(tabela).select("*").eq(pk, valor_id).execute()
    return resposta.data[0] if resposta.data else None

def db_inserir(tabela: str, pk: str, conteudo: dict) -> dict:
    resposta = supabase.table(tabela).insert(conteudo).execute()
    return resposta.data[0] if resposta.data else {}

def db_atualizar(tabela: str, pk: str, valor_id: int, conteudo: dict) -> dict | None:
    resposta = supabase.table(tabela).update(conteudo).eq(pk, valor_id).execute()
    return resposta.data[0] if resposta.data else None

def db_deletar(tabela: str, pk: str, valor_id: int) -> bool:
    resposta = supabase.table(tabela).delete().eq(pk, valor_id).execute()
    return bool(resposta.data)

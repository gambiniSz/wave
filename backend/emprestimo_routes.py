"""
Salvar em: backend/routes/emprestimo_routes.py

No main.py, igual aos outros routers:
    from routes.emprestimo_routes import router as emprestimo_router
    app.include_router(emprestimo_router)
"""
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field

from database import db_listar, db_buscar_por_id, db_inserir, db_atualizar

TABELA = "emprestimo"
PK = "id_emprestimo"

TABELA_EQUIP = "equipamento"
PK_EQUIP = "id_equipamento"
CAMPO_NOME_EQUIP = "nome"   # coluna com o nome do equipamento

router = APIRouter(prefix="/api/emprestimos", tags=["Emprestimos"])


class RetiradaCreate(BaseModel):
    equipamento_id: int
    pescador_nome: str = Field(min_length=2)
    local_uso: str = Field(min_length=2)
    observacao_retirada: Optional[str] = None


class DevolucaoUpdate(BaseModel):
    observacao_devolucao: Optional[str] = None


def agora() -> str:
    return datetime.now(timezone.utc).isoformat()


def _abertos():
    return [e for e in db_listar(TABELA, PK) if not e.get("devolvido_em")]


@router.get("")
@router.get("/", include_in_schema=False)
def listar(filtro: Optional[str] = Query(None, alias="status", description="em_uso | devolvido")):
    linhas = db_listar(TABELA, PK)
    if filtro == "em_uso":
        linhas = [e for e in linhas if not e.get("devolvido_em")]
    elif filtro == "devolvido":
        linhas = [e for e in linhas if e.get("devolvido_em")]
    return sorted(linhas, key=lambda e: e.get("retirado_em") or "", reverse=True)


@router.get("/disponiveis")
def disponiveis():
    """Equipamentos que não estão em uso agora."""
    ocupados = {e["id_equipamento"] for e in _abertos()}
    return [e for e in db_listar(TABELA_EQUIP, PK_EQUIP) if e[PK_EQUIP] not in ocupados]


@router.post("/retirar", status_code=status.HTTP_201_CREATED)
def retirar(dados: RetiradaCreate):
    equip = db_buscar_por_id(TABELA_EQUIP, PK_EQUIP, dados.equipamento_id)
    if not equip:
        raise HTTPException(status_code=404, detail="Equipamento nao encontrado")

    if any(e["id_equipamento"] == dados.equipamento_id for e in _abertos()):
        raise HTTPException(status_code=409, detail="Este equipamento ja esta em uso")

    registro = {
        "id_equipamento": dados.equipamento_id,
        "equipamento_nome": equip.get(CAMPO_NOME_EQUIP),
        "pescador_nome": dados.pescador_nome.strip(),
        "local_uso": dados.local_uso.strip(),
        "retirado_em": agora(),  # horario automatico (servidor)
        "observacao_retirada": dados.observacao_retirada,
    }
    try:
        return db_inserir(TABELA, PK, registro)
    except Exception:
        raise HTTPException(status_code=409, detail="Nao foi possivel registrar: equipamento ja em uso")


@router.put("/{id_emprestimo}/devolver")
def devolver(id_emprestimo: int, dados: DevolucaoUpdate):
    atual = db_buscar_por_id(TABELA, PK, id_emprestimo)
    if not atual:
        raise HTTPException(status_code=404, detail="Registro nao encontrado")
    if atual.get("devolvido_em"):
        raise HTTPException(status_code=409, detail="Este equipamento ja foi devolvido")

    atualizado = db_atualizar(TABELA, PK, id_emprestimo, {
        "devolvido_em": agora(),  # horario automatico (servidor)
        "observacao_devolucao": dados.observacao_devolucao,
    })
    if not atualizado:
        raise HTTPException(status_code=404, detail="Registro nao encontrado")
    return atualizado
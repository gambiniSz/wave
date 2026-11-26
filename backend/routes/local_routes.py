from fastapi import APIRouter, HTTPException, status
from typing import List
from database import db_listar, db_buscar_por_id, db_inserir, db_atualizar, db_deletar
from schemas import LocalPescaCreate, LocalPescaResponse

TABELA = "local_pesca"
PK = "id_local"

router = APIRouter(prefix="/api/locais", tags=["Locais de Pesca"])

@router.post("", response_model=LocalPescaResponse, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=LocalPescaResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def criar(local: LocalPescaCreate):
    return db_inserir(TABELA, PK, local.model_dump(mode="json"))

@router.get("", response_model=List[LocalPescaResponse])
@router.get("/", response_model=List[LocalPescaResponse], include_in_schema=False)
def listar():
    return db_listar(TABELA, PK)

@router.get("/{id_local}", response_model=LocalPescaResponse)
def buscar_por_id(id_local: int):
    local = db_buscar_por_id(TABELA, PK, id_local)
    if not local:
        raise HTTPException(status_code=404, detail="Local de pesca nao encontrado")
    return local

@router.put("/{id_local}", response_model=LocalPescaResponse)
def atualizar(id_local: int, dados: LocalPescaCreate):
    atualizado = db_atualizar(TABELA, PK, id_local, dados.model_dump(mode="json"))
    if not atualizado:
        raise HTTPException(status_code=404, detail="Local de pesca nao encontrado")
    return atualizado

@router.delete("/{id_local}", status_code=status.HTTP_200_OK)
def deletar(id_local: int):
    sucesso = db_deletar(TABELA, PK, id_local)
    if not sucesso:
        raise HTTPException(status_code=404, detail="Local de pesca nao encontrado")
    return {"message": "Local de pesca removido com sucesso"}

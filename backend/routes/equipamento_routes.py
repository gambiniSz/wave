from fastapi import APIRouter, HTTPException, status
from typing import List
from database import db_listar, db_buscar_por_id, db_inserir, db_atualizar, db_deletar
from schemas import EquipamentoCreate, EquipamentoResponse

TABELA = "equipamento"
PK = "id_equipamento"

router = APIRouter(prefix="/api/equipamentos", tags=["Equipamentos"])

@router.post("", response_model=EquipamentoResponse, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=EquipamentoResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def criar(equipamento: EquipamentoCreate):
    return db_inserir(TABELA, PK, equipamento.model_dump(mode="json"))

@router.get("", response_model=List[EquipamentoResponse])
@router.get("/", response_model=List[EquipamentoResponse], include_in_schema=False)
def listar():
    return db_listar(TABELA, PK)

@router.get("/{id_equipamento}", response_model=EquipamentoResponse)
def buscar_por_id(id_equipamento: int):
    equip = db_buscar_por_id(TABELA, PK, id_equipamento)
    if not equip:
        raise HTTPException(status_code=404, detail="Equipamento nao encontrado")
    return equip

@router.put("/{id_equipamento}", response_model=EquipamentoResponse)
def atualizar(id_equipamento: int, dados: EquipamentoCreate):
    atualizado = db_atualizar(TABELA, PK, id_equipamento, dados.model_dump(mode="json"))
    if not atualizado:
        raise HTTPException(status_code=404, detail="Equipamento nao encontrado")
    return atualizado

# ATENCAO: o print so mostrou ate a linha 33. Esta rota de DELETE e uma
# reconstrucao. Se o seu arquivo original tinha outra, prefira o original
# (use a Linha do Tempo do VS Code para recupera-lo).
@router.delete("/{id_equipamento}", status_code=status.HTTP_204_NO_CONTENT)
def deletar(id_equipamento: int):
    if not db_deletar(TABELA, PK, id_equipamento):
        raise HTTPException(status_code=404, detail="Equipamento nao encontrado")
from fastapi import APIRouter, HTTPException, status
from typing import List
from schemas import PescadorCreate, PescadorResponse
import pescador_controller

router = APIRouter(prefix="/api/pescadores", tags=["Pescadores (API)"])

@router.post("", response_model=PescadorResponse, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=PescadorResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def criar(pescador: PescadorCreate):
    return pescador_controller.criar_pescador(pescador)

@router.get("", response_model=List[PescadorResponse])
@router.get("/", response_model=List[PescadorResponse], include_in_schema=False)
def listar():
    return pescador_controller.listar_pescadores()

@router.get("/{id_pescador}", response_model=PescadorResponse)
def buscar_por_id(id_pescador: int):
    pescador = pescador_controller.buscar_pescador_por_id(id_pescador)
    if not pescador:
        raise HTTPException(status_code=404, detail="Pescador nao encontrado")
    return pescador

@router.put("/{id_pescador}", response_model=PescadorResponse)
def atualizar(id_pescador: int, dados: PescadorCreate):
    pescador = pescador_controller.atualizar_pescador(id_pescador, dados)
    if not pescador:
        raise HTTPException(status_code=404, detail="Pescador nao encontrado")
    return pescador

@router.delete("/{id_pescador}", status_code=status.HTTP_200_OK)
def deletar(id_pescador: int):
    sucesso = pescador_controller.deletar_pescador(id_pescador)
    if not sucesso:
        raise HTTPException(status_code=404, detail="Pescador nao encontrado")
    return {"message": "Pescador removido com sucesso"}

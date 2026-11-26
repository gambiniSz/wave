from fastapi import APIRouter, HTTPException, Response, status
from pescador import PescadorEntrada, PescadorSaida
import pescador_controller

router = APIRouter(prefix="/pescadores", tags=["Pescadores"])

@router.post("", response_model=PescadorSaida, status_code=status.HTTP_201_CREATED)
@router.post("/", response_model=PescadorSaida, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def cadastrar_pescador(dados: PescadorEntrada):
    criado = pescador_controller.criar_pescador(dados)
    if not criado:
        raise HTTPException(status_code=502, detail="Nao foi possivel cadastrar o pescador.")
    return criado

@router.get("", response_model=list[PescadorSaida])
@router.get("/", response_model=list[PescadorSaida], include_in_schema=False)
def listar_pescadores():
    return pescador_controller.listar_pescadores()

@router.get("/{id_pescador}", response_model=PescadorSaida)
def consultar_pescador(id_pescador: int):
    pescador = pescador_controller.buscar_pescador_por_id(id_pescador)
    if not pescador:
        raise HTTPException(404, "Pescador nao encontrado.")
    return pescador

@router.put("/{id_pescador}", response_model=PescadorSaida)
def atualizar_pescador(id_pescador: int, dados: PescadorEntrada):
    atualizado = pescador_controller.atualizar_pescador(id_pescador, dados)
    if not atualizado:
        raise HTTPException(404, "Pescador nao encontrado.")
    return atualizado

@router.delete("/{id_pescador}", status_code=status.HTTP_204_NO_CONTENT)
def excluir_pescador(id_pescador: int):
    sucesso = pescador_controller.deletar_pescador(id_pescador)
    if not sucesso:
        raise HTTPException(404, "Pescador nao encontrado.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)

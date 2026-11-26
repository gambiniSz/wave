from database import db_listar, db_buscar_por_id, db_inserir, db_atualizar, db_deletar
from schemas import PescadorCreate

TABELA = "pescador"
PK = "id_pescador"

def criar_pescador(pescador: PescadorCreate):
    return db_inserir(TABELA, PK, pescador.model_dump(mode="json"))

def listar_pescadores():
    return db_listar(TABELA, PK)

def buscar_pescador_por_id(id_pescador: int):
    return db_buscar_por_id(TABELA, PK, id_pescador)

def atualizar_pescador(id_pescador: int, dados: PescadorCreate):
    return db_atualizar(TABELA, PK, id_pescador, dados.model_dump(mode="json"))

def deletar_pescador(id_pescador: int):
    return db_deletar(TABELA, PK, id_pescador)

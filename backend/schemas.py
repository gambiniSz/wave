from pydantic import BaseModel, ConfigDict
from typing import Optional
from pescador import PescadorEntrada, PescadorSaida

class PescadorBase(PescadorEntrada):
    pass

class PescadorCreate(PescadorBase):
    pass

class PescadorResponse(PescadorSaida):
    model_config = ConfigDict(from_attributes=True)

class LocalPescaBase(BaseModel):
    nome_area: str
    latitude: float
    longitude: float
    situacao: Optional[str] = "Liberado"
    descricao: Optional[str] = None

class LocalPescaCreate(LocalPescaBase):
    pass

class LocalPescaResponse(LocalPescaBase):
    id_local: int
    model_config = ConfigDict(from_attributes=True)

class EquipamentoBase(BaseModel):
    nome: str
    tipo: Optional[str] = None
    descricao: Optional[str] = None

class EquipamentoCreate(EquipamentoBase):
    pass

class EquipamentoResponse(EquipamentoBase):
    id_equipamento: int
    model_config = ConfigDict(from_attributes=True)

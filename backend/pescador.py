import re
from pydantic import BaseModel, Field, field_validator

class PescadorEntrada(BaseModel):
    nome: str = Field(min_length=1, max_length=150)
    email: str = Field(min_length=1, max_length=150)
    telefone: str | None = Field(default=None, max_length=20)
    endereco: str | None = Field(default=None, max_length=255)

    @field_validator("nome")
    @classmethod
    def validar_nome(cls, valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise ValueError("O nome do pescador nao pode ficar vazio.")
        return valor

    @field_validator("email")
    @classmethod
    def validar_email(cls, valor: str) -> str:
        valor = valor.strip()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", valor):
            raise ValueError("Informe um e-mail valido.")
        return valor

    @field_validator("telefone", "endereco")
    @classmethod
    def validar_opcionais(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        valor = valor.strip()
        return valor or None

class PescadorSaida(PescadorEntrada):
    id_pescador: int

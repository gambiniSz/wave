import logging
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from httpx import RequestError
from postgrest.exceptions import APIError

from controller.pescador import router as pescador_supabase_router
from routes.pescador_routes import router as pescador_api_router
from routes.local_routes import router as local_router
from routes.equipamento_routes import router as equipamento_router
from routes.chat_routes import router as chat_router
from emprestimo_routes import router as emprestimo_router

logger = logging.getLogger("uvicorn.error")

app = FastAPI(title="Wave API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(pescador_supabase_router)
app.include_router(pescador_api_router)
app.include_router(local_router)
app.include_router(equipamento_router)
app.include_router(chat_router)
app.include_router(emprestimo_router)   # <- tem que ficar aqui, acima do mount

PASTA_FRONTEND = Path(__file__).resolve().parent.parent / "frontend"

app.mount("/pages", StaticFiles(directory=PASTA_FRONTEND / "pages"), name="pages")
app.mount("/static", StaticFiles(directory=PASTA_FRONTEND / "static"), name="static")
app.mount("/js", StaticFiles(directory=PASTA_FRONTEND / "js"), name="js")

@app.get("/", include_in_schema=False)
@app.get("/admin", include_in_schema=False)
@app.get("/admin.html", include_in_schema=False)
@app.get("/index.html", include_in_schema=False)
def redirecionar_admin():
    return RedirectResponse(url="/pages/admin.html")

@app.get("/usuario", include_in_schema=False)
@app.get("/usuario.html", include_in_schema=False)
def redirecionar_usuario():
    return RedirectResponse(url="/pages/usuario.html")

@app.get("/chat", include_in_schema=False)
@app.get("/chat.html", include_in_schema=False)
def redirecionar_chat():
    return RedirectResponse(url="/pages/chat.html")

@app.exception_handler(APIError)
async def tratar_erro_supabase(request: Request, erro: APIError):
    logger.error("Erro Supabase: %s", erro)
    return JSONResponse(status_code=502, content={"detail": "Erro na operacao do Supabase."})

@app.exception_handler(RequestError)
async def tratar_erro_rede(request: Request, erro: RequestError):
    logger.error("Erro rede: %s", type(erro).__name__)
    return JSONResponse(status_code=503, content={"detail": "Falha de conexao com o Supabase."})

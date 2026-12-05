import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import init_indexes
from app.routers import analytics, auth, coding, content, email, health, history, mentor, projects
from app.routers import settings as settings_router

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_indexes()
    yield


app = FastAPI(title="AI Copilot Studio API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

for r in (health, auth, coding, mentor, email, content, projects, history, analytics,
          settings_router):
    app.include_router(r.router)


@app.get("/")
async def root():
    return {"message": "AI Copilot Studio API is running", "docs": "/docs"}

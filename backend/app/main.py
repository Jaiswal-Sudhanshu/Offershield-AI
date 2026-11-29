from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response
from app.core.config import settings
from app.core.database import Base, engine
from app.api.v1 import auth, offers, consents, fraud, admin, companies, notifications
from app.seed_data import seed_database

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB tables and seed synthetic demo data on start
    Base.metadata.create_all(bind=engine)
    seed_database()
    yield

app = FastAPI(
    title="OfferShield AI — Recruitment Trust & Verification Engine",
    description="Deterministic recruitment verification, duplicate document intelligence, consent-based compensation privacy, and accountable fraud registry.",
    version="1.0.0",
    lifespan=lifespan
)

# OWASP Security Headers Middleware
app.add_middleware(SecurityHeadersMiddleware)

# GZip Compression for efficient bandwidth utilization
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Enable CORS for local Vite dev and production frontends
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API v1 Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(offers.router, prefix=settings.API_V1_STR)
app.include_router(consents.router, prefix=settings.API_V1_STR)
app.include_router(fraud.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(companies.router, prefix=settings.API_V1_STR)
app.include_router(notifications.router, prefix=settings.API_V1_STR)

@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "OfferShield AI API",
        "version": "1.0.0",
        "timestamp": "2026-11-29T10:30:00Z"
    }

@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to OfferShield AI — Every Offer Deserves to Be Trusted.",
        "documentation": "/docs",
        "health": "/api/health"
    }

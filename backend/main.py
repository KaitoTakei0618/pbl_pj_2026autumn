import os

from fastapi import (
    Depends,
    FastAPI,
    HTTPException,
)

from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from sqlmodel import Session

from database import get_session

from routers import (
    auth,
    records,
    memos,
    attachments,
    users,
    shares,
)


# 環境変数からCORSの許可オリジンを取得
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000"
    ).split(",")
    if origin.strip()
]


app = FastAPI(
    root_path=os.getenv("API_ROOT_PATH", ""),
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=[
        "GET",
        "POST",
        "PATCH",
        "DELETE",
    ],
    allow_headers=[
        "Authorization",
        "Content-Type",
    ],
)


# APIルーターの登録
app.include_router(auth.router)
app.include_router(records.router)
app.include_router(memos.router)
app.include_router(attachments.router)
app.include_router(users.router)
app.include_router(shares.router)


@app.get("/")
def root():

    return {
        "message": "Hello FastAPI"
    }


@app.get("/db-check")
def db_check(
    session: Session = Depends(get_session),
):

    try:

        result = session.exec(
            text("SELECT 1")
        ).scalar_one()

        return {
            "status": "ok",
            "result": result,
        }

    except SQLAlchemyError:

        raise HTTPException(
            status_code=503,
            detail="Database connection failed",
        )
from typing import Any

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, EmailStr, Field

from app.config import settings
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


class SignUpRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    display_name: str = Field(min_length=1, max_length=50)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


def ensure_supabase_is_configured() -> None:
    if not settings.supabase_url or not settings.supabase_publishable_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Supabase Auth has not been configured yet.")


def user_payload(user: dict[str, Any]) -> dict[str, Any]:
    metadata = user.get("user_metadata") or {}
    return {"id": user["id"], "email": user["email"], "display_name": metadata.get("display_name") or user["email"]}


def extract_user(data: dict[str, Any]) -> dict[str, Any]:
    """Accept both the AuthResponse wrapper and the direct User response."""
    user = data.get("user") or data
    if not user.get("id") or not user.get("email"):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Supabase returned an unexpected authentication response.")
    return user


def set_session_cookies(response: Response, session: dict[str, Any]) -> None:
    common = {"httponly": True, "secure": settings.cookie_secure, "samesite": "lax", "path": "/"}
    response.set_cookie("access_token", session["access_token"], max_age=session.get("expires_in"), **common)
    response.set_cookie("refresh_token", session["refresh_token"], max_age=60 * 60 * 24 * 30, **common)


async def supabase_request(method: str, path: str, payload: dict[str, Any] | None = None) -> httpx.Response:
    ensure_supabase_is_configured()
    async with httpx.AsyncClient(timeout=10) as client:
        return await client.request(method, f"{settings.supabase_url}{path}", headers={"apikey": settings.supabase_publishable_key}, json=payload)


def raise_supabase_error(response: httpx.Response) -> None:
    detail = response.json().get("msg") or response.json().get("message") or "Authentication failed."
    raise HTTPException(status_code=response.status_code, detail=detail)


@router.post("/signup", status_code=status.HTTP_201_CREATED)
async def signup(payload: SignUpRequest, response: Response) -> dict[str, Any]:
    supabase_response = await supabase_request("POST", "/auth/v1/signup", {"email": payload.email, "password": payload.password, "data": {"display_name": payload.display_name}})
    if supabase_response.status_code >= 400:
        raise_supabase_error(supabase_response)
    data = supabase_response.json()
    session = data.get("session")
    if session:
        set_session_cookies(response, session)
    return {"user": user_payload(extract_user(data)), "requires_email_confirmation": session is None}


@router.post("/login")
async def login(payload: LoginRequest, response: Response) -> dict[str, Any]:
    supabase_response = await supabase_request("POST", "/auth/v1/token?grant_type=password", {"email": payload.email, "password": payload.password})
    if supabase_response.status_code >= 400:
        raise_supabase_error(supabase_response)
    session = supabase_response.json()
    set_session_cookies(response, session)
    return {"user": user_payload(extract_user(session))}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> Response:
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return response


@router.get("/me")
async def me(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"user": user_payload(user)}

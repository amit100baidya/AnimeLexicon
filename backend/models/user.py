"""
backend/models/user.py
======================
Pydantic schemas for user auth and profile data.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Literal
from datetime import datetime


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    username: str = Field(..., min_length=2, max_length=32)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    username: str


class UserProfile(BaseModel):
    id: str
    email: Optional[str] = None
    username: str
    avatar_color: str = "#e91e63"
    created_at: Optional[datetime] = None


class WatchlistEntry(BaseModel):
    anime_id: int
    anime_name: str
    status: Literal["watching", "completed", "planned"] = "planned"
    score: Optional[float] = None
    genres: Optional[str] = None
    image_url: Optional[str] = None


class WatchlistAdd(BaseModel):
    anime_id: int
    anime_name: str
    status: Literal["watching", "completed", "planned"] = "planned"
    score: Optional[float] = None
    genres: Optional[str] = None
    image_url: Optional[str] = None


class RatingCreate(BaseModel):
    anime_id: int
    rating: float = Field(..., ge=1.0, le=10.0)


class UserStats(BaseModel):
    watching: int = 0
    completed: int = 0
    planned: int = 0
    favourites: int = 0
    ratings_given: int = 0

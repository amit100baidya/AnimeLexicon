"""
backend/routers/chat.py
========================
Endpoints for AI Assistant NLP Chat, Global Community Chat, and Direct User Messaging
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone
import os
import sys
import uuid

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

router = APIRouter(prefix="/api/chat", tags=["Chat & Messaging"])
security = HTTPBearer(auto_error=False)

# ── AI Assistant Chatbot instance ─────────────────────────────────────────────
_chatbot_instance = None

def get_chatbot():
    global _chatbot_instance
    if _chatbot_instance is None:
        try:
            from backend.services.anime_service import get_dataframe
            from nlp_chat import AnimeChatBot
            df = get_dataframe()
            _chatbot_instance = AnimeChatBot(df)
        except Exception as e:
            print(f"[ChatRouter] Failed to initialize AnimeChatBot: {e}")
            _chatbot_instance = None
    return _chatbot_instance


class AssistantRequest(BaseModel):
    message: str


class ChatMessageCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)


class ChatMessage(BaseModel):
    id: str
    user: str
    user_color: str
    text: str
    created_at: str


GLOBAL_MESSAGES: List[ChatMessage] = [
    ChatMessage(id="1", user="LeviCaptain", user_color="#e91e63", text="Welcome everyone to AnimeLexicon Global Chat!", created_at="16:00"),
    ChatMessage(id="2", user="GojoSatoru_Real", user_color="#06b6d4", text="What is your favorite anime release of the year?", created_at="16:05"),
]


@router.post("/assistant")
def chat_with_assistant(req: AssistantRequest):
    """Conversational NLP Anime Assistant powered by TF-IDF & Entity Extraction."""
    bot = get_chatbot()
    if bot is None:
        raise HTTPException(status_code=500, detail="AI Assistant service unavailable")

    try:
        reply_text, recs_df = bot.chat(req.message)
        recs_list = []
        if recs_df is not None and not recs_df.empty:
            from backend.services.recommender_service import _rec_row_to_dict
            from backend.services.anime_service import get_dataframe
            df = get_dataframe()
            recs_list = [_rec_row_to_dict(r, df) for _, r in recs_df.iterrows()]

        return {
            "reply": reply_text,
            "recommendations": recs_list,
            "count": len(recs_list)
        }
    except Exception as e:
        print(f"[ChatRouter] Assistant error: {e}")
        raise HTTPException(status_code=500, detail=f"AI Assistant error: {str(e)}")


@router.get("/global", response_model=List[ChatMessage])
def get_global_messages():
    """Retrieve global community chat history."""
    return GLOBAL_MESSAGES


@router.post("/global", response_model=ChatMessage)
def post_global_message(
    msg: ChatMessageCreate,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
):
    """Post a new message to the global community chat (authenticated)."""
    if not credentials:
        raise HTTPException(status_code=401, detail="Must be logged in to post in global chat")
    from backend.routers.users import _decode_token
    payload = _decode_token(credentials.credentials)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Not authenticated")

    entry = ChatMessage(
        id=str(uuid.uuid4()),
        user=str(payload.get("username") or "Member"),
        user_color="#e91e63",
        text=msg.text.strip(),
        created_at=datetime.now(timezone.utc).strftime("%H:%M UTC"),
    )
    GLOBAL_MESSAGES.append(entry)
    return entry


from datetime import datetime, timedelta, timezone
import jwt
from pwdlib import PasswordHash
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.config import settings
from app.db import get_db
from app.models import User
ph = PasswordHash.recommended()
oauth = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
def hashpw(p): return ph.hash(p)
def checkpw(p, h): return ph.verify(p, h)
def token(uid):
    exp = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_minutes)
    return jwt.encode({"sub": str(uid), "exp": exp}, settings.jwt_secret, algorithm="HS256")
def userdep(t: str = Depends(oauth), db: Session = Depends(get_db)):
    try: uid = int(jwt.decode(t, settings.jwt_secret, algorithms=["HS256"])["sub"])
    except Exception: raise HTTPException(401, "Invalid token")
    user = db.get(User, uid)
    if not user: raise HTTPException(401, "User not found")
    return user

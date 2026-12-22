import hashlib
import os
import uuid
from pathlib import Path
from typing import Tuple

import httpx
from fastapi import HTTPException

from app.core.config import settings
from app.core.security import create_document_download_token
from app.utils.validators import sanitize_filename


class StorageService:
    """
    Stores documents privately in Supabase Storage bucket `petition-documents`.
    Never uses public URLs. Generates time-limited signed URLs for authorized users.
    Falls back to a private local directory only when Supabase credentials are unset (dev).
    """

    def __init__(self):
        self.bucket = settings.SUPABASE_STORAGE_BUCKET
        self.local_root = Path(settings.LOCAL_STORAGE_DIR).resolve()

    def _ensure_local_root(self):
        self.local_root.mkdir(parents=True, exist_ok=True)

    def upload_bytes(self, petition_id: str, original_filename: str, content_type: str, data: bytes) -> Tuple[str, str]:
        safe_name = sanitize_filename(original_filename)
        storage_path = f"petitions/{petition_id}/{uuid.uuid4().hex}_{safe_name}"
        checksum = hashlib.sha256(data).hexdigest()

        if settings.supabase_storage_configured:
            url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{self.bucket}/{storage_path}"
            headers = {
                "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                "Content-Type": content_type or "application/octet-stream",
                "x-upsert": "false",
            }
            resp = httpx.post(url, headers=headers, content=data, timeout=30.0)
            if resp.status_code not in (200, 201):
                raise HTTPException(
                    status_code=502,
                    detail=f"Supabase Storage upload failed ({resp.status_code}): {resp.text[:200]}",
                )
            return storage_path, checksum

        # Private local storage fallback (dev / offline mode)
        self._ensure_local_root()
        target_path = (self.local_root / storage_path).resolve()
        if not str(target_path).startswith(str(self.local_root)):
            raise HTTPException(status_code=400, detail="Invalid storage path")
        target_path.parent.mkdir(parents=True, exist_ok=True)
        with open(target_path, "wb") as f:
            f.write(data)
        return storage_path, checksum

    def read_local_bytes(self, storage_path: str) -> bytes:
        target_path = (self.local_root / storage_path).resolve()
        if not str(target_path).startswith(str(self.local_root)) or not target_path.exists():
            raise HTTPException(status_code=404, detail="Stored document not found")
        return target_path.read_bytes()

    def create_signed_url(self, document_id: str, storage_path: str, user_id: str, expires_seconds: int = 300) -> str:
        if settings.supabase_storage_configured:
            url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/sign/{self.bucket}/{storage_path}"
            headers = {
                "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                "Content-Type": "application/json",
            }
            resp = httpx.post(url, headers=headers, json={"expiresIn": expires_seconds}, timeout=15.0)
            if resp.status_code == 200:
                signed_rel = resp.json().get("signedURL")
                if signed_rel:
                    return f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1{signed_rel}"

        # Signed download endpoint backed by short-lived JWT token
        token = create_document_download_token(document_id=document_id, user_id=user_id, expires_seconds=expires_seconds)
        return f"{settings.API_PREFIX}/documents/{document_id}/download?token={token}"

    def delete_object(self, storage_path: str) -> None:
        if settings.supabase_storage_configured:
            url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{self.bucket}/{storage_path}"
            headers = {
                "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
            }
            try:
                httpx.delete(url, headers=headers, timeout=15.0)
            except Exception:
                pass
            return
        target_path = (self.local_root / storage_path).resolve()
        if str(target_path).startswith(str(self.local_root)) and target_path.exists():
            os.remove(target_path)


storage_service = StorageService()

import re
from fastapi import HTTPException, status

ALLOWED_EXTENSIONS = {"pdf", "jpg", "jpeg", "png", "docx"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/jpg",
    "image/png",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

MOBILE_PATTERN = re.compile(r"^[6-9]\d{9}$")


def validate_mobile(mobile: str) -> str:
    cleaned = re.sub(r"[\s\-+]", "", mobile or "")
    if cleaned.startswith("91") and len(cleaned) == 12:
        cleaned = cleaned[2:]
    if not cleaned.isdigit() or len(cleaned) < 8 or len(cleaned) > 12:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid mobile number format. Expected 10-digit Indian mobile number.",
        )
    return cleaned


def validate_upload_file(filename: str, content_type: str, size_bytes: int, max_mb: int = 15) -> str:
    if not filename or "." not in filename:
        raise HTTPException(status_code=400, detail="File must have a valid extension.")
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '.{ext}'. Allowed: PDF, JPG, JPEG, PNG, DOCX.",
        )
    mime = (content_type or "").lower()
    if mime and mime not in ALLOWED_MIME_TYPES and mime != "application/octet-stream":
        raise HTTPException(
            status_code=400,
            detail=f"Invalid MIME type '{content_type}'. Allowed: PDF, JPEG, PNG, DOCX.",
        )
    max_bytes = max_mb * 1024 * 1024
    if size_bytes <= 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if size_bytes > max_bytes:
        raise HTTPException(status_code=400, detail=f"File exceeds maximum size limit of {max_mb} MB.")
    return ext


def sanitize_filename(filename: str) -> str:
    base = filename.replace("\\", "/").split("/")[-1]
    return re.sub(r"[^a-zA-Z0-9._-]", "_", base)[:150]

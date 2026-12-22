from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.core.audit import log_audit
from app.core.config import settings
from app.core.database import get_db
from app.core.permissions import apply_petition_scope, can_access_petition
from app.core.security import decode_document_download_token, get_current_user
from app.models.auth import User
from app.models.petition import Petition, PetitionDocument
from app.services.storage_service import storage_service
from app.utils.validators import sanitize_filename, validate_upload_file

router = APIRouter(prefix="/documents", tags=["Documents"])

ALLOWED_DOC_TYPES = {
    "ORIGINAL_PETITION",
    "SUPPORTING_DOCUMENT",
    "FIELD_VERIFICATION_PHOTO",
    "FIELD_VERIFICATION_REPORT",
    "ACTION_TAKEN_REPORT",
    "RESOLUTION_EVIDENCE",
    "OTHER",
}


@router.get("")
def list_documents(
    petition_id: Optional[str] = Query(None),
    document_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scoped_ids = [p.id for p in apply_petition_scope(db.query(Petition).filter(Petition.deleted_at.is_(None)), current_user).all()]
    if not scoped_ids:
        return []
    q = db.query(PetitionDocument).filter(
        PetitionDocument.deleted_at.is_(None),
        PetitionDocument.petition_id.in_(scoped_ids),
    )
    if petition_id:
        q = q.filter(PetitionDocument.petition_id == petition_id)
    if document_type:
        q = q.filter(PetitionDocument.document_type == document_type)

    docs = q.order_by(desc(PetitionDocument.created_at)).limit(200).all()
    out = []
    for d in docs:
        pet = db.query(Petition).filter(Petition.id == d.petition_id).first()
        out.append({
            "id": d.id,
            "petition_id": d.petition_id,
            "reference_no": pet.reference_no if pet else None,
            "document_type": d.document_type,
            "file_name": d.file_name,
            "mime_type": d.mime_type,
            "file_size_bytes": d.file_size_bytes,
            "description": d.description,
            "uploaded_by": d.uploader.full_name if d.uploader else None,
            "created_at": d.created_at.isoformat(),
            "signed_url": storage_service.create_signed_url(d.id, d.storage_path, current_user.id),
        })
    return out


@router.post("/upload", status_code=201)
async def upload_document(
    request: Request,
    petition_id: str = Form(...),
    document_type: str = Form("ORIGINAL_PETITION"),
    description: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    petition = db.query(Petition).filter(Petition.id == petition_id, Petition.deleted_at.is_(None)).first()
    if not petition:
        raise HTTPException(status_code=404, detail="Petition not found")
    if not can_access_petition(current_user, petition):
        raise HTTPException(status_code=403, detail="Access denied")
    if document_type not in ALLOWED_DOC_TYPES:
        raise HTTPException(status_code=400, detail="Invalid document category")

    data = await file.read()
    validate_upload_file(file.filename or "", file.content_type or "", len(data), settings.MAX_UPLOAD_SIZE_MB)

    storage_path, checksum = storage_service.upload_bytes(
        petition_id=petition.id,
        original_filename=file.filename or "document.pdf",
        content_type=file.content_type or "application/octet-stream",
        data=data,
    )

    doc = PetitionDocument(
        petition_id=petition.id,
        document_type=document_type,
        file_name=sanitize_filename(file.filename or "document"),
        storage_bucket=settings.SUPABASE_STORAGE_BUCKET,
        storage_path=storage_path,
        mime_type=file.content_type or "application/octet-stream",
        file_size_bytes=len(data),
        checksum_sha256=checksum,
        description=description,
        uploaded_by=current_user.id,
        is_demo=petition.is_demo,
    )
    db.add(doc)
    db.flush()

    log_audit(
        db, action="DOCUMENT_UPLOADED", entity_type="petition_document", user=current_user,
        entity_id=doc.id, petition_id=petition.id,
        new_value={"file_name": doc.file_name, "type": document_type, "size": len(data)},
        request=request, is_demo=petition.is_demo,
    )
    db.commit()
    return {
        "id": doc.id,
        "file_name": doc.file_name,
        "document_type": doc.document_type,
        "signed_url": storage_service.create_signed_url(doc.id, doc.storage_path, current_user.id),
    }


@router.get("/{document_id}/signed-url")
def get_signed_url(
    document_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(PetitionDocument).filter(PetitionDocument.id == document_id, PetitionDocument.deleted_at.is_(None)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    petition = db.query(Petition).filter(Petition.id == doc.petition_id).first()
    if not petition or not can_access_petition(current_user, petition):
        raise HTTPException(status_code=403, detail="Access denied")

    log_audit(
        db, action="DOCUMENT_VIEWED", entity_type="petition_document", user=current_user,
        entity_id=doc.id, petition_id=doc.petition_id,
        new_value={"file_name": doc.file_name}, request=request,
    )
    db.commit()
    return {
        "id": doc.id,
        "file_name": doc.file_name,
        "mime_type": doc.mime_type,
        "signed_url": storage_service.create_signed_url(doc.id, doc.storage_path, current_user.id),
    }


@router.get("/{document_id}/download")
def download_document_signed(
    document_id: str,
    token: str = Query(...),
    db: Session = Depends(get_db),
):
    payload = decode_document_download_token(token)
    if payload.get("doc_id") != document_id:
        raise HTTPException(status_code=403, detail="Token mismatch")
    doc = db.query(PetitionDocument).filter(PetitionDocument.id == document_id, PetitionDocument.deleted_at.is_(None)).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    raw = storage_service.read_local_bytes(doc.storage_path)
    return Response(
        content=raw,
        media_type=doc.mime_type,
        headers={"Content-Disposition": f'inline; filename="{doc.file_name}"'},
    )

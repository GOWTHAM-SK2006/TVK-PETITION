from datetime import datetime, timezone
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.petition import Petition, PetitionRefCounter


def generate_reference_no(db: Session, prefix: str = "TVK") -> str:
    """Thread-safe reference number generator producing TVK-2026-00001."""
    year = datetime.now(timezone.utc).year
    if not settings.is_sqlite:
        result = db.execute(text("SELECT generate_petition_reference(:yr)"), {"yr": year}).scalar()
        if result:
            return str(result)

    counter = db.query(PetitionRefCounter).filter(PetitionRefCounter.year == year).first()
    if not counter:
        counter = PetitionRefCounter(year=year, last_value=1)
        db.add(counter)
        db.flush()
    else:
        counter.last_value += 1
        db.flush()

    candidate = f"{prefix}-{year}-{counter.last_value:05d}"
    while db.query(Petition.id).filter(Petition.reference_no == candidate).first():
        counter.last_value += 1
        candidate = f"{prefix}-{year}-{counter.last_value:05d}"
    db.flush()
    return candidate

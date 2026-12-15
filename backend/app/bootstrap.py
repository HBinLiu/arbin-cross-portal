from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Staff
from app.security.passwords import hash_password
from app.services.ids import new_id


def ensure_bootstrap_superadmin(db: Session) -> None:
    settings = get_settings()
    email = settings.bootstrap_superadmin_email.lower()
    existing = db.query(Staff).filter(Staff.email == email).first()
    if existing:
        return
    db.add(
        Staff(
            id=new_id(),
            email=email,
            password_hash=hash_password(settings.bootstrap_superadmin_password),
            role="super_admin",
        )
    )
    db.commit()
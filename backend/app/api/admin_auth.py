from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Staff, StaffSiteScope
from app.schemas.common import MeStaffOut, StaffLoginIn, TokenOut
from app.security.deps import get_current_staff
from app.security.passwords import verify_password
from app.security.tokens import create_access_token

router = APIRouter(prefix="/admin", tags=["admin-auth"])


@router.post("/login", response_model=TokenOut)
def staff_login(body: StaffLoginIn, db: Session = Depends(get_db)) -> TokenOut:
    staff = db.query(Staff).filter(Staff.email == body.email.lower()).first()
    if not staff or not verify_password(body.password, staff.password_hash):
        raise HTTPException(status_code=401, detail="invalid credentials")
    actor = "staff_superadmin" if staff.is_super_admin else "staff"
    token = create_access_token(subject=staff.id, actor=actor)
    return TokenOut(access_token=token)


@router.get("/me", response_model=MeStaffOut)
def staff_me(staff: Staff = Depends(get_current_staff), db: Session = Depends(get_db)) -> MeStaffOut:
    if staff.is_super_admin:
        scopes = ["*"]
    else:
        scopes = [s.site_id for s in db.query(StaffSiteScope).filter(StaffSiteScope.staff_id == staff.id).all()]
    return MeStaffOut(
        id=staff.id,
        email=staff.email,
        role=staff.role,
        permissions=sorted(staff.permissions()),
        site_scopes=scopes,
    )
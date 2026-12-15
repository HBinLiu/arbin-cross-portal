from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Admin, AdminSiteScope
from app.schemas.common import AdminLoginIn, MeAdminOut, TokenOut
from app.security.deps import get_current_admin
from app.security.passwords import verify_password
from app.security.tokens import create_access_token

router = APIRouter(prefix="/admin", tags=["admin-auth"])


@router.post("/login", response_model=TokenOut)
def admin_login(body: AdminLoginIn, db: Session = Depends(get_db)) -> TokenOut:
    admin = db.query(Admin).filter(Admin.email == body.email.lower()).first()
    if not admin or not verify_password(body.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="invalid credentials")
    actor = "admin_superadmin" if admin.is_super_admin else "admin"
    token = create_access_token(subject=admin.id, actor=actor)
    return TokenOut(access_token=token)


@router.get("/me", response_model=MeAdminOut)
def admin_me(admin: Admin = Depends(get_current_admin), db: Session = Depends(get_db)) -> MeAdminOut:
    if admin.is_super_admin:
        scopes = ["*"]
    else:
        scopes = [
            s.site_id for s in db.query(AdminSiteScope).filter(AdminSiteScope.admin_id == admin.id).all()
        ]
    return MeAdminOut(
        id=admin.id,
        email=admin.email,
        role=admin.role,
        permissions=sorted(admin.permissions()),
        site_scopes=scopes,
    )

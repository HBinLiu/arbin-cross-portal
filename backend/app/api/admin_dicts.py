from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import DictItem, DictType, Admin
from app.security.deps import get_current_admin, require_permission
from app.services.ids import new_id

router = APIRouter(prefix="/admin/dicts", tags=["admin-dicts"])


class DictTypeOut(BaseModel):
    id: str
    code: str
    name: str
    description: str
    status: str

    model_config = {"from_attributes": True}


class DictItemOut(BaseModel):
    id: str
    type_code: str
    value: str
    label: str
    sort: int
    status: str
    remark: str

    model_config = {"from_attributes": True}


class DictOptionOut(BaseModel):
    label: str
    value: str


class DictTypeCreateIn(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    name: str
    description: str = ""


class DictItemCreateIn(BaseModel):
    value: str = Field(min_length=1, max_length=64)
    label: str
    sort: int = 0
    remark: str = ""


class DictTypeUpdateIn(BaseModel):
    name: str | None = None
    description: str | None = None
    status: str | None = None


class DictItemUpdateIn(BaseModel):
    label: str | None = None
    sort: int | None = None
    status: str | None = None
    remark: str | None = None


def _apply_status(row: DictType | DictItem, status: str | None) -> None:
    if status is None:
        return
    if status not in {"active", "disabled"}:
        raise HTTPException(status_code=400, detail="invalid status")
    row.status = status


@router.get("/{code}/options", response_model=list[DictOptionOut])
def list_dict_options(
    code: str,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(get_current_admin),
) -> list[DictOptionOut]:
    """表单下拉：仅返回启用项。"""
    dtype = db.query(DictType).filter(DictType.code == code, DictType.status == "active").first()
    if not dtype:
        return []
    items = (
        db.query(DictItem)
        .filter(DictItem.type_code == code, DictItem.status == "active")
        .order_by(DictItem.sort.asc(), DictItem.value.asc())
        .all()
    )
    return [DictOptionOut(label=i.label, value=i.value) for i in items]


@router.get("", response_model=list[DictTypeOut])
def list_dict_types(
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("dict.manage")),
) -> list[DictType]:
    return db.query(DictType).order_by(DictType.code.asc()).all()


@router.get("/{code}/items", response_model=list[DictItemOut])
def list_dict_items(
    code: str,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("dict.manage")),
) -> list[DictItem]:
    return (
        db.query(DictItem)
        .filter(DictItem.type_code == code)
        .order_by(DictItem.sort.asc(), DictItem.value.asc())
        .all()
    )


@router.post("/types", response_model=DictTypeOut)
def create_dict_type(
    body: DictTypeCreateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("dict.manage")),
) -> DictType:
    code = body.code.strip()
    if db.query(DictType).filter(DictType.code == code).first():
        raise HTTPException(status_code=409, detail="dict type code taken")
    row = DictType(id=new_id(), code=code, name=body.name, description=body.description or "")
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/types/{type_id}", response_model=DictTypeOut)
def update_dict_type(
    type_id: str,
    body: DictTypeUpdateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("dict.manage")),
) -> DictType:
    row = db.get(DictType, type_id)
    if not row:
        raise HTTPException(status_code=404, detail="dict type not found")
    if body.name is not None:
        row.name = body.name
    if body.description is not None:
        row.description = body.description
    _apply_status(row, body.status)
    db.commit()
    db.refresh(row)
    return row


@router.post("/{code}/items", response_model=DictItemOut)
def create_dict_item(
    code: str,
    body: DictItemCreateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("dict.manage")),
) -> DictItem:
    if not db.query(DictType).filter(DictType.code == code).first():
        raise HTTPException(status_code=404, detail="dict type not found")
    value = body.value.strip()
    if db.query(DictItem).filter(DictItem.type_code == code, DictItem.value == value).first():
        raise HTTPException(status_code=409, detail="dict item value taken")
    row = DictItem(
        id=new_id(),
        type_code=code,
        value=value,
        label=body.label,
        sort=body.sort,
        remark=body.remark or "",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/items/{item_id}", response_model=DictItemOut)
def update_dict_item(
    item_id: str,
    body: DictItemUpdateIn,
    db: Session = Depends(get_db),
    _admin: Admin = Depends(require_permission("dict.manage")),
) -> DictItem:
    row = db.get(DictItem, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="dict item not found")
    if body.label is not None:
        row.label = body.label
    if body.sort is not None:
        row.sort = body.sort
    _apply_status(row, body.status)
    if body.remark is not None:
        row.remark = body.remark
    db.commit()
    db.refresh(row)
    return row

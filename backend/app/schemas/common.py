from pydantic import BaseModel, EmailStr, Field


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class StaffLoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class SiteUserRegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class SiteUserLoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class SiteCreateIn(BaseModel):
    slug: str = Field(min_length=2, max_length=64)
    name: str
    app_type: str = "tool"


class SiteOut(BaseModel):
    id: str
    slug: str
    name: str
    app_type: str
    status: str

    model_config = {"from_attributes": True}


class DomainBindIn(BaseModel):
    host: str
    is_primary: bool = True


class PlanCreateIn(BaseModel):
    name: str
    period: str  # month|quarter|year
    price_cents: int = Field(ge=0)
    currency: str = "CNY"


class CreditPackCreateIn(BaseModel):
    name: str
    credits: int = Field(gt=0)
    price_cents: int = Field(ge=0)
    currency: str = "CNY"


class OrderCreateIn(BaseModel):
    sku_type: str  # subscription|credit_pack
    sku_id: str


class MeStaffOut(BaseModel):
    id: str
    email: str
    role: str
    permissions: list[str]
    site_scopes: list[str]  # ["*"] for super admin
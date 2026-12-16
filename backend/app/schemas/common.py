from pydantic import BaseModel, ConfigDict, EmailStr, Field


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class AdminLoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class SiteUserRegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class SiteUserLoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class SiteBrandIn(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    brand_name: str | None = None
    logo_url: str | None = None
    favicon_url: str | None = None
    theme: dict | None = None
    # JSON 键仍为 copy；避免遮蔽 BaseModel.copy
    copy_i18n: dict | None = Field(default=None, alias="copy")
    locale_default: str | None = None  # en|zh|auto


class SiteCreateIn(BaseModel):
    slug: str = Field(min_length=2, max_length=64)
    name: str
    description: str = ""
    category: str = "tool"  # 字典 site_category
    tool_id: str = ""  # humanizer|detector|…
    hosts: list[str] = []
    brand: SiteBrandIn | None = None
    allow_credits_without_sub: bool | None = None


class SiteCloneIn(BaseModel):
    slug: str = Field(min_length=2, max_length=64)
    name: str
    description: str = ""
    hosts: list[str] = []
    brand: SiteBrandIn | None = None


class SiteDomainIn(BaseModel):
    host: str
    is_primary: bool = False


class SiteOut(BaseModel):
    id: str
    slug: str
    name: str
    description: str = ""
    category: str
    tool_id: str = ""
    status: str
    allow_credits_without_sub: bool = False

    model_config = {"from_attributes": True}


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


class MeAdminOut(BaseModel):
    id: str
    email: str
    role: str
    permissions: list[str]
    site_scopes: list[str]  # ["*"] for super admin
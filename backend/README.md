# backend

Python 中台 API（FastAPI）。仓库内**唯一**后端业务服务目录。

```bash
uv sync --all-extras
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
uv run pytest
```
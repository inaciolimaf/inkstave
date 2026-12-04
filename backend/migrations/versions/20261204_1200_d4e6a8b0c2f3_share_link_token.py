"""keep the raw token of an active share link so editors can copy it

Revision ID: d4e6a8b0c2f3
Revises: c3d5f7a9b1e2
Create Date: 2026-12-04 12:00:00.000000

"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d4e6a8b0c2f3"
down_revision: str | None = "c3d5f7a9b1e2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Nullable: links created before this revision never stored their token; rotating gives them one.
    op.add_column("project_share_links", sa.Column("token", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("project_share_links", "token")

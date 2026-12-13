"""Add Project Corner tables.

Revision ID: 0002_project_corner
Revises: 0001_initial
Create Date: 2026-12-13
"""
from typing import Sequence, Union

from alembic import op

from app import models  # noqa: F401
from app.database import Base

revision: str = "0002_project_corner"
down_revision: Union[str, None] = "0001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    Base.metadata.create_all(bind=op.get_bind())


def downgrade() -> None:
    op.drop_table("project_practice_messages")
    op.drop_table("project_practice_sessions")
    op.drop_table("projects")

"""Add stable ordering to project practice messages.

Revision ID: 0003_project_message_sequence
Revises: 0002_project_corner
Create Date: 2026-12-13
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_project_message_sequence"
down_revision: Union[str, None] = "0002_project_corner"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "project_practice_messages",
        sa.Column("sequence", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("project_practice_messages", "sequence")

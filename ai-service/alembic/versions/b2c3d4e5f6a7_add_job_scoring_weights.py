"""add_job_scoring_weights

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-06-27 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("jobs", sa.Column("weight_technical", sa.Float(), nullable=False, server_default="0.4"))
    op.add_column("jobs", sa.Column("weight_communication", sa.Float(), nullable=False, server_default="0.3"))
    op.add_column("jobs", sa.Column("weight_experience", sa.Float(), nullable=False, server_default="0.3"))


def downgrade() -> None:
    op.drop_column("jobs", "weight_experience")
    op.drop_column("jobs", "weight_communication")
    op.drop_column("jobs", "weight_technical")

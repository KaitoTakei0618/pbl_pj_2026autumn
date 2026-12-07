"""Add user avatar path

Revision ID: a448c9eff430
Revises: a54d700a029e
Create Date: 2026-12-07 04:14:54.087177

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel


# revision identifiers, used by Alembic.
revision: str = 'a448c9eff430'
down_revision: Union[str, Sequence[str], None] = 'a54d700a029e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    op.add_column(
        'users',
        sa.Column(
            'avatar_path',
            sqlmodel.sql.sqltypes.AutoString(),
            nullable=True,
        ),
    )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_column(
        'users',
        'avatar_path',
    )
from datetime import datetime, timezone
from sqlalchemy import DateTime
from sqlalchemy import Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    customer_id: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
        index=True,
    )

    contract: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    tenure: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    monthly_charges: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    internet_service: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )


class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    contract: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    tenure: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    monthly_charges: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    internet_service: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    churn_probability: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    predicted_churn: Mapped[bool] = mapped_column(
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


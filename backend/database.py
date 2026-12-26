"""Supabase PostgreSQL database configuration and SQLAlchemy ORM models.

Reads DATABASE_URL securely from the project-root .env file without ever
hardcoding, logging, or exposing credentials.
"""

from datetime import datetime, timezone
import os
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

from dotenv import load_dotenv
from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    create_engine,
    text,
)
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    Session,
    mapped_column,
    relationship,
    sessionmaker,
)

# Load .env from the project root (not inside backend/), preserving existing env vars.
PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env")


def _normalize_database_url(raw_url: str) -> tuple[str, dict[str, Any]]:
    """Convert standard postgres URLs to SQLAlchemy psycopg v3 format and enable SSL."""
    url = raw_url.strip()
    if not url:
        raise RuntimeError(
            "DATABASE_URL is not configured. Add your Supabase PostgreSQL DATABASE_URL "
            "to the project-root .env file."
        )

    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]
    elif not url.startswith("postgresql+psycopg://"):
        raise RuntimeError(
            "DATABASE_URL must be a PostgreSQL connection URL (postgresql://...)."
        )

    connect_args: dict[str, Any] = {}
    try:
        parsed = urlsplit(url)
    except ValueError as exc:
        raise RuntimeError(
            "DATABASE_URL in .env could not be parsed. Remove any literal square "
            "brackets [ ] around your database password (and URL-encode special "
            "characters like @, #, /, or ?)."
        ) from exc
    host = (parsed.hostname or "").lower()
    query = parsed.query.lower()
    # Supabase PostgreSQL requires SSL; add sslmode=require for remote hosts if omitted.
    if host not in ("localhost", "127.0.0.1", "::1") and "sslmode=" not in query:
        connect_args["sslmode"] = "require"

    return url, connect_args


DATABASE_URL, _CONNECT_ARGS = _normalize_database_url(os.getenv("DATABASE_URL", ""))

engine = create_engine(
    DATABASE_URL,
    connect_args=_CONNECT_ARGS,
    pool_pre_ping=True,
    future=True,
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
    future=True,
)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


class Customer(Base):
    """Registered customer accounts (never stores plain-text passwords)."""

    __tablename__ = "customers"

    user_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(512), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    addresses: Mapped[list["Address"]] = relationship(
        back_populates="customer",
        cascade="all, delete-orphan",
    )
    cart_items: Mapped[list["CartItem"]] = relationship(
        back_populates="customer",
        cascade="all, delete-orphan",
    )
    orders: Mapped[list["Order"]] = relationship(
        back_populates="customer",
        cascade="all, delete-orphan",
    )


class Address(Base):
    """Saved delivery addresses belonging to an individual customer."""

    __tablename__ = "addresses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("customers.user_id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    house_number: Mapped[str] = mapped_column(String(100), nullable=False)
    street: Mapped[str] = mapped_column(String(255), nullable=False)
    area: Mapped[str] = mapped_column(String(200), nullable=False)
    landmark: Mapped[str | None] = mapped_column(String(200), nullable=True)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    pin_code: Mapped[str] = mapped_column(String(10), nullable=False)
    address_type: Mapped[str] = mapped_column(String(20), nullable=False, default="Home")
    is_default: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    customer: Mapped["Customer"] = relationship(back_populates="addresses")


class CartItem(Base):
    """Persistent cart rows associated with an individual customer."""

    __tablename__ = "carts"
    __table_args__ = (
        UniqueConstraint("customer_id", "dish_id", name="uq_carts_customer_dish"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("customers.user_id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    dish_id: Mapped[str] = mapped_column(String(32), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    customer: Mapped["Customer"] = relationship(back_populates="cart_items")


class Order(Base):
    """Persistent order headers belonging to an individual customer."""

    __tablename__ = "orders"

    order_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    customer_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("customers.user_id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="placed")
    item_count: Mapped[int] = mapped_column(Integer, nullable=False)
    subtotal: Mapped[int] = mapped_column(Integer, nullable=False)
    total: Mapped[int] = mapped_column(Integer, nullable=False)
    delivery_address_snapshot: Mapped[str | None] = mapped_column(Text, nullable=True)
    contact_phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    payment_method: Mapped[str | None] = mapped_column(String(50), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    customer: Mapped["Customer"] = relationship(back_populates="orders")
    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
    )


class OrderItem(Base):
    """Persistent line items for each placed order (price/name snapshot)."""

    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("orders.order_id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    dish_id: Mapped[str] = mapped_column(String(32), nullable=False)
    dish_name: Mapped[str] = mapped_column(String(255), nullable=False)
    restaurant_id: Mapped[str] = mapped_column(String(32), nullable=False)
    restaurant_name: Mapped[str] = mapped_column(String(255), nullable=False)
    unit_price: Mapped[int] = mapped_column(Integer, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    line_total: Mapped[int] = mapped_column(Integer, nullable=False)

    order: Mapped["Order"] = relationship(back_populates="items")


def init_db() -> None:
    """Create tables and apply safe backward-compatible column additions."""
    Base.metadata.create_all(bind=engine)
    # Safe idempotent migrations so existing customers/orders are never dropped.
    migrations = [
        "ALTER TABLE customers ADD COLUMN IF NOT EXISTS phone VARCHAR(20)",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address_snapshot TEXT",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(20)",
        "ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50)",
    ]
    with engine.begin() as conn:
        for stmt in migrations:
            conn.execute(text(stmt))


def get_session() -> Session:
    """Create a new SQLAlchemy session for a single database operation."""
    return SessionLocal()


def check_db_connection() -> bool:
    """Run a lightweight SELECT 1 connectivity check without exposing credentials."""
    with engine.connect() as conn:
        result = conn.execute(text("SELECT 1")).scalar()
        return result == 1

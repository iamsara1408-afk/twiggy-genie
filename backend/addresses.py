"""PostgreSQL-backed delivery address management for Twiggy Genie.

All address operations are strictly scoped to the authenticated customer_id.
"""

from datetime import datetime, timezone
import re
from typing import Any, Optional

from sqlalchemy import select, update

from database import Address, get_session

ALLOWED_ADDRESS_TYPES = {"Home", "Work", "Other"}


class AddressNotFoundError(Exception):
    """Raised when an address does not exist or does not belong to the customer."""


class InvalidAddressError(Exception):
    """Raised when address fields fail backend validation."""


def normalize_indian_phone(raw_phone: str) -> str:
    """Validate and normalize an Indian mobile number to '+91XXXXXXXXXX'."""
    digits = re.sub(r"[\s\-()]+", "", raw_phone.strip())
    if digits.startswith("+91"):
        digits = digits[3:]
    elif digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    elif digits.startswith("0") and len(digits) == 11:
        digits = digits[1:]

    if not re.fullmatch(r"[6-9]\d{9}", digits):
        raise InvalidAddressError(
            "Please enter a valid 10-digit Indian mobile number (+91)."
        )
    return f"+91{digits}"


def _serialize_address(address: Address) -> dict[str, Any]:
    return {
        "id": address.id,
        "user_id": address.customer_id,
        "full_name": address.full_name,
        "phone": address.phone,
        "house_number": address.house_number,
        "street": address.street,
        "area": address.area,
        "landmark": address.landmark or "",
        "city": address.city,
        "state": address.state,
        "pin_code": address.pin_code,
        "address_type": address.address_type,
        "is_default": address.is_default,
        "created_at": address.created_at.isoformat()
        if isinstance(address.created_at, datetime)
        else str(address.created_at),
    }


def _validate_address_fields(
    *,
    full_name: str,
    phone: str,
    house_number: str,
    street: str,
    area: str,
    landmark: Optional[str],
    city: str,
    state: str,
    pin_code: str,
    address_type: str,
) -> dict[str, Any]:
    clean_name = full_name.strip()
    clean_house = house_number.strip()
    clean_street = street.strip()
    clean_area = area.strip()
    clean_landmark = landmark.strip() if landmark else None
    clean_city = city.strip()
    clean_state = state.strip()
    clean_pin = pin_code.strip()
    clean_type = address_type.strip().capitalize()

    if not clean_name:
        raise InvalidAddressError("Full name is required.")
    clean_phone = normalize_indian_phone(phone)
    if not clean_house:
        raise InvalidAddressError("House/flat number is required.")
    if not clean_street:
        raise InvalidAddressError("Building/street name is required.")
    if not clean_area:
        raise InvalidAddressError("Area/locality is required.")
    if not clean_city:
        raise InvalidAddressError("City is required.")
    if not clean_state:
        raise InvalidAddressError("State is required.")
    if not re.fullmatch(r"\d{6}", clean_pin):
        raise InvalidAddressError("PIN code must be exactly 6 digits.")
    if clean_type not in ALLOWED_ADDRESS_TYPES:
        raise InvalidAddressError("Address type must be Home, Work, or Other.")

    return {
        "full_name": clean_name,
        "phone": clean_phone,
        "house_number": clean_house,
        "street": clean_street,
        "area": clean_area,
        "landmark": clean_landmark,
        "city": clean_city,
        "state": clean_state,
        "pin_code": clean_pin,
        "address_type": clean_type,
    }


def list_addresses(customer_id: str) -> list[dict[str, Any]]:
    """Return all saved addresses for the authenticated customer (default first)."""
    with get_session() as db:
        rows = db.scalars(
            select(Address)
            .where(Address.customer_id == customer_id)
            .order_by(Address.is_default.desc(), Address.created_at.desc())
        ).all()
        return [_serialize_address(row) for row in rows]


def get_address(customer_id: str, address_id: int) -> dict[str, Any]:
    """Return a single address only if it exists and belongs to customer_id."""
    with get_session() as db:
        row = db.scalar(
            select(Address).where(
                Address.id == address_id,
                Address.customer_id == customer_id,
            )
        )
        if row is None:
            raise AddressNotFoundError(f"Address '{address_id}' not found.")
        return _serialize_address(row)


def create_address(
    customer_id: str,
    *,
    full_name: str,
    phone: str,
    house_number: str,
    street: str,
    area: str,
    landmark: Optional[str] = None,
    city: str,
    state: str,
    pin_code: str,
    address_type: str = "Home",
    is_default: bool = False,
) -> dict[str, Any]:
    """Create a saved delivery address for the authenticated customer."""
    fields = _validate_address_fields(
        full_name=full_name,
        phone=phone,
        house_number=house_number,
        street=street,
        area=area,
        landmark=landmark,
        city=city,
        state=state,
        pin_code=pin_code,
        address_type=address_type,
    )
    now = datetime.now(timezone.utc)
    with get_session() as db:
        existing_count = db.scalars(
            select(Address.id).where(Address.customer_id == customer_id)
        ).all()
        make_default = bool(is_default) or len(existing_count) == 0

        if make_default:
            db.execute(
                update(Address)
                .where(Address.customer_id == customer_id)
                .values(is_default=False)
            )

        row = Address(
            customer_id=customer_id,
            is_default=make_default,
            created_at=now,
            updated_at=now,
            **fields,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return _serialize_address(row)


def update_address(
    customer_id: str,
    address_id: int,
    *,
    full_name: str,
    phone: str,
    house_number: str,
    street: str,
    area: str,
    landmark: Optional[str] = None,
    city: str,
    state: str,
    pin_code: str,
    address_type: str = "Home",
    is_default: Optional[bool] = None,
) -> dict[str, Any]:
    """Update an existing address owned by customer_id."""
    fields = _validate_address_fields(
        full_name=full_name,
        phone=phone,
        house_number=house_number,
        street=street,
        area=area,
        landmark=landmark,
        city=city,
        state=state,
        pin_code=pin_code,
        address_type=address_type,
    )
    with get_session() as db:
        row = db.scalar(
            select(Address).where(
                Address.id == address_id,
                Address.customer_id == customer_id,
            )
        )
        if row is None:
            raise AddressNotFoundError(f"Address '{address_id}' not found.")

        if is_default is True:
            db.execute(
                update(Address)
                .where(Address.customer_id == customer_id)
                .values(is_default=False)
            )
            row.is_default = True
        elif is_default is False:
            row.is_default = False

        for key, value in fields.items():
            setattr(row, key, value)
        row.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(row)
        return _serialize_address(row)


def set_default_address(customer_id: str, address_id: int) -> dict[str, Any]:
    """Mark one of the customer's addresses as the default delivery address."""
    with get_session() as db:
        row = db.scalar(
            select(Address).where(
                Address.id == address_id,
                Address.customer_id == customer_id,
            )
        )
        if row is None:
            raise AddressNotFoundError(f"Address '{address_id}' not found.")

        db.execute(
            update(Address)
            .where(Address.customer_id == customer_id)
            .values(is_default=False)
        )
        row.is_default = True
        row.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(row)
        return _serialize_address(row)


def delete_address(customer_id: str, address_id: int) -> dict[str, Any]:
    """Delete an address owned by customer_id (promoting another if it was default)."""
    with get_session() as db:
        row = db.scalar(
            select(Address).where(
                Address.id == address_id,
                Address.customer_id == customer_id,
            )
        )
        if row is None:
            raise AddressNotFoundError(f"Address '{address_id}' not found.")

        was_default = row.is_default
        db.delete(row)
        db.flush()

        if was_default:
            fallback = db.scalar(
                select(Address)
                .where(Address.customer_id == customer_id)
                .order_by(Address.created_at.desc())
            )
            if fallback is not None:
                fallback.is_default = True

        db.commit()
        return {"deleted": True, "address_id": address_id}

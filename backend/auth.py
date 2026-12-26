"""PostgreSQL-backed user authentication with scrypt password hashing and HS256 JWT tokens.

Reads TWIGGY_SECRET_KEY (and DATABASE_URL via database.py) from the project-root .env file.
Never stores plain-text passwords or exposes password hashes in public profiles.
"""

import base64
from datetime import datetime, timezone
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import time
from typing import Any, Optional
import uuid

from dotenv import load_dotenv
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from database import Customer, get_session

PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env")

# SHA-256 digests of revoked JWTs so logout invalidates tokens without storing raw tokens.
_revoked_token_hashes: set[str] = set()

# Token signing secret: read from environment variable when provided,
# otherwise generate a strong random secret for this development server session.
_SECRET_KEY = os.getenv("TWIGGY_SECRET_KEY") or secrets.token_urlsafe(32)
TOKEN_EXPIRE_SECONDS = 3600  # 1 hour

# scrypt parameters (balanced for security and responsiveness in development).
_SCRYPT_N = 2**14
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_DKLEN = 32


class UserAlreadyExistsError(Exception):
    """Raised when attempting to register with an email that is already in use."""


class InvalidCredentialsError(Exception):
    """Raised when login email or password is incorrect."""


class InvalidTokenError(Exception):
    """Raised when a bearer token is missing, invalid, tampered with, or expired."""


class InvalidUserInputError(Exception):
    """Raised when registration input fails basic validation."""


def _normalize_email(email: str) -> str:
    clean_email = email.strip().lower()
    if (
        not clean_email
        or " " in clean_email
        or clean_email.count("@") != 1
        or "." not in clean_email.split("@", 1)[1]
    ):
        raise InvalidUserInputError("Please provide a valid email address.")
    local, domain = clean_email.split("@", 1)
    if not local or domain.startswith(".") or domain.endswith("."):
        raise InvalidUserInputError("Please provide a valid email address.")
    return clean_email


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(encoded: str) -> bytes:
    padding = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode((encoded + padding).encode("ascii"))


def _normalize_phone(phone: Optional[str]) -> Optional[str]:
    if phone is None or not phone.strip():
        return None
    digits = re.sub(r"[\s\-()]+", "", phone.strip())
    if digits.startswith("+91"):
        digits = digits[3:]
    elif digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    elif digits.startswith("0") and len(digits) == 11:
        digits = digits[1:]
    if not re.fullmatch(r"[6-9]\d{9}", digits):
        raise InvalidUserInputError(
            "Please enter a valid 10-digit Indian mobile number (+91)."
        )
    return f"+91{digits}"


def _public_customer_profile(customer: Customer) -> dict[str, Any]:
    """Return customer fields safe to expose in API responses (never password_hash)."""
    created_at = customer.created_at
    return {
        "user_id": customer.user_id,
        "name": customer.name,
        "email": customer.email,
        "phone": customer.phone or "",
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else str(created_at),
    }


def hash_password(password: str) -> str:
    """Hash a password using scrypt with a unique random salt."""
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=_SCRYPT_DKLEN,
    )
    return f"scrypt${salt.hex()}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored scrypt hash in constant time."""
    try:
        algorithm, salt_hex, hash_hex = stored_hash.split("$")
        if algorithm != "scrypt":
            return False
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except ValueError:
        return False

    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=len(expected),
    )
    return hmac.compare_digest(derived, expected)


def _generate_unique_user_id() -> str:
    return f"USR-{uuid.uuid4().hex[:10].upper()}"


def register_user(
    name: str,
    email: str,
    password: str,
    phone: Optional[str] = None,
) -> dict[str, Any]:
    """Register a new customer in PostgreSQL with a securely hashed password."""
    clean_name = name.strip()
    if not clean_name:
        raise InvalidUserInputError("Name cannot be empty.")

    clean_email = _normalize_email(email)
    clean_phone = _normalize_phone(phone)
    if len(password) < 8:
        raise InvalidUserInputError("Password must be at least 8 characters long.")

    with get_session() as db:
        existing = db.scalar(select(Customer).where(Customer.email == clean_email))
        if existing is not None:
            raise UserAlreadyExistsError(
                f"An account with email '{clean_email}' already exists."
            )

        customer = Customer(
            user_id=_generate_unique_user_id(),
            name=clean_name,
            email=clean_email,
            phone=clean_phone,
            password_hash=hash_password(password),
            created_at=datetime.now(timezone.utc),
        )
        db.add(customer)
        try:
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise UserAlreadyExistsError(
                f"An account with email '{clean_email}' already exists."
            ) from exc

        return _public_customer_profile(customer)


def authenticate_user(email: str, password: str) -> dict[str, Any]:
    """Verify login credentials against the customers table and return public profile."""
    try:
        clean_email = _normalize_email(email)
    except InvalidUserInputError as exc:
        raise InvalidCredentialsError("Invalid email or password.") from exc

    with get_session() as db:
        customer = db.scalar(select(Customer).where(Customer.email == clean_email))
        if customer is None or not verify_password(password, customer.password_hash):
            raise InvalidCredentialsError("Invalid email or password.")
        return _public_customer_profile(customer)


def create_access_token(user_id: str, expires_in: int = TOKEN_EXPIRE_SECONDS) -> str:
    """Create a signed HS256 JWT containing user_id ('sub'), 'iat', and 'exp'."""
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": user_id,
        "iat": now,
        "exp": now + expires_in,
    }

    header_b64 = _b64url_encode(
        json.dumps(header, separators=(",", ":"), sort_keys=True).encode("utf-8")
    )
    payload_b64 = _b64url_encode(
        json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    )
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(
        _SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256
    ).digest()
    signature_b64 = _b64url_encode(signature)
    return f"{header_b64}.{payload_b64}.{signature_b64}"


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def revoke_access_token(token: str) -> None:
    """Revoke a JWT on logout by storing only its SHA-256 digest in memory."""
    _revoked_token_hashes.add(_hash_token(token))


def verify_access_token(token: str) -> dict[str, Any]:
    """Verify an HS256 JWT signature, revocation status, expiration, and DB user."""
    if _hash_token(token) in _revoked_token_hashes:
        raise InvalidTokenError("Session has been logged out. Please sign in again.")

    parts = token.split(".")
    if len(parts) != 3:
        raise InvalidTokenError("Invalid authentication token format.")

    header_b64, payload_b64, signature_b64 = parts
    try:
        header = json.loads(_b64url_decode(header_b64).decode("utf-8"))
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        provided_signature = _b64url_decode(signature_b64)
    except (ValueError, UnicodeDecodeError) as exc:
        raise InvalidTokenError("Invalid authentication token.") from exc

    if not isinstance(header, dict) or header.get("alg") != "HS256":
        raise InvalidTokenError("Unsupported token algorithm.")

    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_signature = hmac.new(
        _SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256
    ).digest()
    if not hmac.compare_digest(provided_signature, expected_signature):
        raise InvalidTokenError("Invalid authentication token signature.")

    exp = payload.get("exp")
    if not isinstance(exp, (int, float)) or time.time() >= exp:
        raise InvalidTokenError("Authentication token has expired.")

    user_id = payload.get("sub")
    if not isinstance(user_id, str) or not user_id:
        raise InvalidTokenError("Authentication token user not found.")

    with get_session() as db:
        customer = db.get(Customer, user_id)
        if customer is None:
            raise InvalidTokenError("Authentication token user not found.")
        return _public_customer_profile(customer)

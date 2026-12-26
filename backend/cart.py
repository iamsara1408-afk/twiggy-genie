"""PostgreSQL-backed per-user cart management for Twiggy Genie.

Stores each customer's cart items persistently in the Supabase `carts` table
while reusing `data_loader.py` for authoritative dish prices and open status.
"""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import delete, select

from data_loader import get_all_dishes, get_all_restaurants
from database import CartItem, get_session


class DishNotFoundError(Exception):
    """Raised when a dish ID does not exist in the dataset."""


class CartItemNotFoundError(Exception):
    """Raised when trying to update or remove a dish that is not in the cart."""


class RestaurantClosedError(Exception):
    """Raised when trying to add a dish from a closed restaurant (is_open: false)."""


class InvalidQuantityError(Exception):
    """Raised when a quantity is not a positive whole number."""


def _validate_user_id(user_id: str) -> str:
    if not isinstance(user_id, str) or not user_id.strip():
        raise ValueError("user_id must be a non-empty string.")
    return user_id.strip()


def _validate_quantity(quantity: int) -> None:
    if not isinstance(quantity, int) or isinstance(quantity, bool) or quantity < 1:
        raise InvalidQuantityError("Quantity must be a positive integer (>= 1).")


def _get_dish_and_restaurant(dish_id: str) -> tuple[dict[str, Any], dict[str, Any]]:
    """Look up a dish and its parent restaurant using the existing data loader."""
    clean_id = dish_id.strip()
    dishes_by_id = {dish["id"]: dish for dish in get_all_dishes()}
    dish = dishes_by_id.get(clean_id)
    if dish is None:
        raise DishNotFoundError(f"Dish '{dish_id}' not found.")

    restaurants_by_id = {
        restaurant["id"]: restaurant for restaurant in get_all_restaurants()
    }
    restaurant = restaurants_by_id.get(dish["restaurant_id"])
    if restaurant is None:
        raise DishNotFoundError(
            f"Restaurant '{dish['restaurant_id']}' for dish '{dish_id}' not found."
        )

    return dish, restaurant


def get_cart(user_id: str) -> dict[str, Any]:
    """Return a customer's persistent cart items with calculated subtotal and total."""
    clean_user_id = _validate_user_id(user_id)
    dishes_by_id = {dish["id"]: dish for dish in get_all_dishes()}
    restaurants_by_id = {
        restaurant["id"]: restaurant for restaurant in get_all_restaurants()
    }

    with get_session() as db:
        rows = db.scalars(
            select(CartItem)
            .where(CartItem.customer_id == clean_user_id)
            .order_by(CartItem.id.asc())
        ).all()

    items: list[dict[str, Any]] = []
    subtotal = 0
    item_count = 0

    for row in rows:
        dish = dishes_by_id.get(row.dish_id)
        if dish is None:
            raise DishNotFoundError(f"Dish '{row.dish_id}' not found.")
        restaurant = restaurants_by_id.get(dish["restaurant_id"])
        if restaurant is None:
            raise DishNotFoundError(
                f"Restaurant '{dish['restaurant_id']}' for dish '{row.dish_id}' not found."
            )
        unit_price = dish["price"]
        line_total = unit_price * row.quantity

        subtotal += line_total
        item_count += row.quantity

        items.append(
            {
                "dish_id": dish["id"],
                "name": dish["name"],
                "restaurant_id": restaurant["id"],
                "restaurant_name": restaurant["name"],
                "unit_price": unit_price,
                "quantity": row.quantity,
                "line_total": line_total,
            }
        )

    # No taxes, delivery fees, or discounts are defined in the README, so total == subtotal.
    return {
        "items": items,
        "item_count": item_count,
        "subtotal": subtotal,
        "total": subtotal,
    }


def add_to_cart(user_id: str, dish_id: str, quantity: int = 1) -> dict[str, Any]:
    """Add a dish to the customer's persistent cart (or increase quantity if present)."""
    clean_user_id = _validate_user_id(user_id)
    _validate_quantity(quantity)
    dish, restaurant = _get_dish_and_restaurant(dish_id)

    if not restaurant["is_open"]:
        raise RestaurantClosedError(
            f"Cannot add '{dish['name']}' because '{restaurant['name']}' "
            f"({restaurant['id']}) is currently closed."
        )

    canonical_id = dish["id"]
    now = datetime.now(timezone.utc)
    with get_session() as db:
        row = db.scalar(
            select(CartItem).where(
                CartItem.customer_id == clean_user_id,
                CartItem.dish_id == canonical_id,
            )
        )
        if row is None:
            db.add(
                CartItem(
                    customer_id=clean_user_id,
                    dish_id=canonical_id,
                    quantity=quantity,
                    updated_at=now,
                )
            )
        else:
            row.quantity += quantity
            row.updated_at = now
        db.commit()

    return get_cart(clean_user_id)


def update_cart_item(user_id: str, dish_id: str, quantity: int) -> dict[str, Any]:
    """Set a new quantity for a dish already in the customer's persistent cart."""
    clean_user_id = _validate_user_id(user_id)
    _validate_quantity(quantity)
    clean_id = dish_id.strip()

    with get_session() as db:
        row = db.scalar(
            select(CartItem).where(
                CartItem.customer_id == clean_user_id,
                CartItem.dish_id == clean_id,
            )
        )
        if row is None:
            raise CartItemNotFoundError(f"Dish '{dish_id}' is not in the cart.")

        dish, restaurant = _get_dish_and_restaurant(clean_id)
        if not restaurant["is_open"]:
            raise RestaurantClosedError(
                f"Cannot update '{dish['name']}' because '{restaurant['name']}' "
                f"({restaurant['id']}) is currently closed."
            )

        row.quantity = quantity
        row.updated_at = datetime.now(timezone.utc)
        db.commit()

    return get_cart(clean_user_id)


def remove_from_cart(user_id: str, dish_id: str) -> dict[str, Any]:
    """Remove a single dish from the customer's persistent cart."""
    clean_user_id = _validate_user_id(user_id)
    clean_id = dish_id.strip()

    with get_session() as db:
        row = db.scalar(
            select(CartItem).where(
                CartItem.customer_id == clean_user_id,
                CartItem.dish_id == clean_id,
            )
        )
        if row is None:
            raise CartItemNotFoundError(f"Dish '{dish_id}' is not in the cart.")

        db.delete(row)
        db.commit()

    return get_cart(clean_user_id)


def clear_cart(user_id: str) -> dict[str, Any]:
    """Remove all items from the customer's persistent cart."""
    clean_user_id = _validate_user_id(user_id)

    with get_session() as db:
        db.execute(delete(CartItem).where(CartItem.customer_id == clean_user_id))
        db.commit()

    return get_cart(clean_user_id)

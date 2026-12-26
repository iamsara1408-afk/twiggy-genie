"""PostgreSQL-backed per-user order management for Twiggy Genie (no payments).

Stores order headers in `orders` and line items in `order_items` inside Supabase
PostgreSQL, clearing the customer's persistent `carts` rows atomically on checkout.
"""

from datetime import datetime, timezone
import json
from typing import Any, Optional
import uuid

from sqlalchemy import delete, select
from sqlalchemy.orm import selectinload

from cart import (
    DishNotFoundError,
    RestaurantClosedError,
    get_cart,
)
from data_loader import get_all_dishes, get_all_restaurants
from database import CartItem, Order, OrderItem, get_session

# Orders above this amount (in rupees) require a second explicit confirmation.
HIGH_VALUE_ORDER_THRESHOLD = 2000


class EmptyCartError(Exception):
    """Raised when trying to preview or place an order with an empty cart."""


class OrderNotFoundError(Exception):
    """Raised when an order ID does not exist or does not belong to the user."""


class OrderNotConfirmedError(Exception):
    """Raised when attempting to place an order without explicit confirmation."""


class SecondConfirmationRequiredError(Exception):
    """Raised when an order exceeding ₹2,000 lacks a second explicit confirmation."""


class OrderAlreadyCancelledError(Exception):
    """Raised when attempting to cancel an order that is already cancelled."""


def _generate_unique_order_id() -> str:
    """Generate a unique order ID like 'ORD-A1B2C3D4E5'."""
    return f"ORD-{uuid.uuid4().hex[:10].upper()}"


def _serialize_order(order: Order) -> dict[str, Any]:
    address_data = None
    if order.delivery_address_snapshot:
        try:
            address_data = json.loads(order.delivery_address_snapshot)
        except ValueError:
            address_data = None

    return {
        "order_id": order.order_id,
        "user_id": order.customer_id,
        "status": order.status,
        "delivery_address": address_data,
        "contact_phone": order.contact_phone or "",
        "payment_method": order.payment_method or "Cash on Delivery",
        "created_at": order.created_at.isoformat()
        if isinstance(order.created_at, datetime)
        else str(order.created_at),
        "cancelled_at": order.cancelled_at.isoformat()
        if isinstance(order.cancelled_at, datetime)
        else None,
        "items": [
            {
                "dish_id": item.dish_id,
                "name": item.dish_name,
                "restaurant_id": item.restaurant_id,
                "restaurant_name": item.restaurant_name,
                "unit_price": item.unit_price,
                "quantity": item.quantity,
                "line_total": item.line_total,
            }
            for item in order.items
        ],
        "item_count": order.item_count,
        "subtotal": order.subtotal,
        "total": order.total,
    }


def _build_validated_order_snapshot(user_id: str) -> dict[str, Any]:
    """Validate the user's current cart against the datasets and return a snapshot."""
    cart_data = get_cart(user_id)
    if not cart_data["items"]:
        raise EmptyCartError("Cannot preview or place an order with an empty cart.")

    dishes_by_id = {dish["id"]: dish for dish in get_all_dishes()}
    restaurants_by_id = {
        restaurant["id"]: restaurant for restaurant in get_all_restaurants()
    }

    items: list[dict[str, Any]] = []
    subtotal = 0
    item_count = 0

    for cart_item in cart_data["items"]:
        dish_id = cart_item["dish_id"]
        quantity = cart_item["quantity"]

        dish = dishes_by_id.get(dish_id)
        if dish is None:
            raise DishNotFoundError(f"Dish '{dish_id}' not found.")

        restaurant = restaurants_by_id.get(dish["restaurant_id"])
        if restaurant is None:
            raise DishNotFoundError(
                f"Restaurant '{dish['restaurant_id']}' for dish '{dish_id}' not found."
            )

        if not restaurant["is_open"]:
            raise RestaurantClosedError(
                f"Cannot order '{dish['name']}' because '{restaurant['name']}' "
                f"({restaurant['id']}) is currently closed."
            )

        unit_price = dish["price"]
        line_total = unit_price * quantity
        subtotal += line_total
        item_count += quantity

        items.append(
            {
                "dish_id": dish["id"],
                "name": dish["name"],
                "restaurant_id": restaurant["id"],
                "restaurant_name": restaurant["name"],
                "unit_price": unit_price,
                "quantity": quantity,
                "line_total": line_total,
            }
        )

    # No taxes, delivery charges, or discounts are invented, so total == subtotal.
    return {
        "items": items,
        "item_count": item_count,
        "subtotal": subtotal,
        "total": subtotal,
    }


def preview_order(user_id: str) -> dict[str, Any]:
    """Preview the user's current cart without placing an order or clearing the cart."""
    snapshot = _build_validated_order_snapshot(user_id)
    return {
        "status": "preview",
        "confirmation_required": True,
        "second_confirmation_required": snapshot["total"] > HIGH_VALUE_ORDER_THRESHOLD,
        "items": snapshot["items"],
        "item_count": snapshot["item_count"],
        "subtotal": snapshot["subtotal"],
        "total": snapshot["total"],
    }


def place_order(
    user_id: str,
    confirmed: bool,
    second_confirmed: bool = False,
    delivery_address: Optional[dict[str, Any]] = None,
    contact_phone: Optional[str] = None,
    payment_method: str = "Cash on Delivery",
) -> dict[str, Any]:
    """Place an order atomically in PostgreSQL after explicit confirmation(s)."""
    if confirmed is not True:
        raise OrderNotConfirmedError(
            "Order placement requires explicit confirmation (confirmed=true)."
        )

    snapshot = _build_validated_order_snapshot(user_id)
    if (
        snapshot["total"] > HIGH_VALUE_ORDER_THRESHOLD
        and second_confirmed is not True
    ):
        raise SecondConfirmationRequiredError(
            f"Order total ₹{snapshot['total']} exceeds ₹{HIGH_VALUE_ORDER_THRESHOLD} "
            "and requires a second explicit confirmation (second_confirmed=true)."
        )

    order_id = _generate_unique_order_id()
    created_at = datetime.now(timezone.utc)
    address_snapshot = (
        json.dumps(delivery_address, ensure_ascii=False)
        if delivery_address is not None
        else None
    )

    order = Order(
        order_id=order_id,
        customer_id=user_id,
        status="placed",
        item_count=snapshot["item_count"],
        subtotal=snapshot["subtotal"],
        total=snapshot["total"],
        delivery_address_snapshot=address_snapshot,
        contact_phone=contact_phone,
        payment_method=payment_method or "Cash on Delivery",
        created_at=created_at,
        cancelled_at=None,
    )
    for item in snapshot["items"]:
        order.items.append(
            OrderItem(
                dish_id=item["dish_id"],
                dish_name=item["name"],
                restaurant_id=item["restaurant_id"],
                restaurant_name=item["restaurant_name"],
                unit_price=item["unit_price"],
                quantity=item["quantity"],
                line_total=item["line_total"],
            )
        )

    with get_session() as db:
        db.add(order)
        db.execute(delete(CartItem).where(CartItem.customer_id == user_id))
        db.commit()
        return _serialize_order(order)


def get_all_orders(user_id: str) -> list[dict[str, Any]]:
    """Return all persistent orders belonging to the given customer."""
    with get_session() as db:
        rows = db.scalars(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.customer_id == user_id)
            .order_by(Order.created_at.asc())
        ).all()
        return [_serialize_order(order) for order in rows]


def get_order(user_id: str, order_id: str) -> dict[str, Any]:
    """Return a single order only if it exists AND belongs to user_id."""
    clean_id = order_id.strip()
    with get_session() as db:
        order = db.scalar(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.order_id == clean_id, Order.customer_id == user_id)
        )
        if order is None:
            # Same error whether missing or owned by another user.
            raise OrderNotFoundError(f"Order '{order_id}' not found.")
        return _serialize_order(order)


def get_order_status(user_id: str, order_id: str) -> dict[str, Any]:
    """Return tracking status information for a specific order owned by the user."""
    order = get_order(user_id, order_id)
    return {
        "order_id": order["order_id"],
        "status": order["status"],
        "created_at": order["created_at"],
        "cancelled_at": order["cancelled_at"],
    }


def cancel_order(user_id: str, order_id: str) -> dict[str, Any]:
    """Cancel an existing order owned by the user if not already cancelled."""
    clean_id = order_id.strip()
    with get_session() as db:
        order = db.scalar(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.order_id == clean_id, Order.customer_id == user_id)
        )
        if order is None:
            raise OrderNotFoundError(f"Order '{order_id}' not found.")

        if order.status == "cancelled":
            raise OrderAlreadyCancelledError(f"Order '{order_id}' is already cancelled.")

        order.status = "cancelled"
        order.cancelled_at = datetime.now(timezone.utc)
        db.commit()
        return _serialize_order(order)

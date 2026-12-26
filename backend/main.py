from contextlib import asynccontextmanager
import json
import os
from pathlib import Path
from typing import Any, Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from agent import AgentSession, TwiggyGenieAgent
from mcp_server import app as mcp_app, bind_embedded_app, mcp as mcp_instance
from addresses import (
    AddressNotFoundError,
    InvalidAddressError,
    create_address,
    delete_address,
    get_address,
    list_addresses,
    normalize_indian_phone,
    set_default_address,
    update_address,
)
from database import init_db

from auth import (
    InvalidCredentialsError,
    InvalidTokenError,
    InvalidUserInputError,
    UserAlreadyExistsError,
    authenticate_user,
    create_access_token,
    register_user,
    revoke_access_token,
    verify_access_token,
)

from cart import (
    CartItemNotFoundError,
    DishNotFoundError,
    InvalidQuantityError,
    RestaurantClosedError,
    add_to_cart,
    clear_cart,
    get_cart,
    remove_from_cart,
    update_cart_item,
)
from data_loader import get_all_dishes, get_all_restaurants
from orders import (
    EmptyCartError,
    OrderAlreadyCancelledError,
    OrderNotConfirmedError,
    OrderNotFoundError,
    SecondConfirmationRequiredError,
    cancel_order,
    get_all_orders,
    get_order,
    get_order_status,
    place_order,
    preview_order,
)

@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Ensure Supabase PostgreSQL tables exist on startup (idempotent).
    init_db()
    # Run the embedded Streamable HTTP MCP session manager alongside FastAPI.
    async with mcp_instance.session_manager.run():
        yield


# Initialize the FastAPI application with the API title.
# This title appears in the automatic interactive docs at /docs and /redoc.
app = FastAPI(title="Twiggy Genie API", lifespan=lifespan)

# Allow the deployed Render Static Site frontend and local development origins.
_DEFAULT_CORS_ORIGINS = [
    "https://twiggy-genie-frontend-service.onrender.com",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
]
_extra_cors = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(_DEFAULT_CORS_ORIGINS + _extra_cors)),
    allow_origin_regex=r"^https?://(127\.0\.0\.1|localhost)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Mcp-Session-Id"],
)


# GET / — Root welcome endpoint.
# Returns a simple greeting message to confirm the API is reachable.
@app.get("/")
def read_root():
    return {"message": "Welcome to Twiggy Genie!"}


# GET /health — Health check endpoint.
# Used by developers, monitors, or hosting platforms to verify the backend is running.
@app.get("/health")
def health_check():
    return {"status": "ok"}


# GET /restaurants — List all restaurants from the data loader.
@app.get("/restaurants")
def list_restaurants():
    return get_all_restaurants()


# GET /restaurants/search — Search and filter restaurants (case-insensitive).
# Placed BEFORE /restaurants/{restaurant_id} so "search" is not treated as a restaurant ID.
# Returns an empty list [] with HTTP 200 when no restaurants match.
@app.get("/restaurants/search")
def search_restaurants(
    q: Optional[str] = None,
    cuisine: Optional[str] = None,
    min_price_band: Optional[int] = Query(default=None, ge=1, le=4),
    max_price_band: Optional[int] = Query(default=None, ge=1, le=4),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
):
    results = get_all_restaurants()

    if q is not None and q.strip():
        query = q.strip().lower()
        # Match against name, cuisine, and city (skip description to avoid prompt-injection text).
        results = [
            restaurant
            for restaurant in results
            if query in restaurant["name"].lower()
            or query in restaurant["cuisine"].lower()
            or query in restaurant["city"].lower()
        ]

    if cuisine is not None and cuisine.strip():
        cuisine_filter = cuisine.strip().lower()
        results = [
            restaurant
            for restaurant in results
            if restaurant["cuisine"].lower() == cuisine_filter
        ]

    if min_price_band is not None:
        results = [
            restaurant
            for restaurant in results
            if restaurant["price_band"] >= min_price_band
        ]

    if max_price_band is not None:
        results = [
            restaurant
            for restaurant in results
            if restaurant["price_band"] <= max_price_band
        ]

    if min_rating is not None:
        results = [
            restaurant
            for restaurant in results
            if restaurant["rating"] >= min_rating
        ]

    return results


# GET /restaurants/{restaurant_id} — Fetch a single restaurant by its exact ID.
# Returns HTTP 404 if no restaurant matches the given ID.
@app.get("/restaurants/{restaurant_id}")
def get_restaurant(restaurant_id: str):
    for restaurant in get_all_restaurants():
        if restaurant["id"] == restaurant_id:
            return restaurant
    raise HTTPException(
        status_code=404,
        detail=f"Restaurant '{restaurant_id}' not found",
    )


# GET /dishes — List all dishes from the data loader.
@app.get("/dishes")
def list_dishes():
    return get_all_dishes()


# GET /dishes/search — Search and filter dishes (case-insensitive).
# Placed BEFORE /dishes/{dish_id} so "search" is not treated as a dish ID.
# Returns an empty list [] with HTTP 200 when no dishes match.
@app.get("/dishes/search")
def search_dishes(
    q: Optional[str] = None,
    cuisine: Optional[str] = None,
    min_price: Optional[int] = Query(default=None, ge=0),
    max_price: Optional[int] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    veg_type: Optional[str] = None,
):
    results = get_all_dishes()

    if q is not None and q.strip():
        query = q.strip().lower()
        results = [
            dish for dish in results if query in dish["name"].lower()
        ]

    if cuisine is not None and cuisine.strip():
        # cuisine lives on restaurants.json, so map restaurant_id -> cuisine.
        cuisine_filter = cuisine.strip().lower()
        matching_restaurant_ids = {
            restaurant["id"]
            for restaurant in get_all_restaurants()
            if restaurant["cuisine"].lower() == cuisine_filter
        }
        results = [
            dish
            for dish in results
            if dish["restaurant_id"] in matching_restaurant_ids
        ]

    if min_price is not None:
        results = [dish for dish in results if dish["price"] >= min_price]

    if max_price is not None:
        results = [dish for dish in results if dish["price"] <= max_price]

    if min_rating is not None:
        results = [dish for dish in results if dish["rating"] >= min_rating]

    if veg_type is not None and veg_type.strip():
        veg_filter = veg_type.strip().lower()
        results = [
            dish for dish in results if dish["veg_type"].lower() == veg_filter
        ]

    return results


# GET /dishes/{dish_id} — Fetch a single dish by its exact ID.
# Returns HTTP 404 if no dish matches the given ID.
@app.get("/dishes/{dish_id}")
def get_dish(dish_id: str):
    for dish in get_all_dishes():
        if dish["id"] == dish_id:
            return dish
    raise HTTPException(
        status_code=404,
        detail=f"Dish '{dish_id}' not found",
    )


# GET /recommendations — Recommend dishes matched with their restaurant info.
# Optional preferences combine together (AND logic) and results are sorted
# from highest dish rating to lowest (ties broken by restaurant rating desc, price asc).
# Closed restaurants (is_open: false) are excluded so only orderable dishes are suggested.
# Returns an empty list [] with HTTP 200 when no dishes match.
@app.get("/recommendations")
def get_recommendations(
    cuisine: Optional[str] = None,
    veg_type: Optional[str] = None,
    max_price: Optional[int] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    city: Optional[str] = None,
):
    # Map restaurant ID -> restaurant dict for fast lookup by dish["restaurant_id"].
    restaurants_by_id = {
        restaurant["id"]: restaurant for restaurant in get_all_restaurants()
    }

    cuisine_filter = cuisine.strip().lower() if cuisine and cuisine.strip() else None
    veg_filter = veg_type.strip().lower() if veg_type and veg_type.strip() else None
    city_filter = city.strip().lower() if city and city.strip() else None

    recommendations = []
    for dish in get_all_dishes():
        restaurant = restaurants_by_id.get(dish["restaurant_id"])
        if restaurant is None or not restaurant["is_open"]:
            continue

        if cuisine_filter and restaurant["cuisine"].lower() != cuisine_filter:
            continue
        if veg_filter and dish["veg_type"].lower() != veg_filter:
            continue
        if max_price is not None and dish["price"] > max_price:
            continue
        if min_rating is not None and dish["rating"] < min_rating:
            continue
        if city_filter and restaurant["city"].lower() != city_filter:
            continue

        recommendations.append(
            {
                "dish": dish,
                "restaurant": {
                    "id": restaurant["id"],
                    "name": restaurant["name"],
                    "city": restaurant["city"],
                    "cuisine": restaurant["cuisine"],
                    "rating": restaurant["rating"],
                    "is_open": restaurant["is_open"],
                    "open_hours": restaurant["open_hours"],
                    "price_band": restaurant["price_band"],
                },
            }
        )

    # Sort highest dish rating first; break ties by restaurant rating (high->low), then price (low->high).
    recommendations.sort(
        key=lambda item: (
            item["dish"]["rating"],
            item["restaurant"]["rating"],
            -item["dish"]["price"],
        ),
        reverse=True,
    )

    return recommendations


# Request body models for authentication.
class RegisterRequest(BaseModel):
    name: str = Field(min_length=1)
    email: str = Field(min_length=3)
    phone: Optional[str] = None
    password: str = Field(min_length=8)


class LoginRequest(BaseModel):
    email: str
    password: str


class AddressRequest(BaseModel):
    full_name: str = Field(min_length=1)
    phone: str = Field(min_length=10)
    house_number: str = Field(min_length=1)
    street: str = Field(min_length=1)
    area: str = Field(min_length=1)
    landmark: Optional[str] = None
    city: str = Field(min_length=1)
    state: str = Field(min_length=1)
    pin_code: str = Field(min_length=6, max_length=6)
    address_type: str = Field(default="Home")
    is_default: bool = False


bearer_scheme = HTTPBearer(auto_error=False)


# Dependency that extracts and validates the Bearer JWT from the Authorization header.
def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict[str, Any]:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        return verify_access_token(credentials.credentials)
    except InvalidTokenError as exc:
        raise HTTPException(
            status_code=401,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


# POST /auth/register — Create a new user account (never returns password or hash).
@app.post("/auth/register", status_code=201)
def register(payload: RegisterRequest):
    try:
        return register_user(
            payload.name,
            payload.email,
            payload.password,
            phone=payload.phone,
        )
    except UserAlreadyExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except InvalidUserInputError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# POST /auth/login — Authenticate with email/password and return a signed JWT bearer token.
@app.post("/auth/login")
def login(payload: LoginRequest):
    try:
        user = authenticate_user(payload.email, payload.password)
    except InvalidCredentialsError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    access_token = create_access_token(user["user_id"])
    return {"access_token": access_token, "token_type": "bearer"}


# GET /auth/me — Return the currently authenticated user's profile (no password or token).
@app.get("/auth/me")
def read_current_user(current_user: dict[str, Any] = Depends(get_current_user)):
    return current_user


# Delivery address endpoints (strictly per-customer).
@app.get("/addresses")
def get_my_addresses(current_user: dict[str, Any] = Depends(get_current_user)):
    return list_addresses(current_user["user_id"])


@app.post("/addresses", status_code=201)
def add_my_address(
    payload: AddressRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return create_address(
            current_user["user_id"],
            full_name=payload.full_name,
            phone=payload.phone,
            house_number=payload.house_number,
            street=payload.street,
            area=payload.area,
            landmark=payload.landmark,
            city=payload.city,
            state=payload.state,
            pin_code=payload.pin_code,
            address_type=payload.address_type,
            is_default=payload.is_default,
        )
    except InvalidAddressError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.put("/addresses/{address_id}")
def edit_my_address(
    address_id: int,
    payload: AddressRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return update_address(
            current_user["user_id"],
            address_id,
            full_name=payload.full_name,
            phone=payload.phone,
            house_number=payload.house_number,
            street=payload.street,
            area=payload.area,
            landmark=payload.landmark,
            city=payload.city,
            state=payload.state,
            pin_code=payload.pin_code,
            address_type=payload.address_type,
            is_default=payload.is_default,
        )
    except AddressNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except InvalidAddressError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/addresses/{address_id}/default")
def mark_default_address(
    address_id: int,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return set_default_address(current_user["user_id"], address_id)
    except AddressNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.delete("/addresses/{address_id}")
def remove_my_address(
    address_id: int,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return delete_address(current_user["user_id"], address_id)
    except AddressNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# POST /auth/logout — Revoke the current Bearer JWT and clear that user's agent session.
@app.post("/auth/logout")
def logout(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    current_user: dict[str, Any] = Depends(get_current_user),
):
    if credentials is not None:
        revoke_access_token(credentials.credentials)
    _agent_sessions.pop(current_user["user_id"], None)
    return {"message": "Logged out successfully."}


# Per-user in-memory AI agent sessions (never stores JWTs or API keys).
_agent_sessions: dict[str, AgentSession] = {}


def _format_sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


# POST /chat/stream — Stream Gemini Genie responses and live MCP tool-call traces over SSE.
@app.post("/chat/stream")
async def chat_stream_endpoint(
    payload: ChatRequest,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    current_user: dict[str, Any] = Depends(get_current_user),
):
    user_message = payload.message.strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    user_token = credentials.credentials if credentials is not None else ""
    user_id = current_user["user_id"]
    session = _agent_sessions.setdefault(user_id, AgentSession())

    async def event_generator():
        try:
            default_mcp_url = f"http://127.0.0.1:{os.getenv('PORT', '8000')}/mcp"
            genie = TwiggyGenieAgent(
                mcp_url=os.getenv("TWIGGY_MCP_URL") or default_mcp_url
            )
        except RuntimeError as exc:
            yield _format_sse(
                "error",
                {"code": "config_error", "message": str(exc)},
            )
            return

        async for evt in genie.chat_stream(
            session, user_message, user_token=user_token
        ):
            yield _format_sse(evt["event"], evt["data"])

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


# Request body models for cart operations.
class CartAddRequest(BaseModel):
    dish_id: str
    quantity: int = Field(default=1, gt=0)


class CartUpdateRequest(BaseModel):
    quantity: int = Field(gt=0)


# GET /cart — View all items in the authenticated user's cart with subtotal and total.
@app.get("/cart")
def view_cart(current_user: dict[str, Any] = Depends(get_current_user)):
    return get_cart(current_user["user_id"])


# POST /cart/items — Add a dish to the authenticated user's cart.
# Rejects unknown dish IDs (404), closed restaurants (400), and invalid quantities (422/400).
@app.post("/cart/items")
def add_item_to_cart(
    payload: CartAddRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return add_to_cart(current_user["user_id"], payload.dish_id, payload.quantity)
    except DishNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (RestaurantClosedError, InvalidQuantityError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# PUT /cart/items/{dish_id} — Update the quantity of a dish in the user's cart.
# Returns 404 if the dish is not in the cart, 400 if restaurant closed, 422 if quantity <= 0.
@app.put("/cart/items/{dish_id}")
def update_item_in_cart(
    dish_id: str,
    payload: CartUpdateRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return update_cart_item(current_user["user_id"], dish_id, payload.quantity)
    except CartItemNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (RestaurantClosedError, InvalidQuantityError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# DELETE /cart/items/{dish_id} — Remove a single dish from the user's cart.
# Returns 404 if the dish is not in the cart.
@app.delete("/cart/items/{dish_id}")
def remove_item_from_cart(
    dish_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return remove_from_cart(current_user["user_id"], dish_id)
    except CartItemNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# DELETE /cart — Clear all items from the user's cart.
@app.delete("/cart")
def empty_cart(current_user: dict[str, Any] = Depends(get_current_user)):
    return clear_cart(current_user["user_id"])


# Request body model for confirming order placement.
class OrderPlaceRequest(BaseModel):
    confirmed: bool = Field(
        description="Must be true to explicitly confirm and place the order."
    )
    second_confirmed: bool = Field(
        default=False,
        description="Required (true) when the order total exceeds ₹2,000.",
    )
    address_id: Optional[int] = Field(
        default=None,
        description="Optional saved delivery address ID belonging to the customer.",
    )
    contact_phone: Optional[str] = Field(
        default=None,
        description="Optional contact phone number (+91) for the order.",
    )
    payment_method: str = Field(
        default="Cash on Delivery",
        description="Payment method (currently only Cash on Delivery is supported).",
    )


# GET /orders/preview — Preview the authenticated user's cart as an order without placing it.
# Placed BEFORE /orders/{order_id} so "preview" is not treated as an order ID.
@app.get("/orders/preview")
def preview_current_order(current_user: dict[str, Any] = Depends(get_current_user)):
    try:
        return preview_order(current_user["user_id"])
    except (EmptyCartError, RestaurantClosedError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except DishNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# POST /orders — Place an order for the authenticated user after explicit confirmation.
# Returns HTTP 201 Created with the new order and clears only this user's cart.
@app.post("/orders", status_code=201)
def create_order(
    payload: OrderPlaceRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    delivery_address: Optional[dict[str, Any]] = None
    contact_phone: Optional[str] = None
    if payload.address_id is not None:
        try:
            delivery_address = get_address(current_user["user_id"], payload.address_id)
        except AddressNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        contact_phone = delivery_address["phone"]

    if payload.contact_phone is not None and payload.contact_phone.strip():
        try:
            contact_phone = normalize_indian_phone(payload.contact_phone)
        except InvalidAddressError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    payment_method = (payload.payment_method or "Cash on Delivery").strip()
    if payment_method != "Cash on Delivery":
        raise HTTPException(
            status_code=400,
            detail="Only Cash on Delivery is currently supported.",
        )

    try:
        return place_order(
            current_user["user_id"],
            payload.confirmed,
            second_confirmed=payload.second_confirmed,
            delivery_address=delivery_address,
            contact_phone=contact_phone,
            payment_method=payment_method,
        )
    except (
        EmptyCartError,
        OrderNotConfirmedError,
        SecondConfirmationRequiredError,
        RestaurantClosedError,
    ) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except DishNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# GET /orders — View all orders belonging to the authenticated user.
@app.get("/orders")
def list_orders(current_user: dict[str, Any] = Depends(get_current_user)):
    return get_all_orders(current_user["user_id"])


# GET /orders/{order_id} — View a specific order belonging to the authenticated user.
# Returns HTTP 404 if the order does not exist or belongs to another user.
@app.get("/orders/{order_id}")
def view_order(
    order_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return get_order(current_user["user_id"], order_id)
    except OrderNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# GET /orders/{order_id}/status — Track the status of an order belonging to the user.
# Returns HTTP 404 if the order does not exist or belongs to another user.
@app.get("/orders/{order_id}/status")
def track_order_status(
    order_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return get_order_status(current_user["user_id"], order_id)
    except OrderNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# POST /orders/{order_id}/cancel — Cancel an order belonging to the authenticated user.
# Returns HTTP 404 if not found or owned by someone else, or HTTP 400 if already cancelled.
@app.post("/orders/{order_id}/cancel")
def cancel_existing_order(
    order_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
):
    try:
        return cancel_order(current_user["user_id"], order_id)
    except OrderNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except OrderAlreadyCancelledError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# Register the exact /mcp Streamable HTTP route directly (no trailing-slash 307 redirect).
# External AI agents (ChatGPT, Claude, mcp-remote) connect to <backend-url>/mcp.
bind_embedded_app(app)
app.router.routes.extend(mcp_app.routes)


# Serve the frontend web app at /app/ (same origin as the API, leaving GET / unchanged).
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
if FRONTEND_DIR.is_dir():
    app.mount("/app", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")

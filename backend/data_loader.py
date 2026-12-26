"""Read-only loader and validator for the Twiggy Genie dataset."""

import copy
import json
from pathlib import Path
from typing import Any

# Build dataset paths relative to this file so they work from any terminal directory.
# __file__ is backend/data_loader.py -> .parent is backend/ -> .parent.parent is project root.
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_ROOT / "twiggy_genie_v1"
RESTAURANTS_FILE = DATASET_DIR / "restaurants.json"
DISHES_FILE = DATASET_DIR / "dishes.json"

# Expected dataset sizes from the hackathon specification.
EXPECTED_RESTAURANT_COUNT = 120
EXPECTED_DISH_COUNT = 3000

# In-memory cache populated the first time the dataset is requested.
_restaurants_cache: list[dict[str, Any]] | None = None
_dishes_cache: list[dict[str, Any]] | None = None


def _load_json_list(file_path: Path, label: str) -> list[dict[str, Any]]:
    """Read a JSON file and return its top-level list with clear error messages."""
    try:
        with file_path.open("r", encoding="utf-8") as file:
            data = json.load(file)
    except FileNotFoundError as exc:
        raise FileNotFoundError(
            f"{label} dataset file was not found at: {file_path}"
        ) from exc
    except json.JSONDecodeError as exc:
        raise ValueError(
            f"Invalid JSON in {label} dataset file ({file_path}): "
            f"{exc.msg} at line {exc.lineno}, column {exc.colno}"
        ) from exc

    if not isinstance(data, list):
        raise ValueError(
            f"Expected {label} dataset ({file_path}) to be a JSON list, "
            f"but got {type(data).__name__}."
        )

    return data


def _validate_dataset(
    restaurants: list[dict[str, Any]], dishes: list[dict[str, Any]]
) -> None:
    """Validate expected record counts, unique IDs, and dish->restaurant links."""
    if len(restaurants) != EXPECTED_RESTAURANT_COUNT:
        raise ValueError(
            f"Expected {EXPECTED_RESTAURANT_COUNT} restaurants, "
            f"but found {len(restaurants)}."
        )

    if len(dishes) != EXPECTED_DISH_COUNT:
        raise ValueError(
            f"Expected {EXPECTED_DISH_COUNT} dishes, but found {len(dishes)}."
        )

    # Collect all restaurant IDs and check for missing or duplicate IDs.
    restaurant_ids: set[str] = set()
    for index, restaurant in enumerate(restaurants):
        if not isinstance(restaurant, dict):
            raise ValueError(f"Restaurant at index {index} must be an object/dict.")
        restaurant_id = restaurant.get("id")
        if not isinstance(restaurant_id, str) or not restaurant_id:
            raise ValueError(f"Restaurant at index {index} is missing a valid 'id'.")
        if restaurant_id in restaurant_ids:
            raise ValueError(f"Duplicate restaurant id found: {restaurant_id}")
        restaurant_ids.add(restaurant_id)

    # Collect all dish IDs and verify each dish links to an existing restaurant.
    dish_ids: set[str] = set()
    for index, dish in enumerate(dishes):
        if not isinstance(dish, dict):
            raise ValueError(f"Dish at index {index} must be an object/dict.")
        dish_id = dish.get("id")
        if not isinstance(dish_id, str) or not dish_id:
            raise ValueError(f"Dish at index {index} is missing a valid 'id'.")
        if dish_id in dish_ids:
            raise ValueError(f"Duplicate dish id found: {dish_id}")
        dish_ids.add(dish_id)

        restaurant_id = dish.get("restaurant_id")
        if restaurant_id not in restaurant_ids:
            raise ValueError(
                f"Dish '{dish_id}' references unknown restaurant_id: {restaurant_id!r}"
            )


def load_dataset(
    restaurants_path: Path = RESTAURANTS_FILE,
    dishes_path: Path = DISHES_FILE,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Load and validate both JSON dataset files without modifying any IDs or data."""
    restaurants = _load_json_list(Path(restaurants_path), "Restaurants")
    dishes = _load_json_list(Path(dishes_path), "Dishes")
    _validate_dataset(restaurants, dishes)
    return restaurants, dishes


def _ensure_loaded() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Load and cache the default dataset the first time it is needed."""
    global _restaurants_cache, _dishes_cache
    if _restaurants_cache is None or _dishes_cache is None:
        _restaurants_cache, _dishes_cache = load_dataset()
    return _restaurants_cache, _dishes_cache


def get_all_restaurants() -> list[dict[str, Any]]:
    """Return a copy of all 120 restaurants with their original IDs preserved."""
    restaurants, _ = _ensure_loaded()
    return copy.deepcopy(restaurants)


def get_all_dishes() -> list[dict[str, Any]]:
    """Return a copy of all 3,000 dishes with their original IDs preserved."""
    _, dishes = _ensure_loaded()
    return copy.deepcopy(dishes)


if __name__ == "__main__":
    all_restaurants = get_all_restaurants()
    all_dishes = get_all_dishes()
    print(
        f"Loaded {len(all_restaurants)} restaurants and {len(all_dishes)} dishes successfully."
    )

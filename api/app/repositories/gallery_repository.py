"""
Gallery Repository.
Handles all raw SQL database operations for gallery tabs and image comparisons.
Database failures raise DatabaseError (503) via BaseRepository.
NO ORM - Uses parameterized SQL queries (%s).
"""
import logging
from typing import Any, Dict, List, Optional
from app.repositories.base_repository import BaseRepository
from app.errors.exceptions import ValidationError

logger = logging.getLogger("app.repository.gallery")


class GalleryRepository(BaseRepository):
    """Repository handling SQL queries for the gallery_tabs table."""

    def to_camel_case(self, row: Dict[str, Any]) -> Dict[str, Any]:
        """Formats database row to match frontend GalleryTab interface."""
        return {
            "id": row["id"],
            "name": row["name"],
            "items": row.get("items") or [],
            "displayOrder": row.get("display_order") if row.get("display_order") is not None else 0,
        }

    def find_all_tabs(self, active_only: bool = True) -> List[Dict[str, Any]]:
        """Fetches all gallery tabs ordered by display_order."""
        query = "SELECT id, name, items, display_order FROM gallery_tabs"
        if active_only:
            query += " WHERE is_active = TRUE"
        query += " ORDER BY display_order ASC, id ASC"
        rows = self.fetch_all(query)
        return [self.to_camel_case(row) for row in rows]

    def find_tab_by_id(self, tab_id: str, active_only: bool = False) -> Optional[Dict[str, Any]]:
        """Fetches a single gallery tab by id (active-only for public reads)."""
        query = "SELECT id, name, items, display_order FROM gallery_tabs WHERE id = %s"
        if active_only:
            query += " AND is_active = TRUE"
        row = self.fetch_one(query, (tab_id,))
        return self.to_camel_case(row) if row else None

    def upsert(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Creates or updates a gallery tab and its items."""
        import json
        query = """
            INSERT INTO gallery_tabs (id, name, display_order, items, is_active)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
                name = EXCLUDED.name,
                display_order = EXCLUDED.display_order,
                items = EXCLUDED.items,
                is_active = EXCLUDED.is_active
            RETURNING id, name, items, display_order
        """
        row = self.execute_returning(
            query,
            (
                data["id"],
                data["name"],
                data.get("displayOrder", data.get("display_order", 0)),
                json.dumps(data.get("items", [])),
                data.get("isActive", True),
            )
        )
        return self.to_camel_case(row)

    def reorder(self, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Updates display_order for gallery tabs in bulk and returns updated ordered list."""
        for idx, item in enumerate(items):
            tab_id = item.get("id") if isinstance(item, dict) else item
            if not tab_id:
                continue
            order_val = (
                item.get("displayOrder", item.get("display_order", idx))
                if isinstance(item, dict)
                else idx
            )
            try:
                order_int = int(order_val)
            except (TypeError, ValueError):
                raise ValidationError(message="Reorder 'displayOrder' values must be integers")
            self.execute(
                "UPDATE gallery_tabs SET display_order = %s WHERE id = %s",
                (order_int, str(tab_id)),
            )
        return self.find_all_tabs()

    def delete(self, tab_id: str) -> bool:
        """Deletes a gallery tab by id."""
        query = "DELETE FROM gallery_tabs WHERE id = %s"
        return self.execute(query, (tab_id,)) > 0

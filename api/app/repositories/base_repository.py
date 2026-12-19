"""
Base Repository.
Provides core database execution wrappers for executing parameterized raw SQL queries safely.
Database failures raise DatabaseError (503, generic message): reads must
never masquerade as empty results and writes must never silently no-op.
NO ORM - Parameterized SQL queries only (%s syntax).
"""
import logging
from typing import Any, List, Optional, Tuple, Dict
from app.extensions.database import get_db_cursor, is_db_online
from app.errors.exceptions import DatabaseError

logger = logging.getLogger("app.repository")


class BaseRepository:
    """
    Abstract base repository encapsulating direct SQL execution with parameter binding.
    """

    def _require_db(self) -> None:
        if not is_db_online():
            raise DatabaseError()

    def fetch_one(self, query: str, params: Tuple[Any, ...] = ()) -> Optional[Dict[str, Any]]:
        """Executes parameterized query and returns a single row dictionary (None if no row)."""
        self._require_db()
        try:
            with get_db_cursor() as cursor:
                cursor.execute(query, params)
                row = cursor.fetchone()
                return dict(row) if row else None
        except DatabaseError:
            raise
        except Exception as e:
            logger.error(f"SQL fetch_one failed: {e}")
            raise DatabaseError() from e

    def fetch_all(self, query: str, params: Tuple[Any, ...] = ()) -> List[Dict[str, Any]]:
        """Executes parameterized query and returns all matching rows as dictionaries."""
        self._require_db()
        try:
            with get_db_cursor() as cursor:
                cursor.execute(query, params)
                rows = cursor.fetchall()
                return [dict(row) for row in rows]
        except DatabaseError:
            raise
        except Exception as e:
            logger.error(f"SQL fetch_all failed: {e}")
            raise DatabaseError() from e

    def execute(self, query: str, params: Tuple[Any, ...] = ()) -> int:
        """Executes parameterized INSERT/UPDATE/DELETE query and returns affected row count."""
        self._require_db()
        try:
            with get_db_cursor() as cursor:
                cursor.execute(query, params)
                return cursor.rowcount
        except DatabaseError:
            raise
        except Exception as e:
            logger.error(f"SQL execute failed: {e}")
            raise DatabaseError() from e

    def execute_returning(self, query: str, params: Tuple[Any, ...] = ()) -> Optional[Dict[str, Any]]:
        """Executes parameterized query with RETURNING clause and returns inserted/updated row."""
        self._require_db()
        try:
            with get_db_cursor() as cursor:
                cursor.execute(query, params)
                row = cursor.fetchone()
                if not row:
                    raise DatabaseError()
                return dict(row)
        except DatabaseError:
            raise
        except Exception as e:
            logger.error(f"SQL execute_returning failed: {e}")
            raise DatabaseError() from e

    def count(self, query: str, params: Tuple[Any, ...] = ()) -> int:
        """Executes a COUNT(*) query and returns the total integer count."""
        self._require_db()
        try:
            with get_db_cursor() as cursor:
                cursor.execute(query, params)
                row = cursor.fetchone()
                if row:
                    return int(list(row.values())[0])
                return 0
        except DatabaseError:
            raise
        except Exception as e:
            logger.error(f"SQL count failed: {e}")
            raise DatabaseError() from e

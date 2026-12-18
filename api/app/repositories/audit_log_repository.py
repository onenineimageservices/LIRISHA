"""
Audit Log Repository.
Handles creation and querying of content change audit logs (bdata, adata, actor, system IP) in PostgreSQL.
NO ORM - Uses parameterized SQL queries (%s).
"""
import json
import logging
from typing import Any, Dict, List, Optional, Tuple
from app.repositories.base_repository import BaseRepository

logger = logging.getLogger("app.repository.audit_log")

CREATE_AUDIT_LOGS_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(64) NOT NULL,
    entity_id VARCHAR(255) NOT NULL,
    action VARCHAR(32) NOT NULL,
    summary TEXT DEFAULT '',
    bdata JSONB,
    adata JSONB,
    changed_by_user_id INTEGER,
    changed_by_email VARCHAR(255) DEFAULT '',
    changed_by_name VARCHAR(255) DEFAULT '',
    changed_by_role VARCHAR(64) DEFAULT '',
    ip_address VARCHAR(128) DEFAULT '',
    forwarded_for TEXT DEFAULT '',
    user_agent TEXT DEFAULT '',
    request_method VARCHAR(16) DEFAULT '',
    request_path VARCHAR(512) DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs (changed_by_email);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ip ON audit_logs (ip_address);
"""


class AuditLogRepository(BaseRepository):
    """Repository handling SQL queries for the audit_logs table."""

    _table_ensured: bool = False

    def ensure_table(self) -> None:
        """Creates the audit_logs table and indexes if they do not yet exist."""
        if AuditLogRepository._table_ensured:
            return
        try:
            existing = self.fetch_one("SELECT to_regclass('public.audit_logs') AS tbl")
            if existing and existing.get("tbl"):
                AuditLogRepository._table_ensured = True
                return
            self.execute(CREATE_AUDIT_LOGS_TABLE_SQL)
            AuditLogRepository._table_ensured = True
        except Exception as e:
            logger.warning(f"Failed ensuring audit_logs table: {e}")

    def to_camel_case(self, row: Dict[str, Any]) -> Dict[str, Any]:
        """Formats database row to camelCase JSON structure."""
        return {
            "id": row["id"],
            "entityType": row["entity_type"],
            "entityId": row["entity_id"],
            "action": row["action"],
            "summary": row.get("summary") or "",
            "bdata": row.get("bdata"),
            "adata": row.get("adata"),
            "changedByUserId": row.get("changed_by_user_id"),
            "changedByEmail": row.get("changed_by_email") or "",
            "changedByName": row.get("changed_by_name") or "",
            "changedByRole": row.get("changed_by_role") or "",
            "ipAddress": row.get("ip_address") or "",
            "forwardedFor": row.get("forwarded_for") or "",
            "userAgent": row.get("user_agent") or "",
            "requestMethod": row.get("request_method") or "",
            "requestPath": row.get("request_path") or "",
            "createdAt": str(row.get("created_at") or ""),
        }

    def create(
        self,
        *,
        entity_type: str,
        entity_id: str,
        action: str,
        summary: str = "",
        bdata: Any = None,
        adata: Any = None,
        changed_by_user_id: Optional[int] = None,
        changed_by_email: str = "",
        changed_by_name: str = "",
        changed_by_role: str = "",
        ip_address: str = "",
        forwarded_for: str = "",
        user_agent: str = "",
        request_method: str = "",
        request_path: str = "",
    ) -> Optional[Dict[str, Any]]:
        """Inserts a new audit log entry and returns the stored row."""
        self.ensure_table()
        query = """
            INSERT INTO audit_logs (
                entity_type, entity_id, action, summary,
                bdata, adata,
                changed_by_user_id, changed_by_email, changed_by_name, changed_by_role,
                ip_address, forwarded_for, user_agent, request_method, request_path
            ) VALUES (
                %s, %s, %s, %s,
                %s::jsonb, %s::jsonb,
                %s, %s, %s, %s,
                %s, %s, %s, %s, %s
            )
            RETURNING id, entity_type, entity_id, action, summary,
                      bdata, adata,
                      changed_by_user_id, changed_by_email, changed_by_name, changed_by_role,
                      ip_address, forwarded_for, user_agent, request_method, request_path,
                      created_at
        """
        bdata_json = json.dumps(bdata, default=str) if bdata is not None else None
        adata_json = json.dumps(adata, default=str) if adata is not None else None
        row = self.execute_returning(
            query,
            (
                entity_type[:64],
                str(entity_id)[:255],
                action[:32],
                summary or "",
                bdata_json,
                adata_json,
                changed_by_user_id,
                (changed_by_email or "")[:255],
                (changed_by_name or "")[:255],
                (changed_by_role or "")[:64],
                (ip_address or "")[:128],
                forwarded_for or "",
                user_agent or "",
                (request_method or "")[:16],
                (request_path or "")[:512],
            ),
        )
        return self.to_camel_case(row) if row else None

    def find_all(
        self,
        *,
        entity_type: Optional[str] = None,
        entity_id: Optional[str] = None,
        action: Optional[str] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 50,
    ) -> Tuple[List[Dict[str, Any]], int]:
        """Lists audit logs ordered newest-first with optional filters and pagination."""
        self.ensure_table()
        conditions: List[str] = []
        params: List[Any] = []

        if entity_type:
            conditions.append("entity_type = %s")
            params.append(entity_type)
        if entity_id:
            conditions.append("entity_id = %s")
            params.append(entity_id)
        if action:
            conditions.append("action = %s")
            params.append(action)
        if search:
            like = f"%{search.strip()}%"
            conditions.append(
                "(entity_id ILIKE %s OR entity_type ILIKE %s OR summary ILIKE %s OR changed_by_email ILIKE %s OR changed_by_name ILIKE %s OR ip_address ILIKE %s)"
            )
            params.extend([like, like, like, like, like, like])

        where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

        count_row = self.fetch_one(
            f"SELECT COUNT(*) AS total FROM audit_logs {where_clause}",
            tuple(params),
        )
        total = int(count_row["total"]) if count_row else 0

        safe_limit = max(1, min(page_size, 200))
        safe_offset = max(0, (max(1, page) - 1) * safe_limit)

        rows = self.fetch_all(
            f"""
            SELECT id, entity_type, entity_id, action, summary,
                   bdata, adata,
                   changed_by_user_id, changed_by_email, changed_by_name, changed_by_role,
                   ip_address, forwarded_for, user_agent, request_method, request_path,
                   created_at
            FROM audit_logs
            {where_clause}
            ORDER BY created_at DESC, id DESC
            LIMIT %s OFFSET %s
            """,
            tuple(params + [safe_limit, safe_offset]),
        )
        return [self.to_camel_case(r) for r in rows], total

    def find_by_id(self, log_id: int) -> Optional[Dict[str, Any]]:
        """Fetches a single audit log record by ID."""
        self.ensure_table()
        row = self.fetch_one(
            """
            SELECT id, entity_type, entity_id, action, summary,
                   bdata, adata,
                   changed_by_user_id, changed_by_email, changed_by_name, changed_by_role,
                   ip_address, forwarded_for, user_agent, request_method, request_path,
                   created_at
            FROM audit_logs
            WHERE id = %s
            LIMIT 1
            """,
            (log_id,),
        )
        return self.to_camel_case(row) if row else None

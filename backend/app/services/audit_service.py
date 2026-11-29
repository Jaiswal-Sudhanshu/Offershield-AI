from typing import Optional
from sqlalchemy.orm import Session
from app.models.entities import AuditLog

def record_audit_log(
    db: Session,
    action: str,
    resource_type: str,
    resource_id: str,
    details: str,
    user_id: Optional[str] = None,
    ip_address: Optional[str] = None
) -> AuditLog:
    log = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details,
        ip_address=ip_address
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

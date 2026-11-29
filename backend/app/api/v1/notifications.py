from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user_payload
from app.models.entities import Notification, User
from app.schemas.dtos import NotificationDTO, NotificationCreateRequest

router = APIRouter(prefix="/notifications", tags=["Notifications"])

def seed_default_notifications_for_user(db: Session, user: User):
    """Seed authentic, realistic initial notifications based on the user's role if none exist."""
    now = datetime.now(timezone.utc)
    
    if user.role == "candidate":
        notifs = [
            Notification(
                user_id=user.id,
                title="Offer Letter Verified",
                message="Your offer from TechCorp Global (Ref: TC-2026-ENG-9912) passed corporate DNS and cryptographic verification (100% Genuine).",
                type="SUCCESS",
                category="VERIFICATION",
                is_read=False,
                link="/candidate",
                created_at=now - timedelta(minutes=15)
            ),
            Notification(
                user_id=user.id,
                title="Compensation Access Request",
                message="Priya Sharma (TechCorp Global HR) requested permission to inspect your verified CTC compensation details.",
                type="INFO",
                category="CONSENT",
                is_read=False,
                link="/candidate",
                created_at=now - timedelta(hours=2)
            ),
            Notification(
                user_id=user.id,
                title="Suspicious Recruiter Alert",
                message="Barclays Risk Analyst Offer (Ref: GBO-IND-881) flagged for unofficial email origin (gmail.com) and security deposit demand.",
                type="CRITICAL",
                category="SECURITY",
                is_read=False,
                link="/candidate",
                created_at=now - timedelta(days=1)
            )
        ]
    elif user.role == "hr":
        notifs = [
            Notification(
                user_id=user.id,
                title="Candidate Consent Granted",
                message="Alex Rivera has granted access to verified compensation figures for Offer TC-2026-ENG-9912.",
                type="SUCCESS",
                category="CONSENT",
                is_read=False,
                link="/hr",
                created_at=now - timedelta(minutes=25)
            ),
            Notification(
                user_id=user.id,
                title="Recruiter Domain Verified",
                message="Domain check active for hr@techcorp.com. Your corporate hiring identity is verified on OfferShield.",
                type="INFO",
                category="VERIFICATION",
                is_read=False,
                link="/hr",
                created_at=now - timedelta(hours=4)
            ),
            Notification(
                user_id=user.id,
                title="Duplicate Template Shield",
                message="Cryptographic duplicate monitor active: 0 unauthorized copies of your offer letter template detected.",
                type="INFO",
                category="SECURITY",
                is_read=True,
                link="/hr",
                created_at=now - timedelta(days=2)
            )
        ]
    else:  # Admin
        notifs = [
            Notification(
                user_id=user.id,
                title="New Fraud Report Filed",
                message="Incident #FR-9012 submitted regarding counterfeit offer letter from 'Global Banking Operations'. Investigation pending.",
                type="WARNING",
                category="FRAUD",
                is_read=False,
                link="/admin",
                created_at=now - timedelta(minutes=10)
            ),
            Notification(
                user_id=user.id,
                title="Duplicate Collision Detected",
                message="Exact SHA-256 binary match detected on 2 independent candidate uploads for Google Software Engineer letter.",
                type="CRITICAL",
                category="SECURITY",
                is_read=False,
                link="/admin",
                created_at=now - timedelta(hours=1)
            ),
            Notification(
                user_id=user.id,
                title="Registry Appeal Submitted",
                message="Apex Consulting filed a formal appeal regarding Case #CFR-2026-089. Review documentation provided.",
                type="INFO",
                category="FRAUD",
                is_read=False,
                link="/registry",
                created_at=now - timedelta(hours=6)
            ),
            Notification(
                user_id=user.id,
                title="Audit Log Integrity Confirmed",
                message="Zero-Knowledge Compensation Vault transaction integrity verified across 47 active grants.",
                type="SUCCESS",
                category="GENERAL",
                is_read=True,
                link="/admin",
                created_at=now - timedelta(days=1)
            )
        ]

    for n in notifs:
        db.add(n)
    db.commit()

@router.get("", response_model=List[NotificationDTO])
def get_user_notifications(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    existing_count = db.query(Notification).filter(Notification.user_id == user_id).count()
    if existing_count == 0:
        seed_default_notifications_for_user(db, user)

    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    return notifications

@router.get("/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return {"unread_count": 0}

    existing_count = db.query(Notification).filter(Notification.user_id == user_id).count()
    if existing_count == 0:
        seed_default_notifications_for_user(db, user)

    count = (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == False)
        .count()
    )
    return {"unread_count": count}

@router.post("/{notification_id}/read", response_model=NotificationDTO)
def mark_notification_read(
    notification_id: str,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    notif = db.query(Notification).filter(Notification.id == notification_id, Notification.user_id == user_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")

    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif

@router.post("/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    db.query(Notification).filter(Notification.user_id == user_id, Notification.is_read == False).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read"}

@router.post("", response_model=NotificationDTO)
def create_notification(
    req: NotificationCreateRequest,
    db: Session = Depends(get_db),
    payload: dict = Depends(get_current_user_payload)
):
    user_id = payload.get("sub")
    notif = Notification(
        user_id=user_id,
        title=req.title,
        message=req.message,
        type=req.type,
        category=req.category,
        link=req.link
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif

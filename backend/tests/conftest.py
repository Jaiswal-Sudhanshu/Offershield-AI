import sys
import os
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import Base
from app.models.entities import User, Company, Offer, OfferDocument, CompensationRecord, ConsentRequest, FraudReport
from app.core.security import get_password_hash

TEST_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="function")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

@pytest.fixture(scope="function")
def seed_users(db_session):
    candidate = User(
        email="alex@candidate.io",
        hashed_password=get_password_hash("Secret123!"),
        full_name="Alex Candidate",
        role="candidate"
    )
    hr = User(
        email="priya@hr.com",
        hashed_password=get_password_hash("Secret123!"),
        full_name="Priya HR",
        role="hr",
        company_name="Acme Corp"
    )
    admin = User(
        email="marcus@admin.io",
        hashed_password=get_password_hash("Secret123!"),
        full_name="Marcus Admin",
        role="admin"
    )
    db_session.add_all([candidate, hr, admin])
    db_session.commit()
    return {"candidate": candidate, "hr": hr, "admin": admin}

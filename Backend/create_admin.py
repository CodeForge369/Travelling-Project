"""Create the first admin account (or promote an existing user to admin).

Run from the Backend folder, with your virtual environment active:

    python create_admin.py

Admins are never created through the website's sign-up form. This script is the only way.
"""
import getpass
import random
import sys

from app.database import Base, SessionLocal, engine
from app.migration import ensure_schema
from app.model import User
from app.routers.auth import AVATAR_COLORS, hash_password
from app.rules import ROLE_ADMIN

MIN_PASSWORD_LENGTH = 8


def main() -> int:
    # make sure the tables and the users.role column exist before we use them
    Base.metadata.create_all(bind=engine)
    ensure_schema(engine)

    email = input("Admin email: ").strip()
    if not email or "@" not in email:
        print("That does not look like an email address.")
        return 1

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()

        if user:
            if user.role == ROLE_ADMIN:
                print(f"{email} is already an admin. Nothing to do.")
                return 0
            answer = input(f"{email} already has a normal account. Make it an admin? (yes/no): ").strip().lower()
            if answer != "yes":
                print("Cancelled. No changes made.")
                return 0
            user.role = ROLE_ADMIN
            db.commit()
            print(f"Done. {email} is now an admin. Log in again to use the admin panel.")
            return 0

        full_name = input("Full name: ").strip() or "Admin"
        password = getpass.getpass("Password (min 8 characters): ")
        if len(password) < MIN_PASSWORD_LENGTH:
            print(f"Password must be at least {MIN_PASSWORD_LENGTH} characters.")
            return 1
        if password != getpass.getpass("Repeat password: "):
            print("Passwords did not match.")
            return 1

        db.add(User(
            fullName=full_name,
            email=email,
            password=hash_password(password),
            avatarColor=random.choice(AVATAR_COLORS),
            role=ROLE_ADMIN,
        ))
        db.commit()
        print(f"Admin account created for {email}. You can now log in.")
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())

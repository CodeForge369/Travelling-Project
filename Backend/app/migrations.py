from sqlalchemy import inspect, text


def ensure_schema(engine) -> None:
    """Add columns introduced after the first release. Safe to run on every start.

    `Base.metadata.create_all()` creates missing tables but never alters existing ones, so a column
    added to a model later (like users.role) has to be added to an already-created table here.
    """
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return

    user_columns = {col["name"] for col in inspector.get_columns("users")}
    with engine.begin() as conn:
        if "role" not in user_columns:
            conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR NOT NULL DEFAULT 'user'"))

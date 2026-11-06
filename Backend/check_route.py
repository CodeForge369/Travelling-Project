from app.main import app

for path in sorted(app.openapi()["paths"]):
    if "admin" in path or "notifications" in path:
        print(path)
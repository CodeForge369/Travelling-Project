from fastapi import APIRouter, Depends

from app.dependencies import get_current_admin
from . import bookings, catalog_destinations, catalog_packages, dashboard

# Every admin route is mounted here, so the admin check is applied ONCE and no route can forget it:
# 401 if not logged in, 403 if logged in but not an admin.
router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(get_current_admin)],
)

router.include_router(dashboard.router)
router.include_router(bookings.router)
router.include_router(catalog_destinations.router)
router.include_router(catalog_packages.router)

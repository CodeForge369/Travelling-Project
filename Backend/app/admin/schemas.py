from typing import Optional

from pydantic import BaseModel


class BookingStatusUpdate(BaseModel):
    status: str
    reason: Optional[str] = None

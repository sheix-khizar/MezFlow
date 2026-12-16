import pytest
from app.services.email_service import EmailService
from app.core.config import settings

@pytest.mark.asyncio
async def test_email_service_fallback_when_no_smtp():
    """Verifies that EmailService gracefully falls back to terminal when SMTP is not configured."""
    original_host = settings.SMTP_HOST
    try:
        settings.SMTP_HOST = None
        result = await EmailService.send_otp_email(
            to_email="testuser@example.com",
            otp_code="123456",
            display_name="Test User",
            purpose="Unit Test Verification",
        )
        assert result["success"] is True
        assert result["channel"] == "terminal_fallback"
        assert result["recipient"] == "testuser@example.com"
    finally:
        settings.SMTP_HOST = original_host


@pytest.mark.asyncio
async def test_email_service_handles_smtp_connection_failure():
    """Verifies that if SMTP server is unreachable, it logs a warning and gracefully falls back."""
    original_host = settings.SMTP_HOST
    original_port = settings.SMTP_PORT
    try:
        # Point to invalid port to trigger connection error
        settings.SMTP_HOST = "127.0.0.1"
        settings.SMTP_PORT = 9999
        result = await EmailService.send_otp_email(
            to_email="testuser@example.com",
            otp_code="654321",
            display_name="Test User",
            purpose="Connection Failure Test",
        )
        assert result["success"] is True
        assert result["channel"] == "terminal_fallback"
    finally:
        settings.SMTP_HOST = original_host
        settings.SMTP_PORT = original_port

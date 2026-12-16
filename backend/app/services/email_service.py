import asyncio
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional, Dict, Any

from app.core.config import settings

logger = logging.getLogger("mezflow.email")


class EmailService:
    """
    Asynchronous Enterprise SMTP Email Dispatcher for MezFlow.
    Sends responsive HTML & plain-text verification emails with automatic
    graceful fallback to terminal console output during local development or when
    SMTP credentials are unconfigured.
    """

    @classmethod
    def _render_otp_html(
        cls,
        to_email: str,
        otp_code: str,
        display_name: Optional[str],
        purpose: str,
        verification_link: Optional[str] = None,
    ) -> str:
        name = display_name or "MezFlow User"
        link_button_html = ""
        if verification_link:
            link_button_html = f"""
              <!-- One-Click Instant Verification Link -->
              <div style="text-align: center; margin-bottom: 24px;">
                <a href="{verification_link}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: #ffffff; padding: 14px 32px; font-weight: 700; text-decoration: none; border-radius: 12px; font-size: 14px; letter-spacing: -0.2px; box-shadow: 0 4px 15px rgba(249,115,22,0.35);">
                  Verify & Continue in 1-Click ➔
                </a>
                <div style="font-size: 11px; color: #64748b; margin-top: 10px;">
                  Button doesn't work? Use the 6-digit verification code below:
                </div>
              </div>
            """

        return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MezFlow Security Verification</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b1120; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f8fafc;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #0b1120; padding: 40px 10px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 540px; background-color: #151d30; border: 1px solid #1e293b; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">
          
          <!-- Header Bar -->
          <tr>
            <td style="padding: 32px 36px; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border-bottom: 1px solid rgba(255,255,255,0.06);">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <div style="display: inline-block; width: 36px; height: 36px; background-color: #f97316; border-radius: 10px; text-align: center; line-height: 36px; color: #ffffff; font-weight: 900; font-size: 18px; margin-right: 12px; vertical-align: middle;">
                      M
                    </div>
                    <span style="font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; vertical-align: middle;">
                      MezFlow
                    </span>
                    <span style="font-size: 11px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 1.5px; margin-left: 8px; vertical-align: middle; background: rgba(255,255,255,0.05); padding: 3px 8px; border-radius: 6px;">
                      Operations
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 36px 36px 24px 36px;">
              <h1 style="margin: 0 0 12px 0; font-size: 22px; font-weight: 700; color: #ffffff; letter-spacing: -0.3px;">
                {purpose}
              </h1>
              <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #94a3b8;">
                Hello <strong style="color: #f1f5f9;">{name}</strong>, a request was received to verify your MezFlow account ({to_email}). You can click the instant link or use the authorization code below:
              </p>

              {link_button_html}

              <!-- OTP Code Display Box -->
              <div style="background-color: #0b1120; border: 1px solid #334155; border-radius: 14px; padding: 24px; text-align: center; margin-bottom: 24px;">
                <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.5px; color: #f97316; margin-bottom: 8px;">
                  Your 6-Digit Verification Code
                </div>
                <div style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 38px; font-weight: 800; letter-spacing: 10px; color: #ffffff; text-shadow: 0 0 15px rgba(249,115,22,0.3);">
                  {otp_code}
                </div>
                <div style="font-size: 12px; color: #64748b; margin-top: 10px;">
                  ⏱ Valid for <strong>5 minutes</strong> only
                </div>
              </div>

              <!-- Security Warning -->
              <div style="background-color: rgba(249, 115, 22, 0.08); border-left: 3px solid #f97316; padding: 12px 16px; border-radius: 6px; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #fdba74;">
                  <strong>Security notice:</strong> MezFlow staff will never ask for this code or link. If you did not request this verification, you can safely ignore this email; your account remains secure.
                </p>
              </div>

              <p style="margin: 0; font-size: 13px; color: #64748b;">
                Best regards,<br>
                <span style="color: #94a3b8; font-weight: 600;">MezFlow Security Team</span>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 36px; background-color: #0d1527; border-top: 1px solid #1e293b; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 11px; color: #475569;">
                MezFlow Real-Time Restaurant Dining and Kitchen Operations Management System
              </p>
              <p style="margin: 0; font-size: 11px; color: #334155;">
                This automated security notification was sent to {to_email}.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

    @classmethod
    def _send_smtp_sync(cls, to_email: str, subject: str, html_body: str, text_body: str) -> None:
        """Synchronous SMTP socket worker executed in background thread."""
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>"
        msg["To"] = to_email

        msg.attach(MIMEText(text_body, "plain", "utf-8"))
        msg.attach(MIMEText(html_body, "html", "utf-8"))

        if settings.SMTP_SSL:
            server = smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10)
        else:
            server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10)
            if settings.SMTP_TLS:
                server.starttls()

        if settings.SMTP_USER and settings.SMTP_PASSWORD:
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)

        server.sendmail(settings.EMAILS_FROM_EMAIL, [to_email], msg.as_string())
        server.quit()

    @classmethod
    def _print_terminal_banner(
        cls,
        to_email: str,
        otp_code: str,
        purpose: str,
        verification_link: Optional[str] = None,
        reason: str = "",
    ):
        """Formatted terminal fallback display during development."""
        reason_line = f" [Notice: {reason}]" if reason else ""
        link_line = f"\n   1-CLICK GMAIL LINK:      >> {verification_link} <<" if verification_link else ""
        banner = f"""
================================================================================
 [MEZFLOW EMAIL SERVICE]{reason_line}
 Recipient: {to_email}
 Subject:   Your MezFlow verification code ({purpose})
--------------------------------------------------------------------------------
   VERIFICATION OTP CODE:   >> {otp_code} <<   (Valid for 5 minutes){link_line}
================================================================================
"""
        print(banner, flush=True)

    @classmethod
    async def send_otp_email(
        cls,
        to_email: str,
        otp_code: str,
        display_name: Optional[str] = None,
        purpose: str = "Password Reset Verification",
        verification_link: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Sends OTP email via configured SMTP server with direct 1-click Gmail verification link.
        If SMTP is unconfigured or encounters a network error, automatically falls back to
        clean stdout terminal logging.
        """
        clean_email = to_email.strip().lower()
        if not verification_link:
            verification_link = f"{settings.FRONTEND_URL.rstrip('/')}/login?action=reset&email={clean_email}&code={otp_code}"

        subject = f"[{settings.PROJECT_NAME}] Your verification code: {otp_code} (or click to verify)"
        text_body = f"""Hello {display_name or 'MezFlow User'},

Your single-use verification code for {purpose} is:

    {otp_code}

1-Click Direct Verification Link:
    {verification_link}

This code and link expire in 5 minutes. If you did not request this, please ignore this email.

— The MezFlow Team
"""
        html_body = cls._render_otp_html(
            to_email=clean_email,
            otp_code=otp_code,
            display_name=display_name,
            purpose=purpose,
            verification_link=verification_link,
        )

        # Check if SMTP is configured
        if not settings.SMTP_HOST:
            cls._print_terminal_banner(
                clean_email,
                otp_code,
                purpose,
                verification_link=verification_link,
                reason="SMTP_HOST not set in .env",
            )
            return {
                "success": True,
                "channel": "terminal_fallback",
                "recipient": clean_email,
                "verification_link": verification_link,
                "message": "OTP & verification link printed to terminal (SMTP not configured).",
            }

        try:
            # Dispatch SMTP in background thread to avoid blocking asyncio event loop
            await asyncio.to_thread(
                cls._send_smtp_sync,
                clean_email,
                subject,
                html_body,
                text_body,
            )
            logger.info(f"Successfully sent OTP email via SMTP to {clean_email}")
            print(f"[MEZFLOW EMAIL SERVICE] OTP successfully delivered via SMTP to {clean_email}", flush=True)
            return {
                "success": True,
                "channel": "smtp",
                "recipient": clean_email,
                "verification_link": verification_link,
                "message": f"Verification code & direct link sent via SMTP to {clean_email}.",
            }
        except Exception as e:
            logger.warning(f"SMTP delivery failed to {clean_email}: {e}. Falling back to terminal output.")
            cls._print_terminal_banner(
                clean_email,
                otp_code,
                purpose,
                verification_link=verification_link,
                reason=f"SMTP error: {e}",
            )
            return {
                "success": True,
                "channel": "terminal_fallback",
                "recipient": clean_email,
                "verification_link": verification_link,
                "message": f"OTP & verification link printed to terminal (SMTP failed: {e}).",
            }

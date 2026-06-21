import logging
from email.message import EmailMessage

import aiosmtplib

from app.config import settings

logger = logging.getLogger(__name__)


def email_enabled() -> bool:
    """Email only sends when SMTP credentials are configured."""
    return bool(settings.SMTP_USER and settings.SMTP_PASSWORD)


async def send_email(to: str, subject: str, text: str, html: str | None = None) -> bool:
    """Send a single email via SMTP (STARTTLS).

    Returns True on success. If email isn't configured, or sending fails, it
    logs and returns False rather than raising — callers run in background
    tasks where a failed email must never break the request flow.
    """
    if not email_enabled():
        logger.info("Email disabled (no SMTP credentials); skipping email to %s", to)
        return False

    sender = settings.SMTP_FROM or settings.SMTP_USER
    msg = EmailMessage()
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{sender}>"
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(text)
    if html:
        msg.add_alternative(html, subtype="html")

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            start_tls=True,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            timeout=20,  # never hang forever if outbound SMTP is blocked/slow
        )
        logger.info("Sent email to %s (subject: %s)", to, subject)
        return True
    except Exception:
        logger.exception("Failed to send email to %s", to)
        return False


async def send_submission_confirmation(to: str, candidate_name: str, job_title: str) -> bool:
    """Confirmation emailed to a candidate right after they submit an interview."""
    name = candidate_name or "there"
    role = job_title or "the role"
    subject = f"We received your interview for {role}"
    text = (
        f"Hi {name},\n\n"
        f"Thanks for completing your interview for {role}. Our AI is now reviewing "
        "your responses, and the hiring team will be in touch with next steps.\n\n"
        "— The HRing Team"
    )
    html = f"""\
<div style="font-family: Arial, sans-serif; color: #1b1b1d; line-height: 1.6; max-width: 480px;">
  <h2 style="color: #4b41e1; margin-bottom: 8px;">Interview received</h2>
  <p>Hi {name},</p>
  <p>Thanks for completing your interview for <strong>{role}</strong>. Our AI is now
     reviewing your responses, and the hiring team will be in touch with next steps.</p>
  <p style="color: #76777d; font-size: 13px; margin-top: 24px;">— The HRing Team</p>
</div>"""
    return await send_email(to, subject, text, html)


async def send_invitation(to: str, candidate_name: str | None, job_title: str, link: str) -> bool:
    """Invitation email sent to a candidate with their unique interview link."""
    greeting = f"Hi {candidate_name}," if candidate_name else "Hi,"
    role = job_title or "an open role"
    subject = f"You're invited to interview for {role}"
    text = (
        f"{greeting}\n\n"
        f"You've been invited to a short AI-assisted interview for {role}.\n"
        "The interview is self-paced, takes ~15 minutes, and can be completed "
        "from your phone or laptop.\n\n"
        f"Start here: {link}\n\n"
        "If the link expires or you have trouble, reach out to the recruiter who shared it.\n\n"
        "— The HRing Team"
    )
    html = f"""\
<div style="font-family: Arial, sans-serif; color: #1b1b1d; line-height: 1.6; max-width: 480px;">
  <h2 style="color: #4b41e1; margin-bottom: 8px;">Interview invitation</h2>
  <p>{greeting}</p>
  <p>You've been invited to a short AI-assisted interview for <strong>{role}</strong>.
     It's self-paced and takes about 15 minutes.</p>
  <p style="margin: 24px 0;">
    <a href="{link}" style="background:#4b41e1;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;">
      Start interview
    </a>
  </p>
  <p style="font-size: 12px; color: #76777d; word-break: break-all;">
    Or paste this link into your browser:<br>{link}
  </p>
  <p style="color: #76777d; font-size: 13px; margin-top: 24px;">— The HRing Team</p>
</div>"""
    return await send_email(to, subject, text, html)


async def send_results_ready(to: str, candidate_name: str, job_title: str, results_link: str) -> bool:
    """Email the recruiter when an evaluation has finished and scores are ready."""
    name = candidate_name or "A candidate"
    role = job_title or "your job"
    subject = f"Evaluation ready: {name} — {role}"
    text = (
        f"{name} just completed and was evaluated for {role}.\n\n"
        f"View their scorecard: {results_link}\n\n"
        "— The HRing Team"
    )
    html = f"""\
<div style="font-family: Arial, sans-serif; color: #1b1b1d; line-height: 1.6; max-width: 480px;">
  <h2 style="color: #4b41e1; margin-bottom: 8px;">Candidate evaluation ready</h2>
  <p><strong>{name}</strong> just completed and was evaluated for <strong>{role}</strong>.</p>
  <p style="margin: 20px 0;">
    <a href="{results_link}" style="background:#4b41e1;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">
      View scorecard
    </a>
  </p>
  <p style="color: #76777d; font-size: 13px; margin-top: 24px;">— The HRing Team</p>
</div>"""
    return await send_email(to, subject, text, html)

"""The one-time codes (password reset, sign-up, e-mail change, phone proof, pick-up).

Normally a code is random. While there is no mail or SMS service to deliver it (a test site), `FIXED_OTP` in the
environment makes EVERY code that number, so a tester can finish each step. It is off unless set, and it must only be
set on a site that has no real customers: anyone who knows the number can pass every code check.
"""

import logging
import secrets

from django.conf import settings

logger = logging.getLogger(__name__)
_warned = False


def fixed_code() -> str:
    """The code every step accepts, or "" when codes are random."""
    return (getattr(settings, "FIXED_OTP", "") or "").strip()


def new_code() -> str:
    """A six digit code, or the fixed test code."""
    global _warned
    fixed = fixed_code()
    if fixed:
        if not _warned:
            logger.warning("FIXED_OTP is set: every one-time code is %s. Use it on a test site only.", "*" * len(fixed))
            _warned = True
        return fixed
    return f"{secrets.randbelow(900000) + 100000}"

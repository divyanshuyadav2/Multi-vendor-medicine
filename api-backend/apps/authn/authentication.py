from rest_framework import authentication, exceptions

from .tokens import read_token


def account_is_active(user) -> bool:
    """May this account use the panel? One rule for signing in and for every later request (a token must not outlive
    the account being switched off: Laravel kept it working until the token ended). Vendors keep status 2 as well."""
    return user.status in ((1, 2) if user.user_type == "vendor" else (1,))


WAITING_FOR_APPROVAL = "Your application is waiting for approval. You can sign in once it is approved."


def waiting_for_approval(user) -> bool:
    """A retailer whose application was submitted and not yet approved. It cannot sign in:
    it corrects the application through the link an administrator mails, and signs in once approved.
    A draft (not submitted yet) may still sign in to finish filling the form in."""
    return user.user_type == "vendor" and user.status == 1 and user.vendor_application_status == "1"


class BearerTokenAuthentication(authentication.BaseAuthentication):
    """`Authorization: Bearer <token>`, the same header the Laravel API used."""

    keyword = "Bearer"

    def authenticate(self, request):
        header = authentication.get_authorization_header(request).split()
        if not header or header[0].lower() != self.keyword.lower().encode():
            return None  # no credentials: let the permission class answer
        if len(header) != 2:
            raise exceptions.AuthenticationFailed("Invalid token header.")
        stored = read_token(header[1].decode())
        if stored is None or stored.user.is_deleted:
            raise exceptions.AuthenticationFailed("Unauthenticated.")
        if not account_is_active(stored.user):
            raise exceptions.AuthenticationFailed("Account isn't active. Please contact support.")
        return stored.user, stored

    def authenticate_header(self, request):
        return self.keyword


class OptionalBearerTokenAuthentication(BearerTokenAuthentication):
    """For public storefront reads: a valid token identifies the shopper, anything else is simply "a guest".

    The Angular app attaches its cookie token to almost every call. An expired or revoked token on a PUBLIC page
    (home, product, search) must not turn the page into a 401: the Laravel public routes never looked at the token.
    Private endpoints keep `BearerTokenAuthentication`, which refuses a bad token.
    """

    def authenticate(self, request):
        try:
            return super().authenticate(request)
        except exceptions.AuthenticationFailed:
            return None

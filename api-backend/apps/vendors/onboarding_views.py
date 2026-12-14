# ruff: noqa: E501
"""Vendor onboarding endpoints of the storefront (Phase 6). Thin views: read the request, call the service, shape the
answer the way Laravel did.

India is the only marketplace: the forms are India's, and an application for another country is refused.

Who may call what:
- `vendor-signup-india-web`: public ONLY for the first step (a `BasicDetail` starts or resumes an application and returns
  the sign-up token). Every later step needs a credential (see `onboarding_auth`);
- `vendor-signup-details`, `vendor-document-upload`, `get-documents`, `delete-document`: the applicant's credential;
- `vendor-legal-name/verify`, `verify/ifsc`: public (the sign-up form asks before an account exists), rate limited;
- `vendor/india/save_user_details`, `vendor/india/user_details`: a signed-in vendor, and only about their own
  application. `vendor/save_user_details` (the other marketplace's form) answers "Only India is supported."
"""

from rest_framework.exceptions import NotAuthenticated, PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.authn.authentication import OptionalBearerTokenAuthentication
from apps.authn.policy import AUTHENTICATED, PUBLIC
from apps.common.api import ONLY_INDIA, fail, ok
from apps.common.messages import language_of, required, say
from apps.common.storefront import body, clean_text, language_id, value

from . import onboarding_documents as documents
from . import onboarding_selectors as selectors
from . import onboarding_services as service
from .onboarding_auth import OnboardingError, applicant, form_applicant, issue_token
from .onboarding_input import INDIA, parse_basic, parse_profile, parse_vendor_signup, parse_web

_STEPS = {"BusinessForm": 1, "BankDetailsForm": 3, "TaxForm": 4, "VerificationForm": 5}  # the form pages of the sign-up


def _lang(request) -> str:
    return language_of(value(request, "language_code", "en"))


def _client_ip(request) -> str:
    return request.META.get("REMOTE_ADDR", "")


def _step_of(message: str) -> int:
    return _STEPS.get(message.split(":", 1)[0], 5)


class _Applicant(APIView):
    """A call about one application. Public by policy; the credential is checked by `applicant(request)` in the view."""

    policy = PUBLIC
    authentication_classes = [OptionalBearerTokenAuthentication]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "vendor-onboarding"


class _OpenForm(_Applicant):
    """The sign-up form's own calls: open as in Laravel, so a login token (a customer's, say) is ignored, not judged."""

    authentication_classes: list = []


class _SignedInVendor(APIView):
    """A call by a signed-in vendor about their own application. Customers, staff and administrators are refused."""

    policy = AUTHENTICATED
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "profile"

    def vendor(self, request):
        if request.user.user_type != "vendor":
            raise PermissionDenied
        return request.user


# ---- the sign-up form, step by step -----------------------------------------------------------------------------------


class IndiaWebSignupView(_OpenForm):
    """POST vendor-signup-india-web {BasicDetail?, BusinessNameAgreementIndia, <four India forms>, final_submit?}.

    `BasicDetail` (first step): starts the application and returns `user_id` and `onboarding_token`. Send the token as
    `X-Onboarding-Token` on every later step. The other forms are optional: whatever is sent is saved, nothing else changes.
    `final_submit` 1: checks the whole application and sends it to the administrators."""

    marketplace = INDIA

    def post(self, request):
        data, language = body(request), _lang(request)
        token = None
        try:
            if data.get("BasicDetail"):
                user = service.start(
                    parse_basic(data["BasicDetail"]), marketplace=self.marketplace, ip=_client_ip(request)
                )
                token = issue_token(user)
            else:
                user = form_applicant(request)
            sections = parse_web(data)
            service.save(user, sections, marketplace=self.marketplace, language_id=language_id(request))
        except OnboardingError as error:
            return fail(say(str(error), language))
        if sections.final:
            try:
                service.submit(user, marketplace=self.marketplace, language=language)
            except OnboardingError as error:
                return fail(
                    say(str(error), language), code=400, http_status=400
                )  # as Laravel: a refused final submit was a 400
        extra = {"onboarding_token": token} if token else {}
        return ok(say("Success!", language), user_id=user.pk, **extra)


class VendorSignupView(_Applicant):
    """POST vendor/signup {first_name, last_name, email, password, password_confirmation, mobile, business_name, store_name,
    pin_code, city, country_id, bank fields with ifsc_code, gst_number, pan_number, device_type, device_token}: the one-call
    sign-up of the vendor app (legacy name `supplier/signup`). It starts an application (like the first web step) and saves the
    business and bank details it carries; the rest is filled in with `vendor/india/save_user_details`. Answers with `user_id` and
    `onboarding_token` too."""

    throttle_scope = "signup"

    def post(self, request):
        data, language = body(request), _lang(request)
        try:
            basic, sections, marketplace = parse_vendor_signup(data)
            user = service.start(basic, marketplace=marketplace, ip=_client_ip(request))
            service.save(user, sections, marketplace=marketplace, language_id=language_id(request))
        except OnboardingError as error:
            return fail(say(str(error), language))
        return ok(
            say("User has been created successfully.", language), user_id=user.pk, onboarding_token=issue_token(user)
        )


class SignupDetailsView(_OpenForm):
    """POST vendor-signup-details: the applicant's saved forms. Laravel answered for ANY e-mail address, with the bank
    account number and identity details in it; now only for the applicant themselves."""

    def post(self, request):
        user = form_applicant(request)
        sent = clean_text(body(request).get("email"))
        if isinstance(sent, str) and sent.strip() and sent.strip().lower() != user.email.lower():
            raise PermissionDenied
        return Response({"status": True, **selectors.signup_details(user), "code": 200})


class LegalNameView(_Applicant):
    """POST vendor-legal-name/verify {legal_name}: is this legal name already used by a submitted application?"""

    throttle_scope = "otp"

    def post(self, request):
        language = _lang(request)
        name = clean_text(body(request).get("legal_name"))
        if not isinstance(name, str) or not name.strip():
            return Response({"success": False, "message": required("legal name", language)}, status=400)
        try:
            me = applicant(request)  # an applicant is never told their own name is taken
        except (NotAuthenticated, PermissionDenied):
            me = None
        if service.legal_name_taken(name, exclude=me):
            return Response(
                {"success": False, "alreadyExists": 1, "message": say("Legal Name already exists!", language)}
            )
        return Response(
            {"status": True, "alreadyExists": 0, "message": say("Legal Name does not exists!", language), "code": 200}
        )


class VerifyIfscView(_Applicant):
    """POST verify/ifsc {code}: does the bank list this IFSC code?"""

    throttle_scope = "otp"

    def post(self, request):
        language = _lang(request)
        code = clean_text(body(request).get("code"))
        if not isinstance(code, str) or not code.strip():
            return fail(required("code", language))
        found = service.check_ifsc(code)
        if found is None:
            return fail(say("Something went wrong", language))
        text = "Your IFSC has been verified." if found else "Your IFSC does not exist."
        return Response(
            {"status": True, "valid": found, "message": say(text, language), "code": 200}
        )  # Laravel: status true both ways


# ---- the papers --------------------------------------------------------------------------------------------------


class DocumentUploadView(_OpenForm):
    """POST vendor-document-upload (multipart: document_type, document)."""

    throttle_scope = "vendor-upload"

    def post(self, request):
        language = _lang(request)
        user = form_applicant(request)
        try:
            row = documents.upload(
                user, document_type=value(request, "document_type"), file=request.FILES.get("document")
            )
        except OnboardingError as error:
            return fail(say(str(error), language))
        return ok(say("Document uploaded successfully.", language), user_document=row)


class DocumentListView(_OpenForm):
    """POST get-documents: the applicant's own papers, by type."""

    def post(self, request):
        grouped, counts = documents.listing(form_applicant(request))
        return ok("Documents fetched successfully.", documents=grouped, counts=counts)


class DocumentDeleteView(_OpenForm):
    """POST delete-document {id}: removes one of the applicant's own papers."""

    def post(self, request):
        language = _lang(request)
        user = form_applicant(request, document_id=value(request, "id"))
        try:
            documents.remove(user, value(request, "id"))
        except OnboardingError as error:
            return fail(say(str(error), language), code=400 if str(error) == "ID is required." else 200)
        return ok(say("Document deleted successfully.", language))


# ---- the signed-in vendor's own forms ------------------------------------------------------------------------------------


class SaveIndiaDetailsView(_SignedInVendor):
    """POST vendor/india/save_user_details. Same forms as the web sign-up, sent as
    `business_detail`, `bank_detail`, `tax_detail`, `verification_detail`; `complete_registration` submits the application.

    `user_type`, `permission` and `marketplace` in the request no longer decide anything: the vendor stays a vendor, and
    the marketplace is India."""

    marketplace = INDIA

    def post(self, request):
        data, language = body(request), _lang(request)
        user = self.vendor(request)
        sent = value(request, "marketplace")
        if sent is not None and str(sent) != str(self.marketplace):
            return fail(say(ONLY_INDIA, language))
        try:
            sections = parse_profile(data)
            service.save(user, sections, marketplace=self.marketplace, language_id=language_id(request))
            if sections.final:
                try:
                    service.submit(user, marketplace=self.marketplace, language=language)
                except OnboardingError as error:
                    return Response(
                        {
                            "status": False,
                            "step": _step_of(str(error)),
                            "message": say(str(error), language),
                            "code": 200,
                        }
                    )
        except OnboardingError as error:
            return fail(say(str(error), language))
        if sections.final:
            return ok(say("You have successfully registered as a seller on CureMedz.", language))
        return ok(say("Form details has been saved successfully.", language))


class OtherMarketplaceDetailsView(_SignedInVendor):
    """POST vendor/save_user_details: the other marketplace's form. India is the only marketplace: refused."""

    def post(self, request):
        self.vendor(request)
        return fail(say(ONLY_INDIA, _lang(request)))


class IndiaDetailsView(_SignedInVendor):
    """GET vendor/india/user_details: the signed-in vendor's saved forms."""

    def get(self, request):
        user = self.vendor(request)
        data = selectors.saved_details(user)
        return ok(data_status=data["business_detail"] is not None, data=data)

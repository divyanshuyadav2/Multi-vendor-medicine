"""Reference lists for the forms. India is the only marketplace: states, account types and banks are always India's
(a `country_id` or `country-id` header naming another country falls back to India)."""

from rest_framework.views import APIView

from apps.authn.policy import PUBLIC
from apps.common.api import INDIA_COUNTRY_ID, ok
from apps.common.messages import language_of
from apps.common.storefront import value

from . import reference_selectors as selectors


class CountryListView(APIView):
    """GET country/list and country/list-all. Needed before sign-in too (vendor sign-up), so it is public. Every country
    is listed (citizenship, issuing country); `type=default`, the marketplaces, is India alone."""

    policy = PUBLIC

    def get(self, request):
        default_only = request.query_params.get("type") == "default" and "list-all" not in request.path
        return ok(
            records=selectors.countries(default_only=default_only, keyword=request.query_params.get("keyword", ""))
        )


class StateListView(APIView):
    """GET state_by_country/list: India's states (a `country_id` is not read)."""

    policy = PUBLIC

    def get(self, request):
        return ok(records=selectors.states_of(INDIA_COUNTRY_ID, keyword=request.query_params.get("keyword", "")))


class AccountTypeListView(APIView):
    """GET or POST account/type/list: India's bank account types. Laravel took a POST; both work."""

    policy = PUBLIC

    def _answer(self, request):
        language = language_of(value(request, "language_code", "en"))
        return ok(records=selectors.account_types(INDIA_COUNTRY_ID, language))

    get = post = _answer


class BankListView(APIView):
    """GET or POST bank/list: India's banks (Laravel took a POST)."""

    policy = PUBLIC

    def _answer(self, request):
        return ok(records=selectors.banks_of(INDIA_COUNTRY_ID))

    get = post = _answer

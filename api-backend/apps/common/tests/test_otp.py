import pytest
from django.test import override_settings

from apps.common import otp
from apps.orders.placement import _pickup_code


def test_codes_are_random_six_digits_unless_a_fixed_code_is_set():
    with override_settings(FIXED_OTP=""):
        codes = {otp.new_code() for _ in range(20)}
    assert len(codes) > 1 and all(len(c) == 6 and c.isdigit() for c in codes)


@pytest.mark.django_db
def test_a_fixed_code_is_every_code_including_the_pickup_code():
    with override_settings(FIXED_OTP="123456"):
        assert otp.new_code() == "123456"
        assert otp.fixed_code() == "123456"
        assert _pickup_code() == "123456"  # no "unused code" search that a repeated code would fail

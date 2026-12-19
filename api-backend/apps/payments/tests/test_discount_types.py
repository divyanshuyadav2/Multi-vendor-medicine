import importlib

import pytest
from django.apps import apps

from apps.locations.models import Language
from apps.payments.models import Discount

seed = importlib.import_module("apps.payments.migrations.0002_seed_discount_types").seed


@pytest.mark.django_db
def test_the_discount_types_are_made_once_for_each_language():
    en = Language.objects.create(language_name="English", language_code="en", language_locale="en", sort_order=1)
    Language.objects.create(language_name="Hindi", language_code="hi", language_locale="hi", sort_order=2)
    seed(apps, None)
    seed(apps, None)  # running it again adds nothing
    assert sorted(Discount.objects.values_list("discount_type", "language__language_code")) == [
        ("Fix", "en"),
        ("Percent", "en"),
    ]
    Discount.objects.filter(language=en).update(is_deleted=True)
    Discount.objects.create(discount_type="Percent", language=en)  # an administrator's own row is left alone
    seed(apps, None)
    assert Discount.objects.filter(language=en, is_deleted=False).count() == 1

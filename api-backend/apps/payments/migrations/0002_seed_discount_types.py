"""The two discount types a product can have. Nothing created them, so on a fresh database the product form offered
no discount type and no discount could be given. The price code knows them by these names (see PERCENT_NAMES)."""

from django.db import migrations
from django.utils import timezone

TYPES = {"en": ("Percent", "Fix"), "es": ("Por ciento", "Fijo")}


def seed(apps, schema_editor):
    Discount = apps.get_model("payments", "Discount")
    Language = apps.get_model("locations", "Language")
    now = timezone.now()
    for language in Language.objects.filter(language_code__in=TYPES):
        if Discount.objects.filter(language=language, is_deleted=False).exists():
            continue  # an administrator already has them
        for name in TYPES[language.language_code]:
            Discount.objects.create(discount_type=name, language=language, created_at=now, updated_at=now)


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0001_initial"),
    ]

    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]

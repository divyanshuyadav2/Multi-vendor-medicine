"""What the sub admin form sends (Laravel `SubAdminController@Create`, `AddSubadminDraft`, `update`): a person (see
`person_input.py`) with an identity paper and an address (India's form)."""

from .person_input import PersonInputError, parse_person_input, text_of

ID_TYPES = ("passport", "national id no")

_REQUIRED = (
    ("id_number", "ID number"),
    ("id_type", "ID type"),
    ("state", "state"),
    ("city", "city"),
    ("address_1", "address 1"),
    ("address_2", "address 2"),
)


def parse_subadmin_input(data: dict, *, draft: bool) -> dict:
    parsed = {
        **parse_person_input(data, draft=draft),
        "id_number": text_of(data, "ID_number", 100),
        "id_type": text_of(data, "ID_type", 100),
        "country": text_of(data, "country", 100),
        "state": text_of(data, "state", 100),
        "city": text_of(data, "city", 100),
        "township": text_of(data, "township", 100),
        "neighborhood": text_of(data, "neighborhood", 100),
        "address_1": text_of(data, "address_1"),
        "address_2": text_of(data, "address_2"),
    }
    if parsed["id_type"] and parsed["id_type"] not in ID_TYPES:
        raise PersonInputError("The ID type is not valid.")
    if not draft:
        for key, label in (("country", "country"), *_REQUIRED):
            if not parsed[key]:
                raise PersonInputError(f"The {label} field is required.")
    return parsed

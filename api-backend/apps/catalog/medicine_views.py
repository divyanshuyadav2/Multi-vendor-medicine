"""Curemedz endpoints for Divisions, Salts, Packings, and Same-Salt alternative brands."""

from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify
from rest_framework.views import APIView

from apps.authn.policy import PANEL_USER, PUBLIC, requires
from apps.common.api import ListParams, fail, list_response, ok
from apps.common.files import stored_file_url

from .models import Division, Packing, Product, ProductAttributeInventory, ProductDescription, Salt
from .product_scopes import products_visible_to


def _clean_text(data, key: str) -> str:
    return str(data.get(key) or "").strip()


def _paginate(qs, request, params: ListParams):
    if request.query_params.get("is_limit") == "0":
        return qs
    return qs[params.offset : params.offset + params.per_page]


def _serialize_division(d: Division) -> dict:
    return {
        "id": d.pk,
        "name": d.name,
        "slug": d.slug,
        "description": d.description or "",
        "status": d.status,
    }


def _serialize_salt(s: Salt) -> dict:
    return {
        "id": s.pk,
        "name": s.name,
        "slug": s.slug,
        "description": s.description or "",
        "status": s.status,
    }


def _serialize_packing(p: Packing) -> dict:
    return {
        "id": p.pk,
        "name": p.name,
        "unit_type": p.unit_type,
        "pack_size": p.pack_size or "",
        "sort_order": p.sort_order,
        "status": p.status,
    }


class DivisionListView(APIView):
    policy = PUBLIC

    def get(self, request):
        params = ListParams.from_request(request)
        qs = Division.objects.filter(is_deleted=False).order_by("name")
        if request.query_params.get("active_only") == "1":
            qs = qs.filter(status=True)
        if params.keyword:
            qs = qs.filter(Q(name__icontains=params.keyword) | Q(description__icontains=params.keyword))
        total = qs.count()
        rows = _paginate(qs, request, params)
        return list_response([_serialize_division(d) for d in rows], total)


class DivisionCreateView(APIView):
    policy = requires("Product", "ADD", ("Category", "ADD"))

    def post(self, request):
        name = _clean_text(request.data, "name")
        if not name:
            return fail("The division name field is required.")
        if Division.objects.filter(name__iexact=name, is_deleted=False).exists():
            return fail("A division with this name already exists.")
        now = timezone.now()
        div = Division.objects.create(
            name=name,
            slug=slugify(name),
            description=_clean_text(request.data, "description"),
            status=str(request.data.get("status", "true")).lower() in ("1", "true"),
            created_at=now,
            updated_at=now,
        )
        return ok("Division created successfully.", data=_serialize_division(div))


class DivisionUpdateView(APIView):
    policy = requires("Product", "EDIT", ("Category", "EDIT"))

    def post(self, request, division_id: int):
        div = Division.objects.filter(pk=division_id, is_deleted=False).first()
        if not div:
            return fail("Division not found.", code=404)
        name = _clean_text(request.data, "name")
        if not name:
            return fail("The division name field is required.")
        if Division.objects.filter(name__iexact=name, is_deleted=False).exclude(pk=division_id).exists():
            return fail("A division with this name already exists.")
        div.name = name
        div.slug = slugify(name)
        div.description = _clean_text(request.data, "description")
        if "status" in request.data:
            div.status = str(request.data.get("status")).lower() in ("1", "true")
        div.updated_at = timezone.now()
        div.save()
        return ok("Division updated successfully.", data=_serialize_division(div))

    put = post


class DivisionDeleteView(APIView):
    policy = requires("Product", "DELETE", ("Category", "DELETE"))

    def delete(self, request, division_id: int):
        div = Division.objects.filter(pk=division_id, is_deleted=False).first()
        if not div:
            return fail("Division not found.", code=404)
        div.is_deleted = True
        div.updated_at = timezone.now()
        div.save(update_fields=["is_deleted", "updated_at"])
        return ok("Division deleted successfully.")

    post = delete


class SaltListView(APIView):
    policy = PUBLIC

    def get(self, request):
        params = ListParams.from_request(request)
        qs = Salt.objects.filter(is_deleted=False).order_by("name")
        if request.query_params.get("active_only") == "1":
            qs = qs.filter(status=True)
        if params.keyword:
            qs = qs.filter(Q(name__icontains=params.keyword) | Q(description__icontains=params.keyword))
        total = qs.count()
        rows = _paginate(qs, request, params)
        return list_response([_serialize_salt(s) for s in rows], total)


class SaltCreateView(APIView):
    policy = requires("Product", "ADD", ("Category", "ADD"))

    def post(self, request):
        name = _clean_text(request.data, "name")
        if not name:
            return fail("The salt name field is required.")
        if Salt.objects.filter(name__iexact=name, is_deleted=False).exists():
            return fail("A salt with this name already exists.")
        now = timezone.now()
        salt = Salt.objects.create(
            name=name,
            slug=slugify(name),
            description=_clean_text(request.data, "description"),
            status=str(request.data.get("status", "true")).lower() in ("1", "true"),
            created_at=now,
            updated_at=now,
        )
        return ok("Salt created successfully.", data=_serialize_salt(salt))


class SaltUpdateView(APIView):
    policy = requires("Product", "EDIT", ("Category", "EDIT"))

    def post(self, request, salt_id: int):
        salt = Salt.objects.filter(pk=salt_id, is_deleted=False).first()
        if not salt:
            return fail("Salt not found.", code=404)
        name = _clean_text(request.data, "name")
        if not name:
            return fail("The salt name field is required.")
        if Salt.objects.filter(name__iexact=name, is_deleted=False).exclude(pk=salt_id).exists():
            return fail("A salt with this name already exists.")
        salt.name = name
        salt.slug = slugify(name)
        salt.description = _clean_text(request.data, "description")
        if "status" in request.data:
            salt.status = str(request.data.get("status")).lower() in ("1", "true")
        salt.updated_at = timezone.now()
        salt.save()
        return ok("Salt updated successfully.", data=_serialize_salt(salt))

    put = post


class SaltDeleteView(APIView):
    policy = requires("Product", "DELETE", ("Category", "DELETE"))

    def delete(self, request, salt_id: int):
        salt = Salt.objects.filter(pk=salt_id, is_deleted=False).first()
        if not salt:
            return fail("Salt not found.", code=404)
        salt.is_deleted = True
        salt.updated_at = timezone.now()
        salt.save(update_fields=["is_deleted", "updated_at"])
        return ok("Salt deleted successfully.")

    post = delete


class PackingListView(APIView):
    policy = PUBLIC

    def get(self, request):
        params = ListParams.from_request(request)
        qs = Packing.objects.filter(is_deleted=False).order_by("sort_order", "name")
        if request.query_params.get("active_only") == "1":
            qs = qs.filter(status=True)
        if params.keyword:
            qs = qs.filter(Q(name__icontains=params.keyword) | Q(unit_type__icontains=params.keyword))
        total = qs.count()
        rows = _paginate(qs, request, params)
        return list_response([_serialize_packing(p) for p in rows], total)


class PackingCreateView(APIView):
    policy = requires("Product Attribute", "ADD", ("Product", "ADD"))

    def post(self, request):
        name = _clean_text(request.data, "name")
        if not name:
            return fail("The packing name field is required.")
        if Packing.objects.filter(name__iexact=name, is_deleted=False).exists():
            return fail("A packing with this name already exists.")
        now = timezone.now()
        try:
            sort_order = int(request.data.get("sort_order") or 0)
        except (TypeError, ValueError):
            sort_order = 0
        packing = Packing.objects.create(
            name=name,
            unit_type=_clean_text(request.data, "unit_type") or "unit",
            pack_size=_clean_text(request.data, "pack_size"),
            sort_order=sort_order,
            status=str(request.data.get("status", "true")).lower() in ("1", "true"),
            created_at=now,
            updated_at=now,
        )
        return ok("Packing created successfully.", data=_serialize_packing(packing))


class PackingUpdateView(APIView):
    policy = requires("Product Attribute", "EDIT", ("Product", "EDIT"))

    def post(self, request, packing_id: int):
        packing = Packing.objects.filter(pk=packing_id, is_deleted=False).first()
        if not packing:
            return fail("Packing not found.", code=404)
        name = _clean_text(request.data, "name")
        if not name:
            return fail("The packing name field is required.")
        if Packing.objects.filter(name__iexact=name, is_deleted=False).exclude(pk=packing_id).exists():
            return fail("A packing with this name already exists.")
        packing.name = name
        packing.unit_type = _clean_text(request.data, "unit_type") or packing.unit_type
        packing.pack_size = _clean_text(request.data, "pack_size")
        if "sort_order" in request.data:
            try:
                packing.sort_order = int(request.data.get("sort_order") or 0)
            except (TypeError, ValueError):
                pass
        if "status" in request.data:
            packing.status = str(request.data.get("status")).lower() in ("1", "true")
        packing.updated_at = timezone.now()
        packing.save()
        return ok("Packing updated successfully.", data=_serialize_packing(packing))

    put = post


class PackingDeleteView(APIView):
    policy = requires("Product Attribute", "DELETE", ("Product", "DELETE"))

    def delete(self, request, packing_id: int):
        packing = Packing.objects.filter(pk=packing_id, is_deleted=False).first()
        if not packing:
            return fail("Packing not found.", code=404)
        packing.is_deleted = True
        packing.updated_at = timezone.now()
        packing.save(update_fields=["is_deleted", "updated_at"])
        return ok("Packing deleted successfully.")

    post = delete


class SameSaltProductsView(APIView):
    """GET product/same-salt/<product_id>: medicines sharing the same Salt across different brands/retailers."""

    policy = PUBLIC

    def get(self, request, product_id: int):
        product = Product.objects.filter(pk=product_id, is_deleted=False).select_related("salt").first()
        if not product or not product.salt_id:
            return list_response([], 0)
        peers = (
            Product.objects.filter(salt_id=product.salt_id, is_deleted=False, status=True)
            .exclude(pk=product_id)
            .select_related("store", "division", "salt")
            .order_by("price", "id")[:20]
        )
        out = []
        for p in peers:
            desc = ProductDescription.objects.filter(product=p, is_deleted=False).order_by("language_id").first()
            inv = (
                ProductAttributeInventory.objects.filter(
                    product=p, is_deleted=False, status=True, packing__isnull=False
                )
                .select_related("packing")
                .order_by("price", "id")
                .first()
            )
            out.append(
                {
                    "id": p.pk,
                    "product_name": desc.product_name if desc else f"Medicine #{p.pk}",
                    "slug": desc.slug if desc else str(p.pk),
                    "brand": p.brand or "",
                    "manufacturer": p.manufacturer or p.brand or "",
                    "salt": p.salt.name if p.salt else "",
                    "division": p.division.name if p.division else "",
                    "dosage_form": p.dosage_form or "",
                    "prescription_required": bool(p.prescription_required),
                    "mrp": float(inv.mrp if inv and inv.mrp else (p.mrp or p.price or 0)),
                    "price": float(inv.price if inv else (p.price or 0)),
                    "packing": inv.packing.name if inv and inv.packing else "",
                    "image": (
                        stored_file_url(desc.featured_image_name, desc.featured_dir_name or "store_documents")
                        if desc and desc.featured_image_name
                        else ""
                    ),
                }
            )
        return list_response(out, len(out))


class MedicineAlertsView(APIView):
    """GET dashboard/medicine-alerts: medicine counts, expiring batches, and low-stock batches."""

    policy = PANEL_USER

    def get(self, request):
        today = timezone.now().date()
        cutoff = today + timedelta(days=90)
        visible_products = Product.objects.filter(is_deleted=False).filter(products_visible_to(request.user))
        product_ids = list(visible_products.values_list("pk", flat=True))

        names = dict(
            ProductDescription.objects.filter(product_id__in=product_ids, is_deleted=False)
            .order_by("product_id", "language_id")
            .values_list("product_id", "product_name")
        )
        batches = ProductAttributeInventory.objects.filter(
            product_id__in=product_ids, is_deleted=False, status=True
        ).select_related("packing")

        expiring = []
        for b in batches.filter(expiry_date__isnull=False, expiry_date__lte=cutoff).order_by("expiry_date")[:8]:
            expiring.append(
                {
                    "id": b.pk,
                    "product_id": b.product_id,
                    "product_name": names.get(b.product_id, f"Medicine #{b.product_id}"),
                    "packing_name": b.packing.name if b.packing else "",
                    "batch_number": b.batch_number or "",
                    "expiry_date": b.expiry_date.isoformat(),
                    "quantity": b.quantity,
                    "expired": b.expiry_date < today,
                }
            )

        low_stock = []
        for b in batches.filter(quantity__lte=25).order_by("quantity", "id")[:8]:
            low_stock.append(
                {
                    "id": b.pk,
                    "product_id": b.product_id,
                    "product_name": names.get(b.product_id, f"Medicine #{b.product_id}"),
                    "packing_name": b.packing.name if b.packing else "",
                    "batch_number": b.batch_number or "",
                    "quantity": b.quantity,
                }
            )

        return ok(
            total_medicines=len(product_ids),
            total_divisions=Division.objects.filter(is_deleted=False, status=True).count(),
            total_salts=Salt.objects.filter(is_deleted=False, status=True).count(),
            total_packings=Packing.objects.filter(is_deleted=False, status=True).count(),
            expiring_soon=expiring,
            low_stock=low_stock,
        )

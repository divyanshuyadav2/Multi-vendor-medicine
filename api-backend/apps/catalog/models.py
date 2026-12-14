"""Catalog models for Curemedz (Medicine products, Divisions, Salts, Categories, Packings, Batch Inventory)."""

from decimal import Decimal

from django.db import models


class Division(models.Model):
    """Therapeutic / medical division (e.g., Gastro, Cardio, Neuro, Ortho, Derma)."""

    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=150, unique=True)
    slug = models.CharField(max_length=160, unique=True)
    description = models.TextField(null=True, blank=True)
    status = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "divisions"
        ordering = ["name"]


class Salt(models.Model):
    """Active pharmaceutical salt / molecule so multiple brands with the same salt are linked."""

    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=255, unique=True)
    slug = models.CharField(max_length=255, unique=True)
    description = models.TextField(null=True, blank=True)
    status = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "salts"
        ordering = ["name"]


class Packing(models.Model):
    """Medicine packing type & unit (e.g., 1 Box, 1 Strip, 1 Capsule, 1 Tablet, 1 Syrup, 1 Vial)."""

    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=150, unique=True)
    unit_type = models.CharField(max_length=50, default="unit")
    pack_size = models.CharField(max_length=100, null=True, blank=True)
    sort_order = models.IntegerField(default=0)
    status = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "packings"
        ordering = ["sort_order", "name"]


class AttributeDescription(models.Model):
    id = models.AutoField(primary_key=True)
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE, null=True, blank=True)
    language = models.ForeignKey("locations.Language", on_delete=models.CASCADE, null=True, blank=True)
    attribute_name = models.CharField(max_length=255, null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "attribute_description"


class AttributeValue(models.Model):
    id = models.AutoField(primary_key=True)
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.PROTECT, null=True, blank=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT, null=True, blank=True)
    country = models.ForeignKey("locations.Country", on_delete=models.PROTECT, null=True, blank=True)
    image_name = models.CharField(max_length=255, null=True, blank=True)
    dir_name = models.CharField(max_length=255, null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)
    image_data = models.TextField(null=True, blank=True)
    image_mime = models.CharField(max_length=127, null=True, blank=True)

    class Meta:
        db_table = "attribute_value"


class AttributeValueDescription(models.Model):
    id = models.AutoField(primary_key=True)
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE)
    attribute_value = models.ForeignKey("catalog.AttributeValue", on_delete=models.CASCADE)
    language = models.ForeignKey("locations.Language", on_delete=models.CASCADE)
    attribute_value_name = models.CharField(
        max_length=255,
    )
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "attribute_value_description"


class Attribute(models.Model):
    id = models.AutoField(primary_key=True)
    type = models.CharField(max_length=255, null=True, blank=True)
    sort_order = models.IntegerField(null=True, blank=True)
    country = models.ForeignKey("locations.Country", on_delete=models.PROTECT, null=True, blank=True)
    created_by = models.IntegerField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT, null=True, blank=True)

    class Meta:
        db_table = "attributes"


class Category(models.Model):
    id = models.BigAutoField(primary_key=True)
    keyword = models.CharField(max_length=255, null=True, blank=True)
    parent = models.ForeignKey("catalog.Category", on_delete=models.PROTECT, null=True, blank=True)
    country = models.ForeignKey("locations.Country", on_delete=models.PROTECT, null=True, blank=True)
    created_by = models.IntegerField(null=True, blank=True)
    status = models.BooleanField(default=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "categories"


class CategoryAttribute(models.Model):
    """Attributes available for a category. Replaces the comma separated `categories.attribute_id`."""

    category = models.ForeignKey("catalog.Category", on_delete=models.CASCADE, related_name="category_attributes")
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE, related_name="category_attributes")

    class Meta:
        db_table = "category_attributes"
        constraints = [models.UniqueConstraint(fields=["category", "attribute"], name="uniq_category_attribute")]


class CategoryDescription(models.Model):
    id = models.AutoField(primary_key=True)
    category = models.ForeignKey("catalog.Category", on_delete=models.CASCADE)
    language = models.ForeignKey("locations.Language", on_delete=models.CASCADE)
    category_name = models.CharField(
        max_length=255,
    )
    slug = models.CharField(max_length=255, null=True, blank=True)
    description = models.TextField()
    features = models.TextField(null=True, blank=True)
    image_name = models.CharField(max_length=255, null=True, blank=True)
    dir_name = models.CharField(max_length=255, null=True, blank=True)
    meta_title = models.CharField(max_length=255, null=True, blank=True)
    meta_keywords = models.CharField(max_length=255, null=True, blank=True)
    meta_description = models.TextField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "category_description"


class CategoryManageByAdmin(models.Model):
    id = models.AutoField(primary_key=True)
    category = models.ForeignKey("catalog.Category", on_delete=models.PROTECT)
    type = models.IntegerField()
    status = models.IntegerField(default=0)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta:
        db_table = "category_manage_by_admin"


class ProductAttribute(models.Model):
    id = models.AutoField(primary_key=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE)
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE)
    attribute_value = models.ForeignKey("catalog.AttributeValue", on_delete=models.CASCADE)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_attribute"


class ProductAttributeLink(models.Model):
    """An attribute assigned to a product before (or without) any of its values being picked: the product form then
    offers the attribute with its values. `ProductAttribute` keeps the chosen values and needs one per row."""

    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="attribute_links")
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE, related_name="product_links")
    created_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_attribute_links"
        constraints = [models.UniqueConstraint(fields=["product", "attribute"], name="uniq_product_attribute_link")]


class ProductAttributeInventory(models.Model):
    id = models.BigAutoField(primary_key=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE)
    packing = models.ForeignKey(
        "catalog.Packing", on_delete=models.PROTECT, null=True, blank=True, related_name="inventories"
    )
    store = models.ForeignKey(
        "vendors.Store", on_delete=models.CASCADE, null=True, blank=True, related_name="inventories"
    )
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE, null=True, blank=True)
    attribute_value = models.ForeignKey("catalog.AttributeValue", on_delete=models.CASCADE, null=True, blank=True)
    batch_number = models.CharField(max_length=100, null=True, blank=True, db_index=True)
    expiry_date = models.DateField(null=True, blank=True, db_index=True)
    manufacture_date = models.DateField(null=True, blank=True)
    sku = models.CharField(max_length=255, null=True, blank=True)
    image_name = models.CharField(max_length=255, null=True, blank=True)
    dir_name = models.CharField(max_length=255, null=True, blank=True)
    image_data = models.TextField(null=True, blank=True)
    image_mime = models.CharField(max_length=127, null=True, blank=True)
    mrp = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0.00"))
    special_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    quantity = models.IntegerField(default=0)
    total_quantity = models.IntegerField(null=True, blank=True)
    status = models.BooleanField(default=True)
    country = models.ForeignKey("locations.Country", on_delete=models.CASCADE, null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_attribute_inventories"
        indexes = [
            models.Index(fields=["product", "packing", "batch_number"]),
            models.Index(fields=["product", "attribute", "attribute_value"]),
        ]


class ProductInventoryValue(models.Model):
    """One attribute value of an inventory combination (Size 42 + Color Red is two rows of one inventory).

    Replaces the legacy encoding: the inventory row keeps only the FIRST attribute value, and the other values are
    written into the end of its SKU ("SKU-10-13-16"), which the admin screen parsed back with guesses.
    """

    inventory = models.ForeignKey(
        "catalog.ProductAttributeInventory", on_delete=models.CASCADE, related_name="combination"
    )
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE, related_name="+")
    attribute_value = models.ForeignKey("catalog.AttributeValue", on_delete=models.CASCADE, related_name="+")

    class Meta:
        db_table = "product_inventory_values"
        constraints = [models.UniqueConstraint(fields=["inventory", "attribute_value"], name="uniq_inventory_value")]


class ProductAttributeInventoryImage(models.Model):
    id = models.BigAutoField(primary_key=True)
    inventory = models.ForeignKey("catalog.ProductAttributeInventory", on_delete=models.CASCADE)
    image_name = models.CharField(max_length=255, null=True, blank=True)
    dir_name = models.CharField(max_length=255, null=True, blank=True)
    image_data = models.TextField(null=True, blank=True)
    image_mime = models.CharField(max_length=127, null=True, blank=True)
    sort_order = models.IntegerField(default=0)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_attribute_inventory_images"


class ProductCategoryMapping(models.Model):
    id = models.BigAutoField(primary_key=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT)
    category = models.ForeignKey("catalog.Category", on_delete=models.PROTECT)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_category_mapping"


class ProductDescription(models.Model):
    id = models.AutoField(primary_key=True)
    object_id = models.CharField(max_length=255, null=True, blank=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE)
    language = models.ForeignKey("locations.Language", on_delete=models.CASCADE)
    product_name = models.CharField(max_length=255, null=True, blank=True)
    slug = models.CharField(max_length=255, null=True, blank=True)
    product_code = models.CharField(max_length=255, null=True, blank=True)
    product_keyword = models.CharField(max_length=255, null=True, blank=True)
    featured_image_name = models.CharField(max_length=255, null=True, blank=True)
    featured_dir_name = models.CharField(max_length=255, null=True, blank=True)
    bar_code = models.CharField(max_length=255, null=True, blank=True)
    discount = models.IntegerField(null=True, blank=True)
    discount_type = models.IntegerField(null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    specification = models.TextField(null=True, blank=True)
    meta_title = models.CharField(max_length=255, null=True, blank=True)
    meta_keywords = models.CharField(max_length=255, null=True, blank=True)
    meta_description = models.TextField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_description"


class ProductGallery(models.Model):
    id = models.BigAutoField(primary_key=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE)
    dir_name = models.CharField(max_length=255, null=True, blank=True)
    image_name = models.CharField(max_length=255, null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_gallery"


class ProductVariantAttribute(models.Model):
    id = models.AutoField(primary_key=True)
    variant = models.ForeignKey("catalog.ProductVariant", on_delete=models.CASCADE, null=True, blank=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, null=True, blank=True)
    attribute = models.ForeignKey("catalog.Attribute", on_delete=models.CASCADE, null=True, blank=True)
    attribute_value = models.ForeignKey("catalog.AttributeValue", on_delete=models.CASCADE, null=True, blank=True)
    is_deleted = models.SmallIntegerField(default=0)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_variant_attributes"


class ProductVariantDescription(models.Model):
    id = models.AutoField(primary_key=True)
    variant = models.ForeignKey("catalog.ProductVariant", on_delete=models.CASCADE, null=True, blank=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, null=True, blank=True)
    country = models.ForeignKey("locations.Country", on_delete=models.CASCADE, null=True, blank=True)
    language = models.ForeignKey("locations.Language", on_delete=models.CASCADE, null=True, blank=True)
    product_name = models.CharField(max_length=255, null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    specification = models.TextField(null=True, blank=True)
    is_deleted = models.SmallIntegerField(default=0)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_variant_description"


class ProductVariantImage(models.Model):
    id = models.AutoField(primary_key=True)
    variant = models.ForeignKey("catalog.ProductVariant", on_delete=models.CASCADE, null=True, blank=True)
    image_name = models.CharField(max_length=255, null=True, blank=True)
    dir_name = models.CharField(max_length=255, null=True, blank=True)
    is_deleted = models.SmallIntegerField(default=0)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_variant_images"


class ProductVariant(models.Model):
    id = models.AutoField(primary_key=True)
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT, null=True, blank=True)
    price = models.CharField(max_length=255, null=True, blank=True)
    quantity = models.IntegerField(null=True, blank=True)
    status = models.IntegerField(default=1)
    is_deleted = models.SmallIntegerField(default=0)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "product_variants"


class Product(models.Model):
    id = models.BigAutoField(primary_key=True)
    objectID = models.CharField(max_length=255, null=True, blank=True)
    store = models.ForeignKey("vendors.Store", on_delete=models.PROTECT)
    country = models.ForeignKey("locations.Country", on_delete=models.PROTECT, null=True, blank=True)
    division = models.ForeignKey(
        "catalog.Division", on_delete=models.PROTECT, null=True, blank=True, related_name="products"
    )
    salt = models.ForeignKey(
        "catalog.Salt", on_delete=models.PROTECT, null=True, blank=True, related_name="products"
    )
    sub_category_id = models.CharField(max_length=255, default="")
    product_variant = models.CharField(max_length=255, default="")
    product_sku = models.CharField(max_length=255, null=True, blank=True)
    gtin = models.CharField(max_length=255, null=True, blank=True)
    mrp = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    special_price = models.FloatField(null=True, blank=True)
    quantity = models.IntegerField(null=True, blank=True)
    total_quantity = models.IntegerField(null=True, blank=True)
    viewed = models.IntegerField(default=0)
    brand = models.CharField(max_length=255, null=True, blank=True)
    manufacturer = models.CharField(max_length=255, null=True, blank=True)
    composition = models.TextField(null=True, blank=True)
    dosage_form = models.CharField(max_length=100, null=True, blank=True)
    prescription_required = models.BooleanField(default=False)
    hsn_code = models.CharField(max_length=50, null=True, blank=True)
    storage_instructions = models.CharField(max_length=255, null=True, blank=True)
    product_code_type = models.CharField(max_length=255, null=True, blank=True)
    product_code = models.CharField(max_length=255, null=True, blank=True)
    mpn = models.CharField(max_length=255, null=True, blank=True)
    tax_on_product = models.FloatField(null=True, blank=True)
    created_by = models.IntegerField()
    is_deleted = models.BooleanField(default=False)
    status = models.BooleanField(default=True)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "products"


class Review(models.Model):
    id = models.AutoField(primary_key=True)
    user = models.ForeignKey("accounts.User", on_delete=models.PROTECT)
    parent = models.ForeignKey(
        "catalog.Review", on_delete=models.PROTECT, related_name="replies", null=True, blank=True
    )
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT)
    language = models.ForeignKey("locations.Language", on_delete=models.PROTECT, null=True, blank=True)
    title = models.CharField(max_length=255, null=True, blank=True)
    review = models.TextField()
    rating = models.CharField(
        max_length=255,
    )
    image = models.TextField(null=True, blank=True)
    video = models.TextField(null=True, blank=True)
    username = models.CharField(max_length=100, null=True, blank=True)
    feature_rating = models.TextField(null=True, blank=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "reviews"

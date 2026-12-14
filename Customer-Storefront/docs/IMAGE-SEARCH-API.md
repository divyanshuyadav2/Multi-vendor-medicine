# Search by photo — backend contract

The camera button on a shopping list (`/shopping-list/:id`, "Add item to list")
lets a customer upload a photo and pick a matching product to add. The frontend
is finished. This document is what the backend must provide.

## Endpoint

```
POST {API}/product/image-search
Content-Type: multipart/form-data
Authorization: Bearer <customer token>      (the page is signed-in only)
country-id: 1 | 2                            (1 = India, 2 = Panama)
?language_code=en | es                       (query string, like every call)
```

| Field   | Type | Notes |
|---------|------|-------|
| `image` | file | JPEG, usually ≤ 1024 px on the long side and 100–400 KB (the browser shrinks it first). Accept PNG/WebP/HEIC too, up to 10 MB. |

`{API}` is `NEXT_PUBLIC_API_URL` by default. If the Django service is called
directly instead, set `NEXT_PUBLIC_IMAGE_SEARCH_URL` to its full URL. That service then
needs CORS for the site's origins, with the `Authorization` and `country-id` request headers allowed.

## Response

Same shape as `GET product/search-list` (the text search in the same box), best match first:

```json
{
  "status": true,
  "message": "OK",
  "records": [
    {
      "product_id": 42,
      "product_name": "Organic Coffee Beans 1kg",
      "featured_image_name": "1789375079_coffee.jpeg",
      "featured_dir_name": "uploads",
      "store_name": "bean house",
      "avg_rating": 4.5,
      "total_reviews": 12,
      "base_price": "20.00",
      "discount": "10",
      "discount_type": 1,
      "score": 0.91
    }
  ]
}
```

- `discount_type`: 1 = percentage, 3 = fixed amount.
- `score` (0–1 similarity) is optional; the frontend ignores it today.
- Return at most 20 records. Return only active, approved, in-stock products of the request's `country-id`.
- No good match: `{"status": true, "records": []}`. The UI shows "No products found".

## Errors

| Case | Reply |
|------|-------|
| Not an image / unreadable / too big | `422` with `{"status": false, "message": "..."}`. The message is shown to the user. |
| Not signed in | `401` |
| Matcher down | `503`. The UI shows "Couldn't search by image. Please try again." |

Answer within ~3 s.

## Suggested matching approach (Django)

1. **Embeddings:** use an image-embedding model such as CLIP (`open_clip` ViT-B/32 or
   `sentence-transformers/clip-ViT-B-32`). It runs on CPU at ~50–100 ms per image.
2. **Index:** embed every product's featured image (and gallery images), and store the
   vectors in PostgreSQL + `pgvector`, or FAISS. Store one row per image with `product_id`.
3. **Keep it fresh:** re-embed when a product or its images are created or updated
   (a signal or queue job from the admin/vendor flow), plus a nightly job to fill any gaps.
4. **Query:** embed the uploaded photo, take the nearest ~50 by cosine similarity,
   group by product, drop matches below a threshold (start near 0.25 for CLIP and tune it),
   filter by country/active/stock, and return the top 20 in the shape above.
5. **Optional boost:** CLIP can also embed text, so the search can be mixed with the product
   name and category ("photo of a coffee bag" also matches products named "coffee").

Product details (price, rating, store) can come from the main API: Django returns
ranked `product_id`s, and the main API fills in the record fields. Alternatively, Django reads them from the shared database.

# Notifications

Admins, vendors and staff send short in-app messages (broadcasts) to customers from **Notification Management**.
Customers see them in the storefront bell. A WebSocket brings new ones while the page is open.

Code: `apps/notifications/`: `broadcast_*` (panel), `inbox_*` (shopper), `live.py` (push), `tickets.py`, `consumers.py`
and `routing.py` (socket). Tests: `apps/notifications/tests/`.

## Data

- `notification_broadcasts` (`NotificationBroadcast`) stores one row per send: `sender_user`, `store` (null for an admin's
  all/selected send), `audience`, `title`, `message`, `recipient_count`, `created_at`, `is_deleted`.
- `notifications` stores one row per recipient **per language** (English and Spanish, with the same text, user, `type`,
  `type_id` and `created_at`). A broadcast's rows have `type = "broadcast"` and `type_id = <broadcast id>`. Marking a
  notification read and deleting it both apply to every language copy.
- Index `notif_user_lang_del_read_at` on `notifications (user_id, language_id, is_deleted, read, created_at)`.

Both models are generated. `NotificationBroadcast` is in `tools/legacy_schema/registry.py` (`EXTRA_MODELS`). The index
is in the new `EXTRA_INDEXES`, which `generate_models.py` writes into the model's `Meta`. Migration:
`apps/notifications/migrations/0002_broadcasts_and_inbox_index.py`.

## Rules (`broadcast_services.py`)

- The title is required and can be at most 100 characters. The message is required and can be at most 255.
  Control characters and bidi overrides are removed. A title becomes a single line; a message keeps its line breaks.
  Nothing is HTML-escaped: the screens escape on output.
- **Platform (admin and sub admin)**: `all` sends to every active India customer (`user_type = user`, `status = 1`,
  not deleted). `selected` sends to up to 500 `customer_ids`, which must all be such customers. `followers` sends to the
  followers of any India store. There is no daily limit, and the platform sees all history. A sub admin still needs
  the role's Notification Management action for each endpoint; the admin holds every action.
- **Vendor and staff**: only `followers` of a store in `stores_visible_to(user)`. They can never send `customer_ids`.
  Each store can receive at most 5 sends in any rolling 24 hours, counting every broadcast of that store (platform sends
  to its followers included). Deleted broadcasts still count.
- A send that would reach nobody is refused.
- All rows are written in one transaction. The live push runs after commit (`transaction.on_commit`) and reaches only the
  first 1000 recipients, ordered by user id. Everyone else sees the message on their next list call.

## API (all under `/api/v1/`)

Every response has the envelope `{status, message?, ..., code: 200}`. A refusal is `{status: false, message}`.
Without a token the server answers 401. Without the permission it answers 403.

### Panel

The role module **Notification Management** has the actions VIEW, ADD and DELETE. It appears in Role Management for
admins and for everyone else. The admin has every action.

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| GET | `notification/broadcast/list?page=&limit=` | VIEW | `{paginate:{total_records,current_page_records}, records:[{id,title,message,audience,store_id,store_name,recipient_count,sender_name,created_at}]}`. The admin and sub admins see every broadcast; vendors and staff see their visible stores' broadcasts. |
| POST | `notification/broadcast/send` | ADD | Body `{title, message, audience: all\|selected\|followers, store_id?, customer_ids?}`. Returns `{recipient_count, broadcast_id}`. |
| POST | `notification/broadcast/delete/<id>` | DELETE | Soft-deletes the broadcast and every customer row of it, in both languages. Vendors and staff can only delete their visible stores' broadcasts. |
| GET | `notification/broadcast/stores` | VIEW | `records:[{store_id, store_name, follower_count}]`. The admin and sub admins get every India store. |
| GET | `notification/broadcast/customers?q=&page=` | ADD, admin or sub admin only (vendor/staff 403) | `records:[{id,name,email,phone}]` plus `paginate`. The search matches name, email or phone; every word must match. It needs at least 2 characters. Pages hold 20 records. |

### Shopper (customers only; panel users get 403)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `notification/list?limit=&page=&sortby=` (alias `get-notifications`) | Returns `paginate`, `unread_count`, `data` (the Laravel rows) and `records:[{id, message:"<title>: <data>", is_read, created_at (ISO UTC, Z), store_name, link}]`. The window defaults to 6 months; `sortby` takes values like `"7 days"`. `unread_count` uses the same window and language as the list. |
| POST | `notification/mark-read` `{notification_id}` | Marks both language copies read. Without an id: "The notification id field is required."; someone else's or an unknown id: "Notification not found". |
| POST | `notification/mark-all-read` | Marks all of the shopper's notifications read. |
| POST | `notification/update` `{is_deleted:true, notification_id}` | Soft-deletes both copies. `{is_deleted:false}` still marks everything read. |
| POST | `notification/socket-ticket` | Returns `{ticket, expires_in: 30}` with `Cache-Control: no-store`. The limit is 20 per minute, then 429. The ticket remembers the `language_code` of the request. |

`link` is either null or a relative in-site path. The storefront has no store page yet, so it is null for now.

## WebSocket `ws/notifications/`

1. Get a ticket from `notification/socket-ticket`. It works once and expires after 30 s. Cache prefix
   `shopper-ws-ticket:`; chat tickets do not open this socket.
2. Open `wss://<api host>/ws/notifications/` and send `{"type":"auth","ticket":"..."}` as the first message.
   **Never put the access token in the URL.**
3. The server answers `{"type":"ready","unread_count":n}`, counted over the default list window in the ticket's
   language. `{"type":"ping"}` is answered with `{"type":"pong"}`. Ping every ~25 s.
4. New notifications arrive as `{"type":"notification","event":"notification", id, message, is_read, created_at,
   store_name, link}`. The server group is `shopper-<user_id>`. **Which id:** the event carries every language's copy,
   and the socket sends the copy in the ticket's language. The pushed `id` is therefore the same id the shopper's
   list shows in that language. The storefront de-duplicates by id, and mark-read works with either copy's id.

Close codes:

- 4401: the ticket is missing, invalid, expired or already used; the first message was not `auth`; or the session was
  signed out later.
- 4403: the account is not a customer, or it is switched off or deleted.
- 4408: idle. 4429: too many frames. 1009: the frame is too large.

The client stops reconnecting after 4401 or 4403 and reconnects with backoff after any other close.

## Configuration

| Env var | Meaning |
| --- | --- |
| `SHOPPER_WS_ALLOWED_ORIGINS` | Comma-separated storefront origins that may open `ws/notifications/`, e.g. `https://curemedz.in,https://www.curemedz.in`. Empty means closed in production; with `DEBUG` it is `*`. |
| `CHAT_WS_ALLOWED_ORIGINS` | The admin origins for `ws/chat/`. This is a separate list. |
| `CHANNEL_REDIS_URL` | Redis for the channel layer, e.g. `redis://127.0.0.1:6379/2`. **Required in production** whenever more than one process runs: the web workers push through it to the socket process. Without it an in-memory layer is used, which only works within one process. |
| `CACHE_URL` | Shared cache (Redis). Tickets and rate counters live in it, so the API workers and the socket process must share it. |

Tests force an in-memory channel layer (`config/settings/test.py`).

## Running the socket process

Both sockets (`ws/chat/` and `ws/notifications/`) and HTTP are served by `config.asgi:application`:

```bash
daphne -b 127.0.0.1 -p 8001 config.asgi:application
```

Put a reverse proxy in front of it and forward the upgrade headers. nginx example:

```nginx
location /ws/ {
    proxy_pass http://127.0.0.1:8001;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header Origin $http_origin;
    proxy_read_timeout 120s;   # the page pings every ~25 s; the server drops a socket after 90 s of silence
}
```

HTTP can keep running under gunicorn/WSGI. Send only `/ws/` to daphne. For local development, `runserver` speaks
WebSocket too, because `daphne` is in `INSTALLED_APPS` when it is installed.

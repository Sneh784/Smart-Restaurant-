# Restaurant tables and QR codes

## Setup

Use Node 24 and MySQL 8. Run npm ci in Smart RestaurantBackend.
For a new database run the repository's schema.sql once. For an existing
database check SHOW TABLES first. If missing, run only the corresponding
CREATE TABLE statements for restaurant_tables and then qr_codes from schema.sql
after the tenant and branch prerequisites. No separate migration runner exists.

Configure the backend .env using .env.example. Keep secrets out of Git.
Set QR_MENU_URL to the full customer menu address, e.g. https://example.org/menu.
The encoder adds or replaces the token query parameter. Changing this setting
affects new and regenerated codes. The menu module is empty. A customer client
must pass the token to the public scan endpoint. No menu page is included.
Set JWT_SECRET to a private random key of at least 32 bytes shared with the
trusted issuer. Generate one locally with the following command.

    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

Run npm start. The default port is 5009. Use HTTPS in deployment.
Avoid logging scan URLs, bearer tokens or response bodies.

## Access and Postman

Protected requests require Authorization: Bearer <JWT>. The server verifies
HS256, exp, sub (or user_id), tenant_id and optional branch_id. IDs are
positive integers or decimal strings. An active user must have an active
owner membership in an active or trial tenant. Owners can manage all active
branches of their tenant unless the issuer restricts the token to one branch.
The role comes from MySQL. The repository contains no login implementation.

For local testing only, use a disposable database and a development key.
Replace 1 with the actual active owner user and tenant IDs in this command.

    node -r dotenv/config -e "console.log(require('jsonwebtoken').sign({sub:'1',tenant_id:1},process.env.JWT_SECRET,{expiresIn:'15m'}))"

Import restaurant-tables.postman_collection.json into Postman. Set jwt in
a private local environment to the resulting token without the Bearer prefix.
Set baseUrl, branchId and number in collection variables. Use a fresh number
each run because inactive tables retain their number. Run in order against a
test database. Create saves tableId and token, regeneration replaces token,
and the last request deactivates the table. Use Send and Download for PNG.
Saved examples abbreviate base64 and omit binary bodies. Public scans use No Auth.

## HTTP reference

Paths below are relative to /api/restaurant-tables except the public route.
JSON responses use 200 unless indicated. Table and QR objects use the schema
column names. IDs larger than the safe JavaScript range should be sent as strings.

| Method | Path | Input and response |
| --- | --- | --- |
| POST | / | Required branch_id and table_number. Returns 201 with table, qr_code and image_base64 (PNG). |
| GET | / | Optional branch_id, status and literal substring search. Returns an array. |
| GET | /:id | Returns a table. |
| PUT | /:id | Supply changed fields. Returns the updated table. Branch transfers are rejected. |
| PATCH | /:id/status | Send only status. Returns the updated table. |
| DELETE | /:id | Marks inactive and revokes QR atomically. Returns the table. |
| GET | /:id/qr-code | Returns QR metadata including token and destination_url. |
| GET | /:id/qr-code/image | Returns image/png inline. |
| GET | /:id/qr-code/download | Returns image/png as an attachment. |
| POST | /:id/qr-code/regenerate | Replaces the token in place and clears expiry. Returns QR metadata. |
| PATCH | /:id/qr-code/revoke | Disables scanning. Returns QR metadata. |
| PATCH | /:id/qr-code/reactivate | Requires an unexpired code and non-inactive table. Returns QR metadata. |
| GET | /api/public/qr/:token | No authentication. Returns tenant_id, restaurant_name, branch_id, branch_name, table_id and table_number. |

Table numbers contain 1 to 32 characters after trimming. Optional capacity
ranges from 1 to 65535 (default 2). location_description accepts null or
1 to 160 characters. Status defaults to available and also accepts occupied,
reserved or inactive. Creation with inactive starts revoked. Returning to
service requires explicit QR reactivation or regeneration. Ordinary edits
preserve the token. Expiration uses the database clock.

Errors have an error string. Invalid input returns 400, missing or invalid
credentials 401, insufficient role or conflicting branch scope 403, hidden
or unavailable resources and invalidated scans 404, duplicate numbers and
invalid transitions 409, unexpected failures 500 and missing JWT configuration 503.

## Verification

Run npm test. The API tests use an in-memory SQLite adapter and real HTTP,
JWT and PNG generation. They simulate QR insert failure. They do not cover
MySQL locking, collation or foreign key enforcement. No build script is defined.

For MySQL verification, run the collection on a disposable schema. Repeat
Create with the same number for 409. Before regeneration set expires_at to
CURRENT_TIMESTAMP on the test QR row and expect scan 404 and reactivate 409.
Regenerate, verify the old token returns 404 and scan the replacement before
deactivation. Confirm only one QR row exists for the table.

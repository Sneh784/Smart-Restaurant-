# Single Super Admin

Use Node 24, MySQL 8 and npm ci in the backend directory. Keep the local
.env private. Rotate any credentials previously committed or shared. The
example password must be replaced before production seeding.

1. Configure DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME. Set the
   authorized address in SUPERADMIN_EMAIL (lowercase), SUPERADMIN_PASSWORD
   (12 or more characters, at most 72 UTF-8 bytes), BCRYPT_SALT_ROUNDS
   (10 to 15, recommended 12), JWT_SECRET (at least 32 random bytes encoded
   as hex or base64) and JWT_EXPIRES_IN (e.g. 1d, maximum 7d).
2. For a new database load ../schema.sql. For an existing database back it
   up, pause writes, select the application database and run
   migrations/001_superadmin.sql once. Check for multiple super_admin_accounts
   rows or multiple superadmin role assignments first. Resolve conflicts
   manually. MySQL DDL commits independently. Inspect partial changes before
   retrying any failed statement. Do not run both schema paths.
3. The role requires an existing active or trial tenant. Set
   SUPERADMIN_TENANT_ID when more than one exists. Only one membership
   anchors this global role. No tenant is created by the seed.
4. Run npm run seed:superadmin using a privileged provisioning connection.
   Repeating the seed leaves the existing hash intact. Changing the environment
   password does not reset an existing account. A conflicting user or
   inconsistent assignment requires manual review. Limit the runtime DB
   account to reading authorization records and updating session_hash
   for this module. Keep role grants and account creation out of runtime APIs.
5. Run npm test and npm start. In production set NODE_ENV=production and
   TRUSTED_PROXY_IP to the IP of the TLS reverse proxy. Block direct backend
   access and have the proxy overwrite forwarded protocol and client IP
   headers. Login allows five failed attempts per IP per 15 minutes per
   process. Use a shared limit at the proxy for multiple instances.

## API

POST /api/superadmin/login accepts application/json with only email and
password string fields. A 200 response contains success, message and data
with email, role and token. Send the token in the Authorization header as
Bearer followed by a space and the token for both requests below.

- GET /api/superadmin/profile returns data.email and data.role.
- POST /api/superadmin/logout clears the current session. Replaying that
  token returns 401. A new login also replaces the previous session.

The JWT contains the user ID, email, role, audience, expiry and a random
session identifier. Only a SHA-256 digest of that identifier is stored.
Every protected request rechecks the account and active membership role.
Invalid data returns 400, failed credentials or sessions 401, denied
access 403, rate limiting 429 and unexpected server errors 500.
No registration or public seed endpoint exists.

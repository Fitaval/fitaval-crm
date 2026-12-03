# Fitaval CRM frontend security remediation

## Changes made

- Access JWTs now remain in runtime memory only.
- Refresh JWTs are no longer read, stored, or persisted by frontend JavaScript. Browser refresh uses the backend's HttpOnly cookie.
- Legacy localStorage/sessionStorage token values are removed on session access and logout.
- Pending signup data no longer stores or resubmits a plaintext password.
- CRM API response caching is memory-only. Legacy persisted CRM cache entries are purged.
- Notifications are no longer persisted in localStorage.
- Gym verification display state is no longer persisted as a browser-controlled localStorage map and no longer falls back to a shared hardcoded gym key.
- CRM authentication no longer treats cached profile data as proof of a valid session.
- The Super Admin interface verifies the current user against `/auth/me/` before rendering its protected UI.
- External notification links are restricted to HTTPS and opened with `noopener,noreferrer`; protocol-relative destinations are rejected.
- Production API configuration validation requires a valid HTTPS URL without embedded credentials or localhost targets.
- OTP screens and validation now consistently require exactly four digits.

## Deployment notes

Deploy the backend and frontend changes together. Existing users may need to sign in again because old browser-stored refresh tokens are deliberately discarded. The backend must allow the exact frontend origin in `CORS_ALLOWED_ORIGINS`, and the application must use HTTPS in production.

The backend security deployment guide describes credential rotation, the `FIELD_ENCRYPTION_KEY`, the bank-data migration and validation steps.

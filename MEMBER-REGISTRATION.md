# Member registration
The public website now offers individual username/password registration.
A member must provide the privately distributed shared invitation code.
Each new account is authorized in the ledger_members table by the
register-member Edge Function; the existing row-level security policies
allow all authorized members to use the same payment records.

## Backend
The deployed Edge Function source is register-member.ts. Deploy it as
register-member, with its entrypoint named index.ts. It validates the invitation
hash server-side and uses the project-provided server-only API key.
It is callable before sign-in because the invitation code is the authorization
gate. Do not add the actual invitation code or server secret to this repository.

The invitation schema is member-registration.sql. Rotate the invitation code
by generating a fresh code in the format NANCHON- followed by 32 uppercase
hexadecimal characters, hashing it offline with SHA-256, and replacing the
stored hash. Existing members retain access after rotation.

The username is normalized to lowercase. Passwords must contain at least 12
characters. No personal email address is needed: the app uses an internal
non-deliverable email alias for Supabase Auth. Automated email password recovery
is not available; an administrator must handle credential resets.

# Supabase Postgres Deployment Notes

The beta app uses Prisma with SQLite for local development because no Supabase environment is configured in this workspace. The schema is intentionally portable: the auth, saved build, share link, evidence, upload, review, and audit models do not depend on SQLite-only features.

For a hosted beta deployment, use Supabase Postgres as the primary database target:

1. Create a Supabase project and copy the pooled connection URL into `DATABASE_URL`.
2. Copy the direct connection URL into `DIRECT_URL` for migrations.
3. Keep uploaded files in quarantined server storage until Supabase Storage is wired behind the same upload repository/service layer.
4. Generate a Postgres Prisma migration from the same models before production deployment.
5. Keep the existing repository functions as the only UI-facing persistence API.

Example environment values:

```env
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres.[project-ref]:[password]@aws-0-us-east-1.pooler.supabase.com:5432/postgres"
DEMO_ADMIN_PASSWORD="replace-this"
ADMIN_UPLOAD_TOKEN="replace-this"
NEXT_PUBLIC_APP_URL="https://your-beta-domain.example"
```

Trust boundary reminders:

- NHTSA and FuelEconomy data enrich vehicles, but do not prove aftermarket compatibility.
- Uploaded ACES/PIES/manual/model files are validated for structure and policy only.
- Admin approval creates evidence metadata, not engineering certification.
- Unreviewed assets remain quarantined or pending review.

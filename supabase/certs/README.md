Download the public database CA certificate from Supabase Dashboard → Database → Settings → SSL Configuration, or the official Supabase downloads bucket. Save it as `prod-ca-2021.crt` in this directory. The importer keeps TLS chain and hostname verification enabled. The certificate is ignored because each project may use a different CA.

Use `SUPABASE_DB_CA` to select a different local certificate path. Never disable TLS verification to work around a certificate error.

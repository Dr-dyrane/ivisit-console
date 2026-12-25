# Supabase Schema Inspector Scripts

Three ways to inspect your Supabase database schema. Choose based on your preference.

## 1. 🚀 **SQL Editor (Easiest)**

### `inspect-schema.sql`

**No setup required!** Just copy-paste into Supabase SQL Editor.

**Steps:**
1. Go to your Supabase project: https://app.supabase.com
2. Click **"SQL Editor"** in left sidebar
3. Click **"New Query"**
4. Copy entire contents of `inspect-schema.sql`
5. Paste and click **"Run"**

**What it shows:**
- ✅ All tables with column counts and sizes
- ✅ Detailed schema (columns, types, nullability)
- ✅ Row counts per table
- ✅ Indexes and primary keys
- ✅ Foreign key relationships

**Advantages:**
- No dependencies
- Fastest to run
- Can save queries for later

---

## 2. 💻 **CLI Interactive (Node.js)**

### `inspect-schema-cli.js`

Interactive terminal prompts for credentials.

**Prerequisites:**
```bash
npm install @supabase/supabase-js dotenv
```

**Steps:**
```bash
node scripts/inspect-schema-cli.js
```

**It will prompt you for:**
1. Supabase URL (find in Settings → API)
2. Service Role Key or Anon Key

**Advantages:**
- Interactive prompts
- Pretty formatted output
- Shows row counts
- Error handling

---

## 3. 🛠️ **Auto from .env (Node.js)**

### `inspect-supabase-schema.js`

Reads credentials from `.env` file automatically.

**Prerequisites:**
```bash
npm install @supabase/supabase-js dotenv
```

**Ensure `.env` has:**
```
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your_key_here
```

**Steps:**
```bash
node scripts/inspect-supabase-schema.js
```

**Output:**
- Creates `supabase-schema.json` in scripts folder
- Displays schema in terminal
- Includes sample rows from each table

**Advantages:**
- Uses existing .env
- Saves JSON for reference
- Shows sample data

---

## 4. 🐚 **Shell Script (Unix/Mac/WSL)**

### `inspect-schema.sh`

For bash/shell environments (Linux, macOS, or WSL on Windows).

**Prerequisites:**
- `curl` (usually pre-installed)
- `jq` (optional, for formatting): `brew install jq` (Mac) or `apt-get install jq` (Linux)

**Steps:**
```bash
chmod +x scripts/inspect-schema.sh
./scripts/inspect-schema.sh
```

**Advantages:**
- No Node.js required
- Pure REST API calls
- Portable

---

## 📊 **What You'll Get**

From any script, you'll see your database structure:

```
TABLE: profiles
────────────────────────────────────────────────────────────
  Column 1          | Data Type            | Constraint
  id                | uuid                 | NOT NULL
  email             | text                 | NOT NULL
  role              | text                 | NULL
  created_at        | timestamp with tz    | NOT NULL
  
📊 Row count: 24
```

---

## 🔑 **Finding Your Credentials**

### Supabase URL & Anon Key:
1. Go to https://app.supabase.com
2. Click your project
3. Click **"Settings"** → **"API"**
4. Copy **Project URL** and **anon (public)** key

### Service Role Key (if needed):
1. Same location as above
2. Copy **service_role (secret)** key
3. ⚠️ Keep this secret! Don't commit to git

---

## 💡 **Common Queries**

Once you know your schema, use these to feed proper data:

### Get all tables:
```sql
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
```

### Get specific table structure:
```sql
SELECT column_name, data_type, is_nullable FROM information_schema.columns 
WHERE table_name = 'hospitals' AND table_schema = 'public';
```

### Count rows in table:
```sql
SELECT COUNT(*) FROM hospitals;
```

### See sample data:
```sql
SELECT * FROM hospitals LIMIT 5;
```

---

## 🎯 **Next Steps**

Once you have the schema, update your services:

1. **Check data types** - Match with TypeScript interfaces
2. **Note relationships** - Foreign keys for joins
3. **Review row counts** - For pagination
4. **Update PageDataContext** - Feed correct queries
5. **Create TypeScript interfaces** - One per table

---

## ❓ **Troubleshooting**

**"Invalid API key"**
- Copy full anon key from Supabase dashboard
- Paste without quotes in .env

**"Invalid URL"**
- Ensure URL format: `https://xxx.supabase.co`
- No trailing slash

**"No tables found"**
- Check you're in `public` schema
- Verify API key has read access

---

## 📝 **Example Output**

```json
{
  "hospitals": {
    "columns": [
      {
        "name": "id",
        "type": "uuid",
        "nullable": false,
        "default": "gen_random_uuid()"
      },
      {
        "name": "name",
        "type": "text",
        "nullable": false,
        "default": null
      }
    ]
  }
}
```

## Local synthetic preview promotion gate (no production deployment)

Use a fresh directory for each candidate instead of overwriting the active preview.
The synthetic server must bind only to loopback. The production-safe profile
keeps approved photo and location editing enabled while leaving the unverified
combined cash command disabled. The legacy full-demo profile remains available
for isolated experiments but cannot pass this promotion gate.

```sh
BUILD_PATH=/absolute/path/to/candidate SYNTHETIC_PREVIEW_PROFILE=production-safe node scripts/build-synthetic-preview.cjs
# Run the existing private synthetic preview server on 127.0.0.1:4568 with this exact candidate.
node scripts/preview-artifact-gate.cjs seal /absolute/path/to/candidate /absolute/path/to/candidate-receipt.json http://127.0.0.1:4568 scripts/preview-regressions /absolute/path/to/candidate-replay
# Before replacing the active preview, on the destination machine:
node scripts/preview-artifact-gate.cjs verify /absolute/path/to/candidate /absolute/path/to/candidate-receipt.json
# After switching, require the active origin to serve the exact tested files:
node scripts/preview-artifact-gate.cjs verify /absolute/path/to/candidate /absolute/path/to/candidate-receipt.json http://127.0.0.1:4568
```

The named matrix in `preview-regression-matrix.cjs` invokes the existing saved
browser fixtures versioned in scripts/preview-regressions, requiring full
coverage rather than an arbitrary command exit code. Keep these fixture sources
under Git review with the app. They require the existing private synthetic server
with its established fixture seed/routes, a local Playwright module (available
via the project or NODE_PATH), and an installed Chromium. Set
PREVIEW_CHROMIUM_MODULE to an explicitly supplied @sparticuz/chromium module
when using the cloud harness, or PREVIEW_CHROMIUM_PATH to a local Chromium binary.
No browser is downloaded by the gate. The fixture directory can also point to
a preserved external evidence directory during a supervised migration; source
hashes are recorded in either case.
Missing cases, skipped subchecks, insufficient success markers, or failed fixtures
block promotion. It records source hashes, replay-log hashes and named case
results tied to the exact build digest. No older passing report can attest a
new build. An interrupted replay can resume from a partial result only when
the same exact build digest, fixture source hash and saved log hash still match;
all changed/missing/failed cases rerun. The gate also runs the full Jest suite. All established 4568 browser
fixtures use the exact candidate on that origin; only fixture-local alternative
ports are normalized, never compiled files. Tests and server must use the same exact
build, not a rewritten copy. It checks every artifact file's SHA-256, including
entry HTML, the asset manifest and lazy JS/CSS chunks, before and after replay.
The private synthetic server's marked local Demo control injection is normalized
for the HTML comparison and its intentionally disabled service worker must return
404; all other served files must match exact artifact bytes.
A changed build, missing media feature switch, wrong cash configuration, stale
server, or HTTP 200 fallback for a missing JS file fails closed. Keep the
receipt outside the build and keep the previous verified preview available
until the post-switch check passes; if it fails, restore the previous preview.
This script never switches servers or deploys production itself. Its receipt is
a local process record rather than a security signature or authorization to
deploy; do not manually create one or substitute placeholder fixtures.

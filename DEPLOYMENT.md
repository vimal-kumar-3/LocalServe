# TAKUMI: free test deployment on Render

Prepared 24 December 2026. Nothing has been deployed and no service has been created.

## Read first: test data only
An earlier audit of this code found serious holes that become reachable by anyone once it is public.
They are **not fixed** by this deployment work:
- `POST /api/bookings/{id}/pay` marks a booking paid with any amount.
- An SVG uploaded at registration can steal the admin token if opened in its own tab.
- Any approved professional can pull an open booking out of the queue through the quote API.
- Job status rules and the start OTP can be bypassed. There is no login rate limit.

Do not share the URL or enter real customer data or real ID documents until these are fixed.

## 1. What changed

Created: `render.yaml`, `render-environment.example`, `DEPLOYMENT.md`, `backend/Dockerfile`,
`backend/.dockerignore`, `application-local.yml`, `application-production.yml`,
`service/storage/{ObjectStore,LocalObjectStore,S3ObjectStore}.java`,
`config/{ProductionSettings,ProductionSettingsCheck}.java`, `DeploymentConfigTest.java`.

Modified: `application.yml` (PORT, default profile), `DocumentStorageService.java` (uses the storage
abstraction), `src/api/takumiApi.js` (API base URL), `vite.config.js` (Render build guard),
`.gitignore`, and `dist/` (rebuilt).

No API contract, database table, Flyway migration or Maven/npm dependency changed.

## 2. How it is configured

**Backend** (Docker web service, root `backend`)
- Build: `docker build` on Render, which runs `mvn -B -ntp clean package -Dmaven.test.skip=true`.
- Start: `java -jar /app/app.jar`. There is no dashboard build or start command to fill in.
- Profile `production`: listens on `0.0.0.0:$PORT`, accepts only exact https CORS origins,
  and refuses to start if CORS, the JWT secret or document storage is unsafe.
- Health check: the existing `/api/health`. It does not query the database, but the app only starts
  after Flyway and schema validation succeed.
- The Docker build does not use `mvnw.cmd`: it is a Windows script that launches a bundled Maven, and
  `.mvn/maven.config` holds a `D:\` path. The Maven image replaces both. Local use is unchanged.

**Frontend** (static site)
- Build: `npm install && npm run build`. Publish: `dist`.
- `VITE_API_BASE_URL` is the backend origin, without `/api`. It is baked in at build time.
- All paths rewrite to `/index.html`.

**Database**: Render PostgreSQL 18, private network only. The app's existing `DB_HOST`, `DB_PORT`,
`DB_NAME`, `DB_USERNAME` and `DB_PASSWORD` are filled from it. (`SPRING_DATASOURCE_*` is not used,
and Render's `postgresql://` connection string is not a JDBC URL.) Flyway runs V1 to V8 at startup.

**Variables**: see `render-environment.example`.

## 3. Document storage

A free Render web service loses its local files on every restart, redeploy or spin-down, and cannot
have a disk. Documents therefore go to a **private** S3-compatible bucket. They are still read only
through the admin API.

| Option | Cost and limits (check at sign-up) |
| --- | --- |
| Backblaze B2 (suggested) | 10 GB free, reported as needing no card |
| Cloudflare R2 | 10 GB free, needs a payment method |
| Supabase Storage | 1 GB free, project pauses after a week idle |
| Render persistent disk | Needs a paid service. Not configured |

These figures come from third-party comparisons, not the providers' own pages.
For a throwaway run without a bucket, set `UPLOAD_STORAGE=local` and `UPLOAD_ALLOW_EPHEMERAL=true`.
Uploaded documents will then be lost.

Backblaze setup: create a **Private** bucket; create an application key limited to it with read and
write access; copy the endpoint (`https://s3.<region>.backblazeb2.com`), the region, the bucket name,
the keyID and the applicationKey.

## 4. Deploy

### a. Check locally (PowerShell, everything on D:)
```powershell
cd D:\Main_Desktop\Local_services_Group_project\TAKUMI
New-Item -ItemType Directory -Force D:\TAKUMI_Temp | Out-Null
$env:TEMP="D:\TAKUMI_Temp"; $env:TMP="D:\TAKUMI_Temp"
$env:npm_config_cache="D:\TAKUMI_NPM_Cache"
npm install
npm run build
cd backend
.\mvnw.cmd clean test      # set DB_PASSWORD and JWT_SECRET as you normally do
```
The integration test uses whatever database is configured, so a separate test database is safer.
**Do not push until these tests pass.** They could not be run while preparing this.

### b. Put the code on GitHub (private repository)
```powershell
cd D:\Main_Desktop\Local_services_Group_project\TAKUMI
git init
git add .
git status     # confirm: no .env, no database backups, no uploaded documents, no node_modules
git commit -m "Prepare Render deployment"
git branch -M main
git remote add origin https://github.com/<you>/<private-repo>.git
git push -u origin main
```

### c. Create the Blueprint
1. In the Render dashboard choose **New > Blueprint** and connect the repository.
2. Check that both services and the database show the **Free** plan. Stop if Render asks you to pay.
3. Enter the prompted values:
   - `FRONTEND_URL`: `https://takumi-frontend.onrender.com`
   - `VITE_API_BASE_URL`: `https://takumi-backend.onrender.com`
   - the five `S3_*` values
4. Apply.
5. Open each service and note its real URL. Render adds a suffix if a name is taken. If a URL differs,
   correct the variable, then redeploy that service (the frontend must be rebuilt).

### d. Create the admin (free services have no shell)
1. On `takumi-backend` add `TAKUMI_PROVISION_ADMIN=true` and `TAKUMI_ADMIN_PASSWORD=<strong password>`.
2. Deploy. The log should say the account `ops@takumi.local` was provisioned.
3. Sign in, then **delete both variables** and deploy again.

### e. Check
- `https://<backend>/api/health` returns `UP`.
- Refreshing `https://<frontend>/services` loads the page, not a 404.
- Register a customer; sign in as admin.
- Register a professional with a document, open it as admin, redeploy the backend, open it again.

## 5. Optional: bring your local data

A fresh, empty database is the safer choice. To copy existing data you must load it **before** the
backend first runs, into an empty database:

1. In Render, create the database by hand first: name `takumi-database`, database `takumi`, user
   `takumi`, PostgreSQL 18, Singapore, Free. Temporarily allow your IP address.
2. Dump locally (this only reads your database):
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -h localhost -U postgres -d Takumi -Fc --no-owner --no-privileges -f D:\TAKUMI_Temp\takumi.dump
   ```
3. Restore to Render, using its **External Database URL**:
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" --no-owner --no-privileges --exit-on-error -d "<external url>?sslmode=require" D:\TAKUMI_Temp\takumi.dump
   ```
4. Upload the contents of `D:\TAKUMI_Uploads` to the bucket, keeping the `pro-<id>/file` paths.
5. Then create the Blueprint. It reuses the database by name and closes outside access.

This sends personal data and password hashes to a cloud service. Do it only if you mean to.

## 6. Free plan limits
- The database **expires 30 days after creation**. After a 14-day grace period it is deleted with its
  data. There are no backups. Note the date.
- The backend sleeps after 15 idle minutes; the next request takes about a minute.
- 750 free instance hours per workspace per month. One free database per workspace.
- 0.1 CPU: startup and sign-in will be slow. This has not been measured.
- Outbound SMTP ports are blocked.

Sources: https://render.com/docs/free and https://render.com/docs/blueprint-spec

## 7. What was tested

| Check | Result |
| --- | --- |
| `npm install` and production build | Passed |
| Render build guard (missing or localhost API URL) | Build stops, as intended |
| Cross-origin sign-in, bearer token, admin document fetch | Passed in Chromium against a **mock** API |
| Deep links with SPA rewrite | Passed on a local server imitating the rule |
| Vite dev proxy | Passed |
| New `DeploymentConfigTest` (3 tests) | Passed, compiled with stand-ins for Spring annotations |
| S3 signatures compared with AWS's `botocore` library | 12 of 12 match |
| S3 upload and download of 5 MB, wrong key, missing file | Passed against the `moto` emulator |
| V1 to V8 as a non-superuser | Passed on PostgreSQL **16** with `psql` |
| Dump and restore into an empty database | Passed on PostgreSQL 16 |
| `hadolint` on the Dockerfile; YAML syntax | Passed |
| Secrets pattern scan | Nothing found |

**Not run:** `mvnw.cmd test` and any Spring startup (Maven dependencies could not be downloaded);
the Docker build (no Docker); Render's Blueprint validation; a real Backblaze bucket; PostgreSQL 18;
the real Spring CORS filter. Treat the first Render build as the first real backend test.

## 8. Left for you
Run the tests, fix the security issues above, create the bucket, push to GitHub, apply the Blueprint,
create the admin, and note the database expiry date.

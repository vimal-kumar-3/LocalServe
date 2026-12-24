# TAKUMI — Database Setup, Backup, pgAdmin & Migration Guide

## 1. PostgreSQL 18 Environment
- **Host**: `localhost`
- **Port**: `5432`
- **Database**: `Takumi`
- **Username**: `postgres`
- **PostgreSQL Binaries (this system)**: `D:\PG_Install_New\bin`

> **Note**: Never commit `.env` or real passwords to Git. Copy [.env.example](file:///D:/Main_Desktop/Local_services_Group_project/TAKUMI/.env.example) to `.env` for local development.

## 2. Backup & Restore Procedures

### Create a Plain-SQL Backup (before any schema change)
```powershell
$env:PGPASSWORD = "your_password"
& "D:\PG_Install_New\bin\pg_dump.exe" -h localhost -p 5432 -U postgres -d Takumi -F p -f "database\backups\takumi_backup_$(Get-Date -Format yyyyMMdd_HHmmss).sql"
```

### Create a Custom-Format Compressed Backup (recommended for production)
```powershell
$env:PGPASSWORD = "your_password"
& "D:\PG_Install_New\bin\pg_dump.exe" -h localhost -p 5432 -U postgres -d Takumi -F c -f "database\backups\takumi_backup.dump"
```

### Restore from Backup
```powershell
$env:PGPASSWORD = "your_password"
# Plain SQL restore:
& "D:\PG_Install_New\bin\psql.exe" -h localhost -p 5432 -U postgres -d Takumi -f "database\backups\takumi_backup.sql"

# Custom format restore:
& "D:\PG_Install_New\bin\pg_restore.exe" -h localhost -p 5432 -U postgres -d Takumi --clean --if-exists "database\backups\takumi_backup.dump"
```

## 3. Connecting pgAdmin 4
1. Open **pgAdmin 4**.
2. Right-click **Servers** -> **Register** -> **Server...**
3. **General tab**: Name = `TAKUMI Local PG18`.
4. **Connection tab**:
   - Host name/address: `localhost`
   - Port: `5432`
   - Maintenance database: `Takumi`
   - Username: `postgres`
   - Password: *(your postgres password)*
5. Click **Save** and expand `Databases -> Takumi -> Schemas -> public -> Tables`.

## 4. Running Flyway Migrations & Spring Boot
Spring Boot automatically runs Flyway migrations (`V1` through `V6`) on startup (`baseline-on-migrate: true`, `baseline-version: "0"`).

```powershell
cd D:\Main_Desktop\Local_services_Group_project\TAKUMI\backend
$env:DB_HOST = "localhost"
$env:DB_PORT = "5432"
$env:DB_NAME = "Takumi"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "your_password"

# Run integration tests (runs Flyway + validates all 20 JPA entities):
.\.mvn\apache-maven-3.9.9\bin\mvn.cmd test

# Run the Spring Boot backend:
.\.mvn\apache-maven-3.9.9\bin\mvn.cmd spring-boot:run
```

## 5. Verifying Database Structure
Run [verify_takumi_database.sql](file:///D:/Main_Desktop/Local_services_Group_project/TAKUMI/database/verify_takumi_database.sql):
```powershell
$env:PGPASSWORD = "your_password"
& "D:\PG_Install_New\bin\psql.exe" -h localhost -p 5432 -U postgres -d Takumi -f "D:\Main_Desktop\Local_services_Group_project\TAKUMI\database\verify_takumi_database.sql"
```

## 6. Optional: Installing PostGIS on Windows (PostgreSQL 18)
1. Launch **Application Stack Builder** from `D:\PG_Install_New\bin\stackbuilder.exe` (or Start Menu).
2. Select your PostgreSQL 18 server.
3. Expand **Spatial Extensions** and select **PostGIS Bundle for PostgreSQL 18 (x64)**.
4. Complete the wizard, then execute [optional_postgis_upgrade.sql](file:///D:/Main_Desktop/Local_services_Group_project/TAKUMI/database/optional_postgis_upgrade.sql) against `Takumi`.

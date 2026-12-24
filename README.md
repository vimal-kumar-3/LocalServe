# LocalServe – Local Service Marketplace

A full-stack web application that connects customers with local service professionals for home maintenance and repair services.

LocalServe aims to simplify the process of discovering professionals, requesting services, managing bookings, and tracking payments through a centralized platform.


## Overview

LocalServe is a service marketplace designed to connect customers with professionals such as electricians, plumbers, carpenters, painters, and AC repair technicians.

The platform includes separate roles for customers, professionals, and administrators. Professionals can register and submit documents for verification, customers can request services, and administrators can manage platform operations.

## Key Features

### Customer
- User registration and login
- Customer profile management
- Service categories and professional discovery
- Service booking requests
- Booking status tracking
- Cash and UPI payment workflow
- Notifications and reviews

### Professional
- Professional registration
- Profile and service information
- Document submission for verification
- Booking request management
- Accepting booking requests
- Payment and settlement-related workflows

### Administrator
- Professional verification and management
- User and service category management
- Booking and payment management
- UPI payment verification
- Commission and settlement management
- Administrative audit records


## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Backend | Java, Spring Boot |
| Security | Spring Security, JWT |
| Database | PostgreSQL |
| Database Migration | Flyway |
| Build Tool | Maven |
| API Communication | REST APIs |
| Deployment Preparation | Render, Docker |

## Architecture

The application follows a frontend-backend architecture.

```text
             Customer / Professional / Admin
                           |
                           v
                   React + Vite
                     Frontend
                           |
                        REST API
                           |
                           v
                  Spring Boot Backend
                           |
               Spring Security + JWT
                           |
                           v
                      PostgreSQL
                           |
                      Flyway
                  Database Migrations
```

## Project Structure

```text
LocalServe/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   └── resources/
│   │   │       └── db/migration/
│   │   └── test/
│   ├── Dockerfile
│   └── pom.xml
│
├── database/
│   ├── takumi_complete_schema.sql
│   └── verify_takumi_database.sql
│
├── docs/
│   ├── DATABASE_ARCHITECTURE.md
│   └── DATABASE_SETUP.md
│
├── public/
├── src/
├── .env.example
├── package.json
├── render.yaml
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- Java JDK
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/vimal-kumar-3/LocalServe.git
cd LocalServe
```

### 2. Frontend Setup

```bash
npm install
npm run dev
```

The frontend development server will start using Vite. Open the local URL displayed in the terminal.

### 3. Backend Setup

Create a PostgreSQL database named `Takumi`.

Configure the required environment variables using the `.env.example` file as a reference. Spring Boot requires these values to be available in the process environment.

From the backend directory, run:

**Windows PowerShell**
```powershell
.\mvnw.cmd spring-boot:run
```

The backend runs on port `8080` by default, subject to configuration.

### 4. Verify Backend

Open:

```text
http://localhost:8080/api/health
```

A successful response indicates that the backend health endpoint is available.

## Database

- PostgreSQL is used for relational data storage.
- Flyway manages database schema migrations.
- Migration scripts are maintained in `backend/src/main/resources/db/migration/`.
- Database setup documentation is available in the `docs/` directory.

## Payment Model

The planned platform payment workflow includes:

- Cash payments
- UPI QR-based payments
- Manual UPI payment verification by administrators
- Platform commission tracking
- Professional settlement management

The intended platform commission is 15% per booking.

## Testing

The project includes backend tests and frontend build validation.

Previously executed local checks include:
- Frontend production build
- Backend test suite
- PostgreSQL integration tests



## Deployment

Deployment configuration has been prepared for Render:

- React frontend as a Static Site
- Spring Boot backend using Docker
- PostgreSQL database

Deployment is intended for free-tier testing and demonstration. Persistent document storage and production security configuration require additional setup.


## Author

**Vimal Kumar**

GitHub:https://github.com/vimal-kumar-3/LocalServe

## License

This project is currently shared for learning, demonstration, and development purposes. A formal open-source license can be added separately.

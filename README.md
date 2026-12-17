# An HR Management System

Registers staff and volunteers for Watoto Church Ministries and generates contracts for staff. The backend is a PHP REST API with SQLite; the frontend is React, built with Vite. The endpoints are documented in [docs/API.md](docs/API.md).

## Running locally

Requires PHP 8.0+ with pdo_sqlite (on Windows, uncomment `extension=pdo_sqlite` in php.ini) and Node.js 18+.

1. In backend/, run `php -S localhost:8000 index.php`. The database is created at backend/data/hr.sqlite on the first request.
2. In frontend/, run `npm install`, then `npm run dev`, and open http://localhost:5173.
3. Sign in with **admin** / **admin123**.

## Configuration

| Setting | Purpose |
|---------|---------|
| ADMIN_USERNAME, ADMIN_PASSWORD | The administrator's sign-in. Locally they default to admin / admin123; in production (APP_ENV=production) sign-in is refused until they are set. |
| APP_SECRET | Key for signing sign-in tokens. Without it, a random key is created in DATA_DIR. |
| DATA_DIR | Folder for the database and token key, by default backend/data. |
| VITE_API_URL | The API's base URL for the frontend, by default http://localhost:8000/api. Set it in frontend/.env. |
| VITE_PUT_AS_POST | Set to true for hosts that block PUT; updates are then sent as POST with ?_method=PUT. |

On hosts without environment variables, such as shared PHP hosting, copy backend/config.example.php to backend/config.php and set the values there.

## Deployment

The Dockerfile builds the frontend and serves it with the API from one Apache container, at / and /api. It runs on Render's free plan:

1. New → Web Service, connect the GitHub repository; Render detects the Dockerfile.
2. Choose the Free instance type and set ADMIN_USERNAME, ADMIN_PASSWORD, and APP_SECRET.
3. Deploy. The URL is shown at the top of the service page.

The free plan has no persistent disk, so records are cleared when the service restarts, and it sleeps after 15 minutes idle, taking about a minute to wake. To keep records, mount a disk at /data.

## Using the application

| Page | Purpose |
|------|---------|
| Overview | Counts of staff, volunteers, and ongoing contracts, with quick actions to register someone or create a contract. |
| Staff | Staff with their position and department. A staff member's page lists their contracts, which can be added, edited, cancelled, and downloaded as PDFs. |
| Volunteers | Volunteers with their campus and team. |
| Contracts | All contracts, to create, view, edit, cancel, and download as A4 PDFs with the Watoto logo and signature lines. |
| Settings | A "coming soon" page listing the planned settings. |

Each list has a search box that matches every word typed, so "jane finance" finds Jane in Finance. Sign out is at the bottom of the menu.

## Features I would add with more time

- **Contract renewal**, creating a new contract and keeping the original marked as Renewed.
- **An Upcoming status** for contracts that have not started, which now show as Ongoing because the brief allows only Ongoing, Expired, and Cancelled.
- **Reinstating cancelled contracts** in the interface. The API already supports it.
- **User accounts and roles**, instead of one shared administrator, with separate permissions for the registry, contracts, and settings.
- **Audit logs** of who changed a record, what changed, and when.
- **Settings** for adding departments, campuses, and volunteer teams without changing the code.
- **Sorting and pagination** as the number of records grows.
- **A more responsive layout** for phones and tablets.
- **Automated tests** for the API's validation rules and employee numbering.

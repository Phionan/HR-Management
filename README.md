# An HR Management System

Registers staff and volunteers for Watoto Church Ministries and generates contracts for staff. The backend is a PHP REST API with SQLite; the frontend is React, built with Vite.

## Requirements

- PHP 8.0 or later with pdo_sqlite. On Windows, uncomment `extension=pdo_sqlite` in php.ini.
- Node.js 18 or later.

## Running the application

In backend/, run `php -S localhost:8000 index.php`. The API listens at http://localhost:8000/api and creates the database at backend/data/hr.sqlite on the first request, so PHP needs write access to backend/.

In frontend/, run `npm install`, then `npm run dev`, and open http://localhost:5173.

With Apache, set the document root to backend/ and enable mod_rewrite; the included .htaccess routes every request through index.php.

## Signing in

The application has one administrator account. Its username and password are set on the server with the ADMIN_USERNAME and ADMIN_PASSWORD environment variables. When they are not set, local development uses **admin** / **admin123**; in production (APP_ENV=production) sign-in is refused until they are set.

Signing in returns a token that lasts 8 hours. The frontend sends it with every request, and when it expires the sign-in page opens again. Sign out is at the bottom of the menu.

## Deployment

The Dockerfile builds the frontend and serves it with the PHP API from one Apache container: the frontend at / and the API at /api. The database and the key that signs tokens are kept in DATA_DIR (/data); to keep records between restarts, mount a persistent volume there.

To deploy on Render (the live demo):

1. Select New → Web Service and connect the GitHub repository. Render detects the Dockerfile.
2. Choose the Free instance type.
3. Under Environment Variables, set ADMIN_USERNAME and ADMIN_PASSWORD, and APP_SECRET so sign-ins survive restarts.
4. Select Deploy Web Service. The URL is shown at the top of the service page.

The free instance has no persistent disk, so records are cleared whenever it restarts or redeploys, and it sleeps after 15 minutes without visits, taking about a minute to wake. A paid instance with a disk mounted at /data keeps the records.

To deploy on Railway:

1. Create a project from the GitHub repository. Railway finds the Dockerfile and builds it.
2. Add a volume to the service, mounted at /data.
3. Under Variables, set ADMIN_USERNAME and ADMIN_PASSWORD.
4. Under Settings → Networking, select Generate Domain to get the public URL.

## Using the application

| Page | Purpose |
|------|---------|
| Overview | Counts staff, volunteers, and ongoing contracts; select a count to open its page. Quick Actions: Register (choose Staff or Volunteer in the form) and New Contract. |
| Staff | Staff with their photo, position (the job title of their ongoing contract), department, and whether they have an ongoing contract. A staff member's page lists their contracts, which can be added, edited, cancelled, and downloaded as PDFs. |
| Volunteers | Volunteers with their photo, campus, and team. A volunteer's page shows their details. |
| Contracts | All contracts, to create, view, and edit. A contract's details page downloads it as a PDF and, for an ongoing contract, cancels it after confirmation. |
| Settings | A "coming soon" page listing the planned settings. |

After a staff member is registered, the app offers to add their contract straight away.

The contract PDF is an A4 employment contract with the Watoto logo, the staff member's details, the position and term, standard terms, and signature lines. Cancelled and expired contracts are marked as such. The PDF is built in the browser with jsPDF.

In each list, clicking a row or its eye icon opens details and the pencil icon opens the edit form; the back arrow returns to the previous page. The search box filters the list as you type, matching names, employee numbers, and the other columns shown. Every word must match, so "jane finance" finds Jane in Finance.

## Configuration

| Setting | Purpose |
|---------|---------|
| VITE_API_URL | The API's base URL, by default http://localhost:8000/api. Set it in frontend/.env if the API runs elsewhere. The Docker build sets it to /api. |
| ADMIN_USERNAME, ADMIN_PASSWORD | The administrator's sign-in. Required in production. |
| DATA_DIR | Folder for the database and the token key, by default backend/data. The Docker image uses /data. |
| APP_SECRET | Optional key for signing tokens. Without it, a random key is created in DATA_DIR. |
| APP_ENV | Set to production by the Docker image, so sign-in is refused until ADMIN_USERNAME and ADMIN_PASSWORD are set. |

## Responses

The API returns JSON with a success flag, a message, and the data. Failed validation adds an errors object keyed by field.

| Status | Meaning |
|--------|---------|
| 200 | Success. |
| 201 | Record created. |
| 400 | Invalid JSON or unrecognised filter value. |
| 401 | Not signed in, the token has expired, or the username or password is wrong. |
| 404 | Record or endpoint not found. |
| 405 | Method not supported by the endpoint. |
| 422 | Validation failed. |
| 500 | Server error. |

## Sign-in API

| Endpoint | Purpose |
|----------|---------|
| POST /api/login | Signs in with {"username", "password"} and returns a token. |

Every other endpoint needs the token in an `Authorization: Bearer <token>` header.

## Staff and Volunteer Registration API

| Endpoint | Purpose |
|----------|---------|
| GET /api/employees | Lists staff and volunteers. Filter with ?type=Staff or ?type=Volunteer. |
| GET /api/employees/{id} | Returns one employee. |
| POST /api/employees | Registers an employee. |
| PUT /api/employees/{id} | Updates an employee. |

```json
{
  "first_name": "John",
  "last_name": "Doe",
  "gender": "Male",
  "date_of_birth": "1995-04-12",
  "employee_type": "Staff",
  "department": "Finance",
  "profile_photo": "data:image/png;base64,iVBORw0KGgo..."
}
```

The type is Staff or Volunteer. Staff need a department (HR & Admin, IT, or Finance); volunteers need a campus (Downtown, Lubowa, or Jinja) and a team (Usher, Audio, Visual & Lighting (AVL), or Parking). Fields that do not apply to the type are stored empty. The options are defined in backend/employees.php and frontend/src/options.js, which must match.

Employee numbers are generated; any number sent is ignored. Each type is numbered separately: EMP-001, EMP-002 for volunteers, as required and STF-001, STF-002 for staff. A number never changes on edit, except that changing type assigns the next number of the new type.

Each part of a name is saved capitalised, so JOHN becomes John and mary-JANE becomes Mary-Jane. Gender is Male or Female; the date of birth is a past YYYY-MM-DD date. The optional profile photo is a base64 data URL of a PNG, JPG, GIF, or WEBP image, up to 2MB.

## Staff Contract Generation API

| Endpoint | Purpose |
|----------|---------|
| GET /api/contracts | Lists contracts. Filter with ?staff_id={id}. |
| GET /api/contracts/{id} | Returns one contract. |
| POST /api/contracts | Creates a contract. |
| PUT /api/contracts/{id} | Updates a contract. |

```json
{
  "staff_id": 1,
  "job_title": "Accountant",
  "start_date": "2026-01-01",
  "end_date": "2027-12-31",
  "cancelled": false
}
```

Only staff can hold contracts, not volunteers. Dates are YYYY-MM-DD, with the end date after the start date. Job titles are saved with each word capitalised, so head of finance and administration becomes Head of Finance and Administration. The words a, an, and, at, for, in, of, on, or, the, and to stay lowercase unless they come first. A word typed in capitals, such as IT or HR, is kept as an abbreviation, unless the whole title is in capitals.

The status is set from the dates; any status sent is ignored. A contract is Ongoing until its end date passes, then Expired, using the date in Uganda (Africa/Kampala) whatever the server's timezone. Cancelling cannot come from dates, so the optional cancelled flag (default false) sets the status to Cancelled; setting it back to false restores Ongoing or Expired.

The cancellation date is saved in cancelled_on when a contract is first cancelled. Editing a cancelled contract keeps the date; reinstating it clears the date.

## Project structure

| Path | Purpose |
|------|---------|
| backend/index.php | Routing, CORS headers, timezone, and error handling. |
| backend/auth.php | Sign-in and token checks. |
| backend/db.php | Database connection and tables. |
| backend/helpers.php | JSON responses, validation, and name and job title formatting. |
| backend/employees.php | Staff and volunteer endpoints. |
| backend/contracts.php | Contract endpoints. |
| frontend/src/App.jsx | Layout and menu. |
| frontend/src/api.js | API client. |
| frontend/src/options.js | Department, campus, and team options. |
| frontend/src/contractPdf.js | Contract PDF layout and download. |
| frontend/src/pages | Overview, Staff, Volunteers, Contracts, and Settings pages. |
| frontend/src/components | Forms, the staff contracts section, the confirmation popup, icons, and other shared components. |
| frontend/src/assets | The Watoto logo. |
| Dockerfile, deploy/ | The production container and its Apache configuration. |

## Features I would add with more time

- **Contract renewal.** A renewal would create a new contract with its own job title and dates, for example for a new position, and keep the original as a record. The original would show a Renewed tag with the date, and whether it was renewed while ongoing or after it expired.
- **An Upcoming status** for contracts that have not started, which now show as Ongoing because the brief allows only Ongoing, Expired, and Cancelled.
- **Reinstating cancelled contracts** in the interface. The API already supports it.
- **Known abbreviations for job titles**, such as HR, IT, and ICT, so they stay in capitals even when typed in lowercase.
- **User accounts**, so each person signs in with their own username instead of the shared administrator account.
- **Role-based access**, with separate permissions for the staff and volunteer registry, contracts, and settings.
- **Audit logs** of who registered or changed a staff member, volunteer, or contract, what changed, and when.
- **Settings** for adding departments, campuses, and volunteer teams without changing the code. The Settings page is in the menu as a placeholder.
- **Sorting and pagination** as the number of records grows. Search filters the records loaded in the browser; with pagination it would move to the API.
- **A more responsive layout** for phones and tablets, such as a collapsible menu and lists that turn into cards on small screens instead of wide tables.
- **A more user-friendly experience**, such as clearer guidance on forms, confirmation messages after saving, and simpler steps for common tasks.
- **Automated tests** for the API's validation rules and employee numbering.

# API reference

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

## Sign-in

| Endpoint | Purpose |
|----------|---------|
| POST /api/login | Signs in with {"username", "password"} and returns a token that lasts 8 hours. |

Every other endpoint needs the token in an `Authorization: Bearer <token>` header.

## Staff and Volunteer Registration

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

## Staff Contract Generation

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

<?php

const EMPLOYEE_TYPES = ['Staff', 'Volunteer'];
const GENDERS = ['Male', 'Female'];
const EMPLOYEE_NO_PREFIXES = ['Staff' => 'STF-00', 'Volunteer' => 'EMP-00'];
const DEPARTMENTS = ['HR & Admin', 'IT', 'Finance'];
const CAMPUSES = ['Downtown', 'Lubowa', 'Jinja'];
const VOLUNTEER_TEAMS = ['Usher', 'Audio, Visual & Lighting (AVL)', 'Parking'];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

// Staff and volunteers are numbered separately: STF-001, STF-002, ... and EMP-001, EMP-002, ...
function next_employee_number($type)
{
    $prefix = EMPLOYEE_NO_PREFIXES[$type];
    $stmt = db()->prepare('
        SELECT MAX(CAST(SUBSTR(employee_no, ?) AS INTEGER)) FROM employees WHERE employee_no LIKE ?
    ');
    $stmt->execute([strlen($prefix) + 1, $prefix . '%']);

    return $prefix . ((int) $stmt->fetchColumn() + 1);
}

function find_employee($id)
{
    $stmt = db()->prepare('SELECT * FROM employees WHERE id = ?');
    $stmt->execute([$id]);
    $employee = $stmt->fetch();

    return $employee ? format_employee($employee) : null;
}

function format_employee($row)
{
    $row['id'] = (int) $row['id'];
    return $row;
}

function list_employees()
{
    $sql = 'SELECT * FROM employees';
    $params = [];

    if (!empty($_GET['type'])) {
        if (!in_array($_GET['type'], EMPLOYEE_TYPES, true)) {
            fail(400, 'Type filter must be either Staff or Volunteer');
        }
        $sql .= ' WHERE employee_type = ?';
        $params[] = $_GET['type'];
    }

    $sql .= ' ORDER BY id DESC';
    $stmt = db()->prepare($sql);
    $stmt->execute($params);

    succeed(200, 'Employees retrieved successfully', array_map('format_employee', $stmt->fetchAll()));
}

function show_employee($id)
{
    $employee = find_employee($id);

    if (!$employee) {
        fail(404, 'Employee not found');
    }

    succeed(200, 'Employee retrieved successfully', $employee);
}

function validate_employee($input)
{
    $errors = [];
    $data = [];

    $data['first_name'] = format_name(required_text($input, 'first_name', 'First name', $errors));
    $data['last_name'] = format_name(required_text($input, 'last_name', 'Last name', $errors));

    $data['gender'] = $input['gender'] ?? '';
    if (!in_array($data['gender'], GENDERS, true)) {
        $errors['gender'] = 'Gender must be either Male or Female';
    }

    $data['date_of_birth'] = $input['date_of_birth'] ?? '';
    if (!valid_date($data['date_of_birth'])) {
        $errors['date_of_birth'] = 'Date of birth must be a valid date (YYYY-MM-DD)';
    } elseif ($data['date_of_birth'] >= date('Y-m-d')) {
        $errors['date_of_birth'] = 'Date of birth must be in the past';
    }

    $data['employee_type'] = $input['employee_type'] ?? '';
    if (!in_array($data['employee_type'], EMPLOYEE_TYPES, true)) {
        $errors['employee_type'] = 'Employee type must be either Staff or Volunteer';
    }

    // Staff belong to a department. Volunteers serve on a team at a campus.
    // Fields that do not apply to the employee type are ignored and stored empty.
    $data['department'] = null;
    $data['campus'] = null;
    $data['team'] = null;
    if ($data['employee_type'] === 'Staff') {
        $data['department'] = $input['department'] ?? '';
        if (!in_array($data['department'], DEPARTMENTS, true)) {
            $errors['department'] = 'Department must be one of: ' . implode(', ', DEPARTMENTS);
        }
    } elseif ($data['employee_type'] === 'Volunteer') {
        $data['campus'] = $input['campus'] ?? '';
        if (!in_array($data['campus'], CAMPUSES, true)) {
            $errors['campus'] = 'Campus must be one of: ' . implode(', ', CAMPUSES);
        }

        $data['team'] = $input['team'] ?? '';
        if (!in_array($data['team'], VOLUNTEER_TEAMS, true)) {
            $errors['team'] = 'Team must be one of: ' . implode(', ', VOLUNTEER_TEAMS);
        }
    }

    $data['profile_photo'] = $input['profile_photo'] ?? null;
    if ($data['profile_photo'] !== null && $data['profile_photo'] !== '') {
        if (!preg_match('/^data:image\/(png|jpe?g|gif|webp);base64,(.+)$/', $data['profile_photo'], $m)
            || base64_decode($m[2], true) === false) {
            $errors['profile_photo'] = 'Profile photo must be a base64 encoded image (png, jpg, gif or webp)';
        } elseif (strlen(base64_decode($m[2])) > MAX_PHOTO_BYTES) {
            $errors['profile_photo'] = 'Profile photo must not be larger than 2MB';
        }
    } else {
        $data['profile_photo'] = null;
    }

    if (!empty($errors)) {
        fail(422, 'Validation failed', $errors);
    }

    return $data;
}

function create_employee()
{
    $data = validate_employee(json_input());
    $pdo = db();

    $pdo->beginTransaction();

    $stmt = $pdo->prepare('
        INSERT INTO employees (first_name, last_name, gender, date_of_birth, profile_photo, employee_no, employee_type, department, campus, team)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ');
    $stmt->execute([
        $data['first_name'],
        $data['last_name'],
        $data['gender'],
        $data['date_of_birth'],
        $data['profile_photo'],
        next_employee_number($data['employee_type']),
        $data['employee_type'],
        $data['department'],
        $data['campus'],
        $data['team'],
    ]);

    $id = (int) $pdo->lastInsertId();
    $pdo->commit();

    succeed(201, 'Employee registered successfully', find_employee($id));
}

function update_employee($id)
{
    $current = find_employee($id);

    if (!$current) {
        fail(404, 'Employee not found');
    }

    $data = validate_employee(json_input());

    // The number stays the same unless the employee changes type, which starts a number
    // in the other sequence.
    $data['employee_no'] = $data['employee_type'] === $current['employee_type']
        ? $current['employee_no']
        : next_employee_number($data['employee_type']);

    $stmt = db()->prepare('
        UPDATE employees
        SET first_name = ?, last_name = ?, gender = ?, date_of_birth = ?, profile_photo = ?,
            employee_no = ?, employee_type = ?, department = ?, campus = ?, team = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    ');
    $stmt->execute([
        $data['first_name'],
        $data['last_name'],
        $data['gender'],
        $data['date_of_birth'],
        $data['profile_photo'],
        $data['employee_no'],
        $data['employee_type'],
        $data['department'],
        $data['campus'],
        $data['team'],
        $id,
    ]);

    succeed(200, 'Employee updated successfully', find_employee($id));
}

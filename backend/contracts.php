<?php

const CONTRACT_SELECT = '
    SELECT c.*, e.first_name, e.last_name, e.employee_no
    FROM contracts c
    JOIN employees e ON e.id = c.staff_id
';

// The status comes from the dates: a contract is Expired once its end date has passed
// and Ongoing until then. Cancelled is the only status set by a person, because
// cancelling is a decision the dates cannot show.
function contract_status($endDate, $cancelled)
{
    if ($cancelled) {
        return 'Cancelled';
    }

    return $endDate < date('Y-m-d') ? 'Expired' : 'Ongoing';
}

// Ongoing contracts whose end date has passed since they were saved are marked as expired.
function expire_old_contracts()
{
    db()->prepare("
        UPDATE contracts
        SET contract_status = 'Expired', updated_at = CURRENT_TIMESTAMP
        WHERE contract_status = 'Ongoing' AND end_date < ?
    ")->execute([date('Y-m-d')]);
}

function format_contract($row)
{
    return [
        'id' => (int) $row['id'],
        'staff_id' => (int) $row['staff_id'],
        'staff_name' => $row['first_name'] . ' ' . $row['last_name'],
        'employee_no' => $row['employee_no'],
        'job_title' => $row['job_title'],
        'contract_status' => $row['contract_status'],
        'start_date' => $row['start_date'],
        'end_date' => $row['end_date'],
        'cancelled_on' => $row['cancelled_on'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    ];
}

function find_contract($id)
{
    $stmt = db()->prepare(CONTRACT_SELECT . ' WHERE c.id = ?');
    $stmt->execute([$id]);
    $contract = $stmt->fetch();

    return $contract ? format_contract($contract) : null;
}

function list_contracts()
{
    expire_old_contracts();

    $sql = CONTRACT_SELECT;
    $params = [];

    if (!empty($_GET['staff_id'])) {
        $sql .= ' WHERE c.staff_id = ?';
        $params[] = (int) $_GET['staff_id'];
    }

    $sql .= ' ORDER BY c.id DESC';
    $stmt = db()->prepare($sql);
    $stmt->execute($params);

    succeed(200, 'Contracts retrieved successfully', array_map('format_contract', $stmt->fetchAll()));
}

function show_contract($id)
{
    expire_old_contracts();
    $contract = find_contract($id);

    if (!$contract) {
        fail(404, 'Contract not found');
    }

    succeed(200, 'Contract retrieved successfully', $contract);
}

function validate_contract($input)
{
    $errors = [];
    $data = [];

    $data['staff_id'] = (int) ($input['staff_id'] ?? 0);
    $staff = $data['staff_id'] ? find_employee($data['staff_id']) : null;
    if (!$staff) {
        $errors['staff_id'] = 'Please select a valid staff member';
    } elseif ($staff['employee_type'] !== 'Staff') {
        $errors['staff_id'] = 'Contracts can only be created for staff, not volunteers';
    }

    $data['job_title'] = format_title(required_text($input, 'job_title', 'Job title', $errors, 150));

    $cancelled = $input['cancelled'] ?? false;
    if (!is_bool($cancelled)) {
        $errors['cancelled'] = 'Cancelled must be true or false';
    }

    $data['start_date'] = $input['start_date'] ?? '';
    if (!valid_date($data['start_date'])) {
        $errors['start_date'] = 'Start date must be a valid date (YYYY-MM-DD)';
    }

    $data['end_date'] = $input['end_date'] ?? '';
    if (!valid_date($data['end_date'])) {
        $errors['end_date'] = 'End date must be a valid date (YYYY-MM-DD)';
    } elseif (empty($errors['start_date']) && $data['end_date'] <= $data['start_date']) {
        $errors['end_date'] = 'End date must be after the start date';
    }

    if (!empty($errors)) {
        fail(422, 'Validation failed', $errors);
    }

    $data['contract_status'] = contract_status($data['end_date'], $cancelled);

    return $data;
}

// The date a contract was cancelled: today when it is first cancelled, unchanged when an
// already cancelled contract is edited, and empty when the contract is not cancelled.
function cancelled_on($status, $current = null)
{
    if ($status !== 'Cancelled') {
        return null;
    }
    if ($current && $current['contract_status'] === 'Cancelled') {
        return $current['cancelled_on'];
    }

    return date('Y-m-d');
}

function create_contract()
{
    $data = validate_contract(json_input());
    $pdo = db();

    $stmt = $pdo->prepare('
        INSERT INTO contracts (staff_id, job_title, contract_status, start_date, end_date, cancelled_on)
        VALUES (?, ?, ?, ?, ?, ?)
    ');
    $stmt->execute([
        $data['staff_id'],
        $data['job_title'],
        $data['contract_status'],
        $data['start_date'],
        $data['end_date'],
        cancelled_on($data['contract_status']),
    ]);

    $id = (int) $pdo->lastInsertId();

    succeed(201, 'Contract created successfully', find_contract($id));
}

function update_contract($id)
{
    $current = find_contract($id);

    if (!$current) {
        fail(404, 'Contract not found');
    }

    $data = validate_contract(json_input());

    $stmt = db()->prepare('
        UPDATE contracts
        SET staff_id = ?, job_title = ?, contract_status = ?, start_date = ?, end_date = ?, cancelled_on = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    ');
    $stmt->execute([
        $data['staff_id'],
        $data['job_title'],
        $data['contract_status'],
        $data['start_date'],
        $data['end_date'],
        cancelled_on($data['contract_status'], $current),
        $id,
    ]);

    succeed(200, 'Contract updated successfully', find_contract($id));
}

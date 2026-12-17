<?php

// Reads a setting from the environment, or from backend/config.php on hosts
// without environment variables (such as shared PHP hosting).
function setting($name)
{
    static $config = null;

    $value = getenv($name);
    if ($value !== false && $value !== '') {
        return $value;
    }

    if ($config === null) {
        $file = __DIR__ . '/config.php';
        $config = is_file($file) ? (array) require $file : [];
    }

    return isset($config[$name]) && $config[$name] !== '' ? (string) $config[$name] : null;
}

// Where the database (and the sign-in key) are kept: DATA_DIR if set, otherwise backend/data.
// In production DATA_DIR points at a persistent volume outside the web folder.
function data_dir()
{
    $dir = setting('DATA_DIR') ?: __DIR__ . '/data';
    if (!is_dir($dir)) {
        mkdir($dir, 0777, true);
    }

    return $dir;
}

function db()
{
    static $pdo = null;

    if ($pdo !== null) {
        return $pdo;
    }

    $pdo = new PDO('sqlite:' . data_dir() . '/hr.sqlite');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA foreign_keys = ON');

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            gender TEXT NOT NULL,
            date_of_birth TEXT NOT NULL,
            profile_photo TEXT,
            employee_no TEXT UNIQUE,
            employee_type TEXT NOT NULL CHECK (employee_type IN ('Staff', 'Volunteer')),
            department TEXT,
            campus TEXT,
            team TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ");

    // Databases created before staff had a department, and volunteers a campus and team,
    // are missing these columns.
    $columns = array_column($pdo->query('PRAGMA table_info(employees)')->fetchAll(), 'name');
    foreach (['department', 'campus', 'team'] as $column) {
        if (!in_array($column, $columns, true)) {
            $pdo->exec("ALTER TABLE employees ADD COLUMN $column TEXT");
        }
    }

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS contracts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            staff_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
            job_title TEXT NOT NULL,
            contract_status TEXT NOT NULL CHECK (contract_status IN ('Ongoing', 'Expired', 'Cancelled')),
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            cancelled_on TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ");

    // Databases created before cancellation dates were recorded are missing this column.
    $columns = array_column($pdo->query('PRAGMA table_info(contracts)')->fetchAll(), 'name');
    if (!in_array('cancelled_on', $columns, true)) {
        $pdo->exec('ALTER TABLE contracts ADD COLUMN cancelled_on TEXT');
    }

    return $pdo;
}

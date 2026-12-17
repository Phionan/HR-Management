<?php

// Contract statuses depend on today's date in Uganda,
// whatever timezone the server is set to.
date_default_timezone_set('Africa/Kampala');

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require __DIR__ . '/db.php';
require __DIR__ . '/helpers.php';
require __DIR__ . '/auth.php';
require __DIR__ . '/employees.php';
require __DIR__ . '/contracts.php';

$method = $_SERVER['REQUEST_METHOD'];
// Some shared hosts block PUT, so an update can also be sent as POST with ?_method=PUT.
if ($method === 'POST' && ($_GET['_method'] ?? '') === 'PUT') {
    $method = 'PUT';
}
$path = trim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');

// Signing in is the only request allowed without a token.
if (preg_match('#(?:^|/)api/login$#', $path)) {
    if ($method !== 'POST') {
        fail(405, 'Method not allowed');
    }
    try {
        login();
    } catch (Throwable $e) {
        error_log($e->getMessage());
        fail(500, 'Something went wrong on the server');
    }
}

// Routes look like: api/employees, api/employees/5, api/contracts, api/contracts/3
if (!preg_match('#(?:^|/)api/(employees|contracts)(?:/(\d+))?$#', $path, $matches)) {
    fail(404, 'Endpoint not found');
}

require_auth();

$resource = $matches[1];
$id = isset($matches[2]) ? (int) $matches[2] : null;

$routes = [
    'employees' => [
        'list' => 'list_employees',
        'show' => 'show_employee',
        'create' => 'create_employee',
        'update' => 'update_employee',
    ],
    'contracts' => [
        'list' => 'list_contracts',
        'show' => 'show_contract',
        'create' => 'create_contract',
        'update' => 'update_contract',
    ],
];

try {
    if ($method === 'GET' && $id === null) {
        $routes[$resource]['list']();
    } elseif ($method === 'GET') {
        $routes[$resource]['show']($id);
    } elseif ($method === 'POST' && $id === null) {
        $routes[$resource]['create']();
    } elseif ($method === 'PUT' && $id !== null) {
        $routes[$resource]['update']($id);
    } else {
        fail(405, 'Method not allowed');
    }
} catch (Throwable $e) {
    error_log($e->getMessage());
    fail(500, 'Something went wrong on the server');
}

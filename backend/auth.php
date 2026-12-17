<?php

// Sign-in for the single administrator account.
// The username and password come from the ADMIN_USERNAME and ADMIN_PASSWORD
// environment variables. Without them, local development falls back to admin / admin123;
// in production (APP_ENV=production) sign-in is refused until they are set.

const TOKEN_LIFETIME = 8 * 60 * 60; // 8 hours

function admin_credentials()
{
    $username = getenv('ADMIN_USERNAME');
    $password = getenv('ADMIN_PASSWORD');

    if ($username === false || $username === '' || $password === false || $password === '') {
        if (getenv('APP_ENV') === 'production') {
            return null;
        }
        return ['admin', 'admin123'];
    }

    return [$username, $password];
}

// The key that signs tokens: APP_SECRET if set, otherwise a random key
// created once and kept beside the database, so sign-ins survive restarts.
function token_secret()
{
    $secret = getenv('APP_SECRET');
    if ($secret !== false && $secret !== '') {
        return $secret;
    }

    $file = data_dir() . '/secret.key';
    if (!is_file($file)) {
        file_put_contents($file, bin2hex(random_bytes(32)));
        chmod($file, 0600);
    }

    return trim(file_get_contents($file));
}

function base64url_encode($data)
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode($data)
{
    return base64_decode(strtr($data, '-_', '+/'));
}

function create_token($username)
{
    $payload = base64url_encode(json_encode(['u' => $username, 'exp' => time() + TOKEN_LIFETIME]));
    $signature = base64url_encode(hash_hmac('sha256', $payload, token_secret(), true));

    return "$payload.$signature";
}

function token_is_valid($token)
{
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        return false;
    }

    [$payload, $signature] = $parts;
    $expected = base64url_encode(hash_hmac('sha256', $payload, token_secret(), true));
    if (!hash_equals($expected, $signature)) {
        return false;
    }

    $data = json_decode(base64url_decode($payload), true);
    return is_array($data) && isset($data['exp']) && $data['exp'] > time();
}

function bearer_token()
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

    if ($header === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp($name, 'Authorization') === 0) {
                $header = $value;
            }
        }
    }

    return preg_match('/^Bearer\s+(\S+)$/i', $header, $m) ? $m[1] : null;
}

function require_auth()
{
    $token = bearer_token();
    if ($token === null || !token_is_valid($token)) {
        fail(401, 'Please sign in to continue');
    }
}

function login()
{
    $input = json_input();
    $username = isset($input['username']) ? trim((string) $input['username']) : '';
    $password = isset($input['password']) ? (string) $input['password'] : '';

    $errors = [];
    if ($username === '') {
        $errors['username'] = 'Username is required';
    }
    if ($password === '') {
        $errors['password'] = 'Password is required';
    }
    if ($errors) {
        fail(422, 'Please enter your username and password', $errors);
    }

    $credentials = admin_credentials();
    if ($credentials === null) {
        fail(500, 'Sign-in is not configured on the server');
    }

    [$adminUser, $adminPassword] = $credentials;
    // Compare both values in constant time, and both every time, so timing reveals neither.
    $userOk = hash_equals($adminUser, $username);
    $passwordOk = hash_equals($adminPassword, $password);

    if (!$userOk || !$passwordOk) {
        sleep(1); // slows down password guessing
        fail(401, 'Incorrect username or password');
    }

    succeed(200, 'Signed in', [
        'token' => create_token($adminUser),
        'username' => $adminUser,
        'expires_in' => TOKEN_LIFETIME,
    ]);
}

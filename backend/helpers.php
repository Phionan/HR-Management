<?php

function respond($status, $body)
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

function fail($status, $message, $errors = [])
{
    $body = ['success' => false, 'message' => $message];
    if (!empty($errors)) {
        $body['errors'] = $errors;
    }
    respond($status, $body);
}

function succeed($status, $message, $data = null)
{
    respond($status, ['success' => true, 'message' => $message, 'data' => $data]);
}

function json_input()
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);

    if (!is_array($data)) {
        fail(400, 'Request body must be valid JSON');
    }

    return $data;
}

function valid_date($value)
{
    if (!is_string($value)) {
        return false;
    }
    $date = DateTime::createFromFormat('Y-m-d', $value);
    return $date && $date->format('Y-m-d') === $value;
}

function required_text($input, $field, $label, &$errors, $max = 100)
{
    $value = isset($input[$field]) ? trim((string) $input[$field]) : '';

    if ($value === '') {
        $errors[$field] = "$label is required";
    } elseif (strlen($value) > $max) {
        $errors[$field] = "$label must not exceed $max characters";
    }

    return $value;
}

// Capitalises the first letter of each part of a name and lowercases the rest,
// so "jOHN", "JOHN" and "john" all become "John", and "mary-JANE" becomes "Mary-Jane".
function format_name($value)
{
    $value = preg_replace('/\s+/u', ' ', $value);

    return preg_replace_callback('/[^\s-]+/u', function ($m) {
        return mb_strtoupper(mb_substr($m[0], 0, 1)) . mb_strtolower(mb_substr($m[0], 1));
    }, $value);
}

const TITLE_SMALL_WORDS = ['a', 'an', 'and', 'at', 'for', 'in', 'of', 'on', 'or', 'the', 'to'];

// Capitalises each word of a title, so "head OF finance" becomes "Head of Finance". Small words stay lowercase unless they come first.
// A word typed fully in capitals, such as IT or HR, is kept as an abbreviation, unless  the whole title was typed in capitals.
function format_title($value)
{
    $value = preg_replace('/\s+/u', ' ', $value);
    $allCaps = mb_strtoupper($value) === $value;
    $words = explode(' ', $value);

    foreach ($words as $i => $word) {
        $lower = mb_strtolower($word);

        if ($i > 0 && in_array($lower, TITLE_SMALL_WORDS, true)) {
            $words[$i] = $lower;
        } elseif (!$allCaps && $word === mb_strtoupper($word) && preg_match('/\p{Lu}/u', $word)) {
            $words[$i] = $word;
        } else {
            $words[$i] = format_name($word);
        }
    }

    return implode(' ', $words);
}

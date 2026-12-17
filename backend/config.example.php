<?php

// Settings for hosts without environment variables, such as shared PHP hosting.
// Copy this file to config.php beside it and fill in the values; config.php is not committed.
// An environment variable with the same name takes precedence.

return [
    'APP_ENV' => 'production',
    'ADMIN_USERNAME' => '',
    'ADMIN_PASSWORD' => '',
    'APP_SECRET' => '', // a long random string
];

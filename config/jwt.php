<?php

return [
    // Dedicated production signing key. Falls back to APP_KEY for existing Module 5 setups.
    'secret' => env('JWT_SECRET'),
];

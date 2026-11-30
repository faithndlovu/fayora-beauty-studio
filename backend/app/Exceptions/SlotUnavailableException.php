<?php

namespace App\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;

/** Thrown when the chosen time was taken (e.g. by another customer a moment earlier). Rendered as HTTP 409. */
class SlotUnavailableException extends HttpException
{
    public function __construct(string $message = 'Sorry, that time has just been booked. Please choose another time.')
    {
        parent::__construct(409, $message);
    }
}

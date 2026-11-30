<?php

namespace Tests\Unit;

use App\Support\Phone;
use PHPUnit\Framework\TestCase;

class PhoneTest extends TestCase
{
    public function test_normalizes_phone_numbers(): void
    {
        $this->assertSame('0771234567', Phone::normalize('077 123-4567'));
        $this->assertSame('+263771234567', Phone::normalize('+263 (77) 123 4567'));
    }

    public function test_builds_whatsapp_numbers_with_zimbabwean_country_code(): void
    {
        $this->assertSame('263771234567', Phone::toWhatsApp('077 123 4567'));
        $this->assertSame('263771234567', Phone::toWhatsApp('+263 77 123 4567'));
        $this->assertSame('447700900123', Phone::toWhatsApp('0044 7700 900123'));
        $this->assertNull(Phone::toWhatsApp(''));
    }
}

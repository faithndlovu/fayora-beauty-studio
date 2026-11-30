<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Category;
use App\Models\Customer;
use App\Models\GalleryImage;
use App\Models\Review;
use App\Models\Service;
use App\Models\Setting;
use App\Models\Stylist;
use App\Models\User;
use App\Models\WorkingHour;
use App\Services\AvailabilityService;
use Illuminate\Database\Seeder;
use Illuminate\Http\File;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Demo data for FAYORA Beauty Studio.
 *
 * Dashboard logins (password: Password123!):
 *   admin@fayora.co.zw  (admin)
 *   staff@fayora.co.zw  (staff)
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        mt_srand(2026);
        Setting::flushCache();

        $this->users();
        $this->settings();
        $this->openingHours();
        [$services, $stylists] = $this->catalogue();
        $this->gallery();
        $customers = $this->customers();
        $this->appointments($services, $stylists, $customers);
        $this->reviews($services, $customers);
    }

    private function users(): void
    {
        User::create(['name' => 'Fayola Admin', 'email' => 'admin@fayora.co.zw', 'password' => 'Password123!', 'role' => 'admin']);
        User::create(['name' => 'Front Desk', 'email' => 'staff@fayora.co.zw', 'password' => 'Password123!', 'role' => 'staff']);
    }

    private function settings(): void
    {
        Setting::setMany([
            'salon_name' => 'FAYORA Beauty Studio',
            'tagline' => 'Hair, beauty & wellness, crafted with love.',
            'about' => 'FAYORA is a modern beauty studio where every appointment feels like a treat. From protective styles and flawless wig installs to nourishing treatments, nails and makeup, our team blends skill with genuine care so you leave feeling confident, refreshed and beautifully you.',
            'address' => '14 Sam Levy’s Village, Borrowdale',
            'city' => 'Harare, Zimbabwe',
            'phone' => '0242 885 026',
            'whatsapp' => '077 255 0123',
            'email' => 'hello@fayora.co.zw',
            'map_query' => 'Sam Levy’s Village, Borrowdale, Harare, Zimbabwe',
            'instagram' => 'https://instagram.com/fayorabeauty',
            'facebook' => 'https://facebook.com/fayorabeauty',
            'tiktok' => 'https://tiktok.com/@fayorabeauty',
            'booking_notice' => 'A 50% deposit may be requested for services longer than 4 hours. Please arrive with clean, detangled hair.',
        ]);
    }

    private function openingHours(): void
    {
        $hours = [
            0 => null,                // Sunday closed
            1 => ['09:00', '17:00'],
            2 => ['08:00', '18:00'],
            3 => ['08:00', '18:00'],
            4 => ['08:00', '18:00'],
            5 => ['08:00', '18:00'],
            6 => ['08:00', '16:00'],
        ];
        foreach ($hours as $day => $h) {
            WorkingHour::create([
                'stylist_id' => null,
                'day_of_week' => $day,
                'is_closed' => $h === null,
                'opens_at' => $h[0] ?? null,
                'closes_at' => $h[1] ?? null,
            ]);
        }
    }

    /** @return array{0: \Illuminate\Support\Collection, 1: \Illuminate\Support\Collection} */
    private function catalogue(): array
    {
        $catalogue = [
            ['Hair Styling & Braiding', 'braids', 'Protective styles braided neatly and gently to last.', [
                ['Knotless Braids (Medium)', 220, 300, true, true, 'Lightweight, tension-free braids starting with your natural hair. Mid-back length, braiding hair included.'],
                ['Knotless Braids (Small)', 300, 420, true, false, 'Detailed small knotless braids for a long-lasting, elegant look.'],
                ['Feed-in Cornrows', 90, 120, false, true, 'Sleek straight-back or patterned cornrows with feed-in hair.'],
                ['Goddess Locs', 250, 360, true, false, 'Boho faux locs with curly ends for effortless texture.'],
                ['Twists (Passion / Senegalese)', 200, 270, true, false, 'Soft, bouncy twists in your choice of length.'],
            ]],
            ['Wig Installation', 'wigs', 'Natural-looking installs, customised to you.', [
                ['Frontal Wig Install', 150, 120, false, true, 'Bleached knots, plucked hairline, glueless or glued install and styling.'],
                ['Closure Wig Install', 110, 90, false, false, 'Closure install with a natural part and styling.'],
                ['Wig Revamp', 85, 90, true, false, 'Wash, deep condition, restyle and refresh your unit.'],
            ]],
            ['Hair Treatments', 'treatments', 'Restore moisture, strength and shine.', [
                ['Deep Conditioning Treatment', 45, 60, false, false, 'Steam-infused moisture treatment for dry or stressed hair.'],
                ['Keratin Treatment', 250, 180, true, false, 'Smoothing treatment that reduces frizz for up to 3 months.'],
                ['Scalp Detox', 55, 60, false, false, 'Exfoliating scalp cleanse and massage for healthy growth.'],
            ]],
            ['Haircuts & Styling', 'cuts', 'Precision cuts, silk presses and blow-outs.', [
                ['Silk Press', 95, 120, false, true, 'Wash, treatment and a glossy, bouncy silk press.'],
                ['Wash & Blow-dry', 55, 60, false, false, 'Cleanse, condition and a smooth blow-out.'],
                ['Trim & Style', 60, 60, false, false, 'Remove split ends and finish with a style of your choice.'],
            ]],
            ['Nails & Beauty', 'nails', 'Polished hands and feet, beautifully finished.', [
                ['Gel Overlay (Hands)', 50, 60, false, true, 'Gel overlay on natural nails with cuticle care.'],
                ['Acrylic Full Set', 65, 90, false, false, 'Sculpted acrylic tips in your preferred shape and length.'],
                ['Luxury Pedicure', 60, 60, false, false, 'Soak, scrub, mask, massage and polish.'],
                ['Brow Lamination & Tint', 70, 45, false, false, 'Fuller, fluffier brows that stay in place.'],
            ]],
            ['Makeup', 'makeup', 'Soft glam to full bridal looks.', [
                ['Soft Glam Makeup', 95, 60, false, true, 'Radiant, skin-focused makeup with lashes included.'],
                ['Bridal Makeup', 300, 120, true, false, 'Trial consultation notes, long-wear bridal look and touch-up kit.'],
                ['Makeup Lesson', 120, 90, false, false, 'One-on-one lesson tailored to your features and products.'],
            ]],
        ];

        $icons = ['braids' => 'sparkles', 'wigs' => 'crown', 'treatments' => 'droplets', 'cuts' => 'scissors', 'nails' => 'hand', 'makeup' => 'palette'];
        $services = collect();
        foreach ($catalogue as $i => [$name, $key, $desc, $items]) {
            $category = Category::create([
                'name' => $name, 'slug' => Str::slug($name), 'description' => $desc, 'icon' => $icons[$key], 'sort_order' => $i,
            ]);
            foreach ($items as [$sName, $price, $mins, $from, $featured, $sDesc]) {
                $services->push(Service::create([
                    'category_id' => $category->id, 'name' => $sName, 'slug' => Str::slug($sName), 'description' => $sDesc,
                    'price' => $price, 'price_from' => $from, 'duration_minutes' => $mins, 'is_featured' => $featured, 'is_active' => true,
                ])->setRelation('category', $category)->setAttribute('cat_key', $key));
            }
        }

        $team = [
            ['Rutendo Moyo', 'Senior Braider', 'Rutendo has been braiding for over 10 years and is famous for her neat, painless knotless braids.', ['braids', 'cuts', 'treatments'], [1 => 'off']],
            ['Nyasha Chikore', 'Wig & Colour Specialist', 'Nyasha creates flawless, natural-looking installs and loves a bold colour transformation.', ['wigs', 'cuts', 'treatments'], [6 => ['08:00', '14:00']]],
            ['Tatenda Ncube', 'Nail Technician & Brow Artist', 'Tatenda’s nail art is detailed and long-lasting, and her brow laminations are a client favourite.', ['nails'], []],
            ['Zanele Dube', 'Makeup Artist & Stylist', 'Zanele is a certified makeup artist who specialises in bridal glam and loves a sleek silk press.', ['makeup', 'cuts', 'braids'], [2 => ['10:00', '18:00']]],
        ];

        $stylists = collect();
        foreach ($team as [$name, $title, $bio, $keys, $hours]) {
            $stylist = Stylist::create([
                'name' => $name, 'title' => $title, 'bio' => $bio, 'photo_path' => null,
                'email' => Str::of($name)->before(' ')->lower().'@fayora.co.zw', 'is_active' => true,
            ]);
            $stylist->services()->sync($services->filter(fn ($s) => in_array($s->cat_key, $keys, true))->pluck('id'));
            foreach ($hours as $day => $h) {
                WorkingHour::create($h === 'off'
                    ? ['stylist_id' => $stylist->id, 'day_of_week' => $day, 'is_closed' => true]
                    : ['stylist_id' => $stylist->id, 'day_of_week' => $day, 'is_closed' => false, 'opens_at' => $h[0], 'closes_at' => $h[1]]);
            }
            $stylists->push($stylist->load(['services', 'workingHours']));
        }

        return [$services, $stylists];
    }

    private function gallery(): void
    {
        $byKey = fn (string $slug) => Category::where('slug', $slug)->value('id');
        $items = [
            ['knotless-braids.jpg', null, 'Knotless braids', 'Medium knotless, waist length', 'hair-styling-braiding', true],
            ['goddess-locs.jpg', null, 'Goddess locs', 'Boho locs with curly ends', 'hair-styling-braiding', true],
            ['cornrows.jpg', null, 'Feed-in cornrows', 'Six straight-back feed-ins', 'hair-styling-braiding', false],
            ['frontal-wig.jpg', null, 'Frontal wig install', '13x4 frontal, glueless', 'wig-installation', true],
            ['closure-wig.jpg', null, 'Closure wig', 'Body wave, middle part', 'wig-installation', false],
            ['silk-press.jpg', null, 'Silk press', 'Bouncy, glossy finish', 'haircuts-styling', true],
            ['treatment-after.jpg', 'treatment-before.jpg', 'Hydration treatment', 'Before and after one deep conditioning session', 'hair-treatments', true],
            ['trim-after.jpg', 'trim-before.jpg', 'Trim & style', 'Split ends removed, shape restored', 'haircuts-styling', false],
            ['gel-nails.jpg', null, 'Gel overlay', 'Milky nude gel overlay', 'nails-beauty', true],
            ['nail-art.jpg', null, 'Nail art', 'Chrome and gold accents', 'nails-beauty', false],
            ['bridal-makeup.jpg', null, 'Bridal glam', 'Soft, long-wear bridal look', 'makeup', true],
            ['soft-glam.jpg', null, 'Soft glam', 'Evening soft glam with lashes', 'makeup', false],
        ];
        foreach ($items as $i => [$after, $before, $title, $caption, $slug, $featured]) {
            GalleryImage::create([
                'category_id' => $byKey($slug),
                'title' => $title,
                'caption' => $caption,
                'image_path' => Storage::disk('public')->putFileAs('gallery', new File(database_path("seeders/images/{$after}")), $after),
                'before_image_path' => $before ? Storage::disk('public')->putFileAs('gallery', new File(database_path("seeders/images/{$before}")), $before) : null,
                'is_featured' => $featured,
                'sort_order' => $i,
            ]);
        }
    }

    private function customers()
    {
        $people = [
            ['Chiedza Mupfumi', '0771234567', 'chiedza@example.com'], ['Fadzai Marufu', '0789876543', null],
            ['Kudzai Mapfumo', '0712345678', 'kudzai@example.com'], ['Busisiwe Sibanda', '0735551234', null],
            ['Ruvimbo Makoni', '0771112233', 'ruvimbo@example.com'], ['Nomvula Mpofu', '0774445566', null],
            ['Ama Mensah', '0787778899', 'ama@example.com'], ['Chloe Hartley', '0713334455', 'chloe@example.com'],
            ['Precious Nyathi', '0716667788', null], ['Linda Gumbo', '0738889900', 'linda@example.com'],
            ['Tariro Chirwa', '0772223344', null], ['Sarah Patel', '0785556677', 'sarah@example.com'],
            ['Munashe Dzviti', '0779990011', null], ['Rumbi Mlambo', '0784441122', 'rumbi@example.com'],
        ];

        return collect($people)->map(fn ($p) => Customer::forceCreate([
            'name' => $p[0], 'phone' => $p[1], 'email' => $p[2],
            'created_at' => Carbon::now()->subDays(mt_rand(5, 170)),
        ]));
    }

    /** Fills each stylist's working days back-to-back (never overlapping) from 5 months ago to 3 weeks ahead. */
    private function appointments($services, $stylists, $customers): void
    {
        $salon = WorkingHour::whereNull('stylist_id')->get()->keyBy('day_of_week');
        $now = Carbon::now();
        $notes = [null, null, null, 'Please use hair-friendly products, sensitive scalp.', 'First time client!', 'Bringing my own hair.', null];

        for ($day = Carbon::today()->subMonths(5); $day->lte(Carbon::today()->addWeeks(3)); $day->addDay()) {
            $s = $salon[$day->dayOfWeek] ?? null;
            if (! $s || $s->is_closed) {
                continue;
            }
            $isFuture = $day->gt(Carbon::today());
            foreach ($stylists as $stylist) {
                $own = $stylist->workingHours->firstWhere('day_of_week', $day->dayOfWeek);
                if ($own && $own->is_closed) {
                    continue;
                }
                $open = AvailabilityService::toMinutes($own->opens_at ?? $s->opens_at);
                $close = AvailabilityService::toMinutes($own->closes_at ?? $s->closes_at);
                // Busier in the past; lighter further ahead so there are free slots to book.
                $busyChance = $isFuture ? 45 : 75;
                $cursor = $open + 30 * mt_rand(0, 3);

                while ($cursor < $close) {
                    $service = $stylist->services->random();
                    $mins = $service->duration_minutes;
                    if ($cursor + $mins > $close || mt_rand(1, 100) > $busyChance) {
                        $cursor += 30 * mt_rand(1, 4);

                        continue;
                    }
                    $start = $day->copy()->setTimeFromTimeString(AvailabilityService::fromMinutes($cursor));
                    $status = match (true) {
                        $start->copy()->addMinutes($mins)->lt($now) => mt_rand(1, 100) <= 90 ? 'completed' : 'cancelled',
                        default => mt_rand(1, 100) <= 65 ? 'confirmed' : 'pending',
                    };
                    $customer = $customers->random();
                    $created = $start->copy()->subDays(mt_rand(1, 14))->min($now);
                    Appointment::forceCreate([
                        'customer_id' => $customer->id,
                        'service_id' => $service->id,
                        'stylist_id' => $stylist->id,
                        'date' => $day->toDateString(),
                        'start_time' => AvailabilityService::fromMinutes($cursor).':00',
                        'end_time' => AvailabilityService::fromMinutes($cursor + $mins).':00',
                        'price' => $service->price,
                        'duration_minutes' => $mins,
                        'status' => $status,
                        'notes' => $notes[array_rand($notes)],
                        'confirmed_at' => in_array($status, ['confirmed', 'completed'], true) ? $created->copy()->addHours(2) : null,
                        'completed_at' => $status === 'completed' ? $start->copy()->addMinutes($mins) : null,
                        'cancelled_at' => $status === 'cancelled' ? $created->copy()->addDay()->min($now) : null,
                        'cancellation_reason' => $status === 'cancelled' ? 'Client requested cancellation' : null,
                        'created_at' => $created,
                        'updated_at' => $created,
                    ]);
                    if ($customer->created_at->gt($created)) {
                        $customer->forceFill(['created_at' => $created])->save();
                    }
                    $cursor += $mins + 30 * mt_rand(0, 2);
                }
            }
        }
    }

    private function reviews($services, $customers): void
    {
        $reviews = [
            ['Chiedza M.', 5, 'Rutendo did my knotless braids and they are so neat and light. Zero tension and they lasted almost two months. I’m never going anywhere else!', 'Knotless Braids (Medium)', 'approved'],
            ['Chloe H.', 5, 'Best silk press I have ever had — bouncy, shiny and it lasted through a humid week. The studio is gorgeous too.', 'Silk Press', 'approved'],
            ['Kudzai M.', 5, 'Nyasha installed my frontal and nobody believed it was a wig. Hairline is perfect. Worth every cent.', 'Frontal Wig Install', 'approved'],
            ['Ama M.', 4, 'Lovely gel overlay and Tatenda is so gentle with cuticles. Only waited 10 minutes past my time slot.', 'Gel Overlay (Hands)', 'approved'],
            ['Linda G.', 5, 'Zanele did my bridal makeup and I felt like the best version of myself. It lasted all day and night.', 'Bridal Makeup', 'approved'],
            ['Sarah P.', 5, 'The online booking is so easy and I got my confirmation within the hour. Pedicure was pure bliss.', 'Luxury Pedicure', 'approved'],
            ['Ruvimbo M.', 4, 'My hair feels so soft after the deep conditioning treatment. Great advice on how to keep it healthy at home.', 'Deep Conditioning Treatment', 'approved'],
            ['Rumbi M.', 5, 'Goddess locs came out exactly like my inspo picture. The team makes you feel so welcome.', 'Goddess Locs', 'approved'],
            ['Precious N.', 5, 'Soft glam for my birthday dinner was stunning. Will definitely book again!', 'Soft Glam Makeup', 'approved'],
            ['Tariro C.', 5, 'Brow lamination changed my life. So fluffy and neat!', 'Brow Lamination & Tint', 'pending'],
            ['Munashe D.', 4, 'Cornrows were very neat, booking was simple. Would love more Sunday availability.', 'Feed-in Cornrows', 'pending'],
            ['Anonymous', 1, 'Check out my website for cheap followers!!!', null, 'rejected'],
        ];
        foreach ($reviews as $i => [$name, $rating, $comment, $service, $status]) {
            Review::forceCreate([
                'name' => $name, 'rating' => $rating, 'comment' => $comment, 'status' => $status,
                'service_id' => $service ? $services->firstWhere('name', $service)?->id : null,
                'reviewed_at' => $status === 'pending' ? null : Carbon::now()->subDays(40 - $i * 3),
                'created_at' => Carbon::now()->subDays(45 - $i * 3),
            ]);
        }
    }
}

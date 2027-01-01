<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'role' => UserRole::STUDENT,
            'identifier' => '2602'.fake()->numerify('######'),
            'department' => 'Computer Science',
            'specialization' => 'Software Engineering & Cloud',
            'max_supervisees' => 8,
            'avatar_color' => 'indigo',
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    public function lecturer(string $specialization = 'Artificial Intelligence & NLP'): static
    {
        return $this->state(fn () => [
            'role' => UserRole::LECTURER,
            'identifier' => '03'.fake()->numerify('########'),
            'specialization' => $specialization,
        ]);
    }

    public function coordinator(): static
    {
        return $this->state(fn () => [
            'role' => UserRole::COORDINATOR,
            'identifier' => '0300112233',
            'specialization' => 'Software Engineering & Cloud',
        ]);
    }

    public function unverified(): static
    {
        return $this->state(fn () => [
            'email_verified_at' => null,
        ]);
    }
}

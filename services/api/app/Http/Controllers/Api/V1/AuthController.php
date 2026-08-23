<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;

class AuthController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Register
    |--------------------------------------------------------------------------
    | In single-owner mode, registration is controlled by the SINGLE_OWNER_MODE
    | env flag. If enabled, only 1 user account may exist.
    |
    | This is safe for private V1 deployments and future SaaS — when
    | SINGLE_OWNER_MODE=false, normal multi-user registration resumes.
    */
    public function register(Request $request): JsonResponse
    {
        // Single-owner mode gate
        if (config('marketrank.single_owner_mode') && User::count() >= 1) {
            return response()->json([
                'message' => 'Registration is closed. This application runs in single-owner mode.',
            ], 403);
        }

        $validated = $request->validate([
            'name'                  => 'required|string|max:255',
            'email'                 => 'required|string|email|max:255|unique:users',
            'password'              => 'required|string|min:8|confirmed',
            'timezone'              => 'nullable|string|timezone',
        ]);

        $isFirstUser = User::count() === 0;

        $user = User::create([
            'name'     => $validated['name'],
            'email'    => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role'     => $isFirstUser ? 'owner' : 'member',
            'is_owner' => $isFirstUser,
            'plan'     => 'free',
            'timezone' => $validated['timezone'] ?? 'UTC',
        ]);

        $token = $user->createToken('api-token', $this->abilitiesFor($user))->plainTextToken;

        return response()->json([
            'user'  => $this->userResource($user),
            'token' => $token,
        ], 201);
    }

    /*
    |--------------------------------------------------------------------------
    | Login
    |--------------------------------------------------------------------------
    */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email'       => 'required|email',
            'password'    => 'required',
            'device_name' => 'nullable|string|max:100',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        // Prune expired tokens older than 30 days
        DB::table('personal_access_tokens')
            ->where('tokenable_id', $user->id)
            ->where('created_at', '<', now()->subDays(30))
            ->delete();

        $deviceName = $request->device_name ?? 'api-token';
        $token = $user->createToken($deviceName, $this->abilitiesFor($user))->plainTextToken;

        return response()->json([
            'user'  => $this->userResource($user),
            'token' => $token,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Logout
    |--------------------------------------------------------------------------
    */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out successfully.']);
    }

    /*
    |--------------------------------------------------------------------------
    | Current User
    |--------------------------------------------------------------------------
    */
    public function user(Request $request): JsonResponse
    {
        return response()->json($this->userResource($request->user()));
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */
    private function abilitiesFor(User $user): array
    {
        if ($user->isOwner()) {
            return ['*']; // Full access
        }

        if ($user->isAdmin()) {
            return ['read', 'write', 'manage-stores', 'manage-listings'];
        }

        return ['read', 'write']; // Standard member
    }

    private function userResource(User $user): array
    {
        return [
            'id'         => $user->id,
            'name'       => $user->name,
            'email'      => $user->email,
            'role'       => $user->role,
            'plan'       => $user->plan,
            'is_owner'   => $user->is_owner,
            'timezone'   => $user->timezone,
            'team_id'    => $user->team_id,
            'created_at' => $user->created_at,
        ];
    }
}

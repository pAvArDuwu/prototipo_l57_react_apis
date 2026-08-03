<?php

namespace App\GraphQL\Mutations;

use Illuminate\Support\Facades\Auth;
use GraphQL\Error\Error;

final class Login
{
    /**
     * @param  null  $_
     * @param  array{}  $args
     */
    public function __invoke($_, array $args)
    {
        $credentials = [
            'email' => $args['email'],
            'password' => $args['password'],
        ];

        if (! $token = Auth::guard('api')->attempt($credentials)) {
            throw new Error('Credenciales inválidas.');
        }

        return [
            'token' => $token,
            'user' => Auth::guard('api')->user(),
        ];
    }
}

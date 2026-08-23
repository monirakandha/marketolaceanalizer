<?php

namespace App\Enums;

enum ProviderStatus: string
{
    case VERIFIED = 'VERIFIED';
    case OBSERVED = 'OBSERVED';
    case CALCULATED = 'CALCULATED';
    case ESTIMATED = 'ESTIMATED';
    case AI_SUGGESTED = 'AI_SUGGESTED';
    case USER_PROVIDED = 'USER_PROVIDED';
    case UNAVAILABLE = 'UNAVAILABLE';
}

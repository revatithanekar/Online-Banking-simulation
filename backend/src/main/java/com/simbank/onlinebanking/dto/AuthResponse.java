package com.simbank.onlinebanking.dto;

public record AuthResponse(String token, UserDto user) {
}

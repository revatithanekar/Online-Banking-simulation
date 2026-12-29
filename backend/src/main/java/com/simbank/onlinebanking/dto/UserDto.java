package com.simbank.onlinebanking.dto;

import com.simbank.onlinebanking.model.User;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record UserDto(
        Long id,
        String fullName,
        String email,
        String phone,
        String accountNumber,
        String accountType,
        BigDecimal balance,
        LocalDateTime createdAt,
        BigDecimal totalDeposits,
        BigDecimal totalDebits
) {
    public static UserDto from(User user) {
        return from(user, null, null);
    }

    public static UserDto from(User user, BigDecimal totalDeposits, BigDecimal totalDebits) {
        return new UserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAccountNumber(),
                user.getAccountType(),
                user.getBalance(),
                user.getCreatedAt(),
                totalDeposits,
                totalDebits
        );
    }
}

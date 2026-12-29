package com.simbank.onlinebanking.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record TransferRequest(
        @NotBlank(message = "Recipient account number is required.")
        @Pattern(regexp = "^\\d{12}$", message = "Enter a valid 12-digit account number.")
        String recipientAccountNumber,

        @NotNull(message = "Amount is required.")
        @DecimalMin(value = "0.01", message = "Amount must be greater than 0.")
        @DecimalMax(value = "1000000.00", message = "Amount cannot exceed ₹10,00,000.")
        @Digits(integer = 7, fraction = 2, message = "Amount may have at most 2 decimal places.")
        BigDecimal amount,

        @Size(max = 100, message = "Remarks must be 100 characters or fewer.")
        String description
) {
}

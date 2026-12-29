package com.simbank.onlinebanking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required.")
        @Pattern(
                regexp = "^[A-Za-z][A-Za-z .'-]{2,59}$",
                message = "Enter a valid name with at least 3 characters."
        )
        String fullName,

        @NotBlank(message = "Mobile number is required.")
        @Pattern(
                regexp = "^[6-9]\\d{9}$",
                message = "Enter a valid 10-digit Indian mobile number."
        )
        String phone
) {
}

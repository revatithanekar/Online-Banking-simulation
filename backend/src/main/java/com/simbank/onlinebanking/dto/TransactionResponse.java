package com.simbank.onlinebanking.dto;

import java.math.BigDecimal;

public record TransactionResponse(
        String message,
        BigDecimal balance,
        TransactionDto transaction
) {
}

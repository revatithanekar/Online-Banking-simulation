package com.simbank.onlinebanking.dto;

import com.simbank.onlinebanking.model.Transaction;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionDto(
        Long id,
        String type,
        BigDecimal amount,
        BigDecimal balanceAfter,
        String description,
        String counterpartyAccount,
        String referenceId,
        LocalDateTime createdAt
) {
    public static TransactionDto from(Transaction txn) {
        return new TransactionDto(
                txn.getId(),
                txn.getType().name(),
                txn.getAmount(),
                txn.getBalanceAfter(),
                txn.getDescription(),
                txn.getCounterpartyAccount(),
                txn.getReferenceId(),
                txn.getCreatedAt()
        );
    }
}

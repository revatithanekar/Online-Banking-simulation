package com.simbank.onlinebanking.repository;

import com.simbank.onlinebanking.model.Transaction;
import com.simbank.onlinebanking.model.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.user.id = :userId AND t.type IN :types")
    BigDecimal sumAmountByUserIdAndTypes(
            @Param("userId") Long userId,
            @Param("types") Collection<TransactionType> types
    );
}

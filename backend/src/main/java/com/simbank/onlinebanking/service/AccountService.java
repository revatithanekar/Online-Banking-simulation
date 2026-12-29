package com.simbank.onlinebanking.service;

import com.simbank.onlinebanking.dto.AmountRequest;
import com.simbank.onlinebanking.dto.TransactionDto;
import com.simbank.onlinebanking.dto.TransactionResponse;
import com.simbank.onlinebanking.dto.TransferRequest;
import com.simbank.onlinebanking.dto.UserDto;
import com.simbank.onlinebanking.exception.ApiException;
import com.simbank.onlinebanking.model.Transaction;
import com.simbank.onlinebanking.model.TransactionType;
import com.simbank.onlinebanking.model.User;
import com.simbank.onlinebanking.repository.TransactionRepository;
import com.simbank.onlinebanking.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
public class AccountService {

    private static final List<TransactionType> CREDIT_TYPES = List.of(
            TransactionType.DEPOSIT,
            TransactionType.TRANSFER_IN
    );

    private static final List<TransactionType> DEBIT_TYPES = List.of(
            TransactionType.WITHDRAW,
            TransactionType.TRANSFER_OUT
    );

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    public AccountService(UserRepository userRepository, TransactionRepository transactionRepository) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public UserDto getAccountSummary(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));

        BigDecimal totalDeposits = normalize(
                transactionRepository.sumAmountByUserIdAndTypes(user.getId(), CREDIT_TYPES)
        );
        BigDecimal totalDebits = normalize(
                transactionRepository.sumAmountByUserIdAndTypes(user.getId(), DEBIT_TYPES)
        );

        return UserDto.from(user, totalDeposits, totalDebits);
    }

    @Transactional(readOnly = true)
    public List<TransactionDto> getTransactions(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));

        return transactionRepository.findByUserIdOrderByCreatedAtDescIdDesc(user.getId())
                .stream()
                .map(TransactionDto::from)
                .toList();
    }

    @Transactional
    public TransactionResponse deposit(String email, AmountRequest request) {
        BigDecimal amount = normalize(request.amount());
        User user = userRepository.findByEmailForUpdate(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));

        BigDecimal newBalance = user.getBalance().add(amount);
        user.setBalance(newBalance);
        userRepository.save(user);

        String description = (request.description() == null || request.description().isBlank())
                ? "Cash deposit"
                : request.description().trim();

        Transaction txn = saveTransaction(
                user,
                TransactionType.DEPOSIT,
                amount,
                newBalance,
                description,
                null,
                generateReference()
        );

        return new TransactionResponse(
                "Deposit successful!",
                user.getBalance(),
                TransactionDto.from(txn)
        );
    }

    @Transactional
    public TransactionResponse withdraw(String email, AmountRequest request) {
        BigDecimal amount = normalize(request.amount());
        User user = userRepository.findByEmailForUpdate(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));

        if (user.getBalance().compareTo(amount) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient balance for this withdrawal.");
        }

        BigDecimal newBalance = user.getBalance().subtract(amount);
        user.setBalance(newBalance);
        userRepository.save(user);

        String description = (request.description() == null || request.description().isBlank())
                ? "Cash withdrawal"
                : request.description().trim();

        Transaction txn = saveTransaction(
                user,
                TransactionType.WITHDRAW,
                amount,
                newBalance,
                description,
                null,
                generateReference()
        );

        return new TransactionResponse(
                "Withdrawal successful!",
                user.getBalance(),
                TransactionDto.from(txn)
        );
    }

    @Transactional
    public TransactionResponse transfer(String email, TransferRequest request) {
        BigDecimal amount = normalize(request.amount());
        String recipientAccNo = request.recipientAccountNumber().trim();

        User senderLookup = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));

        String senderAccNo = senderLookup.getAccountNumber();

        if (senderAccNo.equals(recipientAccNo)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot transfer money to your own account.");
        }

        // Lock both accounts in deterministic order to avoid deadlocks
        User first;
        User second;
        if (senderAccNo.compareTo(recipientAccNo) < 0) {
            first = userRepository.findByAccountNumberForUpdate(senderAccNo)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sender account not found."));
            second = userRepository.findByAccountNumberForUpdate(recipientAccNo)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Recipient account not found."));
        } else {
            first = userRepository.findByAccountNumberForUpdate(recipientAccNo)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Recipient account not found."));
            second = userRepository.findByAccountNumberForUpdate(senderAccNo)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sender account not found."));
        }

        User sender = first.getAccountNumber().equals(senderAccNo) ? first : second;
        User recipient = first.getAccountNumber().equals(recipientAccNo) ? first : second;

        if (sender.getBalance().compareTo(amount) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient balance for this transfer.");
        }

        BigDecimal senderNewBalance = sender.getBalance().subtract(amount);
        BigDecimal recipientNewBalance = recipient.getBalance().add(amount);

        sender.setBalance(senderNewBalance);
        recipient.setBalance(recipientNewBalance);

        userRepository.save(sender);
        userRepository.save(recipient);

        String description = (request.description() == null || request.description().isBlank())
                ? "Fund transfer"
                : request.description().trim();

        String ref = generateReference();

        Transaction outTxn = saveTransaction(
                sender,
                TransactionType.TRANSFER_OUT,
                amount,
                senderNewBalance,
                description,
                recipient.getAccountNumber(),
                ref
        );

        saveTransaction(
                recipient,
                TransactionType.TRANSFER_IN,
                amount,
                recipientNewBalance,
                description,
                sender.getAccountNumber(),
                ref
        );

        return new TransactionResponse(
                "Transfer successful!",
                sender.getBalance(),
                TransactionDto.from(outTxn)
        );
    }

    private Transaction saveTransaction(
            User user,
            TransactionType type,
            BigDecimal amount,
            BigDecimal balanceAfter,
            String description,
            String counterpartyAccount,
            String referenceId
    ) {
        Transaction txn = new Transaction();
        txn.setUser(user);
        txn.setType(type);
        txn.setAmount(normalize(amount));
        txn.setBalanceAfter(normalize(balanceAfter));
        txn.setDescription(description);
        txn.setCounterpartyAccount(counterpartyAccount);
        txn.setReferenceId(referenceId);
        return transactionRepository.save(txn);
    }

    private BigDecimal normalize(BigDecimal value) {
        return (value == null ? BigDecimal.ZERO : value).setScale(2, RoundingMode.HALF_UP);
    }

    private String generateReference() {
        return "TXN" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
    }
}

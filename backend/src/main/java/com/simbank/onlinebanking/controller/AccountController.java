package com.simbank.onlinebanking.controller;

import com.simbank.onlinebanking.dto.AmountRequest;
import com.simbank.onlinebanking.dto.TransactionResponse;
import com.simbank.onlinebanking.dto.TransferRequest;
import com.simbank.onlinebanking.dto.UserDto;
import com.simbank.onlinebanking.service.AccountService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping
    public ResponseEntity<UserDto> getAccount(Authentication authentication) {
        return ResponseEntity.ok(accountService.getAccountSummary(authentication.getName()));
    }

    @PostMapping("/deposit")
    public ResponseEntity<TransactionResponse> deposit(
            Authentication authentication,
            @Valid @RequestBody AmountRequest request
    ) {
        return ResponseEntity.ok(accountService.deposit(authentication.getName(), request));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<TransactionResponse> withdraw(
            Authentication authentication,
            @Valid @RequestBody AmountRequest request
    ) {
        return ResponseEntity.ok(accountService.withdraw(authentication.getName(), request));
    }

    @PostMapping("/transfer")
    public ResponseEntity<TransactionResponse> transfer(
            Authentication authentication,
            @Valid @RequestBody TransferRequest request
    ) {
        return ResponseEntity.ok(accountService.transfer(authentication.getName(), request));
    }
}

package com.simbank.onlinebanking.service;

import com.simbank.onlinebanking.dto.AuthResponse;
import com.simbank.onlinebanking.dto.LoginRequest;
import com.simbank.onlinebanking.dto.RegisterRequest;
import com.simbank.onlinebanking.dto.UserDto;
import com.simbank.onlinebanking.exception.ApiException;
import com.simbank.onlinebanking.model.User;
import com.simbank.onlinebanking.repository.UserRepository;
import com.simbank.onlinebanking.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;

@Service
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public UserDto register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(request.phone().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setAccountNumber(generateUniqueAccountNumber());
        user.setAccountType("Savings");
        user.setBalance(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));

        User saved = userRepository.save(user);
        return UserDto.from(saved);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        String token = jwtService.generateToken(user.getEmail());
        return new AuthResponse(token, UserDto.from(user));
    }

    private String generateUniqueAccountNumber() {
        String candidate;
        do {
            StringBuilder sb = new StringBuilder(12);
            sb.append(RANDOM.nextInt(9) + 1); // ensure first digit is 1-9
            for (int i = 1; i < 12; i++) {
                sb.append(RANDOM.nextInt(10));
            }
            candidate = sb.toString();
        } while (userRepository.existsByAccountNumber(candidate));
        return candidate;
    }
}

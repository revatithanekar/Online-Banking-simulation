-- ==========================================
-- Online Banking Simulation (SimBank)
-- MySQL 8.0 Database Schema
-- Matches JPA entities in com.simbank.onlinebanking.model
-- ==========================================

CREATE DATABASE IF NOT EXISTS online_banking
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE online_banking;

-- Users / Bank Accounts table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(60) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    account_number VARCHAR(12) NOT NULL,
    account_type VARCHAR(20) NOT NULL DEFAULT 'Savings',
    balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email),
    UNIQUE KEY uk_users_account_number (account_number),
    CONSTRAINT chk_users_balance_non_negative CHECK (balance >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Transactions Ledger table
CREATE TABLE IF NOT EXISTS transactions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    type VARCHAR(20) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    balance_after DECIMAL(15, 2) NOT NULL,
    description VARCHAR(120) NULL,
    counterparty_account VARCHAR(12) NULL,
    reference_id VARCHAR(36) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_transactions_user_created (user_id, created_at DESC, id DESC),
    KEY idx_transactions_reference (reference_id),
    CONSTRAINT fk_transactions_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_transactions_type
        CHECK (type IN ('DEPOSIT', 'WITHDRAW', 'TRANSFER_IN', 'TRANSFER_OUT')),
    CONSTRAINT chk_transactions_amount_positive
        CHECK (amount > 0.00),
    CONSTRAINT chk_transactions_balance_after_non_negative
        CHECK (balance_after >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

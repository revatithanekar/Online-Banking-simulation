from pathlib import Path

readme = r"""# SimBank – Online Banking Simulation

SimBank is an online banking simulation project with a web-based frontend and a Java Spring Boot backend. It demonstrates common banking operations such as account registration, login, viewing account details, deposits, withdrawals, fund transfers, and transaction history.

> **Important:** This is an educational/demo project. It is not intended for real banking or production use.

## Features

- User registration and login
- JWT-based authentication
- Account dashboard and balance viewing
- Deposit and withdrawal operations
- Fund transfers between accounts
- Transaction history
- Profile viewing and updating
- Password change
- MySQL database integration

## Technologies Used

### Backend
- Java 17
- Spring Boot 3.5.0
- Spring Web
- Spring Data JPA / Hibernate
- Spring Security
- JWT (JJWT 0.12.6)
- Maven
- MySQL

### Frontend
- HTML
- CSS
- JavaScript
- Bootstrap 5.3.3
- Font Awesome
- Chart.js (dashboard)

## Project Structure

```text
Online-Banking-Simulation/
├── backend/
│   ├── database/
│   │   └── schema.sql
│   ├── src/
│   │   └── main/
│   │       ├── java/com/simbank/onlinebanking/
│   │       │   ├── config/
│   │       │   ├── controller/
│   │       │   ├── dto/
│   │       │   ├── exception/
│   │       │   ├── model/
│   │       │   ├── repository/
│   │       │   ├── security/
│   │       │   └── service/
│   │       └── resources/
│   │           └── application.properties
│   └── pom.xml
├── Frontend/
│   ├── dashboard.html
│   ├── deposit.html
│   ├── login.html
│   ├── profile.html
│   ├── register.html
│   ├── transactions.html
│   ├── transfer.html
│   └── withdraw.html
└── banking.sql
```

## Requirements

Install the following before running the project:

- JDK 17
- MySQL 8.0 or later
- Maven (optional if you use the included Maven Wrapper)
- A modern web browser
- An editor such as IntelliJ IDEA or Visual Studio Code (optional)

## Database Setup

1. Start your MySQL server.
2. Open MySQL Workbench or a MySQL command-line client.
3. Run the SQL script in `backend/database/schema.sql` (the root-level `banking.sql` contains the same schema).

For example:

```bash
mysql -u root -p < backend/database/schema.sql
```

The script creates the `online_banking` database and its `users` and `transactions` tables.

## Backend Configuration

Before starting the backend, configure the database connection and JWT settings in:

```text
backend/src/main/resources/application.properties
```

Set these properties for your own local environment:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/online_banking
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
app.jwt.secret=${JWT_SECRET}
```

Keep your actual database password and JWT secret private. Do not commit real credentials to GitHub. Prefer environment variables or a local, untracked configuration file. If credentials have already been pushed to a public repository, change/rotate them.

The application configuration also includes the database driver, JPA settings, and server port. Keep those settings consistent with your local MySQL setup.

## Run the Backend

Open a terminal in the `backend` directory.

On Windows:

```powershell
.\mvnw.cmd spring-boot:run
```

On macOS/Linux:

```bash
./mvnw spring-boot:run
```

If Maven is installed, you can also run:

```bash
mvn spring-boot:run
```

When the application starts successfully, the backend will be available on the port configured in `application.properties` (the project configuration uses port `8080`).

## Open the Frontend

The HTML pages are in the `Frontend` folder. Open `Frontend/login.html` in a browser to begin, or use a local static web server if your browser or project setup requires one.

Make sure the backend is running and that the frontend's API configuration points to the backend address and port.

## API Endpoints

The backend controllers define these REST endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in |
| GET | `/api/account` | Retrieve account information |
| POST | `/api/account/deposit` | Deposit funds |
| POST | `/api/account/withdraw` | Withdraw funds |
| POST | `/api/account/transfer` | Transfer funds |
| GET | `/api/transactions` | Retrieve transaction history |
| PUT | `/api/profile` | Update profile |
| PUT | `/api/profile/password` | Change password |

Authentication is handled using JWT. Protected endpoints require the authentication token as configured by the backend security setup.

## Notes

- Use test data only. Do not enter real banking credentials or personal financial information.
- Never publish database passwords, JWT secrets, or other private configuration values.
- The `backend/target/` directory contains generated build output and normally does not need to be committed.
- If you encounter a database connection error, check that MySQL is running and that the database name, username, and password are correct.



path = Path("/mnt/data/README.md")
path.write_text(readme, encoding="utf-8")
print(f"Created {path}")

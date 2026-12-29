
/* ==========================================
   SIMBANK - AUTHENTICATION JAVASCRIPT
========================================== */


/* ---------- LOGIN FUNCTIONALITY ---------- */

const loginForm = document.getElementById('loginForm');

if (loginForm) {

    loginForm.addEventListener('submit', async function (event) {

        event.preventDefault();

        clearAllErrors(loginForm);

        const email = document.getElementById('email').value.trim();

        const password = document.getElementById('password').value;

        const loginBtn = document.getElementById('loginBtn');

        let valid = true;

        // Validate email

        if (!Validators.email(email)) {

            setFieldError(
                document.getElementById('email'),
                'Please enter a valid email address.'
            );

            valid = false;

        }

        // Validate password

        if (!password) {

            setFieldError(
                document.getElementById('password'),
                'Password is required.'
            );

            valid = false;

        }

        if (!valid) return;

        setLoading(loginBtn, true, 'Logging in...');

        try {

            const response = await apiRequest(
                '/auth/login',
                'POST',
                {
                    email: email,
                    password: password
                },
                false
            );

            // Save login session

            if (!response || !response.token || !response.user) {

                throw new Error('Invalid login response from server.');

            }

            Session.save(response.token, response.user);

            showToast('Login successful!');

            // Open dashboard

            window.location.href = 'dashboard.html';

        } catch (error) {

            showToast(error.message, 'error');

        } finally {

            setLoading(loginBtn, false);

        }

    });

}


/* ---------- REGISTRATION FUNCTIONALITY ---------- */

const registerForm = document.getElementById('registerForm');

if (registerForm) {

    attachPasswordStrength(
        document.getElementById('password'),
        document.getElementById('registerPasswordStrength')
    );

    registerForm.addEventListener('submit', async function (event) {

        event.preventDefault();

        clearAllErrors(registerForm);

        const fullName =
            document.getElementById('fullName').value.trim();

        const email =
            document.getElementById('email').value.trim();

        const phone =
            document.getElementById('phone').value.trim();

        const password =
            document.getElementById('password').value;

        const confirmPassword =
            document.getElementById('confirmPassword').value;

        const registerBtn =
            document.getElementById('registerBtn');

        let valid = true;

        // Validate full name

        if (!Validators.name(fullName)) {

            setFieldError(
                document.getElementById('fullName'),
                'Enter a valid name with at least 3 characters.'
            );

            valid = false;

        }

        // Validate email

        if (!Validators.email(email)) {

            setFieldError(
                document.getElementById('email'),
                'Enter a valid email address.'
            );

            valid = false;

        }

        // Validate phone number

        if (!Validators.phone(phone)) {

            setFieldError(
                document.getElementById('phone'),
                'Enter a valid 10-digit Indian mobile number.'
            );

            valid = false;

        }

        // Validate password

        if (!Validators.password(password)) {

            setFieldError(
                document.getElementById('password'),
                'Password must contain 8 characters, uppercase, lowercase and a number.'
            );

            valid = false;

        }

        // Confirm password

        if (password !== confirmPassword) {

            setFieldError(
                document.getElementById('confirmPassword'),
                'Passwords do not match.'
            );

            valid = false;

        }

        if (!valid) return;

        setLoading(registerBtn, true, 'Creating account...');

        try {

            const response = await apiRequest(
                '/auth/register',
                'POST',
                {
                    fullName: fullName,
                    email: email,
                    phone: phone,
                    password: password
                },
                false
            );

            showToast(
                response.message || 'Account created successfully!'
            );

            // Redirect to login

            setTimeout(() => {

                window.location.href = 'login.html';

            }, 1500);

        } catch (error) {

            showToast(error.message, 'error');

        } finally {

            setLoading(registerBtn, false);

        }

    });

}

/* ==========================================
   SIMBANK - PROFILE JAVASCRIPT
========================================== */

buildLayout('profile.html', 'My Profile');

const profileAvatarEl = document.getElementById('profileAvatar');
const profileDisplayNameEl = document.getElementById('profileDisplayName');
const profileDisplayEmailEl = document.getElementById('profileDisplayEmail');
const profileAccountNoEl = document.getElementById('profileAccountNo');
const profileAccountTypeEl = document.getElementById('profileAccountType');
const profileBalanceEl = document.getElementById('profileBalance');
const profileCreatedAtEl = document.getElementById('profileCreatedAt');

const profileForm = document.getElementById('profileForm');
const fullNameInput = document.getElementById('fullName');
const phoneInput = document.getElementById('phone');
const emailInput = document.getElementById('email');
const saveProfileBtn = document.getElementById('saveProfileBtn');

const passwordForm = document.getElementById('passwordForm');
const currentPasswordInput = document.getElementById('currentPassword');
const newPasswordInput = document.getElementById('newPassword');
const confirmNewPasswordInput = document.getElementById('confirmNewPassword');
const changePasswordBtn = document.getElementById('changePasswordBtn');

attachPasswordStrength(
    newPasswordInput,
    document.getElementById('profilePasswordStrength')
);

function renderProfile(data) {
    const name = data.fullName || 'Customer';
    profileAvatarEl.textContent = name.charAt(0).toUpperCase();
    profileDisplayNameEl.textContent = name;
    profileDisplayEmailEl.textContent = data.email || '-';
    profileAccountNoEl.textContent = data.accountNumber || '------------';
    profileAccountTypeEl.textContent = data.accountType || 'Savings';
    profileBalanceEl.textContent = formatCurrency(data.balance);
    profileCreatedAtEl.textContent = data.createdAt
        ? new Date(data.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
        : '-';

    fullNameInput.value = data.fullName || '';
    phoneInput.value = data.phone || '';
    emailInput.value = data.email || '';
}

async function loadProfile() {
    const cached = Session.user();
    if (cached) {
        renderProfile(cached);
    }

    try {
        const account = await apiRequest('/account');
        if (account) {
            const merged = { ...(cached || {}), ...account };
            Session.save(Session.token(), merged);
            renderProfile(merged);
            buildLayout('profile.html', 'My Profile');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

profileForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearAllErrors(profileForm);

    const fullName = fullNameInput.value.trim();
    const phone = phoneInput.value.trim();

    let valid = true;

    if (!Validators.name(fullName)) {
        setFieldError(
            fullNameInput,
            'Enter a valid name with at least 3 characters.'
        );
        valid = false;
    }

    if (!Validators.phone(phone)) {
        setFieldError(
            phoneInput,
            'Enter a valid 10-digit Indian mobile number.'
        );
        valid = false;
    }

    if (!valid) return;

    setLoading(saveProfileBtn, true, 'Saving...');

    try {
        const response = await apiRequest('/profile', 'PUT', {
            fullName,
            phone
        });

        const updatedUser = {
            ...(Session.user() || {}),
            ...(response && response.user ? response.user : { fullName, phone })
        };

        Session.save(Session.token(), updatedUser);
        renderProfile(updatedUser);
        buildLayout('profile.html', 'My Profile');

        showToast(
            (response && response.message) || 'Profile updated successfully!'
        );
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setLoading(saveProfileBtn, false);
    }
});

passwordForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearAllErrors(passwordForm);

    const currentPassword = currentPasswordInput.value;
    const newPassword = newPasswordInput.value;
    const confirmNewPassword = confirmNewPasswordInput.value;

    let valid = true;

    if (!currentPassword) {
        setFieldError(
            currentPasswordInput,
            'Current password is required.'
        );
        valid = false;
    }

    if (!Validators.password(newPassword)) {
        setFieldError(
            newPasswordInput,
            'Password must contain 8 characters, uppercase, lowercase and a number.'
        );
        valid = false;
    }

    if (newPassword === currentPassword && currentPassword) {
        setFieldError(
            newPasswordInput,
            'New password must be different from your current password.'
        );
        valid = false;
    }

    if (newPassword !== confirmNewPassword) {
        setFieldError(
            confirmNewPasswordInput,
            'Passwords do not match.'
        );
        valid = false;
    }

    if (!valid) return;

    setLoading(changePasswordBtn, true, 'Updating...');

    try {
        const response = await apiRequest('/profile/password', 'PUT', {
            currentPassword,
            newPassword
        });

        passwordForm.reset();
        newPasswordInput.dispatchEvent(new Event('input'));

        showToast(
            (response && response.message) || 'Password updated successfully!'
        );
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setLoading(changePasswordBtn, false);
    }
});

loadProfile();

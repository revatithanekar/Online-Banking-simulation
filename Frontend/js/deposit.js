/* ==========================================
   SIMBANK - DEPOSIT JAVASCRIPT
========================================== */

buildLayout('deposit.html', 'Deposit Money');

const depositForm = document.getElementById('depositForm');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const depositBtn = document.getElementById('depositBtn');
const currentBalanceEl = document.getElementById('currentBalance');
const accountNumberEl = document.getElementById('accountNumber');

async function loadAccountInfo() {
    try {
        const account = await apiRequest('/account');
        if (account) {
            currentBalanceEl.textContent = formatCurrency(account.balance);
            accountNumberEl.textContent = account.accountNumber || '------------';
            const currentUser = Session.user() || {};
            Session.save(Session.token(), { ...currentUser, ...account });
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

document.querySelectorAll('.quick-amount').forEach(btn => {
    btn.addEventListener('click', () => {
        amountInput.value = btn.dataset.amount;
        clearFieldError(amountInput);
    });
});

depositForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearAllErrors(depositForm);

    const amountValue = amountInput.value.trim();
    const description = descriptionInput.value.trim() || 'Cash deposit';

    if (!Validators.amount(amountValue)) {
        setFieldError(
            amountInput,
            'Enter a valid amount between ₹1 and ₹10,00,000 (max 2 decimals).'
        );
        return;
    }

    setLoading(depositBtn, true, 'Processing deposit...');

    try {
        const response = await apiRequest('/account/deposit', 'POST', {
            amount: Number(amountValue),
            description
        });

        showToast(
            (response && response.message) ||
            `${formatCurrency(Number(amountValue))} deposited successfully!`
        );

        depositForm.reset();

        if (response && response.balance != null) {
            currentBalanceEl.textContent = formatCurrency(response.balance);
            const currentUser = Session.user() || {};
            Session.save(Session.token(), { ...currentUser, balance: response.balance });
        } else {
            await loadAccountInfo();
        }
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setLoading(depositBtn, false);
    }
});

loadAccountInfo();

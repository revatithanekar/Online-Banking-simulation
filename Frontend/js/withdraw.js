/* ==========================================
   SIMBANK - WITHDRAW JAVASCRIPT
========================================== */

buildLayout('withdraw.html', 'Withdraw Money');

const withdrawForm = document.getElementById('withdrawForm');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const withdrawBtn = document.getElementById('withdrawBtn');
const currentBalanceEl = document.getElementById('currentBalance');
const accountNumberEl = document.getElementById('accountNumber');

let availableBalance = null;

async function loadAccountInfo() {
    try {
        const account = await apiRequest('/account');
        if (account) {
            availableBalance = Number(account.balance) || 0;
            currentBalanceEl.textContent = formatCurrency(availableBalance);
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

withdrawForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearAllErrors(withdrawForm);

    const amountValue = amountInput.value.trim();
    const amount = Number(amountValue);
    const description = descriptionInput.value.trim() || 'Cash withdrawal';

    if (!Validators.amount(amountValue)) {
        setFieldError(
            amountInput,
            'Enter a valid amount between ₹1 and ₹10,00,000 (max 2 decimals).'
        );
        return;
    }

    if (availableBalance !== null && amount > availableBalance) {
        setFieldError(
            amountInput,
            'Insufficient balance for this withdrawal.'
        );
        return;
    }

    setLoading(withdrawBtn, true, 'Processing withdrawal...');

    try {
        const response = await apiRequest('/account/withdraw', 'POST', {
            amount,
            description
        });

        showToast(
            (response && response.message) ||
            `${formatCurrency(amount)} withdrawn successfully!`
        );

        withdrawForm.reset();

        if (response && response.balance != null) {
            availableBalance = Number(response.balance) || 0;
            currentBalanceEl.textContent = formatCurrency(availableBalance);
            const currentUser = Session.user() || {};
            Session.save(Session.token(), { ...currentUser, balance: availableBalance });
        } else {
            await loadAccountInfo();
        }
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setLoading(withdrawBtn, false);
    }
});

loadAccountInfo();

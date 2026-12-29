/* ==========================================
   SIMBANK - FUND TRANSFER JAVASCRIPT
========================================== */

buildLayout('transfer.html', 'Fund Transfer');

const transferForm = document.getElementById('transferForm');
const recipientInput = document.getElementById('recipientAccount');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const reviewBtn = document.getElementById('reviewBtn');

const confirmBox = document.getElementById('confirmBox');
const confirmRecipientEl = document.getElementById('confirmRecipient');
const confirmAmountEl = document.getElementById('confirmAmount');
const confirmDescriptionEl = document.getElementById('confirmDescription');
const confirmTransferBtn = document.getElementById('confirmTransferBtn');
const cancelConfirmBtn = document.getElementById('cancelConfirmBtn');

const currentBalanceEl = document.getElementById('currentBalance');
const accountNumberEl = document.getElementById('accountNumber');

let myAccountNumber = '';
let availableBalance = null;
let pendingTransfer = null;

async function loadAccountInfo() {
    try {
        const account = await apiRequest('/account');
        if (account) {
            myAccountNumber = account.accountNumber || '';
            availableBalance = Number(account.balance) || 0;
            currentBalanceEl.textContent = formatCurrency(availableBalance);
            accountNumberEl.textContent = myAccountNumber || '------------';
            const currentUser = Session.user() || {};
            Session.save(Session.token(), { ...currentUser, ...account });
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

recipientInput.addEventListener('input', () => {
    recipientInput.value = recipientInput.value.replace(/\D/g, '').slice(0, 12);
    confirmBox.classList.add('d-none');
    pendingTransfer = null;
});

[amountInput, descriptionInput].forEach(el => {
    el.addEventListener('input', () => {
        confirmBox.classList.add('d-none');
        pendingTransfer = null;
    });
});

transferForm.addEventListener('submit', function (event) {
    event.preventDefault();
    clearAllErrors(transferForm);

    const recipient = recipientInput.value.trim();
    const amountValue = amountInput.value.trim();
    const amount = Number(amountValue);
    const description = descriptionInput.value.trim() || 'Fund transfer';

    let valid = true;

    if (!Validators.accountNumber(recipient)) {
        setFieldError(
            recipientInput,
            'Enter a valid 12-digit account number.'
        );
        valid = false;
    } else if (myAccountNumber && recipient === myAccountNumber) {
        setFieldError(
            recipientInput,
            'You cannot transfer money to your own account.'
        );
        valid = false;
    }

    if (!Validators.amount(amountValue)) {
        setFieldError(
            amountInput,
            'Enter a valid amount between ₹1 and ₹10,00,000 (max 2 decimals).'
        );
        valid = false;
    } else if (availableBalance !== null && amount > availableBalance) {
        setFieldError(
            amountInput,
            'Insufficient balance for this transfer.'
        );
        valid = false;
    }

    if (!valid) return;

    pendingTransfer = {
        recipientAccountNumber: recipient,
        amount,
        description
    };

    confirmRecipientEl.textContent = recipient;
    confirmAmountEl.textContent = formatCurrency(amount);
    confirmDescriptionEl.textContent = description;

    confirmBox.classList.remove('d-none');
    reviewBtn.disabled = true;
});

cancelConfirmBtn.addEventListener('click', () => {
    confirmBox.classList.add('d-none');
    pendingTransfer = null;
    reviewBtn.disabled = false;
});

confirmTransferBtn.addEventListener('click', async () => {
    if (!pendingTransfer) return;

    setLoading(confirmTransferBtn, true, 'Sending...');
    cancelConfirmBtn.disabled = true;

    try {
        const response = await apiRequest(
            '/account/transfer',
            'POST',
            pendingTransfer
        );

        showToast(
            (response && response.message) ||
            `${formatCurrency(pendingTransfer.amount)} transferred successfully!`
        );

        transferForm.reset();
        confirmBox.classList.add('d-none');
        pendingTransfer = null;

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
        setLoading(confirmTransferBtn, false);
        cancelConfirmBtn.disabled = false;
        reviewBtn.disabled = false;
    }
});

loadAccountInfo();

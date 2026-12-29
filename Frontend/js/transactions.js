/* ==========================================
   SIMBANK - TRANSACTIONS JAVASCRIPT
========================================== */

buildLayout('transactions.html', 'Transaction History');

const searchInput = document.getElementById('searchInput');
const typeFilter = document.getElementById('typeFilter');
const fromDateInput = document.getElementById('fromDate');
const toDateInput = document.getElementById('toDate');
const resetFiltersBtn = document.getElementById('resetFiltersBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');

const summaryCountEl = document.getElementById('summaryCount');
const summaryCreditsEl = document.getElementById('summaryCredits');
const summaryDebitsEl = document.getElementById('summaryDebits');
const tbody = document.getElementById('transactionsBody');

let allTransactions = [];
let filteredTransactions = [];

function normalizeTransactions(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.transactions)) return data.transactions;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
}

function isCreditType(type) {
    const t = String(type || '').toUpperCase();
    return t === 'DEPOSIT' || t === 'CREDIT' || t === 'TRANSFER_IN';
}

function formatTypeBadge(type) {
    const t = String(type || 'OTHER').toUpperCase();
    const labelMap = {
        DEPOSIT: ['Deposit', 'bg-success-subtle text-success'],
        CREDIT: ['Credit', 'bg-success-subtle text-success'],
        TRANSFER_IN: ['Transfer In', 'bg-success-subtle text-success'],
        WITHDRAW: ['Withdraw', 'bg-danger-subtle text-danger'],
        WITHDRAWAL: ['Withdraw', 'bg-danger-subtle text-danger'],
        DEBIT: ['Debit', 'bg-danger-subtle text-danger'],
        TRANSFER_OUT: ['Transfer Out', 'bg-warning-subtle text-warning-emphasis'],
        TRANSFER: ['Transfer', 'bg-primary-subtle text-primary']
    };
    const [label, cls] = labelMap[t] || [t, 'bg-secondary-subtle text-secondary'];
    return `<span class="badge rounded-pill ${cls}">${escapeHtml(label)}</span>`;
}

function matchesType(txnType, selectedType) {
    if (selectedType === 'ALL') return true;
    const t = String(txnType || '').toUpperCase();
    if (selectedType === 'WITHDRAW') {
        return t === 'WITHDRAW' || t === 'WITHDRAWAL' || t === 'DEBIT';
    }
    if (selectedType === 'DEPOSIT') {
        return t === 'DEPOSIT' || t === 'CREDIT';
    }
    return t === selectedType;
}

function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    const selectedType = typeFilter.value;
    const fromVal = fromDateInput.value ? new Date(fromDateInput.value + 'T00:00:00') : null;
    const toVal = toDateInput.value ? new Date(toDateInput.value + 'T23:59:59.999') : null;

    filteredTransactions = allTransactions.filter(txn => {
        if (!matchesType(txn.type, selectedType)) return false;

        const txnDate = txn.createdAt || txn.date ? new Date(txn.createdAt || txn.date) : null;
        if (fromVal && (!txnDate || txnDate < fromVal)) return false;
        if (toVal && (!txnDate || txnDate > toVal)) return false;

        if (query) {
            const haystack = [
                txn.description,
                txn.referenceId,
                txn.counterpartyAccount,
                txn.type,
                txn.id
            ].filter(Boolean).join(' ').toLowerCase();

            if (!haystack.includes(query)) return false;
        }

        return true;
    });

    renderTransactions();
}

function renderTransactions() {
    let credits = 0;
    let debits = 0;

    filteredTransactions.forEach(txn => {
        const amount = Number(txn.amount) || 0;
        if (isCreditType(txn.type)) {
            credits += amount;
        } else {
            debits += amount;
        }
    });

    summaryCountEl.textContent = String(filteredTransactions.length);
    summaryCreditsEl.textContent = formatCurrency(credits);
    summaryDebitsEl.textContent = formatCurrency(debits);

    if (filteredTransactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <i class="fa-regular fa-folder-open fa-lg mb-2 d-block"></i>
                    No transactions match your filters.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filteredTransactions.map((txn, idx) => {
        const credit = isCreditType(txn.type);
        const sign = credit ? '+' : '-';
        const amountClass = credit ? 'amount-credit' : 'amount-debit';
        const ref = txn.counterpartyAccount || txn.referenceId || (txn.id != null ? '#' + txn.id : '-');
        const balanceAfter = txn.balanceAfter != null
            ? formatCurrency(txn.balanceAfter)
            : '-';

        return `
            <tr>
                <td>${escapeHtml(formatDate(txn.createdAt || txn.date))}</td>
                <td>${formatTypeBadge(txn.type)}</td>
                <td>${escapeHtml(txn.description || '-')}</td>
                <td class="text-secondary small">${escapeHtml(ref)}</td>
                <td class="text-end ${amountClass}">
                    ${sign}${escapeHtml(formatCurrency(txn.amount))}
                </td>
                <td class="text-end">${escapeHtml(balanceAfter)}</td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-bank receipt-btn"
                            data-index="${idx}" title="View receipt" aria-label="View receipt">
                        <i class="fa-solid fa-file-invoice"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

const receiptModal = document.getElementById('receiptModal');

function openReceipt(txn) {
    if (!txn || !receiptModal) return;
    const credit = isCreditType(txn.type);
    const amountEl = document.getElementById('receiptAmount');
    amountEl.textContent = (credit ? '+' : '-') + formatCurrency(txn.amount);
    amountEl.className = 'receipt-amount ' + (credit ? 'amount-credit' : 'amount-debit');
    document.getElementById('receiptBadge').innerHTML = formatTypeBadge(txn.type);
    document.getElementById('receiptRef').textContent = txn.referenceId || (txn.id != null ? '#' + txn.id : '-');
    document.getElementById('receiptDate').textContent = formatDate(txn.createdAt || txn.date);
    document.getElementById('receiptDesc').textContent = txn.description || '-';
    document.getElementById('receiptCounterparty').textContent = txn.counterpartyAccount || 'Self Account';
    document.getElementById('receiptBalance').textContent = txn.balanceAfter != null
        ? formatCurrency(txn.balanceAfter)
        : '-';
    receiptModal.classList.remove('d-none');
}

function closeReceipt() {
    receiptModal?.classList.add('d-none');
}

tbody.addEventListener('click', event => {
    const btn = event.target.closest('.receipt-btn');
    if (!btn) return;
    const txn = filteredTransactions[Number(btn.dataset.index)];
    openReceipt(txn);
});

document.getElementById('printReceiptBtn')?.addEventListener('click', () => window.print());
document.getElementById('closeReceiptBtn')?.addEventListener('click', closeReceipt);
receiptModal?.addEventListener('click', event => {
    if (event.target === receiptModal) closeReceipt();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && receiptModal && !receiptModal.classList.contains('d-none')) {
        closeReceipt();
    }
});

function csvCell(value) {
    let str = value == null ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
        str = "'" + str;
    }
    return '"' + str.replace(/"/g, '""') + '"';
}

function exportCsv() {
    if (filteredTransactions.length === 0) {
        showToast('No transactions to export.', 'error');
        return;
    }

    const headers = ['Date', 'Type', 'Description', 'Reference', 'Amount (INR)', 'Balance After (INR)'];
    const rows = filteredTransactions.map(txn => {
        const credit = isCreditType(txn.type);
        const signedAmount = (credit ? '' : '-') + (Number(txn.amount) || 0).toFixed(2);
        const ref = txn.counterpartyAccount || txn.referenceId || (txn.id != null ? '#' + txn.id : '');
        const balance = txn.balanceAfter != null ? Number(txn.balanceAfter).toFixed(2) : '';

        return [
            csvCell(formatDate(txn.createdAt || txn.date)),
            csvCell(txn.type || ''),
            csvCell(txn.description || ''),
            csvCell(ref),
            csvCell(signedAmount),
            csvCell(balance)
        ].join(',');
    });

    const csvContent = [headers.map(csvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'simbank-transactions.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast('Transactions exported to CSV.');
}

async function loadTransactions() {
    try {
        const data = await apiRequest('/transactions');
        allTransactions = normalizeTransactions(data)
            .slice()
            .sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));
        applyFilters();
    } catch (error) {
        showToast(error.message, 'error');
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state text-danger">
                    <i class="fa-solid fa-triangle-exclamation me-1"></i>
                    ${escapeHtml(error.message)}
                </td>
            </tr>
        `;
    }
}

searchInput.addEventListener('input', applyFilters);
typeFilter.addEventListener('change', applyFilters);
fromDateInput.addEventListener('change', applyFilters);
toDateInput.addEventListener('change', applyFilters);

resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    typeFilter.value = 'ALL';
    fromDateInput.value = '';
    toDateInput.value = '';
    applyFilters();
});

exportCsvBtn.addEventListener('click', exportCsv);

loadTransactions();

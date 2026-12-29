/* ==========================================
   SIMBANK - DASHBOARD JAVASCRIPT
========================================== */

buildLayout('dashboard.html', 'Dashboard');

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

let actualBalance = 0;
let currentAccountNo = '';
let cachedTransactions = [];
let cashflowChartInstance = null;
let breakdownChartInstance = null;
let balanceHidden = sessionStorage.getItem('simbank-hide-balance') === 'true';

function renderBalance() {
    const balanceEl = document.getElementById('balanceAmount');
    const toggleBtn = document.getElementById('toggleBalanceBtn');
    balanceEl.textContent = balanceHidden ? '₹••••••' : formatCurrency(actualBalance);
    if (toggleBtn) {
        toggleBtn.innerHTML = `<i class="fa-regular ${balanceHidden ? 'fa-eye' : 'fa-eye-slash'}"></i>`;
        toggleBtn.title = balanceHidden ? 'Show balance' : 'Hide balance';
    }
}

document.getElementById('toggleBalanceBtn')?.addEventListener('click', () => {
    balanceHidden = !balanceHidden;
    sessionStorage.setItem('simbank-hide-balance', String(balanceHidden));
    renderBalance();
});

document.getElementById('copyAccountBtn')?.addEventListener('click', async () => {
    if (!currentAccountNo) {
        showToast('Account number not loaded yet.', 'error');
        return;
    }
    try {
        await navigator.clipboard.writeText(currentAccountNo);
        showToast('Account number copied!');
    } catch {
        showToast('Unable to copy account number.', 'error');
    }
});

function renderCharts(transactions) {
    const cashflowCanvas = document.getElementById('cashflowChart');
    const cashflowEmpty = document.getElementById('cashflowEmpty');
    const breakdownCanvas = document.getElementById('breakdownChart');
    const breakdownEmpty = document.getElementById('breakdownEmpty');

    if (cashflowChartInstance) {
        cashflowChartInstance.destroy();
        cashflowChartInstance = null;
    }
    if (breakdownChartInstance) {
        breakdownChartInstance.destroy();
        breakdownChartInstance = null;
    }

    if (typeof Chart === 'undefined') {
        cashflowCanvas.classList.add('d-none');
        breakdownCanvas.classList.add('d-none');
        cashflowEmpty.textContent = 'Chart library could not be loaded (offline).';
        breakdownEmpty.textContent = 'Chart library could not be loaded (offline).';
        cashflowEmpty.classList.remove('d-none');
        breakdownEmpty.classList.remove('d-none');
        return;
    }

    if (!transactions.length) {
        cashflowCanvas.classList.add('d-none');
        breakdownCanvas.classList.add('d-none');
        cashflowEmpty.classList.remove('d-none');
        breakdownEmpty.classList.remove('d-none');
        return;
    }

    cashflowCanvas.classList.remove('d-none');
    breakdownCanvas.classList.remove('d-none');
    cashflowEmpty.classList.add('d-none');
    breakdownEmpty.classList.add('d-none');

    const isDark = Theme.current() === 'dark';
    const textColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.14)';

    // Last 6 months buckets
    const monthBuckets = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
        monthBuckets.push({ key, label, credits: 0, debits: 0 });
    }

    const typeTotals = {
        Deposit: 0,
        Withdraw: 0,
        'Transfer In': 0,
        'Transfer Out': 0
    };

    transactions.forEach(txn => {
        const amount = Number(txn.amount) || 0;
        const dt = new Date(txn.createdAt || txn.date || 0);
        const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        const bucket = monthBuckets.find(b => b.key === key);

        if (bucket) {
            if (isCreditType(txn.type)) {
                bucket.credits += amount;
            } else {
                bucket.debits += amount;
            }
        }

        const t = String(txn.type || '').toUpperCase();
        if (t === 'DEPOSIT' || t === 'CREDIT') typeTotals.Deposit += amount;
        else if (t === 'TRANSFER_IN') typeTotals['Transfer In'] += amount;
        else if (t === 'TRANSFER_OUT') typeTotals['Transfer Out'] += amount;
        else typeTotals.Withdraw += amount;
    });

    cashflowChartInstance = new Chart(cashflowCanvas, {
        type: 'bar',
        data: {
            labels: monthBuckets.map(b => b.label),
            datasets: [
                {
                    label: 'Credits (₹)',
                    data: monthBuckets.map(b => b.credits),
                    backgroundColor: '#12a150',
                    borderRadius: 6
                },
                {
                    label: 'Debits (₹)',
                    data: monthBuckets.map(b => b.debits),
                    backgroundColor: '#d92d3a',
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: textColor } }
            },
            scales: {
                x: { ticks: { color: textColor }, grid: { display: false } },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: textColor,
                        callback: val => '₹' + Number(val).toLocaleString('en-IN')
                    },
                    grid: { color: gridColor }
                }
            }
        }
    });

    const pieEntries = Object.entries(typeTotals).filter(([, val]) => val > 0);
    const pieColors = {
        Deposit: '#12a150',
        Withdraw: '#d92d3a',
        'Transfer In': '#1e6fe0',
        'Transfer Out': '#e67e22'
    };

    breakdownChartInstance = new Chart(breakdownCanvas, {
        type: 'doughnut',
        data: {
            labels: pieEntries.map(([label]) => label),
            datasets: [{
                data: pieEntries.map(([, val]) => val),
                backgroundColor: pieEntries.map(([label]) => pieColors[label] || '#64748b'),
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '64%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor, boxWidth: 12 }
                }
            }
        }
    });
}

window.addEventListener('themechange', () => {
    renderCharts(cachedTransactions);
});

async function loadDashboard() {
    const accountNoEl = document.getElementById('accountNumber');
    const totalDepositsEl = document.getElementById('totalDeposits');
    const totalDebitsEl = document.getElementById('totalDebits');
    const totalTxnEl = document.getElementById('totalTransactions');
    const tbody = document.getElementById('recentTransactionsBody');

    try {
        const [account, txnData] = await Promise.all([
            apiRequest('/account'),
            apiRequest('/transactions')
        ]);

        const transactions = normalizeTransactions(txnData)
            .slice()
            .sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));

        cachedTransactions = transactions;

        if (account) {
            actualBalance = Number(account.balance) || 0;
            currentAccountNo = account.accountNumber || '';
            renderBalance();
            accountNoEl.textContent = currentAccountNo || '------------';

            const currentUser = Session.user() || {};
            Session.save(Session.token(), { ...currentUser, ...account });
        }

        renderCharts(transactions);

        let deposits = 0;
        let debits = 0;

        transactions.forEach(txn => {
            const amount = Number(txn.amount) || 0;
            if (isCreditType(txn.type)) {
                deposits += amount;
            } else {
                debits += amount;
            }
        });

        totalDepositsEl.textContent = formatCurrency(
            account && account.totalDeposits != null ? account.totalDeposits : deposits
        );
        totalDebitsEl.textContent = formatCurrency(
            account && account.totalDebits != null ? account.totalDebits : debits
        );
        totalTxnEl.textContent = String(transactions.length);

        const recent = transactions.slice(0, 5);

        if (recent.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <i class="fa-regular fa-folder-open fa-lg mb-2 d-block"></i>
                        No transactions yet. Make a deposit to get started.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = recent.map(txn => {
            const credit = isCreditType(txn.type);
            const sign = credit ? '+' : '-';
            const amountClass = credit ? 'amount-credit' : 'amount-debit';
            const balanceAfter = txn.balanceAfter != null
                ? formatCurrency(txn.balanceAfter)
                : '-';

            return `
                <tr>
                    <td>${escapeHtml(formatDate(txn.createdAt || txn.date))}</td>
                    <td>${formatTypeBadge(txn.type)}</td>
                    <td>${escapeHtml(txn.description || '-')}</td>
                    <td class="text-end ${amountClass}">
                        ${sign}${escapeHtml(formatCurrency(txn.amount))}
                    </td>
                    <td class="text-end">${escapeHtml(balanceAfter)}</td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        showToast(error.message, 'error');
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state text-danger">
                    <i class="fa-solid fa-triangle-exclamation me-1"></i>
                    ${escapeHtml(error.message)}
                </td>
            </tr>
        `;
    }
}

loadDashboard();

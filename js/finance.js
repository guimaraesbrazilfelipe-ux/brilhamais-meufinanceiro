function getSalaryForMonth(monthStr) {
    let baseSalary = 0;
    if (data.salaries && data.salaries[monthStr] !== undefined && Number(data.salaries[monthStr]) > 0) {
        baseSalary = Number(data.salaries[monthStr]);
    } else if (data.salaryConfig && Number(data.salaryConfig.amount) > 0) {
        const startMonth = (data.salaryConfig.date || "").slice(0, 7);
        if (!startMonth || monthStr >= startMonth) {
            baseSalary = Number(data.salaryConfig.amount);
        }
    }

    // 13º Salário automático em Dezembro se configurado
    if (data.salaryConfig && data.salaryConfig.has13th) {
        const thirteenth = Number(data.salaryConfig.thirteenthAmount || data.salaryConfig.amount || 0);
        if (monthStr && monthStr.endsWith("-12") && thirteenth > 0) {
            baseSalary += thirteenth;
        }
    }

    return baseSalary;
}

function getSalaryNextDepositCalculation(previewAmount = null, previewDate = null) {
    const salaryInput = $("#salary");
    const salaryDateInput = $("#salaryDate");

    let amount = previewAmount !== null ? Number(previewAmount) : null;
    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
        if (salaryInput && Number(salaryInput.value) > 0) {
            amount = Number(salaryInput.value);
        } else if (data.salaryConfig && Number(data.salaryConfig.amount) > 0) {
            amount = Number(data.salaryConfig.amount);
        } else {
            const curM = selectedMonth();
            amount = Number(data.salaries[curM] || 0);
        }
    }

    if (!amount || amount <= 0) {
        return null;
    }

    const today = todayISO();
    const [curY, curM, curD] = today.split("-").map(Number);

    let dateVal = previewDate || (salaryDateInput ? salaryDateInput.value : "") || data.salaryConfig?.date || today;
    if (!dateVal || dateVal.length !== 10) dateVal = today;

    const salaryDay = parseInt(dateVal.slice(8, 10), 10) || data.salaryConfig?.day || curD || 5;

    // Data do pagamento no mês atual
    const daysInCurMonth = new Date(curY, curM, 0).getDate();
    const actualCurDay = Math.min(salaryDay, daysInCurMonth);
    const curPaydayISO = `${curY}-${String(curM).padStart(2, "0")}-${String(actualCurDay).padStart(2, "0")}`;

    // Data do pagamento no próximo mês
    const nextMonthDate = new Date(curY, curM, 1);
    const nextY = nextMonthDate.getFullYear();
    const nextM = nextMonthDate.getMonth() + 1;
    const daysInNextMonth = new Date(nextY, nextM, 0).getDate();
    const actualNextDay = Math.min(salaryDay, daysInNextMonth);
    const nextPaydayISO = `${nextY}-${String(nextM).padStart(2, "0")}-${String(actualNextDay).padStart(2, "0")}`;

    let targetPaydayISO = "";
    let isToday = false;
    let isNextMonth = false;

    if (curPaydayISO === today) {
        targetPaydayISO = curPaydayISO;
        isToday = true;
    } else if (curPaydayISO > today) {
        targetPaydayISO = curPaydayISO;
    } else {
        targetPaydayISO = nextPaydayISO;
        isNextMonth = true;
    }

    const [tY, tM, tD] = targetPaydayISO.split("-").map(Number);
    const targetDate = new Date(tY, tM - 1, tD);
    const todayDate = new Date(curY, curM - 1, curD);
    const diffTime = targetDate.getTime() - todayDate.getTime();
    const diffDays = Math.max(0, Math.round(diffTime / (1000 * 60 * 60 * 24)));

    return {
        amount,
        day: salaryDay,
        curPaydayISO,
        nextPaydayISO,
        targetPaydayISO,
        targetPaydayFormatted: `${String(tD).padStart(2, "0")}/${String(tM).padStart(2, "0")}/${tY}`,
        nextPaydayFormatted: `${String(actualNextDay).padStart(2, "0")}/${String(nextM).padStart(2, "0")}/${nextY}`,
        diffDays,
        isToday,
        isNextMonth
    };
}

function selectedMonth() {
    const monthInput = $("#dashboardMonth");
    if (monthInput && monthInput.value) {
        const val = monthInput.value.slice(0, 7);
        sessionStorage.setItem("meuFinanceiro.month", val);
        return val;
    }
    return sessionStorage.getItem("meuFinanceiro.month") || currentMonth();
}

function getBillAmount(bill, monthOrDate) {
    if (!bill) return 0;
    const mStr = monthOrDate ? (monthOrDate.length === 7 ? monthOrDate : monthOrDate.slice(0, 7)) : selectedMonth();
    if (bill.monthlyAmounts && bill.monthlyAmounts[mStr] !== undefined && !isNaN(Number(bill.monthlyAmounts[mStr])) && Number(bill.monthlyAmounts[mStr]) > 0) {
        return Number(bill.monthlyAmounts[mStr]);
    }
    return Number(bill.amount || 0);
}

function formatMonthName(monthStr) {
    if (!monthStr || monthStr.length < 7) return monthStr || "";
    const [y, m] = monthStr.slice(0, 7).split("-").map(Number);
    const names = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    const name = names[m - 1] || "";
    return name ? `${name} de ${y}` : monthStr;
}

function selectedDate() {
    const dateInput = $("#dashboardMonth") || $("#transactionDate");
    if (dateInput && dateInput.value && dateInput.value.length === 10) {
        sessionStorage.setItem("meuFinanceiro.date", dateInput.value);
        return dateInput.value;
    }
    return sessionStorage.getItem("meuFinanceiro.date") || todayISO();
}

function transactionsForMonth(month) {
    return data.transactions.filter(
        (transaction) => transaction.date.startsWith(month)
    );
}

function transactionsForDate(date) {
    return data.transactions.filter(
        (transaction) => transaction.date === date
    );
}

function transactionsForYear(year) {
    const yearStr = String(year);
    return data.transactions.filter(
        (transaction) => transaction.date.startsWith(yearStr)
    );
}

function getPeriodSummary(periodType = "month", value = null) {
    if (periodType === "month") {
        const targetMonth = value || selectedMonth();
        return getMonthlySummary(targetMonth);
    }

    let transactions = [];
    let salaryConfig = 0;
    const currentM = selectedMonth();
    const currentD = selectedDate();

    if (periodType === "day") {
        const targetDate = value || currentD;
        transactions = transactionsForDate(targetDate).filter((t) => !t.recurringBillId);
        const salaryDay = String(data.salaryConfig?.day || (data.salaryConfig?.date ? parseInt(data.salaryConfig.date.slice(8, 10), 10) : 5)).padStart(2, "0");
        if (targetDate && targetDate.slice(8, 10) === salaryDay) {
            salaryConfig = getSalaryForMonth(targetDate.slice(0, 7));
        } else {
            salaryConfig = 0;
        }
    } else if (periodType === "year") {
        const targetYear = String(value || (currentD ? currentD.slice(0, 4) : new Date().getFullYear()));
        transactions = transactionsForYear(targetYear).filter((t) => !t.recurringBillId);
        let yearSalarySum = 0;
        for (let mon = 1; mon <= 12; mon++) {
            const mStr = `${targetYear}-${String(mon).padStart(2, "0")}`;
            yearSalarySum += getSalaryForMonth(mStr);
        }
        salaryConfig = yearSalarySum;
    } else if (periodType === "all") {
        transactions = (data.transactions || []).filter((t) => !t.recurringBillId);
        const salaryMap = { ...(data.salaries || {}) };
        if (data.salaryConfig && data.salaryConfig.amount > 0) {
            const curM = selectedMonth();
            if (!salaryMap[curM]) salaryMap[curM] = data.salaryConfig.amount;
        }
        salaryConfig = Object.values(salaryMap).reduce((sum, val) => sum + Number(val || 0), 0);
    }

    // Evita duplicar salário se foi lançado manualmente como 'Salário'
    const salaryFromTransactions = transactions
        .filter((t) => t.type === "receita" && t.category === "Salário")
        .reduce((sum, t) => sum + t.amount, 0);

    const otherExtraIncome = transactions
        .filter((t) => t.type === "receita" && t.category !== "Salário")
        .reduce((sum, t) => sum + t.amount, 0);

    const effectiveSalary = salaryFromTransactions > 0 ? salaryFromTransactions : salaryConfig;
    const extraIncome = otherExtraIncome;
    const income = effectiveSalary + extraIncome;

    const manualExpenses = sumTransactions(transactions, "despesa");

    // Despesas de contas fixas pagas e previstas no período
    let paidRecurringTotal = 0;
    let allRecurringTotal = 0;

    (data.recurringBills || []).forEach((b) => {
        if (periodType === "day") {
            const targetDate = value || currentD;
            const mStr = targetDate.slice(0, 7);
            const occs = getBillOccurrencesInMonth(b, mStr);
            if (occs.includes(targetDate)) {
                const amt = getBillAmount(b, mStr);
                allRecurringTotal += amt;
                if (isBillOccurrencePaid(b, targetDate)) {
                    paidRecurringTotal += amt;
                }
            }
        } else if (periodType === "year") {
            const targetYear = String(value || (currentD ? currentD.slice(0, 4) : new Date().getFullYear()));
            for (let mon = 1; mon <= 12; mon++) {
                const mStr = `${targetYear}-${String(mon).padStart(2, "0")}`;
                const occs = getBillOccurrencesInMonth(b, mStr);
                occs.forEach((d) => {
                    const amt = getBillAmount(b, mStr);
                    allRecurringTotal += amt;
                    if (isBillOccurrencePaid(b, d)) {
                        paidRecurringTotal += amt;
                    }
                });
            }
        } else if (periodType === "all") {
            (b.paidDates || []).forEach((pDate) => {
                paidRecurringTotal += getBillAmount(b, pDate ? pDate.slice(0, 7) : selectedMonth());
            });
            allRecurringTotal += paidRecurringTotal;
        }
    });

    const expenses = manualExpenses + paidRecurringTotal;
    const balance = income - expenses;
    const pendingRecurringExpenses = Math.max(0, allRecurringTotal - paidRecurringTotal);
    const projectedBalance = balance - pendingRecurringExpenses;
    const savingsRate = income > 0 ? (balance / income) * 100 : 0;
    const projectedSavingsRate = income > 0 ? (projectedBalance / income) * 100 : 0;

    let periodGoalTotal = 0;
    if (periodType === "year") {
        const targetYear = String(value || (currentD ? currentD.slice(0, 4) : new Date().getFullYear()));
        for (let mon = 1; mon <= 12; mon++) {
            const mStr = `${targetYear}-${String(mon).padStart(2, "0")}`;
            periodGoalTotal += Number(data.goals[mStr] || 0);
        }
    } else if (periodType === "month") {
        periodGoalTotal = Number(data.goals[value || selectedMonth()] || 0);
    }
    const projectedFreeBalance = projectedBalance - periodGoalTotal;

    return {
        salary: effectiveSalary,
        extraIncome,
        income,
        manualExpenses,
        paidRecurringExpenses: paidRecurringTotal,
        allRecurringExpenses: allRecurringTotal,
        pendingRecurringExpenses,
        expenses,
        balance,
        projectedBalance,
        savingsRate,
        projectedSavingsRate,
        yearGoalTotal: periodGoalTotal,
        projectedFreeBalance,
        transactions
    };
}

function sumTransactions(transactions, type) {
    return transactions
        .filter((transaction) => transaction.type === type && transaction.category !== "Transferência entre carteiras")
        .reduce((total, transaction) => total + transaction.amount, 0);
}

function getMonthlySummary(month) {
    const rawTransactions = transactionsForMonth(month);
    const transactions = rawTransactions.filter((t) => !t.recurringBillId);
    const salaryConfig = getSalaryForMonth(month);

    // Evita o bug de duplicar o salário se o usuário lançar na categoria 'Salário' e também salvar nas Configurações
    const salaryFromTransactions = transactions
        .filter((t) => t.type === "receita" && t.category === "Salário")
        .reduce((sum, t) => sum + t.amount, 0);

    const otherExtraIncome = transactions
        .filter((t) => t.type === "receita" && t.category !== "Salário" && t.category !== "Transferência entre carteiras")
        .reduce((sum, t) => sum + t.amount, 0);

    const effectiveSalary = salaryFromTransactions > 0 ? salaryFromTransactions : salaryConfig;
    const extraIncome = otherExtraIncome;
    const income = effectiveSalary + extraIncome;

    // Despesas de lançamentos avulsos
    const manualExpenses = sumTransactions(transactions, "despesa");

    // Despesas de contas fixas pagas e previstas no mês
    let paidRecurringTotal = 0;
    let allRecurringTotal = 0;
    (data.recurringBills || []).forEach((b) => {
        const occs = getBillOccurrencesInMonth(b, month);
        occs.forEach((d) => {
            const amt = getBillAmount(b, month);
            allRecurringTotal += amt;
            if (isBillOccurrencePaid(b, d)) {
                paidRecurringTotal += amt;
            }
        });
    });

    const expenses = manualExpenses + paidRecurringTotal;
    const balance = income - expenses;
    const pendingRecurringExpenses = Math.max(0, allRecurringTotal - paidRecurringTotal);
    const projectedBalance = balance - pendingRecurringExpenses;
    const savingsRate = income > 0 ? (balance / income) * 100 : 0;
    const projectedSavingsRate = income > 0 ? (projectedBalance / income) * 100 : 0;
    const monthGoal = Number(data.goals[month] || 0);
    const projectedFreeBalance = projectedBalance - monthGoal;

    return {
        salary: effectiveSalary,
        extraIncome,
        income,
        manualExpenses,
        paidRecurringExpenses: paidRecurringTotal,
        allRecurringExpenses: allRecurringTotal,
        pendingRecurringExpenses,
        expenses,
        balance,
        projectedBalance,
        savingsRate,
        projectedSavingsRate,
        yearGoalTotal: monthGoal,
        projectedFreeBalance,
        transactions
    };
}

function showToast(message) {
    let toast = $("#toast");
    if (!toast && document.body) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
    }
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


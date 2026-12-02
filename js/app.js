function resetTransactionForm() {
    const form = $("#transactionForm");
    if (!form) return;

    form.reset();

    if ($("#editId")) $("#editId").value = "";
    if ($("#transactionDate")) $("#transactionDate").value = todayISO();
    if ($("#type")) $("#type").value = "despesa";
    if ($("#category")) $("#category").value = "Alimentação";
    if ($("#customCategory")) $("#customCategory").value = "";
    if ($("#splitType")) $("#splitType").value = "individual";
    syncSplitPicker("individual");

    const typeLabel = $("#typeLabel");
    if (typeLabel) typeLabel.textContent = "Despesa";
    document.querySelectorAll("#typeOptions .filter-select-option").forEach((opt) => {
        const isDespesa = opt.dataset.value === "despesa";
        opt.classList.toggle("selected", isDespesa);
        opt.setAttribute("aria-selected", String(isDespesa));
    });

    renderCategoryOptions("despesa", "Alimentação");
    closeCategoryDrawer();
    syncDatePicker();

    const title = $("#formTitle");
    if (title) title.textContent = "Novo lançamento";

    const saveBtn = $("#saveBtn") || $("#saveTransactionBtn");
    if (saveBtn) saveBtn.textContent = "Salvar lançamento";

    const cancelBtn = $("#cancelEditBtn");
    if (cancelBtn) {
        cancelBtn.classList.add("hidden");
    }

    if (form.classList.contains("recurring-form")) {
        form.classList.add("hidden");
    }
}

function editTransaction(id) {
    const transaction = data.transactions.find(
        (item) => item.id === id
    );

    if (!transaction) return;

    // Se estiver em outra página (como historico.html ou index.html), navega para lancamentos.html com o ID
    if (!$("#transactionForm")) {
        window.location.href = `lancamentos.html?edit=${encodeURIComponent(id)}`;
        return;
    }

    const form = $("#transactionForm");
    if (form) {
        form.classList.remove("hidden");
    }

    if ($("#editId")) $("#editId").value = transaction.id;
    if ($("#type")) $("#type").value = transaction.type;

    const typeLabel = $("#typeLabel");
    if (typeLabel) {
        typeLabel.textContent = transaction.type === "receita" ? "Receita extra" : "Despesa";
    }
    document.querySelectorAll("#typeOptions .filter-select-option").forEach((opt) => {
        const match = opt.dataset.value === transaction.type;
        opt.classList.toggle("selected", match);
        opt.setAttribute("aria-selected", String(match));
    });

    if ($("#description")) $("#description").value = transaction.description;
    if ($("#amount")) $("#amount").value = transaction.amount;

    const isBuiltInCategory =
        CATEGORY_OPTIONS.includes(transaction.category);

    if ($("#customCategory")) {
        $("#customCategory").value =
            isBuiltInCategory ? "" : transaction.category;
    }

    renderCategoryOptions(
        transaction.type,
        isBuiltInCategory ? transaction.category : "Outros"
    );

    closeCategoryDrawer();

    if ($("#transactionDate")) $("#transactionDate").value = transaction.date;
    syncDatePicker();
    if ($("#notes")) $("#notes").value = transaction.notes || "";
    if ($("#splitType")) $("#splitType").value = transaction.splitType || "individual";
    syncSplitPicker(transaction.splitType || "individual");

    const formTitle = $("#formTitle");
    if (formTitle) formTitle.textContent = "Editar lançamento";

    const saveBtn = $("#saveBtn") || $("#saveTransactionBtn");
    if (saveBtn) saveBtn.textContent = "Salvar alterações";

    const cancelBtn = $("#cancelEditBtn");
    if (cancelBtn) cancelBtn.classList.remove("hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function showConfirmDialog({ title, message, confirmLabel = "Excluir", cancelLabel = null, danger = true }) {
    const dialog = $("#confirmDialog");
    if (!dialog) {
        return Promise.resolve(confirm(message));
    }

    const titleElement = $("#confirmDialogTitle");
    const messageElement = $("#confirmDialogMessage");
    const confirmButton = $("#confirmDialogConfirm");
    const cancelBtn = $("#confirmDialogCancel");

    if (titleElement) titleElement.textContent = title;
    if (messageElement) messageElement.textContent = message;
    if (confirmButton) {
        confirmButton.textContent = confirmLabel;
        confirmButton.classList.toggle("button-danger", danger);
    }
    if (cancelBtn && cancelLabel) {
        cancelBtn.textContent = cancelLabel;
    }

    dialog.classList.add("is-open");
    dialog.setAttribute("aria-hidden", "false");
    document.body.classList.add("dialog-open");
    if (confirmButton) confirmButton.focus();

    const closeBtn = $("#confirmDialogClose");

    return new Promise((resolve) => {
        const finish = (result) => {
            dialog.classList.remove("is-open");
            dialog.setAttribute("aria-hidden", "true");
            document.body.classList.remove("dialog-open");
            confirmButton.removeEventListener("click", onConfirm);
            if (cancelBtn) cancelBtn.removeEventListener("click", onCancel);
            if (closeBtn) closeBtn.removeEventListener("click", onCancel);
            dialog.removeEventListener("click", onBackdrop);
            document.removeEventListener("keydown", onEscape);
            resolve(result);
        };
        const onConfirm = () => finish(true);
        const onCancel = () => finish(false);
        const onBackdrop = (event) => { if (event.target === dialog) onCancel(); };
        const onEscape = (event) => { if (event.key === "Escape") onCancel(); };

        confirmButton.addEventListener("click", onConfirm);
        if (cancelBtn) cancelBtn.addEventListener("click", onCancel);
        if (closeBtn) closeBtn.addEventListener("click", onCancel);
        dialog.addEventListener("click", onBackdrop);
        document.addEventListener("keydown", onEscape);
    });
}

async function deleteTransaction(id) {
    const transaction = data.transactions.find(
        (item) => item.id === id
    );

    if (!transaction) return;

    const confirmed = await showConfirmDialog({
        title: "Excluir lançamento?",
        message: `Tem certeza de que deseja excluir “${transaction.description}”? Essa ação não pode ser desfeita.`,
        confirmLabel: "Excluir lançamento"
    });

    if (!confirmed) return;

    const previous = data.transactions;

    data.transactions = previous.filter(
        (item) => item.id !== id
    );
    addTombstone("tx", id);

    if (transaction.recurringBillId) {
        const bill = (data.recurringBills || []).find((b) => b.id === transaction.recurringBillId);
        if (bill) {
            const txMonth = transaction.date.slice(0, 7);
            const txDate = transaction.date;
            if (Array.isArray(bill.paidDates)) {
                bill.paidDates = bill.paidDates.filter((d) => d !== txDate);
            }
            if (Array.isArray(bill.paidMonths)) {
                const stillPaidInMonth = (bill.paidDates || []).some((d) => d.startsWith(txMonth));
                if (!stillPaidInMonth) {
                    bill.paidMonths = bill.paidMonths.filter((m) => m !== txMonth);
                }
            }
        }
    }

    if (!saveData()) {
        data.transactions = previous;
        removeTombstone("tx", id);
        return;
    }

    if (window.MFAuth && typeof window.MFAuth.deleteTransaction === "function") {
        window.MFAuth.deleteTransaction(id);
    }

    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "transactions",
            "TRANSACTION_DELETED",
            "Lançamento excluído",
            `${transaction.type === "receita" ? "Receita" : "Despesa"}: "${transaction.description}" de ${money(transaction.amount)} em ${formatDate(transaction.date)}`,
            { id: transaction.id, amount: transaction.amount, type: transaction.type, category: transaction.category }
        );
    }

    if ($("#editId") && $("#editId").value === id) {
        resetTransactionForm();
    }

    renderAll();
    showToast("Lançamento excluído.");
}

function handleTransactionSubmit(event) {
    event.preventDefault();

    const id = $("#editId").value;
    const type = $("#type").value;
    const description = $("#description").value.trim();
    const rawAmount = String($("#amount").value || "").trim().replace("R$", "").trim();
    const normalizedAmount = rawAmount.includes(",")
        ? rawAmount.replace(/\./g, "").replace(",", ".")
        : rawAmount;
    const amount = Number(normalizedAmount);
    const customCategory = $("#customCategory").value.trim();
    const category = customCategory || $("#category").value;
    const date = $("#transactionDate").value;
    const notes = $("#notes").value.trim();
    const splitType = $("#splitType") ? $("#splitType").value : "individual";

    if (!["receita", "despesa"].includes(type)) {
        showToast("Selecione um tipo válido.");
        return;
    }

    if (!description || description.length > 100) {
        showToast("Informe uma descrição válida.");
        return;
    }

    if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        amount > 100000000
    ) {
        showToast("Informe um valor maior que zero e dentro do limite.");
        return;
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        showToast("Informe uma data válida.");
        return;
    }

    const parsedDate = new Date(`${date}T12:00:00`);

    if (
        Number.isNaN(parsedDate.getTime()) ||
        (todayISO() < date && parsedDate.getFullYear() < 1900)
    ) {
        showToast("Confira a data informada.");
        return;
    }

    if (!category || category.length > 50) {
        showToast("Informe uma categoria válida com até 50 caracteres.");
        return;
    }

    const oldTransactions = [...data.transactions];

    if (id) {
        const index = data.transactions.findIndex(
            (item) => item.id === id
        );

        if (index === -1) {
            showToast("Esse lançamento não foi encontrado.");
            return;
        }

        data.transactions[index] = {
            ...data.transactions[index],
            type,
            description,
            amount,
            category,
            date,
            notes,
            splitType: splitType || "individual"
        };
    } else {
        data.transactions.push({
            id: createId(),
            type,
            description,
            amount,
            category,
            date,
            notes,
            splitType: splitType || "individual"
        });
    }

    if (!saveData()) {
        data.transactions = oldTransactions;
        return;
    }

    if (window.MFActivityLogger) {
        if (id) {
            window.MFActivityLogger.log(
                "transactions",
                "TRANSACTION_UPDATED",
                "Lançamento atualizado",
                `${type === "receita" ? "Receita" : "Despesa"}: "${description}" de ${money(amount)} em ${formatDate(date)} (${category})`,
                { id, type, description, amount, category, date }
            );
        } else {
            window.MFActivityLogger.log(
                "transactions",
                "TRANSACTION_CREATED",
                "Novo lançamento registrado",
                `${type === "receita" ? "Receita" : "Despesa"}: "${description}" de ${money(amount)} em ${formatDate(date)} (${category})`,
                { type, description, amount, category, date }
            );
        }
    }

    if (!id && window.MFNotifications && typeof window.MFNotifications.onTransactionCreated === "function") {
        window.MFNotifications.onTransactionCreated({ type, description, amount, category, date });
    }

    if (window.MFAchievements && typeof window.MFAchievements.check === "function") {
        window.MFAchievements.check();
    }

    sessionStorage.setItem("meuFinanceiro.date", date);
    sessionStorage.setItem("meuFinanceiro.month", date.slice(0, 7));
    if ($("#dashboardMonth")) {
        $("#dashboardMonth").value = date;
    }

    showToast(
        id
            ? "Lançamento atualizado com sucesso!"
            : "Lançamento salvo com sucesso!"
    );

    // Se estiver na página de lançamentos e estava editando de outra página, pode voltar para o histórico
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("edit")) {
        setTimeout(() => {
            window.location.href = "historico.html";
        }, 1200);
        return;
    }

    resetTransactionForm();
    renderAll();
}

/* ==============================
   SALÁRIO, LIMITE E META
================================ */

function handleSalarySubmit(event) {
    event.preventDefault();

    const raw = String($("#salary")?.value || "").trim().replace("R$", "").trim();
    const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
    const salary = Number(normalized);
    const dateInput = String($("#salaryDate")?.value || "").trim() || todayISO();
    const salaryDay = parseInt(dateInput.slice(8, 10), 10) || 5;
    const currentM = selectedMonth();

    if (!Number.isFinite(salary) || salary < 0 || salary > 100000000) {
        showToast("Informe um salário válido.");
        return;
    }

    const rawGross = String($("#salaryGross")?.value || "").trim().replace("R$", "").trim();
    const normalizedGross = rawGross.includes(",") ? rawGross.replace(/\./g, "").replace(",", ".") : rawGross;
    const grossSalary = Number(normalizedGross) || 0;

    const rawBenefits = String($("#salaryBenefits")?.value || "").trim().replace("R$", "").trim();
    const normalizedBenefits = rawBenefits.includes(",") ? rawBenefits.replace(/\./g, "").replace(",", ".") : rawBenefits;
    const benefits = Number(normalizedBenefits) || 0;

    const has13th = Boolean($("#salaryHas13th")?.checked);
    const raw13th = String($("#salary13thAmount")?.value || "").trim().replace("R$", "").trim();
    const normalized13th = raw13th.includes(",") ? raw13th.replace(/\./g, "").replace(",", ".") : raw13th;
    const thirteenthAmount = Number(normalized13th) || (has13th ? salary : 0);

    const previousConfig = data.salaryConfig;
    const previousMonthSalary = data.salaries[currentM];

    data.salaryConfig = {
        amount: salary,
        grossAmount: grossSalary,
        benefitsAmount: benefits,
        date: dateInput,
        day: salaryDay,
        autoDeposit: true,
        has13th: has13th,
        thirteenthAmount: thirteenthAmount
    };

    // Propaga automaticamente para este mês e para o próximo mês
    data.salaries[currentM] = salary;
    const [y, m] = currentM.split("-").map(Number);
    const nextDate = new Date(y, m, 1);
    const nextM = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
    data.salaries[nextM] = salary;

    if (!saveData()) {
        data.salaryConfig = previousConfig;
        if (previousMonthSalary === undefined) {
            delete data.salaries[currentM];
        } else {
            data.salaries[currentM] = previousMonthSalary;
        }
        return;
    }

    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "settings",
            "SALARY_UPDATED",
            "Salário e renda configurados",
            `Salário mensal fixado em ${money(salary)} para o dia ${salaryDay}${has13th ? " (com 13º salário)" : ""}`,
            { salary, salaryDay, has13th, grossSalary, benefits }
        );
    }

    renderAll();
    const calc = getSalaryNextDepositCalculation();
    const daysMsg = calc && calc.diffDays > 0 ? ` (Faltam ${calc.diffDays} dias para o próximo depósito)` : "";
    showToast(`Salário de ${money(salary)} salvo e ativado para o mês que vem!${daysMsg}`);
}

function handleBudgetSubmit(event) {
    event.preventDefault();

    const raw = String($("#budget").value || "").trim().replace("R$", "").trim();
    const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
    const budget = Number(normalized);
    const month = selectedMonth();

    if (
        !Number.isFinite(budget) ||
        budget < 0 ||
        budget > 100000000
    ) {
        showToast("Informe um limite válido.");
        return;
    }

    const previous = data.budgets[month];

    data.budgets[month] = budget;

    if (!saveData()) {
        if (previous === undefined) {
            delete data.budgets[month];
        } else {
            data.budgets[month] = previous;
        }

        return;
    }

    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "planning",
            "BUDGET_UPDATED",
            "Limite de gastos atualizado",
            `Limite para ${formatMonthName(month)} ajustado para ${money(budget)}`,
            { month, budget }
        );
    }

    renderPlanning();
    if (typeof renderCustomGoals === "function") renderCustomGoals();
    showToast("Limite mensal atualizado!");
}

function handleGoalSubmit(event) {
    event.preventDefault();

    const raw = String($("#goal").value || "").trim().replace("R$", "").trim();
    const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
    const goal = Number(normalized);
    const month = selectedMonth();

    if (
        !Number.isFinite(goal) ||
        goal < 0 ||
        goal > 100000000
    ) {
        showToast("Informe uma meta válida.");
        return;
    }

    const previous = data.goals[month];

    data.goals[month] = goal;

    if (!saveData()) {
        if (previous === undefined) {
            delete data.goals[month];
        } else {
            data.goals[month] = previous;
        }

        return;
    }

    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "planning",
            "GOAL_UPDATED",
            "Meta de economia atualizada",
            `Meta para ${formatMonthName(month)} ajustada para ${money(goal)}`,
            { month, goal }
        );
    }

    renderPlanning();
    if (typeof renderCustomGoals === "function") renderCustomGoals();
    showToast("Meta de economia atualizada!");
}

/* ==============================
   BACKUP E RESTAURAÇÃO
================================ */

function exportBackup() {
    const backup = {
        app: "BrilhaCash",
        version: 1,
        exportedAt: new Date().toISOString(),
        data
    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `backup-financeiro-${todayISO()}.json`;

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "system",
            "BACKUP_EXPORTED",
            "Backup JSON exportado",
            `Backup baixado contendo ${(data.transactions || []).length} lançamentos e ${(data.recurringBills || []).length} contas fixas`
        );
    }

    showToast("Backup exportado!");
}

function sanitizeCsvCell(val) {
    const str = String(val ?? "");
    // Prevenção contra Injeção de Fórmulas em CSV (CWE-1236):
    // Se a célula iniciar com '=', '+', '-', '@', tabulação ou retorno, prefixa com apóstrofe de escape (')
    if (/^[=+\-@\t\r]/.test(str)) {
        return `"'${str.replace(/"/g, '""')}"`;
    }
    return `"${str.replace(/"/g, '""')}"`;
}

function exportCSV() {
    if (!data.transactions || !data.transactions.length) {
        showToast("Nenhum lançamento para exportar.");
        return;
    }

    const headers = ["Data", "Tipo", "Descrição", "Categoria", "Valor (R$)", "Observações"];
    const rows = [...data.transactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((t) => [
            sanitizeCsvCell(formatDate(t.date)),
            sanitizeCsvCell(t.type === "receita" ? "Receita" : "Despesa"),
            sanitizeCsvCell(t.description || ""),
            sanitizeCsvCell(t.category || ""),
            sanitizeCsvCell(Number(t.amount || 0).toFixed(2).replace(".", ",")),
            sanitizeCsvCell(t.notes || "")
        ]);

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `brilhacash-${todayISO()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "system",
            "CSV_EXPORTED",
            "Planilha CSV exportada",
            `Planilha baixada contendo ${data.transactions.length} lançamentos`
        );
    }

    showToast("Planilha CSV exportada com sucesso!");
}

const EYE_OPEN_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_SLASH_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

function updatePrivacyButtons(isPrivate) {
    document.querySelectorAll(".privacy-btn").forEach((btn) => {
        const icon = btn.querySelector(".privacy-icon") || btn;
        if (icon) icon.innerHTML = isPrivate ? EYE_SLASH_ICON_SVG : EYE_OPEN_ICON_SVG;
        const text = btn.querySelector(".privacy-text");
        if (text) text.remove();
        btn.setAttribute("title", isPrivate ? "Exibir valores na tela" : "Ocultar valores na tela");
        btn.setAttribute("aria-label", isPrivate ? "Exibir valores na tela" : "Ocultar valores na tela");
        btn.setAttribute("aria-pressed", String(isPrivate));
    });
}

function setupPrivacyMode() {
    const isPrivate = localStorage.getItem("meuFinanceiro.privacy") === "true";
    document.body.classList.toggle("privacy-mode", isPrivate);
    updatePrivacyButtons(isPrivate);

    document.querySelectorAll(".privacy-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const current = document.body.classList.toggle("privacy-mode");
            localStorage.setItem("meuFinanceiro.privacy", String(current));
            updatePrivacyButtons(current);
            showToast(current ? "Valores ocultados na tela." : "Valores visíveis.");
        });
    });
}

function validBackup(imported) {
    if (!imported || typeof imported !== "object") {
        return false;
    }

    const importedData = imported.data || imported;

    if (!Array.isArray(importedData.transactions)) {
        return false;
    }

    if (
        !importedData.salaries ||
        !importedData.budgets ||
        !importedData.goals
    ) {
        return false;
    }

    const validTransactions = importedData.transactions.every((item) =>
        item &&
        typeof item.id === "string" &&
        ["receita", "despesa"].includes(item.type) &&
        typeof item.description === "string" &&
        item.description.length <= 100 &&
        Number.isFinite(item.amount) &&
        item.amount > 0 &&
        item.amount <= 100000000 &&
        typeof item.category === "string" &&
        item.category.trim().length > 0 &&
        item.category.trim().length <= 50 &&
        typeof item.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
        typeof (item.notes || "") === "string" &&
        (item.notes || "").length <= 300
    );

    const validMap = (map) =>
        map &&
        typeof map === "object" &&
        !Array.isArray(map) &&
        Object.entries(map).every(([key, value]) =>
            /^\d{4}-\d{2}$/.test(key) &&
            Number.isFinite(value) &&
            value >= 0 &&
            value <= 100000000
        );

    const validRecurring = importedData.recurringBills === undefined || (
        Array.isArray(importedData.recurringBills) &&
        importedData.recurringBills.every((b) =>
            b &&
            typeof b.id === "string" &&
            typeof b.name === "string" &&
            b.name.trim().length > 0 &&
            b.name.length <= 100 &&
            Number.isFinite(b.amount) &&
            b.amount > 0 &&
            b.amount <= 100000000
        )
    );

    const validCustomGoals = importedData.customGoals === undefined || (
        Array.isArray(importedData.customGoals) &&
        importedData.customGoals.every((g) =>
            g &&
            typeof g.id === "string" &&
            typeof g.title === "string" &&
            g.title.trim().length > 0 &&
            g.title.length <= 100 &&
            Number.isFinite(g.targetAmount) &&
            g.targetAmount > 0 &&
            g.targetAmount <= 100000000 &&
            Number.isFinite(g.currentAmount ?? 0) &&
            (g.currentAmount ?? 0) >= 0
        )
    );

    return validTransactions &&
        validMap(importedData.salaries) &&
        validMap(importedData.budgets) &&
        validMap(importedData.goals) &&
        validRecurring &&
        validCustomGoals;
}

async function importBackup(file) {
    if (!file) return;

    try {
        const fileName = String(file.name || "").toLowerCase();
        if (!fileName.endsWith(".json")) {
            throw new Error("Apenas arquivos .json são permitidos na restauração de backup.");
        }
        if (file.type && !["application/json", "text/json", "text/plain", ""].includes(file.type)) {
            throw new Error("Tipo de arquivo inválido. Envie um arquivo JSON válido.");
        }
        if (file.size > 5 * 1024 * 1024) {
            throw new Error("O arquivo excede o limite máximo permitido de 5 MB.");
        }

        const rawParsed = JSON.parse(await file.text());
        const sanitizeJson = (val) => {
            if (Array.isArray(val)) return val.map(sanitizeJson);
            if (val && typeof val === "object") {
                const clean = {};
                for (const key of Object.keys(val)) {
                    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
                    clean[key] = sanitizeJson(val[key]);
                }
                return clean;
            }
            return val;
        };
        const imported = sanitizeJson(rawParsed);

        if (!validBackup(imported)) {
            throw new Error("O arquivo não possui um formato válido.");
        }

        const confirmed = confirm(
            "Importar este backup substituirá os dados atuais. " +
            "Exporte um backup atual antes de continuar. Deseja prosseguir?"
        );

        if (!confirmed) return;

        const importedData = imported.data || imported;
        const previous = data;

        data = {
            transactions: importedData.transactions,
            salaries: importedData.salaries,
            salaryConfig: importedData.salaryConfig || { amount: 0, date: "", day: 5, autoDeposit: true },
            budgets: importedData.budgets,
            goals: importedData.goals,
            customGoals: Array.isArray(importedData.customGoals) ? importedData.customGoals : [],
            recurringBills: Array.isArray(importedData.recurringBills) ? importedData.recurringBills : []
        };

        if (!saveData()) {
            data = previous;
            return;
        }

        resetTransactionForm();
        renderAll();

        if (window.MFActivityLogger) {
            window.MFActivityLogger.log(
                "system",
                "BACKUP_IMPORTED",
                "Backup JSON restaurado",
                `Importados com sucesso ${importedData.transactions.length} lançamentos e ${(importedData.recurringBills || []).length} contas fixas`
            );
        }

        showToast("Backup importado com sucesso!");
    } catch (error) {
        showToast(
            error.message || "Não foi possível importar o arquivo."
        );
    } finally {
        const fileInput = $("#importFile");
        if (fileInput) fileInput.value = "";
    }
}

async function clearAllData() {
    const confirmed = await showConfirmDialog({
        title: "Apagar todos os dados?",
        message: "Deseja realmente apagar todos os dados?",
        confirmLabel: "Sim",
        cancelLabel: "Não",
        danger: true
    });

    if (!confirmed) return;

    try {
        // 1. Registra tombstones de todos os lançamentos e contas fixas antes de limpar
        const prevTxs = Array.isArray(data?.transactions) ? data.transactions : [];
        const prevBills = Array.isArray(data?.recurringBills) ? data.recurringBills : [];
        prevTxs.forEach(t => { if (t?.id) addTombstone("tx", t.id); });
        prevBills.forEach(b => { if (b?.id) addTombstone("bill", b.id); });

        // 2. Remove chaves de dados e estados locais
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        localStorage.removeItem("meuFinanceiro.tutorialDone");
        localStorage.removeItem("meuFinanceiro.privacyMode");
        localStorage.removeItem("meuFinanceiro.privacy");
        localStorage.removeItem("meuFinanceiro_achievements_v1");
        localStorage.removeItem("meuFinanceiro_daily_streak_v1");
        localStorage.removeItem("meuFinanceiro_notifications_sent_log");
        localStorage.removeItem("meuFinanceiro_used_ofx");
        localStorage.removeItem("meuFinanceiro_used_barcode");

        Object.keys(localStorage).forEach(k => {
            if (k.startsWith("salary_credited_") || k.startsWith("budget_limit_") || k.startsWith("mf_quickstart_")) {
                localStorage.removeItem(k);
            }
        });

        sessionStorage.removeItem("meuFinanceiro.date");
        sessionStorage.removeItem("meuFinanceiro.month");
        sessionStorage.removeItem("meuFinanceiro.historyPeriod");
        sessionStorage.removeItem("meuFinanceiro.agendaView");
        sessionStorage.removeItem("meuFinanceiro.agendaDate");
        sessionStorage.removeItem("meuFinanceiro.reportPeriod");

        if (window.MFActivityLogger) {
            window.MFActivityLogger.log(
                "system",
                "DATA_CLEARED",
                "Dados reiniciados",
                "Todos os lançamentos, contas fixas, metas e configurações foram apagados"
            );
        }

        // 3. Zera objeto em memória e grava estado limpo
        data = defaultData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

        // 4. Se conectado ao Supabase, limpa imediatamente na nuvem (contas fixas, lançamentos, planos, configurações)
        if (window.MFAuth && typeof window.MFAuth.clearAllCloudData === "function") {
            await window.MFAuth.clearAllCloudData();
        } else {
            localStorage.removeItem("brilhaCash_tombstones");
        }

        if (typeof renderAll === "function") renderAll();
        showToast("Todos os dados (incluindo contas fixas e metas) foram apagados com sucesso!");

        setTimeout(() => {
            window.location.reload();
        }, 700);
    } catch (error) {
        console.error("Erro ao limpar dados:", error);
        showToast("Não foi possível apagar os dados.");
    }
}

function clearDemoDataToZero() {
    data = {
        transactions: [],
        recurringBills: [],
        salaries: {},
        salaryConfig: null,
        budgets: {},
        goals: {},
        isDemoData: false
    };
    saveData();
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "system",
            "SIMULATION_LOADED",
            "Simulação 2027 carregada",
            "Cenário de teste financeiro de 2027 com salário, metas e contas recorrentes aplicado"
        );
    }
    localStorage.setItem("mf_quickstart_completed", "true");
    sessionStorage.setItem("mf_dismiss_demo_banner", "true");
    const banner = $("#demoDataBanner");
    if (banner) banner.style.display = "none";
    renderAll();
    showToast("Painel zerado com sucesso! Comece inserindo seus dados reais.");
}

function loadSimulation2027() {
    const netSalary = 1729.98;
    const thirteenthSalary = 1729.98;
    const monthlyBills = [
        { name: "Moradia", amount: 300, category: "Moradia", dueDay: 10 },
        { name: "Contas da casa", amount: 120, category: "Contas da casa", dueDay: 15 },
        { name: "Alimentação", amount: 450, category: "Alimentação", dueDay: 12 },
        { name: "Celular e internet", amount: 50, category: "Comunicação", dueDay: 20 },
        { name: "Transporte", amount: 160, category: "Transporte", dueDay: 5 },
        { name: "Saúde e higiene", amount: 120, category: "Saúde", dueDay: 8 },
        { name: "Lazer e gastos diversos", amount: 150, category: "Lazer", dueDay: 25 }
    ];

    const months2027 = [
        "2027-01", "2027-02", "2027-03", "2027-04",
        "2027-05", "2027-06", "2027-07", "2027-08",
        "2027-09", "2027-10", "2027-11", "2027-12"
    ];

    const salaries = {};
    const budgets = {};
    const goals = {};

    months2027.forEach((m) => {
        salaries[m] = netSalary;
        budgets[m] = 1350;
        goals[m] = 300;
    });

    const recurringBills = monthlyBills.map((b) => ({
        id: createId(),
        name: b.name,
        amount: b.amount,
        category: b.category,
        startDate: `2027-01-${String(b.dueDay).padStart(2, "0")}`,
        dueDay: b.dueDay,
        subscriptionTime: "12:00",
        frequency: "monthly",
        paidDates: [],
        paidMonths: []
    }));

    const transactions = [
        {
            id: createId(),
            type: "despesa",
            description: "Despesas anuais realizadas",
            amount: 600.00,
            category: "Outros",
            date: "2027-01-20",
            notes: "Gasto já realizado (relatório da simulação 2027)",
            status: "paid"
        }
    ];

    data = {
        transactions,
        recurringBills,
        salaries,
        salaryConfig: {
            amount: netSalary,
            grossAmount: 2100.00,
            benefitsAmount: 0,
            date: "2027-01-05",
            day: 5,
            autoDeposit: true,
            has13th: true,
            thirteenthAmount: thirteenthSalary
        },
        budgets,
        goals,
        isDemoData: true
    };

    saveData();
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "system",
            "SIMULATION_LOADED",
            "Simulação 2027 carregada",
            "Cenário de teste financeiro de 2027 com salário, metas e contas recorrentes aplicado"
        );
    }
    localStorage.setItem("mf_quickstart_completed", "true");
    sessionStorage.setItem("meuFinanceiro.month", "2027-01");
    sessionStorage.setItem("meuFinanceiro.date", "2027-01-20");
    sessionStorage.removeItem("mf_dismiss_demo_banner");

    const mInput = $("#selectedMonthInput");
    if (mInput) mInput.value = "2027-01";
    const dInput = $("#dashboardMonth");
    if (dInput) dInput.value = "2027-01-20";

    renderAll();
    showToast("Simulação oficial de 2027 carregada com sucesso! 🚀");
}

function setupDemoBanner() {
    const banner = $("#demoDataBanner");
    if (!banner) return;

    const isDismissed = sessionStorage.getItem("mf_dismiss_demo_banner") === "true";
    if (data && data.isDemoData && !isDismissed) {
        banner.style.display = "block";
    } else {
        banner.style.display = "none";
    }

    const btnClear = $("#btnDemoClear");
    if (btnClear && !btnClear.dataset.bound) {
        btnClear.dataset.bound = "true";
        btnClear.addEventListener("click", async () => {
            const confirmed = await showConfirmDialog({
                title: "Começar com painel zerado?",
                message: "Deseja remover os dados da simulação de exemplo para cadastrar seus números reais do zero?",
                confirmLabel: "Sim, zerar painel",
                cancelLabel: "Cancelar",
                danger: false
            });
            if (confirmed) {
                clearDemoDataToZero();
            }
        });
    }

    const btnDismiss = $("#btnDemoDismiss");
    if (btnDismiss && !btnDismiss.dataset.bound) {
        btnDismiss.dataset.bound = "true";
        btnDismiss.addEventListener("click", () => {
            sessionStorage.setItem("mf_dismiss_demo_banner", "true");
            banner.style.display = "none";
        });
    }
}

/* ==============================
   NAVEGAÇÃO E VALIDAÇÃO
================================ */

function setupNavigation() {
    // Detecta a página atual pela URL e marca a classe active no link correto
    const currentPath = window.location.pathname.split("/").pop() || "index.html";

    let activeLink = null;
    document.querySelectorAll(".nav-link").forEach((link) => {
        const href = link.getAttribute("href");
        if (!href) return;

        const isCurrent = href === currentPath ||
            (href === "index.html" && currentPath === "");

        link.classList.toggle("active", isCurrent);
        if (isCurrent) {
            activeLink = link;
        }
    });
}

function closeMobileMenu(e) {
    if (e && typeof e.stopPropagation === "function") {
        e.stopPropagation();
    }
    document.body.classList.remove("mobile-nav-open");
    const menuBtn = document.getElementById("mobileMenuBtn");
    if (menuBtn) {
        menuBtn.setAttribute("aria-expanded", "false");
    }
}

function openMobileMenu(e) {
    if (e && typeof e.stopPropagation === "function") {
        e.stopPropagation();
    }
    document.body.classList.add("mobile-nav-open");
    const menuBtn = document.getElementById("mobileMenuBtn");
    if (menuBtn) {
        menuBtn.setAttribute("aria-expanded", "true");
    }
    const closeBtn = document.getElementById("mobileMenuCloseBtn");
    if (closeBtn) {
        setTimeout(() => closeBtn.focus(), 60);
    }
}

function toggleMobileMenu(e) {
    if (e && typeof e.stopPropagation === "function") {
        e.stopPropagation();
    }
    if (document.body.classList.contains("mobile-nav-open")) {
        closeMobileMenu(e);
    } else {
        openMobileMenu(e);
    }
}

window.toggleMobileMenu = toggleMobileMenu;
window.closeMobileMenu = closeMobileMenu;
window.openMobileMenu = openMobileMenu;

function setupMobileMenu() {
    const menuBtn = document.getElementById("mobileMenuBtn");
    const closeBtn = document.getElementById("mobileMenuCloseBtn");
    const backdrop = document.getElementById("mobileMenuBackdrop");
    const drawer = document.getElementById("mobileMenuDrawer");

    closeMobileMenu();

    if (menuBtn && !menuBtn._hasMobileMenuListener) {
        menuBtn._hasMobileMenuListener = true;
        menuBtn.addEventListener("click", (e) => {
            toggleMobileMenu(e);
        });
        menuBtn.addEventListener("touchend", (e) => {
            e.preventDefault();
            toggleMobileMenu(e);
        }, { passive: false });
    }

    if (closeBtn && !closeBtn._hasMobileMenuListener) {
        closeBtn._hasMobileMenuListener = true;
        closeBtn.addEventListener("click", (e) => {
            closeMobileMenu(e);
        });
    }

    if (backdrop && !backdrop._hasMobileMenuListener) {
        backdrop._hasMobileMenuListener = true;
        backdrop.addEventListener("click", (e) => {
            closeMobileMenu(e);
        });
        backdrop.addEventListener("touchstart", (e) => {
            e.preventDefault();
            closeMobileMenu(e);
        }, { passive: false });
    }

    if (!document._hasGlobalMobileMenuDelegate) {
        document._hasGlobalMobileMenuDelegate = true;
        document.addEventListener("click", (e) => {
            const btn = e.target.closest("#mobileMenuBtn, .mobile-menu-btn");
            if (btn) {
                toggleMobileMenu(e);
                return;
            }
            const cBtn = e.target.closest("#mobileMenuCloseBtn, .mobile-drawer-close");
            if (cBtn) {
                closeMobileMenu(e);
                return;
            }
            const bd = e.target.closest("#mobileMenuBackdrop, .mobile-menu-backdrop");
            if (bd) {
                closeMobileMenu(e);
                return;
            }
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && document.body.classList.contains("mobile-nav-open")) {
            closeMobileMenu();
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 768 && document.body.classList.contains("mobile-nav-open")) {
            closeMobileMenu();
        }
    });

    // BFCache e navegação: se voltar a página com o botão voltar do navegador, nunca deixar preso aberto
    window.addEventListener("pageshow", closeMobileMenu);
    window.addEventListener("pagehide", closeMobileMenu);
    window.addEventListener("popstate", closeMobileMenu);

    if (drawer) {
        drawer.querySelectorAll(".nav-link").forEach((link) => {
            link.addEventListener("click", closeMobileMenu);
        });
    }
}

function setupSidebarToggle() {
    function isCollapsed() {
        return document.documentElement.classList.contains("sidebar-collapsed") ||
               document.body.classList.contains("sidebar-collapsed");
    }

    function setSidebarCollapsed(collapsed) {
        const bottomToggle = document.getElementById("sidebarToggleBtn");
        const toggleLabel = bottomToggle ? bottomToggle.querySelector(".toggle-label") : null;

        if (collapsed) {
            document.documentElement.classList.add("sidebar-collapsed");
            document.body.classList.add("sidebar-collapsed");
            try {
                localStorage.setItem("brilhaCash_sidebarCollapsed", "true");
                localStorage.setItem("meuFinanceiro_sidebarCollapsed", "true");
            } catch (err) {}
            document.querySelectorAll(".sidebar-toggle-btn").forEach(btn => {
                btn.setAttribute("aria-label", "Expandir menu lateral");
                btn.setAttribute("title", "Expandir menu lateral (Ctrl+B)");
            });
            if (toggleLabel) {
                toggleLabel.textContent = "Expandir menu";
            }
        } else {
            document.documentElement.classList.remove("sidebar-collapsed");
            document.body.classList.remove("sidebar-collapsed");
            try {
                localStorage.setItem("brilhaCash_sidebarCollapsed", "false");
                localStorage.setItem("meuFinanceiro_sidebarCollapsed", "false");
            } catch (err) {}
            document.querySelectorAll(".sidebar-toggle-btn").forEach(btn => {
                btn.setAttribute("aria-label", "Recolher menu lateral");
                btn.setAttribute("title", "Recolher menu lateral (Ctrl+B)");
            });
            if (toggleLabel) {
                toggleLabel.textContent = "Recolher menu";
            }
        }

        setTimeout(() => {
            window.dispatchEvent(new Event("resize"));
        }, 380);
    }

    try {
        const stored = localStorage.getItem("brilhaCash_sidebarCollapsed") || localStorage.getItem("meuFinanceiro_sidebarCollapsed");
        if (stored === "true") {
            setSidebarCollapsed(true);
        } else if (stored === "false") {
            setSidebarCollapsed(false);
        } else if (isCollapsed()) {
            setSidebarCollapsed(true);
        }
    } catch (err) {}

    // Registra clique em todos os botões de toggle (topo e rodapé) — com guarda contra duplo bind
    document.querySelectorAll(".sidebar-toggle-btn").forEach(btn => {
        if (btn._sidebarToggleBound) return;
        btn._sidebarToggleBound = true;
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            setSidebarCollapsed(!isCollapsed());
        });
    });

    // Se a barra estiver colapsada, clicar no sifrão da marca expande o menu suavemente
    const brand = document.querySelector(".sidebar .brand");
    if (brand && !brand._sidebarBrandBound) {
        brand._sidebarBrandBound = true;
        brand.addEventListener("click", (e) => {
            if (isCollapsed()) {
                e.preventDefault();
                setSidebarCollapsed(false);
            }
        });
    }

    if (!window._sidebarShortcutBound) {
        window._sidebarShortcutBound = true;
        document.addEventListener("keydown", (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !e.altKey && !e.shiftKey) {
                const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
                if (activeTag !== "input" && activeTag !== "textarea") {
                    e.preventDefault();
                    setSidebarCollapsed(!isCollapsed());
                }
            }
        });
    }
}

function setupModernValidation() {
    let activeTooltip = null;
    let hideTimer = null;

    function removeTooltip() {
        if (activeTooltip) {
            activeTooltip.classList.remove("show");
            const old = activeTooltip;
            activeTooltip = null;
            window.setTimeout(() => old.remove(), 160);
        }
        if (hideTimer) window.clearTimeout(hideTimer);
    }

    function messageFor(field) {
        if (field.validity.valueMissing) {
            return field.tagName === "SELECT" ? "Escolha uma opção para continuar." : "Preencha este campo para continuar.";
        }
        if (field.validity.typeMismatch) {
            if (field.type === "email") return "Digite um endereço de e-mail válido.";
            if (field.type === "url") return "Digite um endereço válido.";
            return "Confira o formato informado.";
        }
        if (field.validity.rangeUnderflow) return `Informe um valor igual ou maior que ${field.min}.`;
        if (field.validity.rangeOverflow) return `Informe um valor igual ou menor que ${field.max}.`;
        if (field.validity.stepMismatch) return "Use um valor válido para este campo.";
        if (field.validity.tooLong) return `Use no máximo ${field.maxLength} caracteres.`;
        if (field.validity.patternMismatch) return "Confira o formato e tente novamente.";
        return field.validationMessage || "Confira este campo e tente novamente.";
    }

    document.addEventListener("invalid", (event) => {
        const field = event.target;
        if (!(field instanceof HTMLElement) || !("validity" in field)) return;
        event.preventDefault();
        removeTooltip();

        const tooltip = document.createElement("div");
        tooltip.className = "modern-validation-tooltip";
        tooltip.setAttribute("role", "alert");
        tooltip.innerHTML = '<span class="validation-tooltip-icon" aria-hidden="true">!</span><span class="validation-tooltip-message"></span>';
        tooltip.querySelector(".validation-tooltip-message").textContent = messageFor(field);
        document.body.appendChild(tooltip);
        activeTooltip = tooltip;

        const rect = field.getBoundingClientRect();
        const tipRect = tooltip.getBoundingClientRect();
        const left = Math.min(Math.max(12, rect.left), window.innerWidth - tipRect.width - 12);
        let top = rect.bottom + 9;
        if (top + tipRect.height > window.innerHeight - 8) top = Math.max(8, rect.top - tipRect.height - 9);
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
        requestAnimationFrame(() => tooltip.classList.add("show"));

        field.setAttribute("aria-invalid", "true");
        field.addEventListener("input", () => {
            if (field.checkValidity()) {
                field.removeAttribute("aria-invalid");
                removeTooltip();
            }
        }, { once: true });
        field.addEventListener("change", () => {
            if (field.checkValidity()) {
                field.removeAttribute("aria-invalid");
                removeTooltip();
            }
        }, { once: true });
        field.addEventListener("focus", removeTooltip, { once: true });
        hideTimer = window.setTimeout(removeTooltip, 5000);
        field.focus({ preventScroll: true });
    }, true);

    document.addEventListener("pointerdown", (event) => {
        if (activeTooltip && !activeTooltip.contains(event.target)) removeTooltip();
    });
}

function init() {
    applyLanguageTranslations();
    setupNavigation();
    setupMobileMenu();
    setupSidebarToggle();
    setupModernValidation();

    const monthInput = $("#dashboardMonth");
    if (monthInput) {
        monthInput.value = selectedDate();
    }

    const todayDateInput = $("#transactionDate");
    if (todayDateInput && !todayDateInput.value) {
        todayDateInput.value = todayISO();
    }

    const todayText = $("#todayText");
    if (todayText) {
        const rawToday = new Date().toLocaleDateString(
            "pt-BR",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );
        todayText.textContent = rawToday.charAt(0).toUpperCase() + rawToday.slice(1);
    }

    const currentYear = $("#currentYear");
    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    const transactionForm = $("#transactionForm");
    if (transactionForm) {
        transactionForm.addEventListener("submit", handleTransactionSubmit);
    }

    const settingsForm = $("#settingsForm");
    if (settingsForm) {
        settingsForm.addEventListener("submit", handleSalarySubmit);
        const salaryInput = $("#salary");
        const salaryDateInput = $("#salaryDate");
        const salaryCard = $("#salaryCalculationCard");
        if (salaryInput && salaryCard) {
            salaryInput.addEventListener("input", () => renderSalaryCalculationCard(salaryCard));
            salaryInput.addEventListener("change", () => renderSalaryCalculationCard(salaryCard));
        }
        if (salaryDateInput && salaryCard) {
            salaryDateInput.addEventListener("change", () => renderSalaryCalculationCard(salaryCard));
            salaryDateInput.addEventListener("input", () => renderSalaryCalculationCard(salaryCard));
        }
    }

    const budgetForm = $("#budgetForm");
    if (budgetForm) {
        budgetForm.addEventListener("submit", handleBudgetSubmit);
    }

    const goalForm = $("#goalForm");
    if (goalForm) {
        goalForm.addEventListener("submit", handleGoalSubmit);
    }

    const searchInput = $("#searchTransactions");
    if (searchInput) {
        searchInput.addEventListener("input", renderTransactions);
    }

    const typeFilter = $("#typeFilter");
    if (typeFilter) {
        typeFilter.addEventListener("change", renderTransactions);
    }

    // Filtro customizado
    const filterControl = $("#typeFilterControl");
    const filterButton = $("#typeFilterButton");
    const filterLabel = $("#typeFilterLabel");

    if (filterControl && filterButton && typeFilter && filterLabel) {
        filterButton.addEventListener("click", () => {
            const isOpen = filterControl.classList.toggle("open");
            filterButton.setAttribute("aria-expanded", String(isOpen));
        });

        const filterOptions = $("#typeFilterOptions");
        if (filterOptions) {
            filterOptions.addEventListener("click", (event) => {
                const option = event.target.closest(".filter-select-option");
                if (!option) return;

                typeFilter.value = option.dataset.value;
                const titleEl = option.querySelector(".split-option-title");
                const iconBox = option.querySelector(".split-option-icon-box");
                const filterIcon = $("#typeFilterIcon");
                if (filterIcon && iconBox) filterIcon.textContent = iconBox.textContent.trim();
                filterLabel.textContent = titleEl ? titleEl.textContent.trim() : option.textContent.trim();

                filterOptions.querySelectorAll(".filter-select-option").forEach((item) => {
                    const selected = item === option;
                    item.classList.toggle("selected", selected);
                    item.setAttribute("aria-selected", String(selected));
                });

                filterControl.classList.remove("open");
                filterButton.setAttribute("aria-expanded", "false");
                typeFilter.dispatchEvent(new Event("change", { bubbles: true }));
            });
        }
    }

    // Seletor de Tipo no formulário
    const typeControl = $("#typeControl");
    const typeButton = $("#typeButton");
    const typeLabel = $("#typeLabel");
    const typeSelect = $("#type");

    if (typeControl && typeButton && typeSelect && typeLabel) {
        typeButton.addEventListener("click", () => {
            const isOpen = typeControl.classList.toggle("open");
            typeButton.setAttribute("aria-expanded", String(isOpen));
            if (isOpen && filterControl) {
                filterControl.classList.remove("open");
                if (filterButton) filterButton.setAttribute("aria-expanded", "false");
            }
        });

        const typeOptions = $("#typeOptions");
        if (typeOptions) {
            typeOptions.addEventListener("click", (event) => {
                const option = event.target.closest(".filter-select-option");
                if (!option) return;

                typeSelect.value = option.dataset.value;
                const titleEl = option.querySelector(".split-option-title");
                const iconBox = option.querySelector(".split-option-icon-box");
                const typeIcon = $("#typeIcon");
                if (typeIcon && iconBox) typeIcon.textContent = iconBox.textContent.trim();
                typeLabel.textContent = titleEl ? titleEl.textContent.trim() : option.textContent.trim();

                typeOptions.querySelectorAll(".filter-select-option").forEach((item) => {
                    const selected = item === option;
                    item.classList.toggle("selected", selected);
                    item.setAttribute("aria-selected", String(selected));
                });

                typeControl.classList.remove("open");
                typeButton.setAttribute("aria-expanded", "false");
                typeSelect.dispatchEvent(new Event("change", { bubbles: true }));
            });
        }
    }

    document.addEventListener("click", (event) => {
        if (filterControl && !filterControl.contains(event.target)) {
            filterControl.classList.remove("open");
            if (filterButton) filterButton.setAttribute("aria-expanded", "false");
        }
        if (typeControl && !typeControl.contains(event.target)) {
            typeControl.classList.remove("open");
            if (typeButton) typeButton.setAttribute("aria-expanded", "false");
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            if (filterControl) {
                filterControl.classList.remove("open");
                if (filterButton) filterButton.setAttribute("aria-expanded", "false");
            }
            if (typeControl) {
                typeControl.classList.remove("open");
                if (typeButton) typeButton.setAttribute("aria-expanded", "false");
            }
        }
    });

    const transactionList = $("#transactionList");
    if (transactionList) {
        transactionList.addEventListener("click", (event) => {
            const button = event.target.closest("button[data-action]");

            if (!button) return;

            const { action, id } = button.dataset;

            if (action === "edit") {
                editTransaction(id);
            }

            if (action === "delete") {
                deleteTransaction(id);
            }
        });
    }

    const agendaDayList = $("#agendaDayList");
    if (agendaDayList) {
        agendaDayList.addEventListener("click", (event) => {
            const button = event.target.closest("button[data-action]");
            if (!button) return;
            const { action, id } = button.dataset;
            if (action === "edit") editTransaction(id);
            if (action === "delete") deleteTransaction(id);
        });
    }

    const cancelEditBtn = $("#cancelEditBtn");
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener("click", () => {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get("edit")) {
                window.location.href = "historico.html";
            } else {
                resetTransactionForm();
            }
        });
    }

    const showAllBtn = $("#showAllBtn");
    if (showAllBtn) {
        showAllBtn.addEventListener("click", () => {
            showAllTransactions = !showAllTransactions;
            renderTransactions();
        });
    }

    const exportBtn = $("#exportBtn");
    if (exportBtn) {
        exportBtn.addEventListener("click", exportBackup);
    }

    const exportCsvBtn = $("#exportCsvBtn");
    if (exportCsvBtn) {
        exportCsvBtn.addEventListener("click", exportCSV);
    }

    const importBtn = $("#importBtn");
    const importFile = $("#importFile");
    if (importBtn && importFile) {
        importBtn.addEventListener("click", () => {
            importFile.click();
        });

        importFile.addEventListener("change", (event) => {
            importBackup(event.target.files[0]);
        });
    }

    const clearAllDataBtn = $("#clearAllDataBtn");
    if (clearAllDataBtn) {
        clearAllDataBtn.addEventListener("click", clearAllData);
    }

    function setupRegionalSettings() {
        const langPicker = $("#appLanguagePicker");
        const langBtn = $("#appLanguageButton");
        const langLabel = $("#appLanguageLabel");
        const langIcon = $("#appLanguageIcon");
        const langOptions = $("#appLanguageOptions");
        const langSelect = $("#appLanguage");

        const currPicker = $("#appCurrencyPicker");
        const currBtn = $("#appCurrencyButton");
        const currLabel = $("#appCurrencyLabel");
        const currIcon = $("#appCurrencyIcon");
        const currOptions = $("#appCurrencyOptions");
        const currSelect = $("#appCurrency");

        const badge = $("#deviceRegionalBadge");
        const flagIcon = $("#deviceFlagIcon");
        const detectTitle = $("#deviceDetectTitle");
        const detectSubtitle = $("#deviceDetectSubtitle");
        const samplePreview = $("#currencySamplePreview");

        const autoInfo = detectDeviceRegionalSettings();

        if (badge && flagIcon && detectTitle && detectSubtitle) {
            flagIcon.textContent = autoInfo.flag;
            detectTitle.textContent = `Aparelho detectado: ${autoInfo.detectedCountry} (${autoInfo.detectedLang})`;
            detectSubtitle.textContent = `Fuso horário: ${autoInfo.timeZone} • Moeda recomendada: ${autoInfo.detectedCurrency}`;
        }

        const currentPref = data.preferences || { language: "auto", currency: "auto" };
        const savedLang = currentPref.language || "auto";
        const savedCurrency = currentPref.currency || "auto";

        function updatePreview() {
            if (samplePreview) {
                samplePreview.textContent = money(1250.50);
            }
        }

        function syncLangUI(val) {
            if (!langSelect) return;
            langSelect.value = val;
            if (langOptions) {
                langOptions.querySelectorAll(".split-option").forEach(opt => {
                    const isSel = opt.dataset.value === val;
                    opt.classList.toggle("selected", isSel);
                    opt.setAttribute("aria-selected", String(isSel));
                    if (isSel) {
                        const icon = opt.querySelector(".split-option-icon-box")?.textContent.trim() || "🌐";
                        const title = opt.querySelector(".split-option-title")?.textContent.trim() || val;
                        if (langIcon) langIcon.textContent = icon;
                        if (langLabel) langLabel.textContent = title;
                    }
                });
            }
        }

        function syncCurrencyUI(val) {
            if (!currSelect) return;
            currSelect.value = val;
            if (currOptions) {
                currOptions.querySelectorAll(".split-option").forEach(opt => {
                    const isSel = opt.dataset.value === val;
                    opt.classList.toggle("selected", isSel);
                    opt.setAttribute("aria-selected", String(isSel));
                    if (isSel) {
                        const icon = opt.querySelector(".split-option-icon-box")?.textContent.trim() || "🌐";
                        const title = opt.querySelector(".split-option-title")?.textContent.trim() || val;
                        if (currIcon) currIcon.textContent = icon;
                        if (currLabel) currLabel.textContent = title;
                    }
                });
            }
        }

        if (langSelect) syncLangUI(savedLang);
        if (currSelect) syncCurrencyUI(savedCurrency);
        updatePreview();

        if (langBtn && langPicker && langOptions) {
            langBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (currPicker) currPicker.classList.remove("open");
                const isOpen = langPicker.classList.toggle("open");
                langBtn.setAttribute("aria-expanded", String(isOpen));
            });

            langOptions.addEventListener("click", (e) => {
                const opt = e.target.closest(".split-option");
                if (!opt) return;
                const val = opt.dataset.value;
                syncLangUI(val);
                langPicker.classList.remove("open");
                langBtn.setAttribute("aria-expanded", "false");

                if (!data.preferences) data.preferences = {};
                data.preferences.language = val;
                saveData();
                applyLanguageTranslations();
                updatePreview();
                if (typeof renderAll === "function") renderAll();
                showToast("Idioma atualizado com sucesso!");
            });
        }

        if (currBtn && currPicker && currOptions) {
            currBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                if (langPicker) langPicker.classList.remove("open");
                const isOpen = currPicker.classList.toggle("open");
                currBtn.setAttribute("aria-expanded", String(isOpen));
            });

            currOptions.addEventListener("click", (e) => {
                const opt = e.target.closest(".split-option");
                if (!opt) return;
                const val = opt.dataset.value;
                syncCurrencyUI(val);
                currPicker.classList.remove("open");
                currBtn.setAttribute("aria-expanded", "false");

                if (!data.preferences) data.preferences = {};
                data.preferences.currency = val;
                saveData();
                updatePreview();
                if (typeof renderAll === "function") renderAll();
                showToast("Moeda principal atualizada com sucesso!");
            });
        }

        document.addEventListener("click", (e) => {
            if (langPicker && !langPicker.contains(e.target)) {
                langPicker.classList.remove("open");
                if (langBtn) langBtn.setAttribute("aria-expanded", "false");
            }
            if (currPicker && !currPicker.contains(e.target)) {
                currPicker.classList.remove("open");
                if (currBtn) currBtn.setAttribute("aria-expanded", "false");
            }
        });
    }

    function setupDeviceAndCloudSettings() {
        const syncBtn = $("#btnDeviceSyncNow");
        const authBtn = $("#btnDeviceAuthAction");
        const statusLabel = $("#deviceSettingsStatus");
        const deviceIcon = $("#settingsDeviceIcon");
        const deviceLabel = $("#settingsDeviceLabel");
        const deviceId = $("#settingsDeviceId");
        const sessionUser = $("#settingsSessionUser");
        const sessionDesc = $("#settingsSessionDesc");
        const sessionIcon = $("#settingsSessionIcon");
        const statusDot = $("#deviceStatusDot");
        const badgeText = $("#deviceStatusBadgeText");

        if (!syncBtn && !authBtn && !deviceLabel) return;

        // Atualiza informações de identificação do dispositivo
        if (window.MFDevice) {
            const devInfo = window.MFDevice.getInfo();
            const devId = window.MFDevice.getId();
            if (deviceIcon) deviceIcon.textContent = devInfo.icon || "💻";
            if (deviceLabel) deviceLabel.textContent = devInfo.label || "Dispositivo Identificado";
            if (deviceId) deviceId.textContent = `ID do Aparelho: ${devId}`;
        }

        const updateDeviceSessionUi = () => {
            const user = window.MFAuth ? window.MFAuth.getUser() : null;
            const devSession = window.MFDevice ? window.MFDevice.getDeviceSession() : null;

            if (user || devSession) {
                const email = (user && user.email) || (devSession && devSession.email) || "Usuário";
                if (sessionUser) sessionUser.textContent = email;
                if (sessionDesc) sessionDesc.textContent = "Sessão contínua ativa neste dispositivo";
                if (sessionIcon) sessionIcon.textContent = "🟢";
                if (authBtn) {
                    authBtn.textContent = "🚪 Desconectar deste aparelho";
                    authBtn.className = "button button-danger";
                }
                if (statusDot) statusDot.style.background = "#007E7A";
                if (badgeText) badgeText.textContent = "Aparelho Conectado";
                if (statusLabel) {
                    statusLabel.textContent = `● Sessão persistente ativa para ${email}`;
                    statusLabel.style.color = "#007E7A";
                }
            } else {
                if (sessionUser) sessionUser.textContent = "Modo Local / Desconectado";
                if (sessionDesc) sessionDesc.textContent = "Nenhuma conta vinculada a este aparelho";
                if (sessionIcon) sessionIcon.textContent = "👤";
                if (authBtn) {
                    authBtn.textContent = "🔑 Entrar / Conectar Conta";
                    authBtn.className = "button button-secondary";
                }
                if (statusDot) statusDot.style.background = "#00B3A6";
                if (badgeText) badgeText.textContent = "Dispositivo Não Vinculado";
                if (statusLabel) {
                    statusLabel.textContent = "○ Este aparelho não possui conta conectada";
                    statusLabel.style.color = "var(--muted)";
                }
            }
        };

        updateDeviceSessionUi();
        window.addEventListener("mf:auth-change", updateDeviceSessionUi);
        window.addEventListener("mf:auth-ready", updateDeviceSessionUi);

        if (syncBtn) {
            syncBtn.addEventListener("click", async () => {
                const user = window.MFAuth ? window.MFAuth.getUser() : null;
                const devSession = window.MFDevice ? window.MFDevice.getDeviceSession() : null;
                if (!user && !devSession) {
                    showToast("Entre na sua conta para sincronizar dados na nuvem.");
                    const modal = $("#authModal");
                    if (modal) {
                        modal.classList.remove("hidden");
                        modal.setAttribute("aria-hidden", "false");
                    }
                    return;
                }
                try {
                    syncBtn.disabled = true;
                    syncBtn.textContent = "⏳ Sincronizando...";
                    if (window.MFAuth) {
                        await window.MFAuth.scheduleSync();
                    }
                    showToast("Sincronização agendada com sucesso!");
                } catch (e) {
                    showToast("Erro ao sincronizar com a nuvem.");
                } finally {
                    syncBtn.disabled = false;
                    syncBtn.textContent = "🔄 Sincronizar Agora";
                }
            });
        }

        if (authBtn) {
            authBtn.addEventListener("click", async () => {
                const user = window.MFAuth ? window.MFAuth.getUser() : null;
                const devSession = window.MFDevice ? window.MFDevice.getDeviceSession() : null;

                if (user || devSession) {
                    if (confirm("Deseja realmente desconectar sua conta deste dispositivo? Você voltará ao modo local.")) {
                        if (window.MFAuth) {
                            await window.MFAuth.signOut();
                        }
                        showToast("Desconectado com sucesso.");
                        updateDeviceSessionUi();
                    }
                } else {
                    const modal = $("#authModal");
                    if (modal) {
                        modal.classList.remove("hidden");
                        modal.setAttribute("aria-hidden", "false");
                    }
                }
            });
        }
    }

    function setupActivityAuditPanel() {
        const listEl = $("#activityTimelineList");
        if (!listEl) return;

        let currentFilter = "all";
    let currentLevelFilter = "all";

        function renderTimeline(categoryFilter) {
            if (categoryFilter !== undefined) currentFilter = categoryFilter;
            if (!window.MFActivityLogger) return;

            const logs = window.MFActivityLogger.getLogs(currentFilter);
            if (!logs || logs.length === 0) {
                listEl.innerHTML = `
                    <div class="activity-empty">
                        <div class="activity-empty-icon">📋</div>
                        <p>Nenhuma atividade registrada nesta categoria.</p>
                    </div>
                `;
                return;
            }

            listEl.innerHTML = logs.map(entry => {
                const badge = window.MFActivityLogger.getCategoryBadge(entry.category);
                const timeAgo = window.MFActivityLogger.formatRelativeTime(entry.timestamp);
                const fullDate = new Date(entry.timestamp).toLocaleString("pt-BR", {
                    dateStyle: "short",
                    timeStyle: "medium"
                });
                const safeTitle = escapeHTML(entry.title || "Atividade");
                const safeDesc = escapeHTML(entry.description || "");
                const safeUser = escapeHTML(entry.user || "Local");
                const safeDevice = escapeHTML(entry.device || "💻 Computador");

                return `
                    <div class="activity-item" data-id="${entry.id}">
                        <div class="activity-icon-col">
                            <div class="activity-icon-circle" title="${badge.label}">${badge.icon}</div>
                            <div class="activity-connector-line"></div>
                        </div>
                        <div class="activity-content-col">
                            <div class="activity-header-row">
                                <span class="activity-title">${safeTitle}</span>
                                <span class="activity-badge ${badge.className}">${badge.label}</span>
                            </div>
                            ${safeDesc ? `<p class="activity-desc">${safeDesc}</p>` : ""}
                            <div class="activity-meta">
                                <span class="activity-meta-item" title="${fullDate}">⏱️ ${timeAgo}</span>
                                <span class="activity-meta-item">👤 ${safeUser}</span>
                                <span class="activity-meta-item">${safeDevice}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        }

        renderTimeline("all");

        // Filtros rápidos por categoria
        const filterPills = document.querySelectorAll("#activityFiltersBar .activity-filter-pill");
        filterPills.forEach(pill => {
            pill.addEventListener("click", () => {
                filterPills.forEach(p => p.classList.remove("active"));
                pill.classList.add("active");
                renderTimeline(pill.dataset.activityFilter || "all");
            });
        });

        // Exportação para planilha CSV
        const btnExport = $("#btnExportActivityCsv");
        if (btnExport) {
            btnExport.addEventListener("click", () => {
                if (window.MFActivityLogger) {
                    window.MFActivityLogger.exportCSV();
                }
            });
        }

        // Limpeza de logs com diálogo seguro
        const btnClear = $("#btnClearActivityLogs");
        if (btnClear) {
            btnClear.addEventListener("click", async () => {
                const confirmed = await showConfirmDialog({
                    title: "Limpar histórico de atividades?",
                    message: "Tem certeza de que deseja apagar a trilha de auditoria? Suas receitas, despesas e configurações continuarão salvas.",
                    confirmLabel: "Limpar histórico",
                    danger: true
                });
                if (confirmed && window.MFActivityLogger) {
                    window.MFActivityLogger.clearLogs();
                    renderTimeline("all");
                    showToast("Trilha de auditoria limpa com sucesso!");
                }
            });
        }

        // Atualização reativa em tempo real
        window.addEventListener("mf:activity-logged", () => {
            renderTimeline();
        });
        window.addEventListener("mf:activity-cleared", () => {
            renderTimeline();
        });
        // Rolagem suave se a URL tiver âncora direta para a trilha
        if (window.location.hash === "#activityAuditSection") {
            setTimeout(() => {
                const section = document.getElementById("activityAuditSection");
                if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 300);
        }
    }

    const btnLoadSim2027 = $("#btnLoadSim2027");
    if (btnLoadSim2027) {
        btnLoadSim2027.addEventListener("click", loadSimulation2027);
    }

    function setupServiceWorker() {
        if (!("serviceWorker" in navigator)) return;

        window.addEventListener("load", () => {
            navigator.serviceWorker.register("./sw.js")
                .then((registration) => {
                    // Monitora novas versões do Service Worker
                    registration.addEventListener("updatefound", () => {
                        const newWorker = registration.installing;
                        if (!newWorker) return;

                        newWorker.addEventListener("statechange", () => {
                            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
                                if (typeof showToast === "function") {
                                    showToast("Nova versão do aplicativo disponível! Atualizando...");
                                }
                                newWorker.postMessage({ type: "SKIP_WAITING" });
                            }
                        });
                    });
                })
                .catch((err) => {
                    console.warn("Service Worker não registrado:", err);
                });

            // Recarrega automaticamente quando o novo service worker assume o controle
            let refreshing = false;
            navigator.serviceWorker.addEventListener("controllerchange", () => {
                if (refreshing) return;
                refreshing = true;
                window.location.reload();
            });
        });
    }

    /* ============================================================
       INSTALAÇÃO DO PWA (PROMPT NATIVO E SUPORTE A TODAS AS PLATAFORMAS)
       ============================================================ */
    function setupPwaInstall() {
        const btnInstall = document.getElementById("btnInstallPwaApp");
        const statusPill = document.getElementById("pwaInstallStatusPill");
        const btnIosHelp = document.getElementById("btnPwaIosInstructions");
        const iosModal = document.getElementById("pwaIosModal");
        const iosModalClose = document.getElementById("pwaIosModalClose");
        const iosModalOk = document.getElementById("pwaIosModalOk");
        const hintText = document.getElementById("pwaStatusHint");
        const headline = document.getElementById("pwaInstallHeadline");
        const desc = document.getElementById("pwaInstallDesc");

        if (!btnInstall && !statusPill) return;

        const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || "");
        const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

        function updateInstallUI() {
            if (isStandalone) {
                if (statusPill) {
                    statusPill.textContent = "🟢 Aplicativo instalado";
                    statusPill.className = "status-pill status-pwa-installed";
                }
                if (btnInstall) {
                    btnInstall.textContent = "✓ Aplicativo já instalado no aparelho";
                    btnInstall.disabled = true;
                    btnInstall.classList.add("btn-disabled");
                }
                if (hintText) {
                    hintText.textContent = "Você já está navegando no aplicativo instalado do BrilhaCash.";
                }
                if (headline) headline.textContent = "Aplicativo em execução";
                if (desc) desc.textContent = "O BrilhaCash já está instalado neste dispositivo com suporte a cache offline e funcionamento autônomo.";
                if (btnIosHelp) btnIosHelp.classList.add("hidden");
                return;
            }

            if (isIos) {
                if (statusPill) {
                    statusPill.textContent = "🍎 Disponível para iOS";
                    statusPill.className = "status-pill status-pwa-ios";
                }
                if (btnInstall) {
                    btnInstall.textContent = "📥 Como instalar no iPhone";
                    btnInstall.disabled = false;
                }
                if (btnIosHelp) btnIosHelp.classList.remove("hidden");
                if (hintText) {
                    hintText.textContent = "No iPhone/iPad, adicione à Tela de Início pelo menu Compartilhar do Safari.";
                }
                return;
            }

            if (window.deferredPwaPrompt) {
                if (statusPill) {
                    statusPill.textContent = "🟡 Pronto para instalar";
                    statusPill.className = "status-pill status-pwa-ready";
                }
                if (btnInstall) {
                    btnInstall.textContent = "📥 Instalar aplicativo";
                    btnInstall.disabled = false;
                }
                if (hintText) {
                    hintText.textContent = "Clique para adicionar o BrilhaCash diretamente na sua tela inicial.";
                }
            } else {
                if (statusPill) {
                    statusPill.textContent = "🟡 Disponível no navegador";
                    statusPill.className = "status-pill status-pwa-ready";
                }
                if (btnInstall) {
                    btnInstall.textContent = "📥 Instalar aplicativo";
                    btnInstall.disabled = false;
                }
                if (hintText) {
                    hintText.textContent = "Compatível com celulares Android, iOS, tablets e computadores.";
                }
            }
        }

        updateInstallUI();

        window.addEventListener("mf:pwa-prompt-available", updateInstallUI);
        window.addEventListener("mf:pwa-installed", () => {
            updateInstallUI();
            if (typeof showToast === "function") {
                showToast("Parabéns! Aplicativo instalado com sucesso!");
            }
        });

        // Clique no botão de instalar
        if (btnInstall) {
            btnInstall.addEventListener("click", async () => {
                if (isStandalone) {
                    if (typeof showToast === "function") {
                        showToast("O aplicativo já está instalado neste aparelho.");
                    }
                    return;
                }

                if (isIos) {
                    if (iosModal) iosModal.classList.remove("hidden");
                    return;
                }

                if (window.deferredPwaPrompt) {
                    try {
                        const promptEvent = window.deferredPwaPrompt;
                        promptEvent.prompt();
                        const { outcome } = await promptEvent.userChoice;
                        if (outcome === "accepted") {
                            window.deferredPwaPrompt = null;
                            if (window.MFActivityLogger) {
                                window.MFActivityLogger.log(
                                    "system",
                                    "PWA_INSTALLED",
                                    "Aplicativo instalado",
                                    "O BrilhaCash foi instalado com sucesso no dispositivo"
                                );
                            }
                            if (typeof showToast === "function") {
                                showToast("Aplicativo instalado com sucesso!");
                            }
                            updateInstallUI();
                        } else {
                            if (typeof showToast === "function") {
                                showToast("Instalação cancelada. Você pode instalar quando quiser!");
                            }
                        }
                    } catch (err) {
                        console.warn("Erro ao exibir prompt de instalação PWA:", err);
                    }
                } else {
                    // Navegadores que não expõem beforeinstallprompt no momento
                    if (typeof showToast === "function") {
                        showToast("Para instalar, toque nos 3 pontinhos do navegador e escolha 'Instalar aplicativo' ou 'Adicionar à tela inicial'.", 5000);
                    }
                }
            });
        }

        // Modal iOS
        if (btnIosHelp) {
            btnIosHelp.addEventListener("click", () => {
                if (iosModal) iosModal.classList.remove("hidden");
            });
        }
        if (iosModalClose) {
            iosModalClose.addEventListener("click", () => {
                if (iosModal) iosModal.classList.add("hidden");
            });
        }
        if (iosModalOk) {
            iosModalOk.addEventListener("click", () => {
                if (iosModal) iosModal.classList.add("hidden");
            });
        }
        if (iosModal) {
            iosModal.addEventListener("click", (e) => {
                if (e.target === iosModal) iosModal.classList.add("hidden");
            });
        }
    }

    /* ============================================================
       MÓDULO CENTRAL DE NOTIFICAÇÕES INTELIGENTES (PWA & SISTEMA)
       ============================================================ */
    const MF_NOTIF_PREFS_KEY = "meuFinanceiro_notification_preferences";
    const MF_NOTIF_SENT_KEY = "meuFinanceiro_notifications_sent_log";

    const MFNotifications = {
        getPreferences() {
            try {
                const saved = localStorage.getItem(MF_NOTIF_PREFS_KEY);
                if (saved) return JSON.parse(saved);
            } catch (e) {}
            return {
                billsDue: true,
                billsPaid: true,
                newTransactions: true,
                salary: true,
                budgetLimit: true,
                motivational: true
            };
        },

        savePreferences(prefs) {
            try {
                localStorage.setItem(MF_NOTIF_PREFS_KEY, JSON.stringify(prefs));
            } catch (e) {}
        },

        hasPermission() {
            return "Notification" in window && Notification.permission === "granted";
        },

        isAppActive() {
            return document.visibilityState === "visible" && (typeof document.hasFocus === "function" ? document.hasFocus() : true);
        },

        _queue: [],
        _isShowing: false,

        playNotifSound() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const now = ctx.currentTime;
                const notes = [880, 1174.66]; // A5 -> D6 (toque suave e cristalino)
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.setValueAtTime(freq, now + idx * 0.09);
                    gain.gain.setValueAtTime(0, now + idx * 0.09);
                    gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.09 + 0.015);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.28);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.09);
                    osc.stop(now + idx * 0.09 + 0.3);
                });
            } catch (e) {}
        },

        showInAppNotification(title, body, options = {}) {
            this._queue.push({ title, body, options });
            if (!this._isShowing) {
                this._processQueue();
            }
        },

        _processQueue() {
            if (this._isShowing || this._queue.length === 0) return;

            const { title, body, options } = this._queue.shift();
            this._isShowing = true;

            let container = document.getElementById("mfInAppNotificationContainer");
            if (!container) {
                container = document.createElement("div");
                container.id = "mfInAppNotificationContainer";
                container.className = "mf-in-app-notif-container";
                document.body.appendChild(container);
            }

            const notifEl = document.createElement("div");
            notifEl.className = "mf-in-app-notif";
            if (options.tag) notifEl.dataset.tag = options.tag;

            const icon = options.iconEmoji || "🔔";
            const url = options.url || options.data?.url || "";

            notifEl.innerHTML = `
                <div class="mf-notif-icon-circle">${icon}</div>
                <div class="mf-notif-content">
                    <strong class="mf-notif-title">${escapeHTML(title)}</strong>
                    <p class="mf-notif-body">${escapeHTML(body)}</p>
                </div>
                <button type="button" class="mf-notif-close" aria-label="Fechar notificação">✕</button>
            `;

            if (url) {
                notifEl.style.cursor = "pointer";
                notifEl.addEventListener("click", (e) => {
                    if (e.target.closest(".mf-notif-close")) return;
                    window.location.href = url;
                });
            }

            let finished = false;
            const finishAndNext = () => {
                if (finished) return;
                finished = true;
                if (notifEl.parentNode) notifEl.parentNode.removeChild(notifEl);
                this._isShowing = false;
                if (this._queue.length > 0) {
                    setTimeout(() => this._processQueue(), 180);
                }
            };

            const removeNotif = () => {
                if (notifEl.classList.contains("fade-out")) return;
                notifEl.classList.add("fade-out");
                setTimeout(finishAndNext, 320);
            };

            const closeBtn = notifEl.querySelector(".mf-notif-close");
            if (closeBtn) {
                closeBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    removeNotif();
                });
            }

            container.appendChild(notifEl);
            this.playNotifSound();

            const durationMs = Number(options.durationMs || 4200);
            setTimeout(removeNotif, durationMs);
        },

        checkCustomGoalMilestones(goal) {
            if (!goal || !goal.targetAmount || goal.targetAmount <= 0) return false;
            if (!goal.notifiedMilestones) {
                goal.notifiedMilestones = { half: false, near: false, complete: false, deadline: false };
            }

            const pct = (Number(goal.currentAmount || 0) / Number(goal.targetAmount)) * 100;
            let updated = false;

            if (pct >= 100 && !goal.notifiedMilestones.complete) {
                goal.notifiedMilestones.complete = true;
                goal.notifiedMilestones.near = true;
                goal.notifiedMilestones.half = true;
                updated = true;
                this.send(
                    `🏆 Meta Conquistada: ${goal.title}!`,
                    `Parabéns! Você atingiu 100% do objetivo (${money(goal.targetAmount)})!`,
                    { tag: `goal-complete-${goal.id}`, url: "./planejamento.html", iconEmoji: goal.icon || "🏆" }
                );
            } else if (pct >= 80 && pct < 100 && !goal.notifiedMilestones.near) {
                goal.notifiedMilestones.near = true;
                goal.notifiedMilestones.half = true;
                updated = true;
                this.send(
                    `🚀 Quase completando: ${goal.title}!`,
                    `Você já juntou ${Math.round(pct)}% (${money(goal.currentAmount)} de ${money(goal.targetAmount)}). Falta pouco!`,
                    { tag: `goal-near-${goal.id}`, url: "./planejamento.html", iconEmoji: goal.icon || "🚀" }
                );
            } else if (pct >= 50 && pct < 80 && !goal.notifiedMilestones.half) {
                goal.notifiedMilestones.half = true;
                updated = true;
                this.send(
                    `🎯 Metade da meta atingida: ${goal.title}!`,
                    `Você chegou a ${Math.round(pct)}% do objetivo (${money(goal.currentAmount)} de ${money(goal.targetAmount)}). Continue assim!`,
                    { tag: `goal-half-${goal.id}`, url: "./planejamento.html", iconEmoji: goal.icon || "🎯" }
                );
            }

            if (goal.targetDate && pct < 100 && !goal.notifiedMilestones.deadline) {
                const todayStr = (typeof todayISO === "function") ? todayISO() : new Date().toISOString().slice(0, 10);
                const tNow = new Date(todayStr + "T12:00:00");
                const tEnd = new Date(goal.targetDate + "T12:00:00");
                const diffDays = Math.ceil((tEnd - tNow) / 86400000);
                if (diffDays >= 0 && diffDays <= 7) {
                    goal.notifiedMilestones.deadline = true;
                    updated = true;
                    const msgDay = diffDays === 0 ? "vence hoje" : `vence em ${diffDays} ${diffDays === 1 ? "dia" : "dias"}`;
                    this.send(
                        `⏳ Prazo da meta próximo: ${goal.title}`,
                        `Sua meta ${msgDay} e está em ${Math.round(pct)}%. Que tal fazer um aporte?`,
                        { tag: `goal-deadline-${goal.id}`, url: "./planejamento.html", iconEmoji: "⏳" }
                    );
                }
            }

            return updated;
        },

        checkAllCustomGoals() {
            if (!data || !Array.isArray(data.customGoals)) return;
            let anyUpdated = false;
            data.customGoals.forEach(g => {
                if (this.checkCustomGoalMilestones(g)) anyUpdated = true;
            });
            if (anyUpdated && typeof saveData === "function") saveData();
        },

        async send(title, body, options = {}) {
            const fullOptions = {
                body: body || "",
                icon: "icons/icon-192.png",
                badge: "icons/icon-192.png",
                tag: options.tag || "mf-notification-" + Date.now(),
                vibrate: options.vibrate || [100, 50, 100],
                data: { url: options.url || "./index.html" },
                ...options
            };

            // Se o usuário está DENTRO do site/app (aba visível e ativa),
            // exibe notificação bonita no topo dentro do app, SEM disparar a do celular/sistema
            if (this.isAppActive()) {
                this.showInAppNotification(title, body, fullOptions);

                if (window.MFActivityLogger) {
                    window.MFActivityLogger.log(
                        "system",
                        "NOTIFICATION_IN_APP",
                        title,
                        body,
                        { sentInApp: true, tag: fullOptions.tag, url: fullOptions.data.url }
                    );
                }
                return true;
            }

            // Se o usuário está FORA do site/app (aba minimizada ou em segundo plano),
            // dispara a notificação nativa do sistema/celular via Service Worker
            let sent = false;

            if (this.hasPermission()) {
                if ("serviceWorker" in navigator) {
                    try {
                        const reg = await navigator.serviceWorker.ready;
                        if (reg && typeof reg.showNotification === "function") {
                            await reg.showNotification(title, fullOptions);
                            sent = true;
                        }
                    } catch (e) {
                        console.debug("Falha envio via SW:", e);
                    }
                }

                if (!sent && typeof Notification === "function") {
                    try {
                        new Notification(title, fullOptions);
                        sent = true;
                    } catch (e) {
                        console.debug("Falha envio via new Notification:", e);
                    }
                }
            }

            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "system",
                    "NOTIFICATION_DISPATCHED",
                    title,
                    body,
                    { sent, tag: fullOptions.tag, url: fullOptions.data.url }
                );
            }

            return sent;
        },

        onTransactionCreated(tx) {
            if (!tx) return;
            const prefs = this.getPreferences();
            if (!prefs.newTransactions) return;

            const isIncome = tx.type === "receita";
            const title = isIncome ? "💰 Nova Receita Registrada!" : "💸 Nova Despesa Registrada!";
            const prefix = isIncome ? "+" : "-";
            const formattedAmount = (typeof money === "function") ? money(tx.amount) : `R$ ${Number(tx.amount).toFixed(2)}`;
            const body = `${prefix}${formattedAmount} em "${tx.description}" (${tx.category || "Geral"}).`;

            this.send(title, body, {
                tag: `tx-${Date.now()}`,
                url: "./lancamentos.html",
                vibrate: isIncome ? [100, 50, 100] : [80, 40, 80]
            });
        },

        onBillPaid(bill, date) {
            if (!bill) return;
            const prefs = this.getPreferences();
            if (!prefs.billsPaid) return;

            const formattedAmount = (typeof money === "function") ? money(bill.amount || 0) : `R$ ${Number(bill.amount).toFixed(2)}`;
            const dateStr = (typeof formatDate === "function" && date) ? ` para ${formatDate(date)}` : "";
            const title = "✅ Conta Marcada Como Paga!";
            const body = `A conta "${bill.name}" (${formattedAmount})${dateStr} foi marcada como paga com sucesso!`;

            this.send(title, body, {
                tag: `bill-paid-${bill.id}-${date || Date.now()}`,
                url: "./contas-fixas.html",
                vibrate: [120, 60, 120]
            });
        },

        checkBillsDue() {
            const prefs = this.getPreferences();
            if (!prefs.billsDue) return;
            if (!this.hasPermission()) return;
            if (!data || !Array.isArray(data.recurringBills) || data.recurringBills.length === 0) return;

            const now = new Date();
            const todayStr = (typeof todayISO === "function") ? todayISO() : now.toISOString().slice(0, 10);
            const currentMonth = todayStr.slice(0, 7);

            let sentLog = {};
            try {
                sentLog = JSON.parse(localStorage.getItem(MF_NOTIF_SENT_KEY) || "{}");
            } catch (e) {}

            data.recurringBills.forEach(bill => {
                if (!bill || !bill.id) return;
                const occ = (typeof getNextUnpaidOccurrence === "function") ? getNextUnpaidOccurrence(bill) : null;
                if (!occ) return;

                if (typeof isBillOccurrencePaid === "function" && isBillOccurrencePaid(bill, occ)) return;

                const dedupeKey = `${bill.id}_${occ}_${todayStr}`;
                if (sentLog[dedupeKey]) return;

                const occDate = new Date(occ + "T12:00:00");
                const diffTime = occDate.setHours(0,0,0,0) - now.setHours(0,0,0,0);
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
                const amtStr = (typeof money === "function") ? money(typeof getBillAmount === "function" ? getBillAmount(bill, currentMonth) : bill.amount) : `R$ ${bill.amount}`;

                if (diffDays === 0) {
                    this.send(
                        "⏳ Conta Fixa Vence Hoje!",
                        `A conta "${bill.name}" (${amtStr}) vence hoje! Lembre-se de realizar o pagamento.`,
                        {
                            tag: `due-today-${bill.id}-${occ}`,
                            url: "./contas-fixas.html",
                            vibrate: [200, 100, 200]
                        }
                    );
                    sentLog[dedupeKey] = true;
                } else if (diffDays < 0 && occ.startsWith(currentMonth)) {
                    this.send(
                        "⚠️ Conta Fixa Vencida!",
                        `A conta "${bill.name}" (${amtStr}) venceu em ${typeof formatDate === "function" ? formatDate(occ) : occ} e consta em aberto.`,
                        {
                            tag: `overdue-${bill.id}-${occ}`,
                            url: "./contas-fixas.html",
                            vibrate: [250, 120, 250, 120, 250]
                        }
                    );
                    sentLog[dedupeKey] = true;
                }
            });

            try {
                localStorage.setItem(MF_NOTIF_SENT_KEY, JSON.stringify(sentLog));
            } catch (e) {}
        },

        checkSalaryDay() {
            const prefs = this.getPreferences();
            if (!prefs.salary) return;
            if (!this.hasPermission()) return;
            if (!data || !data.salaryConfig || !Number(data.salaryConfig.amount)) return;

            const now = new Date();
            const currentDay = now.getDate();
            const salaryDay = Number(data.salaryConfig.day || 5);

            if (currentDay === salaryDay) {
                const currentMonth = (typeof todayISO === "function") ? todayISO().slice(0, 7) : now.toISOString().slice(0, 7);
                const salaryDedupeKey = `salary_credited_${currentMonth}`;
                if (localStorage.getItem(salaryDedupeKey)) return;

                const amt = Number(data.salaryConfig.amount);
                const amtStr = (typeof money === "function") ? money(amt) : `R$ ${amt}`;
                this.send(
                    "🎉 Salário do Mês Creditado!",
                    `Seu depósito programado de ${amtStr} foi registrado com sucesso no balanço!`,
                    {
                        tag: `salary-${currentMonth}`,
                        url: "./index.html",
                        vibrate: [150, 80, 150]
                    }
                );
                try {
                    localStorage.setItem(salaryDedupeKey, "true");
                } catch (e) {}
            }
        },

        onBudgetAlert(category, percentage) {
            const prefs = this.getPreferences();
            if (!prefs.budgetLimit) return;

            const currentMonth = (typeof todayISO === "function") ? todayISO().slice(0, 7) : new Date().toISOString().slice(0, 7);
            const budgetDedupeKey = `budget_limit_${category}_${currentMonth}`;
            if (localStorage.getItem(budgetDedupeKey)) return;

            this.send(
                "🚨 Teto de Gastos Atingido!",
                `A categoria "${category}" atingiu ${Math.round(percentage)}% do limite planejado para este mês.`,
                {
                    tag: `budget-${category}-${currentMonth}`,
                    url: "./planejamento.html",
                    vibrate: [200, 100, 200]
                }
            );
            try {
                localStorage.setItem(budgetDedupeKey, "true");
            } catch (e) {}
        },

        checkMotivationalNotification(forceNow = false) {
            const prefs = this.getPreferences();
            if (prefs.motivational === false) return false;

            const NEXT_KEY = "mf_next_motivational_notif_ts";
            const LAST_IDX_KEY = "mf_last_motivational_quote_idx";
            const now = Date.now();

            let nextTs = 0;
            try {
                nextTs = Number(localStorage.getItem(NEXT_KEY) || 0);
            } catch (e) {}

            // Primeiro acesso: agenda entre 2h e 4h (a menos que forceNow seja true)
            if (!nextTs && !forceNow) {
                const delayMs = (2 + Math.random() * 2) * 3600000;
                try { localStorage.setItem(NEXT_KEY, String(now + delayMs)); } catch (e) {}
                return false;
            }

            if (!forceNow && now < nextTs) {
                return false;
            }

            const quotes = [
                { icon: "💡", title: "Mentalidade Próspera", body: "Não economize o que sobra depois de gastar; gaste o que sobra depois de economizar." },
                { icon: "🌱", title: "Pequenos Hábitos, Grandes Resultados", body: "Cada real guardado hoje é uma semente de tranquilidade para o seu amanhã." },
                { icon: "💎", title: "Foco no Patrimônio", body: "Riqueza não é sobre quanto você ganha, mas sobre quanto você consegue manter e multiplicar." },
                { icon: "🛡️", title: "Liberdade Financeira", body: "Uma reserva de emergência transforma imprevistos em simples inconvenientes." },
                { icon: "📈", title: "Poder da Constância", body: "A disciplina diária nos pequenos gastos constrói a liberdade financeira dos grandes sonhos." },
                { icon: "🎯", title: "Direção Clara", body: "Quem controla cada centavo decide para onde vai o próprio futuro." },
                { icon: "⏳", title: "Tempo a Seu Favor", body: "Os juros compostos recompensam a paciência de quem começa hoje, mesmo com pouco." },
                { icon: "✨", title: "Consumo Consciente", body: "Antes de comprar por impulso, pergunte: isso me aproxima ou me afasta da minha meta?" },
                { icon: "🏆", title: "Vitória Silenciosa", body: "Dizer 'não' a um gasto supérfluo hoje é dizer 'sim' à sua paz financeira." },
                { icon: "🚀", title: "Próximo Nível", body: "Acompanhar suas finanças regularmente já coloca você à frente da maioria." },
                { icon: "🪙", title: "Valor do Esforço", body: "Dinheiro é tempo de vida transformado em recurso. Cuide bem de onde você o investe." },
                { icon: "🔥", title: "Mantenha o Ritmo", body: "Metas financeiras não exigem perfeição, exigem consistência todos os meses." }
            ];

            let lastIdx = -1;
            try { lastIdx = Number(localStorage.getItem(LAST_IDX_KEY) || -1); } catch (e) {}
            let idx = Math.floor(Math.random() * quotes.length);
            if (idx === lastIdx && quotes.length > 1) idx = (idx + 1) % quotes.length;
            const q = quotes[idx];

            // Agenda a próxima entre 2h e 4h
            const nextDelayMs = (2 + Math.random() * 2) * 3600000;
            try {
                localStorage.setItem(LAST_IDX_KEY, String(idx));
                localStorage.setItem(NEXT_KEY, String(now + nextDelayMs));
            } catch (e) {}

            this.send(q.title, q.body, {
                tag: `motivational-${now}`,
                url: "./planejamento.html",
                iconEmoji: q.icon
            });
            return true;
        }
    };

    window.MFNotifications = MFNotifications;

    /* ============================================================
       SISTEMA DE CONQUISTAS GAMIFICADO BRILHACASH (COM ANTI-BURLA)
       ============================================================ */
    const MF_ACHIEVEMENTS_KEY = "meuFinanceiro_achievements_v1";
    const MF_STREAK_KEY = "meuFinanceiro_daily_streak_v1";
    const INTERNAL_UNLOCK_TOKEN = Symbol("MF_INTERNAL_UNLOCK_GUARD");

    function computeIntegrityHash(payloadStr) {
        const salt = "BrilhaCash_Integrity_v2_9f4a";
        const str = salt + "::" + payloadStr;
        let h1 = 0xdeadbeef ^ str.length;
        let h2 = 0x41c6ce57 ^ str.length;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
    }

    const ACHIEVEMENT_DEFINITIONS = [
        // 🌱 FUNDAÇÃO & HÁBITOS ESSENCIAIS
        { id: "overworld_wood", title: "Primeiro Registro", desc: "Registre seu 1º lançamento (receita ou despesa) válido no BrilhaCash.", category: "overworld", categoryName: "Fundação", icon: "🌱", xp: 40, tier: "common", stateDependent: true },
        { id: "overworld_shelter", title: "Base Sólida", desc: "Defina sua renda mensal nas configurações para guiar o orçamento.", category: "overworld", categoryName: "Fundação", icon: "🏛️", xp: 40, tier: "common", stateDependent: true },
        { id: "overworld_craft", title: "Engrenagem Fixa", desc: "Cadastre sua primeira conta fixa ou assinatura recorrente.", category: "overworld", categoryName: "Fundação", icon: "⚙️", xp: 40, tier: "common", stateDependent: true },
        { id: "overworld_chest", title: "Cofre de Sonhos", desc: "Crie sua primeira meta financeira no Planejamento.", category: "overworld", categoryName: "Fundação", icon: "🎯", xp: 40, tier: "common", stateDependent: true },
        { id: "overworld_torch", title: "Escudo de Privacidade", desc: "Ative o Modo Privacidade para ocultar valores na tela.", category: "overworld", categoryName: "Fundação", icon: "🛡️", xp: 25, tier: "common" },
        { id: "overworld_notes", title: "Memória Detalhada", desc: "Adicione uma observação descritiva em qualquer lançamento.", category: "overworld", categoryName: "Fundação", icon: "📝", xp: 30, tier: "common", stateDependent: true },
        { id: "overworld_category", title: "Diversidade de Gastos", desc: "Registre despesas em pelo menos 3 categorias diferentes.", category: "overworld", categoryName: "Fundação", icon: "🗂️", xp: 40, tier: "common", stateDependent: true },
        { id: "overworld_shared", title: "Parceria Transparente", desc: "Registre sua primeira despesa compartilhada (50/50 ou parceiro).", category: "overworld", categoryName: "Fundação", icon: "🤝", xp: 40, tier: "common", stateDependent: true },
        { id: "overworld_currency", title: "Visão Global", desc: "Personalize o idioma ou a moeda principal nas Configurações.", category: "overworld", categoryName: "Fundação", icon: "🌐", xp: 30, tier: "common" },
        { id: "overworld_first_income", title: "Fluxo Positivo", desc: "Tenha receitas registradas e feche o balanço atual acima de zero.", category: "overworld", categoryName: "Fundação", icon: "💵", xp: 40, tier: "common", stateDependent: true },
        { id: "overworld_bed", title: "Sincronia na Nuvem", desc: "Faça login com Supabase para manter seus dados seguros em qualquer lugar.", category: "overworld", categoryName: "Fundação", icon: "☁️", xp: 100, tier: "rare" },

        // ⚔️ CAÇADOR DE BOLETOS & GASTOS
        { id: "combat_first_mob", title: "Boleto Aniquilado", desc: "Pague e liquide sua primeira conta fixa no painel.", category: "combat", categoryName: "Caçador de Boletos", icon: "⚔️", xp: 50, tier: "common", stateDependent: true },
        { id: "combat_combo", title: "Pontualidade Tripla", desc: "Pague 3 contas fixas distintas com sucesso no painel.", category: "combat", categoryName: "Caçador de Boletos", icon: "⚡", xp: 100, tier: "rare", stateDependent: true },
        { id: "combat_five_bills", title: "Gestor de Recorrências", desc: "Mantenha 5 ou mais contas fixas pagas com sucesso.", category: "combat", categoryName: "Caçador de Boletos", icon: "🧾", xp: 120, tier: "rare", stateDependent: true },
        { id: "combat_exterminator", title: "Mês Impecável", desc: "Quite 100% de todas as contas fixas cadastradas no mês atual.", category: "combat", categoryName: "Caçador de Boletos", icon: "💥", xp: 180, tier: "epic", stateDependent: true },
        { id: "combat_iron_armor", title: "Imunidade a Juros", desc: "Passe o mês inteiro sem deixar nenhuma conta vencer em atraso.", category: "combat", categoryName: "Caçador de Boletos", icon: "🛡️", xp: 100, tier: "rare" },
        { id: "combat_potion", title: "Injeção de Capital", desc: "Cadastre uma receita extra ou rendimento avulso no sistema.", category: "combat", categoryName: "Caçador de Boletos", icon: "🧪", xp: 50, tier: "common", stateDependent: true },
        { id: "combat_shield_block", title: "Corte Estratégico", desc: "Cancele ou exclua uma despesa recorrente que não agrega valor.", category: "combat", categoryName: "Caçador de Boletos", icon: "✂️", xp: 50, tier: "common" },

        // 💎 MESTRIA PATRIMONIAL & APORTES
        { id: "wealth_iron", title: "Primeira Reserva", desc: "Acumule um saldo positivo real superior a R$ 500,00.", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "🪙", xp: 50, tier: "common", stateDependent: true },
        { id: "wealth_gold", title: "Mentalidade Poupador", desc: "Economize >= 10% da renda mensal (mínimo 3 lançamentos no mês).", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "🥇", xp: 100, tier: "rare", stateDependent: true },
        { id: "wealth_fortune", title: "Superávit Notável", desc: "Feche o período com mais de R$ 1.000,00 de saldo líquido positivo.", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "📈", xp: 130, tier: "rare", stateDependent: true },
        { id: "wealth_diamond", title: "Aportador de Elite", desc: "Poupe >= 20% da renda mensal líquida (mínimo 3 lançamentos no mês).", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "💎", xp: 200, tier: "epic", stateDependent: true },
        { id: "wealth_30_percent", title: "Poupador Implacável", desc: "Alcance >= 30% de taxa de economia (mínimo 5 lançamentos no mês).", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "🔥", xp: 250, tier: "epic", stateDependent: true },
        { id: "wealth_50_tx", title: "Disciplina de Ferro", desc: "Registre 50 movimentações reais em pelo menos 5 dias diferentes.", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "🧱", xp: 220, tier: "epic", stateDependent: true },
        { id: "wealth_beacon", title: "Meta Conquistada", desc: "Atinga 100% do objetivo estipulado em uma meta financeira.", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "✨", xp: 250, tier: "epic", stateDependent: true },
        { id: "wealth_netherite", title: "Patrimônio Blindado", desc: "Acumule > R$ 5.000,00 de saldo líquido com histórico real (>= 5 registros em 2+ dias).", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "🏆", xp: 350, tier: "legendary", stateDependent: true },
        { id: "wealth_fortress", title: "Fortaleza de Caixa", desc: "Acumule > R$ 10.000,00 de saldo líquido com histórico real (>= 10 registros em 5+ dias).", category: "wealth", categoryName: "Mestria & Patrimônio", icon: "🏰", xp: 500, tier: "legendary", stateDependent: true },

        // 🛡️ BLINDAGEM ORÇAMENTÁRIA & TETOS
        { id: "plan_shield", title: "Teto Orçamentário", desc: "Defina limites de gastos no Planejamento.", category: "plan", categoryName: "Blindagem & Tetos", icon: "🛡️", xp: 45, tier: "common", stateDependent: true },
        { id: "plan_prophet", title: "Visão Preditiva", desc: "Consulte a Projeção Financeira de 30/60/90 dias.", category: "plan", categoryName: "Blindagem & Tetos", icon: "🔮", xp: 45, tier: "common" },
        { id: "plan_no_spend", title: "Consumo Consciente", desc: "Passe um dia útil sem registrar nenhuma despesa supérflua.", category: "plan", categoryName: "Blindagem & Tetos", icon: "🧘", xp: 80, tier: "rare" },
        { id: "plan_multi_month", title: "Visão de Longo Prazo", desc: "Defina metas ou limites orçamentários em pelo menos 3 meses distintos.", category: "plan", categoryName: "Blindagem & Tetos", icon: "📆", xp: 120, tier: "rare", stateDependent: true },
        { id: "plan_guardian", title: "Disciplina Rigorosa", desc: "Feche o mês sem estourar nenhum dos seus tetos orçamentários.", category: "plan", categoryName: "Blindagem & Tetos", icon: "🏰", xp: 180, tier: "epic" },
        { id: "plan_peaceful_week", title: "Semana Equilibrada", desc: "Acumule 3 dias de consumo consciente dentro do mesmo mês.", category: "plan", categoryName: "Blindagem & Tetos", icon: "🌿", xp: 180, tier: "epic" },
        { id: "plan_six_months", title: "Planejador Semestral", desc: "Defina orçamentos planejados para pelo menos 6 meses diferentes.", category: "plan", categoryName: "Blindagem & Tetos", icon: "🗺️", xp: 220, tier: "epic", stateDependent: true },

        // 🔥 CONSTÂNCIA, HÁBITOS & STREAK
        { id: "streak_3", title: "Passos da Disciplina", desc: "Mantenha uma sequência verificada de 3 dias consecutivos no app.", category: "streak", categoryName: "Constância & Foco", icon: "🔥", xp: 50, tier: "common" },
        { id: "streak_7", title: "Semana Imbatível", desc: "Complete 7 dias consecutivos acompanhando suas finanças.", category: "streak", categoryName: "Constância & Foco", icon: "⚡", xp: 110, tier: "rare" },
        { id: "streak_14", title: "Hábito Consolidado", desc: "Mantenha 14 dias seguidos de organização financeira ininterrupta.", category: "streak", categoryName: "Constância & Foco", icon: "🌟", xp: 220, tier: "epic" },
        { id: "streak_30", title: "Mestre da Constância", desc: "Complete 30 dias consecutivos de foco inabalável!", category: "streak", categoryName: "Constância & Foco", icon: "👑", xp: 400, tier: "legendary" },
        { id: "streak_60", title: "Lenda Inabalável", desc: "Complete 60 dias consecutivos verificados usando o BrilhaCash!", category: "streak", categoryName: "Constância & Foco", icon: "🔱", xp: 600, tier: "legendary" },
        { id: "streak_century", title: "Clube dos 100", desc: "Registre 100 movimentações reais em pelo menos 10 dias distintos.", category: "streak", categoryName: "Constância & Foco", icon: "📜", xp: 350, tier: "legendary", stateDependent: true },

        // ⚡ AUTOMAÇÃO, INTELIGÊNCIA & TECH
        { id: "redstone_signal", title: "Sentinela Ativo", desc: "Ative as notificações push do BrilhaCash para alertas em tempo real.", category: "redstone", categoryName: "Automação & Tech", icon: "🔔", xp: 45, tier: "common" },
        { id: "redstone_scanner", title: "Decodificador Ágil", desc: "Cole e decodifique um boleto pela linha digitável inteligente.", category: "redstone", categoryName: "Automação & Tech", icon: "📠", xp: 50, tier: "common" },
        { id: "redstone_auditor", title: "Auditoria Financeira", desc: "Exporte um relatório de atividades ou planilha em formato CSV.", category: "redstone", categoryName: "Automação & Tech", icon: "📊", xp: 50, tier: "common" },
        { id: "redstone_automator", title: "Automação Bancária", desc: "Importe um extrato bancário em formato OFX ou CSV.", category: "redstone", categoryName: "Automação & Tech", icon: "⚙️", xp: 100, tier: "rare" },
        { id: "redstone_biometrics", title: "Cofre Biométrico", desc: "Ative o bloqueio seguro por biometria ou PIN no app.", category: "redstone", categoryName: "Automação & Tech", icon: "🔐", xp: 100, tier: "rare" },

        // 👑 LIBERDADE SUPREMA & INDEPENDÊNCIA
        { id: "end_master_250", title: "Veterano BrilhaCash", desc: "Registre 250 movimentações reais distribuídas em pelo menos 15 dias distintos.", category: "end", categoryName: "Liberdade Suprema", icon: "🎖️", xp: 500, tier: "legendary", stateDependent: true },
        { id: "end_dragon", title: "Rumo à Independência", desc: "Feche 3 meses seguidos no azul com taxa de poupança superior a 10%.", category: "end", categoryName: "Liberdade Suprema", icon: "👑", xp: 500, tier: "legendary" },
        { id: "end_elytra", title: "Voo da Tranquilidade", desc: "Acumule reservas suficientes para cobrir 3 meses de contas fixas.", category: "end", categoryName: "Liberdade Suprema", icon: "🦅", xp: 500, tier: "legendary" },
        { id: "end_totem", title: "Segurança Vitalícia", desc: "Estruture uma Reserva de Emergência de pelo menos 6x seus custos mensais.", category: "end", categoryName: "Liberdade Suprema", icon: "💎", xp: 600, tier: "legendary" }
    ];

    const MFAchievements = {
        definitions: ACHIEVEMENT_DEFINITIONS,

        getState() {
            try {
                const raw = localStorage.getItem(MF_ACHIEVEMENTS_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === "object" && parsed.unlocked) {
                        const unlockedKeys = Object.keys(parsed.unlocked).sort();
                        const recomputedXP = unlockedKeys.reduce((sum, id) => {
                            const d = ACHIEVEMENT_DEFINITIONS.find(def => def.id === id);
                            return sum + (d ? d.xp : 0);
                        }, 0);
                        const expectedSig = computeIntegrityHash(JSON.stringify({ u: unlockedKeys, xp: recomputedXP }));
                        if (parsed._sig && parsed._sig === expectedSig) {
                            parsed.totalXP = recomputedXP;
                            return parsed;
                        }
                        // Anti-burla: assinatura inválida ou adulterada no localStorage -> reseta estado corrompido
                        if (parsed._sig && parsed._sig !== expectedSig) {
                            console.warn("Integridade das conquistas falhou (possível adulteração local). Recalculando a partir dos dados reais.");
                            return { unlocked: {}, totalXP: 0, streak: this.getStreak() };
                        }
                        // Migração transparente de versão anterior sem _sig
                        parsed.totalXP = recomputedXP;
                        this.saveState(parsed);
                        return parsed;
                    }
                }
            } catch (e) {}
            return {
                unlocked: {},
                totalXP: 0,
                streak: this.getStreak()
            };
        },

        saveState(state) {
            try {
                const unlockedKeys = Object.keys(state.unlocked || {}).sort();
                const recomputedXP = unlockedKeys.reduce((sum, id) => {
                    const d = ACHIEVEMENT_DEFINITIONS.find(def => def.id === id);
                    return sum + (d ? d.xp : 0);
                }, 0);
                state.totalXP = recomputedXP;
                state._sig = computeIntegrityHash(JSON.stringify({ u: unlockedKeys, xp: recomputedXP }));
                localStorage.setItem(MF_ACHIEVEMENTS_KEY, JSON.stringify(state));
            } catch (e) {}
        },

        getGenuineTransactions(txs) {
            const seen = new Map();
            return (txs || []).filter(t => {
                const amt = Number(t.amount || 0);
                if (!isFinite(amt) || amt <= 0 || amt > 10000000) return false;
                const desc = String(t.description || "").trim().toLowerCase();
                const dateStr = String(t.date || "").slice(0, 10);
                const sig = `${t.type || "despesa"}|${desc}|${amt.toFixed(2)}|${dateStr}`;
                const createdMs = t.createdAt ? new Date(t.createdAt).getTime() : 0;
                if (seen.has(sig)) {
                    const prevMs = seen.get(sig);
                    // Anti-spam: ignora lançamentos idênticos no mesmo dia dentro de 2 minutos
                    if (!createdMs || !prevMs || Math.abs(createdMs - prevMs) < 120000) {
                        return false;
                    }
                }
                seen.set(sig, createdMs);
                return true;
            });
        },

        getDistinctDays(txs) {
            const set = new Set();
            (txs || []).forEach(t => {
                if (t.date) set.add(String(t.date).slice(0, 10));
            });
            return set.size;
        },

        revoke(id, token) {
            if (token !== INTERNAL_UNLOCK_TOKEN) return false;
            const state = this.getState();
            if (!state.unlocked || !state.unlocked[id]) return false;
            delete state.unlocked[id];
            this.saveState(state);
            return true;
        },

        getStreak() {
            try {
                const raw = localStorage.getItem(MF_STREAK_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed._sig) {
                        const expected = computeIntegrityHash(`streak:${parsed.count}:${parsed.lastDate}:${parsed.lastTs || 0}`);
                        if (parsed._sig !== expected) {
                            console.warn("Integridade da sequência diária violada. Reiniciando sequência.");
                            return 1;
                        }
                    }
                    const today = (typeof todayISO === "function") ? todayISO() : new Date().toISOString().slice(0, 10);
                    const lastDate = parsed.lastDate;

                    if (lastDate === today) {
                        return parsed.count || 1;
                    }

                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    const yISO = yesterday.toISOString().slice(0, 10);

                    if (lastDate === yISO) {
                        return parsed.count || 1;
                    }

                    return 1;
                }
            } catch (e) {}
            return 1;
        },

        updateStreak() {
            try {
                const today = (typeof todayISO === "function") ? todayISO() : new Date().toISOString().slice(0, 10);
                const nowMs = Date.now();
                const raw = localStorage.getItem(MF_STREAK_KEY);
                let current = { count: 1, lastDate: today, lastTs: nowMs };

                if (raw) {
                    const parsed = JSON.parse(raw);
                    const sigValid = !parsed._sig || parsed._sig === computeIntegrityHash(`streak:${parsed.count}:${parsed.lastDate}:${parsed.lastTs || 0}`);

                    if (!sigValid) {
                        current = { count: 1, lastDate: today, lastTs: nowMs };
                    } else if (parsed.lastDate === today) {
                        return parsed.count;
                    } else {
                        const yesterday = new Date();
                        yesterday.setDate(yesterday.getDate() - 1);
                        const yISO = yesterday.toISOString().slice(0, 10);
                        const elapsedHours = parsed.lastTs ? (nowMs - parsed.lastTs) / 3600000 : 24;

                        // Anti-burla de relógio: impede avanço se relógio foi voltado ou se passaram menos de 6h desde o último registro de dia diferente
                        if (parsed.lastDate === yISO && elapsedHours >= 6) {
                            current.count = (parsed.count || 1) + 1;
                        } else if (parsed.lastDate === yISO && elapsedHours < 6) {
                            current.count = parsed.count || 1;
                        } else {
                            current.count = 1;
                        }
                    }
                }

                current.lastDate = today;
                current.lastTs = nowMs;
                current._sig = computeIntegrityHash(`streak:${current.count}:${current.lastDate}:${current.lastTs}`);
                localStorage.setItem(MF_STREAK_KEY, JSON.stringify(current));
                return current.count;
            } catch (e) {
                return 1;
            }
        },

        getLevel(totalXP) {
            const xp = Number(totalXP) || 0;
            // Minecraft-like leveling: Level = floor(sqrt(XP / 40)) + 1
            const level = Math.floor(Math.sqrt(xp / 40)) + 1;
            const currentLevelMinXP = Math.round(Math.pow(level - 1, 2) * 40);
            const nextLevelMinXP = Math.round(Math.pow(level, 2) * 40);
            const levelXP = xp - currentLevelMinXP;
            const neededXP = nextLevelMinXP - currentLevelMinXP;
            const pct = Math.min(100, Math.max(0, Math.round((levelXP / (neededXP || 1)) * 100)));

            const titles = [
                "Iniciante Consciente",
                "Organizador Ativo",
                "Poupador em Ascensão",
                "Estrategista de Gastos",
                "Guardião do Orçamento",
                "Investidor Focado",
                "Mestre da Disciplina",
                "Construtor de Patrimônio",
                "Soberano Financeiro",
                "Lenda da Prosperidade",
                "Lenda da Liberdade Suprema"
            ];
            const titleIndex = Math.min(titles.length - 1, Math.floor((level - 1) / 2));

            return {
                level,
                title: titles[titleIndex],
                xp,
                levelXP,
                neededXP,
                pct
            };
        },

        playChime() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const now = ctx.currentTime;

                const notes = [659.25, 783.99, 987.77, 1318.51]; // E5, G5, B5, E6 (arpejo mágico)
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();

                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(freq, now + idx * 0.08);

                    gain.gain.setValueAtTime(0, now + idx * 0.08);
                    gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.08 + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);

                    osc.connect(gain);
                    gain.connect(ctx.destination);

                    osc.start(now + idx * 0.08);
                    osc.stop(now + idx * 0.08 + 0.36);
                });
            } catch (e) {
                // Áudio opcional sem quebrar UI
            }
        },

        showBanner(ach) {
            let container = document.getElementById("mfAdvancementBannerContainer");
            if (!container) {
                container = document.createElement("div");
                container.id = "mfAdvancementBannerContainer";
                container.className = "mf-advancement-container";
                document.body.appendChild(container);
            }

            const tierNames = {
                common: "Bronze",
                rare: "Prata",
                epic: "Ouro",
                legendary: "Diamante"
            };
            const tierLabel = tierNames[ach.tier] || "Marco";

            const banner = document.createElement("div");
            banner.className = `mf-advancement-banner tier-${ach.tier || "common"}`;
            banner.innerHTML = `
                <div class="advancement-icon-box">${ach.icon}</div>
                <div class="advancement-text-box">
                    <div class="advancement-header-line">
                        <span class="advancement-header">✨ CONQUISTA DESBLOQUEADA!</span>
                        <span class="advancement-tier-tag">${tierLabel}</span>
                    </div>
                    <strong class="advancement-title">${escapeHTML(ach.title)}</strong>
                    <span class="advancement-xp">+${ach.xp} XP</span>
                </div>
            `;

            banner.addEventListener("click", () => {
                window.location.href = "conquistas.html";
            });

            container.appendChild(banner);

            setTimeout(() => {
                banner.classList.add("fade-out");
                setTimeout(() => {
                    if (banner.parentNode) banner.parentNode.removeChild(banner);
                }, 350);
            }, 4500);
        },

        unlock(id, token) {
            if (token !== INTERNAL_UNLOCK_TOKEN) {
                console.warn("Bloqueado pelo sistema Anti-Burla: conquistas só podem ser desbloqueadas por ações reais validadas.");
                return false;
            }
            const def = this.definitions.find(d => d.id === id);
            if (!def) return false;

            const state = this.getState();
            if (state.unlocked[id]) return false; // Já desbloqueada

            state.unlocked[id] = {
                unlockedAt: new Date().toISOString(),
                xp: def.xp
            };
            state.totalXP = (state.totalXP || 0) + def.xp;
            this.saveState(state);

            // Efeito sonoro mágico sintetizado
            this.playChime();

            // Banner estilo Minecraft
            this.showBanner(def);

            // Notificação (respeitando regra in-app vs fora do app)
            if (window.MFNotifications && typeof window.MFNotifications.send === "function") {
                window.MFNotifications.send(
                    `🏆 Conquista Desbloqueada: ${def.title}!`,
                    `${def.desc} (+${def.xp} XP)`,
                    {
                        tag: `achievement-${id}`,
                        url: "./conquistas.html",
                        iconEmoji: def.icon
                    }
                );
            }

            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "system",
                    "ACHIEVEMENT_UNLOCKED",
                    `Conquista: ${def.title}`,
                    `${def.desc} (+${def.xp} XP)`,
                    { achievementId: id, xp: def.xp }
                );
            }

            window.dispatchEvent(new CustomEvent("mf:achievement-unlocked", { detail: def }));
            return true;
        },

        checkAll() {
            return this.check();
        },

        check() {
            if (!data) return;

            const streak = this.updateStreak();
            const rawTxs = data.transactions || [];
            const txs = this.getGenuineTransactions(rawTxs);
            const distinctDays = this.getDistinctDays(txs);
            const bills = data.recurringBills || [];
            const curM = (typeof todayISO === "function") ? todayISO().slice(0, 7) : new Date().toISOString().slice(0, 7);
            const curMonthTxs = txs.filter(t => String(t.date || "").startsWith(curM));

            const totals = (typeof getMonthlySummary === "function") ? getMonthlySummary(curM) : { balance: 0, income: 0 };
            const currentBalance = Number(totals.balance || 0);
            const currentIncome = Number(totals.income || 0);
            const saveRate = (currentIncome > 0 && currentBalance > 0) ? (currentBalance / currentIncome) : 0;

            const totalPaidBills = bills.reduce((acc, b) => acc + (b.paidMonths ? b.paidMonths.length : 0), 0);
            const distinctPaidBillsCount = bills.filter(b => b.paidMonths && b.paidMonths.length > 0).length;
            const expenseCategories = new Set(txs.filter(t => t.type !== "receita").map(t => t.category).filter(Boolean));
            const budgetMonthsCount = data.budgets ? Object.values(data.budgets).filter(v => Number(v) > 0).length : 0;
            const goalMonthsCount = data.goals
                ? (Array.isArray(data.goals)
                    ? data.goals.length
                    : Object.values(data.goals).filter(v => Number(v) > 0).length)
                : 0;
            const totalPlannedMonths = new Set([
                ...Object.entries(data.budgets || {}).filter(([, v]) => Number(v) > 0).map(([k]) => k),
                ...(!Array.isArray(data.goals) ? Object.entries(data.goals || {}).filter(([, v]) => Number(v) > 0).map(([k]) => k) : [])
            ]).size;

            const customGoals = Array.isArray(data.customGoals) ? data.customGoals : [];
            const hasAnyGoal = goalMonthsCount >= 1 || customGoals.length >= 1;
            const customGoalCompleted = customGoals.some(g => Number(g.targetAmount || 0) > 0 && Number(g.currentAmount || 0) >= Number(g.targetAmount));
            const goalMet = customGoalCompleted || (data.goals && (Array.isArray(data.goals)
                ? data.goals.some(g => (g.current || 0) >= (g.target || 1))
                : (Number(data.goals[curM] || 0) > 0 && currentBalance >= Number(data.goals[curM]))));

            const isCloudConnected = Boolean(
                localStorage.getItem("meuFinanceiro_session") ||
                (window.MFAuth && typeof window.MFAuth.getCurrentUser === "function" && window.MFAuth.getCurrentUser())
            );

            // Mapa de avaliação de condições reais (anti-burla)
            const conditions = {
                // Nível 1 & Fundação
                overworld_wood: txs.length >= 1,
                overworld_shelter: Boolean(data.salaryConfig && Number(data.salaryConfig.amount) > 0),
                overworld_craft: bills.length >= 1,
                overworld_chest: hasAnyGoal,
                overworld_torch: localStorage.getItem("meuFinanceiro.privacy") === "true" || localStorage.getItem("meuFinanceiro_privacyMode") === "true",
                overworld_notes: txs.some(t => String(t.notes || "").trim().length >= 3),
                overworld_category: expenseCategories.size >= 3,
                overworld_shared: txs.some(t => t.splitType === "shared_50" || t.splitType === "partner"),
                overworld_currency: Boolean(data.preferences && ((data.preferences.language && data.preferences.language !== "auto") || (data.preferences.currency && data.preferences.currency !== "auto"))),
                overworld_first_income: currentIncome > 0 && currentBalance > 0 && txs.length >= 1,
                overworld_bed: isCloudConnected,

                // Caçador de Boletos
                combat_first_mob: totalPaidBills >= 1,
                combat_combo: distinctPaidBillsCount >= 3 || totalPaidBills >= 3,
                combat_five_bills: distinctPaidBillsCount >= 5 || totalPaidBills >= 5,
                combat_exterminator: bills.length > 0 && bills.every(b => (b.paidMonths || []).includes(curM)),
                combat_potion: txs.some(t => t.type === "receita" && t.category !== "Salário"),

                // Mestria & Patrimônio (com trava anti-cheat de histórico real)
                wealth_iron: currentBalance >= 500 && txs.length >= 1,
                wealth_fortune: currentBalance >= 1000 && txs.length >= 2,
                wealth_gold: saveRate >= 0.10 && curMonthTxs.length >= 3,
                wealth_diamond: saveRate >= 0.20 && curMonthTxs.length >= 3,
                wealth_30_percent: saveRate >= 0.30 && curMonthTxs.length >= 5,
                wealth_50_tx: txs.length >= 50 && distinctDays >= 5,
                wealth_beacon: Boolean(goalMet && (curMonthTxs.length >= 1 || customGoalCompleted)),
                wealth_netherite: currentBalance >= 5000 && txs.length >= 5 && distinctDays >= 2,
                wealth_fortress: currentBalance >= 10000 && txs.length >= 10 && distinctDays >= 5,

                // Blindagem & Tetos
                plan_shield: budgetMonthsCount > 0,
                plan_multi_month: totalPlannedMonths >= 3,
                plan_six_months: budgetMonthsCount >= 6,

                // Constância & Foco
                streak_3: streak >= 3,
                streak_7: streak >= 7,
                streak_14: streak >= 14,
                streak_30: streak >= 30,
                streak_60: streak >= 60,
                streak_century: txs.length >= 100 && distinctDays >= 10,

                // Automação & Tech
                redstone_automator: localStorage.getItem("meuFinanceiro_used_ofx") === "true",
                redstone_scanner: localStorage.getItem("meuFinanceiro_used_barcode") === "true",
                redstone_signal: Boolean(window.MFNotifications && window.MFNotifications.hasPermission()),
                redstone_biometrics: localStorage.getItem("meuFinanceiro_app_lock_enabled") === "true",

                // Liberdade Suprema
                end_master_250: txs.length >= 250 && distinctDays >= 15
            };

            const currentState = this.getState();

            for (const def of this.definitions) {
                if (!(def.id in conditions)) continue;
                const met = Boolean(conditions[def.id]);
                const alreadyUnlocked = Boolean(currentState.unlocked && currentState.unlocked[def.id]);

                if (met && !alreadyUnlocked) {
                    this.unlock(def.id, INTERNAL_UNLOCK_TOKEN);
                } else if (!met && alreadyUnlocked && def.stateDependent) {
                    // Anti-burla: se o usuário apagou os lançamentos/salário/contas falsos que desbloquearam a conquista, revoga!
                    this.revoke(def.id, INTERNAL_UNLOCK_TOKEN);
                }
            }
        }
    };

    window.MFAchievements = MFAchievements;

    /* ============================================================
       MÓDULO DE AUTOMAÇÃO E LEITURA INTELIGENTE (OFX, CSV, BOLETO)
       ============================================================ */
    const MFAutomation = {
        decodeBoleto(raw) {
            const clean = String(raw || "").replace(/\D/g, "");
            if (clean.length === 47) {
                const bankCode = clean.slice(0, 3);
                const banks = {
                    "001": "Banco do Brasil", "033": "Santander", "104": "Caixa Econômica",
                    "237": "Bradesco", "341": "Itaú Unibanco", "260": "Nubank",
                    "077": "Banco Inter", "336": "C6 Bank", "756": "Sicoob", "748": "Sicredi"
                };
                const bankName = banks[bankCode] || `Boleto (${bankCode})`;
                const factor = parseInt(clean.slice(33, 37), 10);
                const valCents = parseInt(clean.slice(37, 47), 10);
                const amount = valCents / 100;

                let dueDate = "";
                if (factor > 0) {
                    const baseDate = new Date(1997, 9, 7);
                    let targetDate = new Date(baseDate.getTime() + factor * 24 * 60 * 60 * 1000);
                    if (targetDate.getFullYear() < 2024 && factor < 3000) {
                        const base2 = new Date(2025, 1, 22);
                        targetDate = new Date(base2.getTime() + (factor - 1000) * 24 * 60 * 60 * 1000);
                    }
                    dueDate = targetDate.toISOString().slice(0, 10);
                }
                return { valid: true, type: "bancario", bankName, amount: amount > 0 ? amount : null, dueDate: dueDate || null };
            } else if (clean.length === 48) {
                const segments = { "1": "IPTU / Prefeitura", "2": "Água / Saneamento", "3": "Energia Elétrica", "4": "Internet / Telefone" };
                const bankName = segments[clean[1]] || "Concessionária";
                const valCents = parseInt(clean.slice(4, 15), 10);
                return { valid: true, type: "concessionaria", bankName, amount: valCents > 0 ? valCents / 100 : null, dueDate: null };
            }
            return { valid: false, error: "A linha digitável deve conter 47 ou 48 dígitos numéricos." };
        },

        suggestCategory(desc) {
            const text = String(desc || "").toLowerCase();
            if (/mercado|supermercado|ifood|restaurante|padaria|acougue|pizza|burguer|bar|lanche|cafe|alimento|hortifruti/.test(text)) return "Alimentação";
            if (/uber|99app|posto|gasolina|etanol|combustivel|estacionamento|pedagio|auto/.test(text)) return "Transporte";
            if (/enel|copel|sabesp|cemig|light|equatorial|caesb|sanepar|saae|agua|luz|energia/.test(text)) return "Água e luz";
            if (/aluguel|condominio|iptu|reforma|gas/.test(text)) return "Moradia";
            if (/netflix|spotify|prime|amazon|disney|youtube|apple|google|hbo|streaming/.test(text)) return "Assinaturas";
            if (/drogaria|farmacia|consulta|exame|dentista|hospital|medico|remedio|drogasil/.test(text)) return "Saúde";
            if (/faculdade|curso|udemy|livro|escola|mensalidade|educacao/.test(text)) return "Educação";
            if (/cinema|show|ingresso|praia|viagem|hotel|lazer/.test(text)) return "Lazer";
            if (/shopee|mercado livre|shein|zara|roupa|magazine|loja/.test(text)) return "Compras";
            if (/salario|pro labore|remuneracao|adiantamento/.test(text)) return "Salário";
            return "Outros";
        },

        parseOFX(content) {
            const trns = [];
            const regex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
            let match;
            while ((match = regex.exec(content)) !== null) {
                const block = match[1];
                const dateMatch = block.match(/<DTPOSTED>(\d{8})/i);
                const amtMatch = block.match(/<TRNAMT>([^<\r\n]+)/i);
                const memoMatch = block.match(/<(?:MEMO|NAME)>([^<\r\n]+)/i);

                if (amtMatch) {
                    const rawAmt = parseFloat(amtMatch[1].trim().replace(",", "."));
                    const isExpense = rawAmt < 0;
                    const absAmt = Math.abs(rawAmt);
                    const desc = memoMatch ? memoMatch[1].trim() : (isExpense ? "Despesa Bancária" : "Depósito Bancário");
                    let dateStr = (typeof todayISO === "function") ? todayISO() : new Date().toISOString().slice(0, 10);
                    if (dateMatch) {
                        const rawD = dateMatch[1];
                        dateStr = `${rawD.slice(0, 4)}-${rawD.slice(4, 6)}-${rawD.slice(6, 8)}`;
                    }
                    trns.push({
                        id: "ofx_" + Math.random().toString(36).slice(2, 9),
                        type: isExpense ? "despesa" : "receita",
                        description: desc,
                        amount: absAmt,
                        category: MFAutomation.suggestCategory(desc),
                        date: dateStr,
                        selected: true
                    });
                }
            }
            return trns;
        },

        parseCSV(content) {
            const lines = content.split(/\r?\n/).filter(l => l.trim().length > 0);
            if (lines.length < 2) return [];

            const trns = [];
            const sep = lines[0].includes(";") ? ";" : ",";

            for (let i = 1; i < lines.length; i++) {
                const cols = lines[i].split(sep).map(c => c.trim().replace(/^["']|["']$/g, ""));
                if (cols.length < 2) continue;

                let dateStr = cols.find(c => /^\d{2}[\/\-]\d{2}[\/\-]\d{4}$/.test(c) || /^\d{4}[\/\-]\d{2}[\/\-]\d{2}$/.test(c));
                if (dateStr) {
                    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
                        const p = dateStr.split("/");
                        dateStr = `${p[2]}-${p[1]}-${p[0]}`;
                    }
                } else {
                    dateStr = (typeof todayISO === "function") ? todayISO() : new Date().toISOString().slice(0, 10);
                }

                let valNum = 0;
                let valIndex = -1;
                for (let j = cols.length - 1; j >= 0; j--) {
                    const cleaned = cols[j].replace("R$", "").replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
                    const num = parseFloat(cleaned);
                    if (!isNaN(num) && num !== 0) {
                        valNum = num;
                        valIndex = j;
                        break;
                    }
                }

                if (valNum === 0) continue;

                let desc = cols.find((c, idx) => idx !== valIndex && c !== dateStr && c.length > 2) || "Lançamento Importado";
                const isExpense = valNum < 0;
                const absAmt = Math.abs(valNum);

                trns.push({
                    id: "csv_" + Math.random().toString(36).slice(2, 9),
                    type: isExpense ? "despesa" : "receita",
                    description: desc,
                    amount: absAmt,
                    category: MFAutomation.suggestCategory(desc),
                    date: dateStr,
                    selected: true
                });
            }
            return trns;
        }
    };

    window.MFAutomation = MFAutomation;

    /* ============================================================
       RADAR DE SALDO FUTURO & TERMÔMETRO DIÁRIO (PROJEÇÃO)
       ============================================================ */
    const MFProjections = {
        getDailyDisposable() {
            if (!data) return { amount: 0, status: "safe", daysLeft: 1 };
            const now = new Date();
            const year = now.getFullYear();
            const month = now.getMonth();
            const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
            const currentDay = now.getDate();
            const daysLeft = Math.max(1, totalDaysInMonth - currentDay + 1);

            const curM = (typeof todayISO === "function") ? todayISO().slice(0, 7) : new Date().toISOString().slice(0, 7);
            const totals = (typeof getMonthlySummary === "function") ? getMonthlySummary(curM) : { balance: 0, income: 0, expenses: 0 };

            // Contas fixas restantes a pagar no mês
            const pendingBills = (data.recurringBills || [])
                .filter(b => !(b.paidMonths || []).includes(curM))
                .reduce((acc, b) => acc + Number(b.amount || 0), 0);

            // Saldo líquido livre para os dias restantes
            const freeBalance = Math.max(0, totals.balance - pendingBills);
            const daily = Math.round((freeBalance / daysLeft) * 100) / 100;

            let status = "safe";
            if (daily <= 0) status = "danger";
            else if (daily < 30) status = "warning";

            return { amount: daily, status, daysLeft, freeBalance, pendingBills };
        },

        getRadarProjection() {
            const curM = (typeof todayISO === "function") ? todayISO().slice(0, 7) : new Date().toISOString().slice(0, 7);
            const totals = (typeof getMonthlySummary === "function") ? getMonthlySummary(curM) : { balance: 0, income: 0, expenses: 0 };
            const baseSalary = data.salaryConfig && Number(data.salaryConfig.amount) ? Number(data.salaryConfig.amount) : totals.income;
            const monthlyFixedBills = (data.recurringBills || []).reduce((acc, b) => acc + Number(b.amount || 0), 0);
            const estimatedAvgExpense = Math.max(monthlyFixedBills, totals.expenses || totals.expense || 0);
            const netMonthlyFlow = baseSalary - estimatedAvgExpense;

            const curBalance = totals.balance;
            const proj30 = Math.round(curBalance + netMonthlyFlow);
            const proj60 = Math.round(curBalance + netMonthlyFlow * 2);
            const proj90 = Math.round(curBalance + netMonthlyFlow * 3);

            return {
                current: curBalance,
                d30: proj30,
                d60: proj60,
                d90: proj90,
                netMonthlyFlow
            };
        },

        renderDashboardWidgets() {
            const thermoEl = document.getElementById("dailyBudgetThermometerCard");
            if (thermoEl) {
                const disp = this.getDailyDisposable();
                const amtStr = (typeof money === "function") ? money(disp.amount) : `R$ ${disp.amount.toFixed(2)}`;
                thermoEl.innerHTML = `
                    <div class="thermometer-card-inner status-${disp.status}">
                        <div class="thermometer-icon-box">🌡️</div>
                        <div class="thermometer-info">
                            <span class="thermometer-label">DISPONÍVEL PARA GASTAR HOJE</span>
                            <div class="thermometer-value-row">
                                <strong class="thermometer-val">${amtStr}</strong>
                                <span class="thermometer-tag">${disp.status === "safe" ? "Confortável" : disp.status === "warning" ? "Atenção" : "Esgotado"}</span>
                            </div>
                            <span class="thermometer-sub">Restam ${disp.daysLeft} dias neste mês após reservar ${money ? money(disp.pendingBills) : "R$ " + disp.pendingBills} para contas fixas.</span>
                        </div>
                    </div>
                `;
            }

            const radarEl = document.getElementById("futureRadarCard");
            if (radarEl) {
                const radar = this.getRadarProjection();
                radarEl.innerHTML = `
                    <div class="radar-card-inner">
                        <div class="radar-header">
                            <div class="radar-title-box">
                                <span class="radar-icon">🔮</span>
                                <div>
                                    <h3 class="radar-title">Radar de Saldo Futuro</h3>
                                    <p class="radar-subtitle">Projeção estimada mantendo seu ritmo atual de receitas e custos fixos.</p>
                                </div>
                            </div>
                            <span class="radar-trend-badge ${radar.netMonthlyFlow >= 0 ? 'positive' : 'negative'}">
                                ${radar.netMonthlyFlow >= 0 ? '📈 Tendência Positiva' : '📉 Atenção aos Gastos'}
                            </span>
                        </div>
                        <div class="radar-grid">
                            <div class="radar-col">
                                <span class="radar-step-lbl">Em 30 dias</span>
                                <strong class="radar-step-val ${radar.d30 >= 0 ? 'income-text' : 'expense-text'}">${money ? money(radar.d30) : 'R$ ' + radar.d30}</strong>
                            </div>
                            <div class="radar-divider"></div>
                            <div class="radar-col">
                                <span class="radar-step-lbl">Em 60 dias</span>
                                <strong class="radar-step-val ${radar.d60 >= 0 ? 'income-text' : 'expense-text'}">${money ? money(radar.d60) : 'R$ ' + radar.d60}</strong>
                            </div>
                            <div class="radar-divider"></div>
                            <div class="radar-col">
                                <span class="radar-step-lbl">Em 90 dias</span>
                                <strong class="radar-step-val ${radar.d90 >= 0 ? 'income-text' : 'expense-text'}">${money ? money(radar.d90) : 'R$ ' + radar.d90}</strong>
                            </div>
                        </div>
                    </div>
                `;
            }
        }
    };

    window.MFProjections = MFProjections;

    /* ============================================================
       FINANÇAS COMPARTILHADAS & ACERTO DE CONTAS (MODO CASAL)
       ============================================================ */
    const MFFinanceSplit = {
        calculateSplit(monthStr) {
            if (!data) return { totalShared: 0, myShare: 0, partnerShare: 0, balance: 0 };
            const m = monthStr || ((typeof selectedMonth === "function") ? selectedMonth() : new Date().toISOString().slice(0, 7));
            const txs = (data.transactions || []).filter(t => t.date && t.date.startsWith(m) && t.type === "despesa");

            let paidByMeShared = 0;
            let paidByPartner = 0;

            txs.forEach(t => {
                const amt = Number(t.amount || 0);
                if (t.splitType === "shared_50") {
                    paidByMeShared += amt;
                } else if (t.splitType === "partner") {
                    paidByPartner += amt;
                }
            });

            const totalShared = paidByMeShared + paidByPartner;
            const fairHalf = totalShared / 2;
            const balance = paidByMeShared - fairHalf; // se positivo, parceiro deve me transferir; se negativo, eu devo transferir

            return {
                totalShared,
                paidByMe: paidByMeShared,
                paidByPartner,
                fairHalf,
                balance
            };
        },

        renderSplitWidget(containerId) {
            const el = document.getElementById(containerId || "financeSplitCard");
            if (!el) return;

            const split = this.calculateSplit();
            if (split.totalShared === 0) {
                el.innerHTML = `
                    <div class="split-empty-card">
                        <span class="split-empty-icon">👥</span>
                        <p>Nenhuma despesa compartilhada registrada neste mês. Ao lançar uma despesa, selecione "Compartilhado (50%)" para calcular o acerto automaticamente.</p>
                    </div>
                `;
                return;
            }

            const isPartnerDebtor = split.balance > 0;
            const absBal = Math.abs(split.balance);
            const balStr = (typeof money === "function") ? money(absBal) : `R$ ${absBal.toFixed(2)}`;

            el.innerHTML = `
                <div class="split-card-inner">
                    <div class="split-header">
                        <span class="split-icon">👥</span>
                        <div>
                            <h3 class="split-title">Acerto de Contas da Casa</h3>
                            <p class="split-desc">Divisão equilibrada 50/50 das despesas compartilhadas deste mês.</p>
                        </div>
                    </div>
                    <div class="split-summary-row">
                        <div class="split-box">
                            <span>Total compartilhado</span>
                            <strong>${money ? money(split.totalShared) : 'R$ ' + split.totalShared}</strong>
                        </div>
                        <div class="split-box">
                            <span>Sua parte (50%)</span>
                            <strong>${money ? money(split.fairHalf) : 'R$ ' + split.fairHalf}</strong>
                        </div>
                        <div class="split-box ${isPartnerDebtor ? 'highlight-income' : 'highlight-expense'}">
                            <span>${isPartnerDebtor ? 'A receber do parceiro(a)' : 'A transferir para parceiro(a)'}</span>
                            <strong>${balStr}</strong>
                        </div>
                    </div>
                </div>
            `;
        }
    };

    window.MFFinanceSplit = MFFinanceSplit;

    /* ============================================================
       SEGURANÇA & PIN COM HASH SHA-256 E BLOQUEIO DE TENTATIVAS
       ============================================================ */
    async function hashPinWithSalt(pin, salt) {
        const enc = new TextEncoder();
        const data = enc.encode(`${salt}:${pin}`);
        if (window.crypto && window.crypto.subtle) {
            const buf = await window.crypto.subtle.digest("SHA-256", data);
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
        }
        // Fallback determinístico caso crypto.subtle não esteja disponível (ex.: file://)
        let h = 2166136261;
        for (let i = 0; i < data.length; i++) {
            h ^= data[i];
            h = Math.imul(h, 16777619);
        }
        return "fnv_" + (h >>> 0).toString(16);
    }

    function generatePinSalt() {
        if (window.crypto && window.crypto.getRandomValues) {
            const arr = new Uint8Array(16);
            window.crypto.getRandomValues(arr);
            return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
        }
        return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }

    const MFSecurity = {
        isLockEnabled() {
            return localStorage.getItem("meuFinanceiro_app_lock_enabled") === "true";
        },

        async setLockEnabled(enabled, pin) {
            if (enabled) {
                localStorage.setItem("meuFinanceiro_app_lock_enabled", "true");
                if (pin && String(pin).trim().length >= 4) {
                    const salt = generatePinSalt();
                    const hash = await hashPinWithSalt(String(pin).trim(), salt);
                    localStorage.setItem("meuFinanceiro_app_lock_pin_salt", salt);
                    localStorage.setItem("meuFinanceiro_app_lock_pin_hash", hash);
                    localStorage.removeItem("meuFinanceiro_app_lock_pin");
                }
                if (window.MFAchievements) window.MFAchievements.check();
            } else {
                localStorage.removeItem("meuFinanceiro_app_lock_enabled");
                localStorage.removeItem("meuFinanceiro_app_lock_attempts");
                localStorage.removeItem("meuFinanceiro_app_lock_locked_until");
            }
        },

        async verifyPin(inputPin) {
            const clean = String(inputPin || "").trim();
            if (!clean) return false;
            const savedHash = localStorage.getItem("meuFinanceiro_app_lock_pin_hash");
            const savedSalt = localStorage.getItem("meuFinanceiro_app_lock_pin_salt");
            if (savedHash && savedSalt) {
                const candidate = await hashPinWithSalt(clean, savedSalt);
                return candidate === savedHash;
            }
            // Migração única de PIN legado em texto puro, se existir
            const legacyPin = localStorage.getItem("meuFinanceiro_app_lock_pin");
            if (legacyPin && clean === legacyPin) {
                await this.setLockEnabled(true, clean);
                return true;
            }
            return false;
        },

        checkAppLock() {
            if (!this.isLockEnabled()) return;
            if (sessionStorage.getItem("meuFinanceiro_unlocked_this_session") === "true") return;

            let overlay = document.getElementById("appLockOverlay");
            if (!overlay) {
                overlay = document.createElement("div");
                overlay.id = "appLockOverlay";
                overlay.className = "app-lock-overlay";
                overlay.setAttribute("role", "dialog");
                overlay.setAttribute("aria-modal", "true");
                overlay.setAttribute("aria-label", "BrilhaCash Bloqueado");
                overlay.innerHTML = `
                    <div class="app-lock-card">
                        <div class="app-lock-icon" aria-hidden="true">🔐</div>
                        <h2>BrilhaCash Bloqueado</h2>
                        <p>Digite seu PIN de segurança para desbloquear.</p>
                        <input type="password" id="appLockOverlayPinInput" maxlength="8" inputmode="numeric" autocomplete="off" placeholder="Digite seu PIN" class="app-lock-pin-input" autofocus>
                        <button type="button" id="btnUnlockApp" class="button button-primary" style="width: 100%; margin-top: 14px;">Desbloquear</button>
                    </div>
                `;
                document.body.appendChild(overlay);

                const pinInput = overlay.querySelector("#appLockOverlayPinInput");
                const btnUnlock = overlay.querySelector("#btnUnlockApp");

                const attemptUnlock = async () => {
                    const now = Date.now();
                    const lockedUntil = Number(localStorage.getItem("meuFinanceiro_app_lock_locked_until") || "0");
                    if (lockedUntil > now) {
                        const secs = Math.ceil((lockedUntil - now) / 1000);
                        if (typeof showToast === "function") showToast(`Muitas tentativas incorretas. Aguarde ${secs}s.`);
                        return;
                    }

                    const ok = await this.verifyPin(pinInput.value);
                    if (ok) {
                        localStorage.removeItem("meuFinanceiro_app_lock_attempts");
                        localStorage.removeItem("meuFinanceiro_app_lock_locked_until");
                        sessionStorage.setItem("meuFinanceiro_unlocked_this_session", "true");
                        overlay.remove();
                        if (typeof showToast === "function") showToast("App desbloqueado com sucesso!");
                    } else {
                        const attempts = Number(localStorage.getItem("meuFinanceiro_app_lock_attempts") || "0") + 1;
                        localStorage.setItem("meuFinanceiro_app_lock_attempts", String(attempts));
                        pinInput.value = "";
                        pinInput.style.borderColor = "#ef4444";
                        if (attempts >= 5) {
                            localStorage.setItem("meuFinanceiro_app_lock_locked_until", String(Date.now() + 30000));
                            localStorage.setItem("meuFinanceiro_app_lock_attempts", "0");
                            if (typeof showToast === "function") showToast("5 tentativas incorretas. Bloqueado por 30 segundos.");
                        } else {
                            if (typeof showToast === "function") showToast(`PIN incorreto (${attempts}/5).`);
                        }
                    }
                };

                btnUnlock.addEventListener("click", attemptUnlock);
                pinInput.addEventListener("keydown", (e) => {
                    if (e.key === "Enter") attemptUnlock();
                });
            }
        }
    };

    window.MFSecurity = MFSecurity;

    // Bloqueio automático por inatividade (10 minutos) quando o PIN está ativado
    (function setupInactivityAutoLock() {
        let timer = null;
        const TIMEOUT_MS = 10 * 60 * 1000;
        const resetTimer = () => {
            if (!MFSecurity.isLockEnabled()) return;
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (MFSecurity.isLockEnabled() && sessionStorage.getItem("meuFinanceiro_unlocked_this_session") === "true") {
                    sessionStorage.removeItem("meuFinanceiro_unlocked_this_session");
                    MFSecurity.checkAppLock();
                }
            }, TIMEOUT_MS);
        };
        ["mousemove", "keydown", "click", "touchstart"].forEach(ev => {
            document.addEventListener(ev, resetTimer, { passive: true });
        });
        resetTimer();
    })();

    function setupSecurityPanelUI() {
        const toggleSwitch = document.getElementById("toggleAppLockSwitch");
        const statusPill = document.getElementById("securityStatusPill");
        const pinBox = document.getElementById("pinConfigBox");
        const pinInput = document.getElementById("appLockPinInput");
        const btnSavePin = document.getElementById("btnSaveAppLockPin");

        if (!toggleSwitch && !statusPill) return;

        const isEnabled = MFSecurity.isLockEnabled();
        if (toggleSwitch) toggleSwitch.checked = isEnabled;
        if (statusPill) {
            statusPill.textContent = isEnabled ? "Ativado ✓" : "Desativado";
            statusPill.className = isEnabled ? "status-pill status-synced" : "status-pill";
        }
        if (pinBox) {
            pinBox.style.display = isEnabled ? "block" : "none";
        }
        if (pinInput) {
            pinInput.value = "";
            pinInput.placeholder = "Digite novo PIN (mín. 4 dígitos)";
        }

        if (toggleSwitch) {
            toggleSwitch.addEventListener("change", async () => {
                const checked = toggleSwitch.checked;
                if (checked) {
                    const typedPin = pinInput ? pinInput.value.trim() : "";
                    const hasExistingHash = !!localStorage.getItem("meuFinanceiro_app_lock_pin_hash");
                    if (!hasExistingHash && typedPin.length < 4) {
                        toggleSwitch.checked = false;
                        if (pinBox) pinBox.style.display = "block";
                        if (pinInput) pinInput.focus();
                        if (typeof showToast === "function") showToast("Defina um PIN de pelo menos 4 dígitos antes de ativar.");
                        return;
                    }
                    await MFSecurity.setLockEnabled(true, typedPin.length >= 4 ? typedPin : null);
                    if (pinInput) pinInput.value = "";
                    if (statusPill) {
                        statusPill.textContent = "Ativado ✓";
                        statusPill.className = "status-pill status-synced";
                    }
                    if (pinBox) pinBox.style.display = "block";
                    if (typeof showToast === "function") showToast("Bloqueio de tela ativado!");
                } else {
                    await MFSecurity.setLockEnabled(false);
                    if (statusPill) {
                        statusPill.textContent = "Desativado";
                        statusPill.className = "status-pill";
                    }
                    if (pinBox) pinBox.style.display = "none";
                    if (typeof showToast === "function") showToast("Bloqueio de tela desativado.");
                }
            });
        }

        if (btnSavePin && pinInput) {
            btnSavePin.addEventListener("click", async () => {
                const val = pinInput.value.trim();
                if (val.length < 4) {
                    if (typeof showToast === "function") showToast("O PIN deve ter no mínimo 4 dígitos.");
                    return;
                }
                await MFSecurity.setLockEnabled(true, val);
                pinInput.value = "";
                if (typeof showToast === "function") showToast("Novo PIN salvo com hash seguro! 🔒");
            });
        }
    }

    /* ============================================================
       NOTIFICAÇÕES DO PWA (TESTE E CONSENTIMENTO TRANSPARENTE)
       ============================================================ */
    function setupNotificationTest() {
        const btnTest = document.getElementById("btnTestNotification");
        const statusPill = document.getElementById("notificationStatusPill");
        const hintText = document.getElementById("notificationHintText");
        const explainerModal = document.getElementById("notificationExplainerModal");
        const blockedModal = document.getElementById("notificationBlockedModal");

        if (!btnTest && !statusPill) return;

        function getStatus() {
            if (!("Notification" in window)) {
                return "unsupported";
            }
            return Notification.permission; // "default", "granted", "denied"
        }

        function updateUI() {
            const status = getStatus();
            if (!statusPill) return;

            statusPill.className = "status-pill";

            if (status === "unsupported") {
                statusPill.textContent = "Não suportado";
                statusPill.classList.add("status-notification-unsupported");
                if (hintText) hintText.textContent = "Este navegador não suporta a Notification API nativa.";
            } else if (status === "granted") {
                statusPill.textContent = "● Notificações ativadas";
                statusPill.classList.add("status-notification-granted");
                if (hintText) hintText.textContent = "Permissão concedida. Clique em 'Testar notificação' para emitir um alerta teste.";
            } else if (status === "denied") {
                statusPill.textContent = "● Bloqueadas no navegador";
                statusPill.classList.add("status-notification-denied");
                if (hintText) hintText.textContent = "Permissão bloqueada nas configurações do site no navegador.";
            } else {
                statusPill.textContent = "● Não solicitada";
                statusPill.classList.add("status-notification-default");
                if (hintText) hintText.textContent = "Nenhuma permissão é solicitada automaticamente ao navegar.";
            }
        }

        async function fireTestNotification() {
            const title = "BrilhaCash • Lembrete de Teste 🔔";
            const options = {
                body: "Sua notificação de teste está funcionando perfeitamente! Você receberá alertas de contas e vencimentos aqui.",
                icon: "icons/icon-192.png",
                badge: "icons/icon-192.png",
                tag: "brilhacash-test",
                vibrate: [200, 100, 200],
                data: { url: "./index.html" }
            };

            let sent = false;

            // 1. Prioriza Service Worker Registration (padrão PWA para Android e Desktop)
            if ("serviceWorker" in navigator) {
                try {
                    const reg = await navigator.serviceWorker.ready;
                    if (reg && typeof reg.showNotification === "function") {
                        await reg.showNotification(title, options);
                        sent = true;
                    }
                } catch (err) {
                    console.warn("Falha via Service Worker, tentando fallback nativo:", err);
                }
            }

            // 2. Fallback para Notification nativa caso Service Worker não responda
            if (!sent && typeof Notification === "function") {
                try {
                    new Notification(title, options);
                    sent = true;
                } catch (err) {
                    console.warn("Falha via new Notification:", err);
                }
            }

            // 3. Feedback visual (Toast no próprio app)
            if (typeof showToast === "function") {
                showToast("🔔 Notificação enviada com sucesso ao seu aparelho!");
            }

            // Registra na trilha de auditoria
            if (window.ActivityLogger && typeof window.ActivityLogger.log === "function") {
                window.ActivityLogger.log(
                    window.ActivityLogger.CATEGORIES.SETTINGS,
                    "Teste de notificação emitido com sucesso",
                    { method: sent ? "native" : "toast", timestamp: new Date().toISOString() }
                );
            }
        }

        function showVisualFallback(message) {
            if (typeof showToast === "function") {
                showToast(message || "🔔 Alerta de teste do BrilhaCash!");
            }
        }

        function openExplainerModal() {
            if (!explainerModal) return;
            explainerModal.classList.add("is-open");
            explainerModal.setAttribute("aria-hidden", "false");
        }

        function closeExplainerModal() {
            if (!explainerModal) return;
            explainerModal.classList.remove("is-open");
            explainerModal.setAttribute("aria-hidden", "true");
        }

        function openBlockedModal() {
            if (!blockedModal) return;
            blockedModal.classList.add("is-open");
            blockedModal.setAttribute("aria-hidden", "false");
        }

        function closeBlockedModal() {
            if (!blockedModal) return;
            blockedModal.classList.remove("is-open");
            blockedModal.setAttribute("aria-hidden", "true");
        }

        const explainerClose = document.getElementById("notificationExplainerClose");
        const explainerCancel = document.getElementById("notificationExplainerCancel");
        const explainerConfirm = document.getElementById("notificationExplainerConfirm");

        if (explainerClose) explainerClose.addEventListener("click", closeExplainerModal);
        if (explainerCancel) explainerCancel.addEventListener("click", closeExplainerModal);

        if (explainerConfirm) {
            explainerConfirm.addEventListener("click", async () => {
                closeExplainerModal();
                try {
                    const permission = await Notification.requestPermission();
                    updateUI();
                    if (permission === "granted") {
                        await fireTestNotification();
                    } else if (permission === "denied") {
                        openBlockedModal();
                    }
                } catch (err) {
                    console.error("Erro ao solicitar permissão de notificação:", err);
                    showVisualFallback("Não foi possível solicitar a permissão nativa. Notificação em tela acionada.");
                }
            });
        }

        const blockedClose = document.getElementById("notificationBlockedClose");
        const blockedOk = document.getElementById("notificationBlockedOk");

        if (blockedClose) blockedClose.addEventListener("click", closeBlockedModal);
        if (blockedOk) blockedOk.addEventListener("click", closeBlockedModal);

        if (btnTest) {
            btnTest.addEventListener("click", async () => {
                const status = getStatus();

                if (status === "unsupported") {
                    showVisualFallback("💡 Seu navegador não suporta notificações nativas. Exibindo alerta de demonstração visual.");
                    return;
                }

                if (status === "denied") {
                    openBlockedModal();
                    return;
                }

                if (status === "default") {
                    openExplainerModal();
                    return;
                }

                if (status === "granted") {
                    await fireTestNotification();
                }
            });
        }

        // Configuração das Preferências de Notificações
        function setupNotificationPreferences() {
            const prefBillsDue = document.getElementById("prefNotifBillsDue");
            const prefBillsPaid = document.getElementById("prefNotifBillsPaid");
            const prefNewTransactions = document.getElementById("prefNotifNewTransactions");
            const prefSalary = document.getElementById("prefNotifSalary");
            const prefBudgetLimit = document.getElementById("prefNotifBudgetLimit");
            const prefMotivational = document.getElementById("prefNotifMotivational");

            if (!prefBillsDue && !prefBillsPaid) return;

            const prefs = MFNotifications.getPreferences();

            if (prefBillsDue) prefBillsDue.checked = Boolean(prefs.billsDue);
            if (prefBillsPaid) prefBillsPaid.checked = Boolean(prefs.billsPaid);
            if (prefNewTransactions) prefNewTransactions.checked = Boolean(prefs.newTransactions);
            if (prefSalary) prefSalary.checked = Boolean(prefs.salary);
            if (prefBudgetLimit) prefBudgetLimit.checked = Boolean(prefs.budgetLimit);
            if (prefMotivational) prefMotivational.checked = prefs.motivational !== false;

            function updatePrefs() {
                const updated = {
                    billsDue: prefBillsDue ? prefBillsDue.checked : true,
                    billsPaid: prefBillsPaid ? prefBillsPaid.checked : true,
                    newTransactions: prefNewTransactions ? prefNewTransactions.checked : true,
                    salary: prefSalary ? prefSalary.checked : true,
                    budgetLimit: prefBudgetLimit ? prefBudgetLimit.checked : true,
                    motivational: prefMotivational ? prefMotivational.checked : true
                };
                MFNotifications.savePreferences(updated);
                if (typeof showToast === "function") {
                    showToast("Preferência de notificação salva!");
                }
            }

            [prefBillsDue, prefBillsPaid, prefNewTransactions, prefSalary, prefBudgetLimit, prefMotivational].forEach(input => {
                if (input) input.addEventListener("change", updatePrefs);
            });
        }

        setupNotificationPreferences();

        // Atualiza a interface sem jamais solicitar permissão automaticamente
        updateUI();
    }

    setupServiceWorker();
    setupPwaInstall();
    setupNotificationTest();
    setupRegionalSettings();
    setupDeviceAndCloudSettings();
    setupActivityAuditPanel();
    setupNavigation();
    setupMobileMenu();
    setupSidebarToggle();
    setupPrivacyMode();
    setupCategoryPicker();
    setupSplitTypePicker();
    setupDatePicker();
    setupTimePickers();
    setupAgenda();
    setupHistoricalReports();
    setupRecurringBills();
    setupTransactionsPage();
    setupReports();
    setupIndexChartControls();
    setupDashboardCustomization();
    setupRepeatPlanning();
    if (typeof setupCustomGoals === "function") setupCustomGoals();
    setupDemoBanner();
    setupWelcomeTutorial();
    setupAchievementsPage();
    setupAutomationModals();
    setupSecurityPanelUI();
    if (window.MFSecurity && typeof window.MFSecurity.checkAppLock === "function") {
        window.MFSecurity.checkAppLock();
    }
    renderAll();

    // Verificação de conquistas e contas para notificações inteligentes
    setTimeout(() => {
        if (window.MFAchievements && typeof window.MFAchievements.check === "function") {
            window.MFAchievements.check();
        }
        if (window.MFNotifications) {
            if (typeof window.MFNotifications.checkBillsDue === "function") window.MFNotifications.checkBillsDue();
            if (typeof window.MFNotifications.checkSalaryDay === "function") window.MFNotifications.checkSalaryDay();
            if (typeof window.MFNotifications.checkAllCustomGoals === "function") window.MFNotifications.checkAllCustomGoals();
            if (typeof window.MFNotifications.checkMotivationalNotification === "function") {
                window.MFNotifications.checkMotivationalNotification(false);
                setInterval(() => window.MFNotifications.checkMotivationalNotification(false), 15 * 60 * 1000);
            }
        }
    }, 1500);

    // Se a página de lançamentos recebeu um ID para edição via query string (?edit=...)
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get("edit");
    if (editId) {
        editTransaction(editId);
    }
}

function setupReports() {
    setupReportPeriodPicker();

    document.querySelectorAll(".report-filter-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const filter = btn.dataset.reportFilter || "all";
            setReportFilter(filter);
        });
    });

    const topbarNewRecurringBtn = $("#topbarNewRecurringBtn");
    if (topbarNewRecurringBtn) {
        topbarNewRecurringBtn.addEventListener("click", () => {
            const form = $("#recurringForm");
            if (form) {
                form.classList.remove("hidden");
                const nameInput = $("#recurringName");
                if (nameInput) nameInput.focus();
            }
        });
    }
}

/* ============================================================
   TELA DE CONQUISTAS GAMIFICADAS (conquistas.html)
   ============================================================ */
function setupAchievementsPage() {
    const pageContainer = document.getElementById("achievementsPageContainer");
    if (!pageContainer) return;

    if (!window.MFAchievements) return;

    let currentFilter = "all";
    let currentLevelFilter = "all";

    function render() {
        const state = window.MFAchievements.getState();
        const levelData = window.MFAchievements.getLevel(state.totalXP);
        const streak = state.streak || window.MFAchievements.getStreak();
        const defs = window.MFAchievements.definitions;

        // Atualiza Hero e Barra de Nível
        const levelBadge = document.getElementById("achCurrentLevelBadge");
        if (levelBadge) levelBadge.textContent = levelData.level;

        const levelTitle = document.getElementById("achCurrentLevelTitle");
        if (levelTitle) levelTitle.textContent = levelData.title;

        const levelXpText = document.getElementById("achCurrentXpText");
        if (levelXpText) {
            levelXpText.textContent = `${levelData.xp} XP Totais (${levelData.levelXP}/${levelData.neededXP} XP para o Nível ${levelData.level + 1})`;
        }

        const levelBar = document.getElementById("achLevelProgressBar");
        if (levelBar) {
            levelBar.style.width = `${levelData.pct}%`;
        }

        const levelXpTag = document.getElementById("achCurrentXpTag");
        if (levelXpTag) {
            levelXpTag.textContent = `Nível ${levelData.level}`;
        }

        const streakVal = document.getElementById("achStreakValue");
        if (streakVal) {
            streakVal.textContent = `${streak} ${streak === 1 ? "dia" : "dias"}`;
        }

        const totalUnlocked = Object.keys(state.unlocked || {}).length;
        const totalCount = defs.length;
        const totalPct = Math.round((totalUnlocked / totalCount) * 100);

        const countText = document.getElementById("achCountText");
        if (countText) {
            countText.textContent = `${totalUnlocked}/${totalCount} (${totalPct}%)`;
        }

        // Renderiza Grid de Conquistas Organizado por Nível
        const grid = document.getElementById("achievementsGrid");
        if (!grid) return;

        const filteredDefs = defs.filter(d => {
            const matchCat = currentFilter === "all" || d.category === currentFilter;
            const matchLevel = currentLevelFilter === "all" || (d.tier || "common") === currentLevelFilter;
            return matchCat && matchLevel;
        });

        const tierDisplayNames = {
            common: "Nível 1 • Fácil",
            rare: "Nível 2 • Médio",
            epic: "Nível 3 • Difícil",
            legendary: "Nível 4 • Lendário"
        };

        const levelGroups = [
            { tier: "common", title: "Nível 1 — Fácil (Iniciante)", badge: "🟢 Bronze", desc: "Primeiros passos rápidos para organizar suas finanças." },
            { tier: "rare", title: "Nível 2 — Médio (Intermediário)", badge: "🔵 Prata", desc: "Hábitos consistentes, economia e automação inteligente." },
            { tier: "epic", title: "Nível 3 — Difícil (Avançado)", badge: "🟣 Ouro", desc: "Metas exigentes, alta taxa de poupança e disciplina contínua." },
            { tier: "legendary", title: "Nível 4 — Lendário (Mestre)", badge: "🟡 Diamante", desc: "Conquistas raras de longo prazo e independência financeira." }
        ];

        const renderCard = (ach) => {
            const isUnlocked = Boolean(state.unlocked && state.unlocked[ach.id]);
            const unlockedData = state.unlocked ? state.unlocked[ach.id] : null;
            const unlockedDateStr = unlockedData ? new Date(unlockedData.unlockedAt).toLocaleDateString("pt-BR") : "";
            const tierName = tierDisplayNames[ach.tier] || "Nível 1 • Fácil";

            return `
                <div class="achievement-card tier-${ach.tier || "common"} ${isUnlocked ? "unlocked" : "locked"}" data-id="${ach.id}">
                    <div class="ach-card-top">
                        <div class="ach-icon-frame">
                            <span class="ach-icon">${ach.icon}</span>
                            ${isUnlocked ? `<span class="ach-check-badge" title="Concluída">✓</span>` : `<span class="ach-lock-badge" title="Bloqueada">🔒</span>`}
                        </div>
                        <div class="ach-tags-group">
                            <span class="ach-tier-badge tier-${ach.tier || "common"}">${tierName}</span>
                            <span class="ach-category-tag">${ach.categoryName}</span>
                        </div>
                    </div>
                    <div class="ach-card-body">
                        <h4 class="ach-title">${escapeHTML(ach.title)}</h4>
                        <p class="ach-desc">${escapeHTML(ach.desc)}</p>
                    </div>
                    <div class="ach-card-footer">
                        <span class="ach-xp-tag">+${ach.xp} XP</span>
                        <span class="ach-status-tag ${isUnlocked ? "status-unlocked" : "status-locked"}">${isUnlocked ? `✓ Conquistada (${unlockedDateStr})` : `🔒 Em progresso`}</span>
                    </div>
                </div>
            `;
        };

        const sectionsHtml = levelGroups
            .filter(g => currentLevelFilter === "all" || g.tier === currentLevelFilter)
            .map(group => {
                const groupItems = filteredDefs.filter(d => (d.tier || "common") === group.tier);
                if (groupItems.length === 0) return "";
                const groupUnlockedCount = groupItems.filter(d => Boolean(state.unlocked && state.unlocked[d.id])).length;

                return `
                    <section class="ach-level-section level-${group.tier}">
                        <div class="ach-level-section-header">
                            <div class="ach-level-section-title-group">
                                <span class="ach-level-pill tier-${group.tier}">${group.badge}</span>
                                <div>
                                    <h3>${group.title}</h3>
                                    <p>${group.desc}</p>
                                </div>
                            </div>
                            <span class="ach-level-progress-pill">${groupUnlockedCount}/${groupItems.length} concluídas</span>
                        </div>
                        <div class="ach-level-cards-grid">
                            ${groupItems.map(renderCard).join("")}
                        </div>
                    </section>
                `;
            })
            .filter(Boolean)
            .join("");

        grid.innerHTML = sectionsHtml || `<div class="empty-state">Nenhuma conquista encontrada para esta combinação de nível e categoria.</div>`;
    }

    // Filtros por nível de dificuldade
    document.querySelectorAll(".ach-level-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".ach-level-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentLevelFilter = btn.dataset.achLevel || "all";
            // Rolagem horizontal invisível suave (mouse wheel + drag) nas barras de categoria e nível
    document.querySelectorAll(".ach-categories-bar, .ach-levels-bar").forEach(bar => {
        bar.addEventListener("wheel", (e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                bar.scrollLeft += e.deltaY;
            }
        }, { passive: false });

        let isDown = false;
        let startX = 0;
        let scrollStart = 0;
        bar.addEventListener("mousedown", (e) => {
            isDown = true;
            startX = e.pageX - bar.offsetLeft;
            scrollStart = bar.scrollLeft;
        });
        bar.addEventListener("mouseleave", () => { isDown = false; });
        bar.addEventListener("mouseup", () => { isDown = false; });
        bar.addEventListener("mousemove", (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - bar.offsetLeft;
            bar.scrollLeft = scrollStart - (x - startX) * 1.4;
        });
    });

    render();
        });
    });

    // Filtros por categoria
    document.querySelectorAll(".ach-filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".ach-filter-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentFilter = btn.dataset.achFilter || "all";
            // Rolagem horizontal invisível suave (mouse wheel + drag) nas barras de categoria e nível
    document.querySelectorAll(".ach-categories-bar, .ach-levels-bar").forEach(bar => {
        bar.addEventListener("wheel", (e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                bar.scrollLeft += e.deltaY;
            }
        }, { passive: false });

        let isDown = false;
        let startX = 0;
        let scrollStart = 0;
        bar.addEventListener("mousedown", (e) => {
            isDown = true;
            startX = e.pageX - bar.offsetLeft;
            scrollStart = bar.scrollLeft;
        });
        bar.addEventListener("mouseleave", () => { isDown = false; });
        bar.addEventListener("mouseup", () => { isDown = false; });
        bar.addEventListener("mousemove", (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - bar.offsetLeft;
            bar.scrollLeft = scrollStart - (x - startX) * 1.4;
        });
    });

    render();
        });
    });

    // Rolagem horizontal invisível suave (mouse wheel + drag) nas barras de categoria e nível
    document.querySelectorAll(".ach-categories-bar, .ach-levels-bar").forEach(bar => {
        bar.addEventListener("wheel", (e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                bar.scrollLeft += e.deltaY;
            }
        }, { passive: false });

        let isDown = false;
        let startX = 0;
        let scrollStart = 0;
        bar.addEventListener("mousedown", (e) => {
            isDown = true;
            startX = e.pageX - bar.offsetLeft;
            scrollStart = bar.scrollLeft;
        });
        bar.addEventListener("mouseleave", () => { isDown = false; });
        bar.addEventListener("mouseup", () => { isDown = false; });
        bar.addEventListener("mousemove", (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - bar.offsetLeft;
            bar.scrollLeft = scrollStart - (x - startX) * 1.4;
        });
    });

    render();

    window.addEventListener("mf:achievement-unlocked", () => {
        // Rolagem horizontal invisível suave (mouse wheel + drag) nas barras de categoria e nível
    document.querySelectorAll(".ach-categories-bar, .ach-levels-bar").forEach(bar => {
        bar.addEventListener("wheel", (e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                bar.scrollLeft += e.deltaY;
            }
        }, { passive: false });

        let isDown = false;
        let startX = 0;
        let scrollStart = 0;
        bar.addEventListener("mousedown", (e) => {
            isDown = true;
            startX = e.pageX - bar.offsetLeft;
            scrollStart = bar.scrollLeft;
        });
        bar.addEventListener("mouseleave", () => { isDown = false; });
        bar.addEventListener("mouseup", () => { isDown = false; });
        bar.addEventListener("mousemove", (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - bar.offsetLeft;
            bar.scrollLeft = scrollStart - (x - startX) * 1.4;
        });
    });

    render();
    });
}

/* ============================================================
   CONFIGURAÇÃO DOS MODAIS DE AUTOMAÇÃO (OFX / CSV / BOLETO)
   ============================================================ */
function setupAutomationModals() {
    // 1. Decodificador de Boleto
    const boletoModal = document.getElementById("boletoDecoderModal");
    const boletoInput = document.getElementById("boletoBarcodeText");
    const boletoBtnDec = document.getElementById("btnExecuteBoletoDecode");
    const boletoResultBox = document.getElementById("boletoDecodeResultBox");
    const boletoBtnApply = document.getElementById("btnApplyBoletoData");

    let currentDecoded = null;
    let targetForm = "transaction";

    const openBoleto = (target = "transaction") => {
        targetForm = target;
        currentDecoded = null;
        if (boletoInput) boletoInput.value = "";
        if (boletoResultBox) boletoResultBox.innerHTML = "";
        if (boletoBtnApply) boletoBtnApply.disabled = true;
        if (boletoModal) boletoModal.classList.add("is-open");
    };

    const closeBoleto = () => {
        if (boletoModal) boletoModal.classList.remove("is-open");
    };

    document.querySelectorAll("#btnOpenBoletoModal, .btn-open-boleto").forEach(b => {
        b.addEventListener("click", () => openBoleto("transaction"));
    });

    const btnBoletoRec = document.getElementById("btnOpenBoletoRecurring");
    if (btnBoletoRec) {
        btnBoletoRec.addEventListener("click", () => openBoleto("recurring"));
    }

    if (boletoModal) {
        const closeBtn = boletoModal.querySelector(".confirm-dialog-close, #btnCancelBoletoModal");
        if (closeBtn) closeBtn.addEventListener("click", closeBoleto);
        boletoModal.addEventListener("click", (e) => {
            if (e.target === boletoModal) closeBoleto();
        });
    }

    if (boletoBtnDec && boletoInput) {
        boletoBtnDec.addEventListener("click", () => {
            const raw = boletoInput.value.trim();
            if (!raw) {
                if (typeof showToast === "function") showToast("Cole a linha digitável do boleto primeiro.");
                return;
            }
            const res = window.MFAutomation.decodeBoleto(raw);
            if (!res.valid) {
                if (typeof showToast === "function") showToast(res.error || "Linha digitável inválida.");
                return;
            }
            currentDecoded = res;
            if (boletoResultBox) {
                const amtStr = res.amount ? (typeof money === "function" ? money(res.amount) : "R$ " + res.amount) : "Não identificado (valor livre)";
                const dueStr = res.dueDate ? (typeof formatDate === "function" ? formatDate(res.dueDate) : res.dueDate) : "Não identificada";
                boletoResultBox.innerHTML = `
                    <div class="boleto-result-card">
                        <div class="boleto-res-item"><span>Emissor / Banco:</span> <strong>${escapeHTML(res.bankName)}</strong></div>
                        <div class="boleto-res-item"><span>Valor do boleto:</span> <strong>${amtStr}</strong></div>
                        <div class="boleto-res-item"><span>Vencimento:</span> <strong>${dueStr}</strong></div>
                    </div>
                `;
            }
            if (boletoBtnApply) boletoBtnApply.disabled = false;
        });
    }

    if (boletoBtnApply) {
        boletoBtnApply.addEventListener("click", () => {
            if (!currentDecoded) return;
            if (targetForm === "recurring") {
                const form = document.getElementById("recurringForm");
                if (form) form.classList.remove("hidden");
                const nameInp = document.getElementById("recurringName");
                if (nameInp) nameInp.value = currentDecoded.bankName || "Boleto";
                const amtInp = document.getElementById("recurringAmount");
                if (amtInp && currentDecoded.amount) amtInp.value = currentDecoded.amount.toFixed(2);
                const dateInp = document.getElementById("recurringDate");
                if (dateInp && currentDecoded.dueDate) dateInp.value = currentDecoded.dueDate;
                if (typeof syncDatePicker === "function") syncDatePicker();
            } else {
                const descInp = document.getElementById("description");
                if (descInp) descInp.value = currentDecoded.bankName || "Boleto";
                const amtInp = document.getElementById("amount");
                if (amtInp && currentDecoded.amount) amtInp.value = currentDecoded.amount.toFixed(2);
                const dateInp = document.getElementById("transactionDate");
                if (dateInp && currentDecoded.dueDate) dateInp.value = currentDecoded.dueDate;
                if (typeof syncDatePicker === "function") syncDatePicker();
            }

            localStorage.setItem("meuFinanceiro_used_barcode", "true");
            if (window.MFAchievements) window.MFAchievements.check();
            closeBoleto();
            if (typeof showToast === "function") showToast("Dados do boleto preenchidos com sucesso! ⚡");
        });
    }

    // 2. Importador de Extrato Bancário (OFX / CSV)
    const extratoModal = document.getElementById("importExtratoModal");
    const fileInput = document.getElementById("extratoFileInput");
    const dropZone = document.getElementById("extratoDropZone");
    const previewList = document.getElementById("extratoPreviewList");
    const btnConfirmImport = document.getElementById("btnConfirmImportExtrato");

    let parsedExtratoItems = [];

    const openExtrato = () => {
        parsedExtratoItems = [];
        if (fileInput) fileInput.value = "";
        if (previewList) previewList.innerHTML = `<p class="extrato-empty-msg">Arraste um arquivo .ofx ou .csv ou clique acima para visualizar os lançamentos.</p>`;
        if (btnConfirmImport) btnConfirmImport.disabled = true;
        if (extratoModal) extratoModal.classList.add("is-open");
    };

    const closeExtrato = () => {
        if (extratoModal) extratoModal.classList.remove("is-open");
    };

    document.querySelectorAll("#btnOpenImportExtrato, .btn-open-extrato").forEach(b => {
        b.addEventListener("click", openExtrato);
    });

    if (extratoModal) {
        const closeBtn = extratoModal.querySelector(".confirm-dialog-close, #btnCancelExtratoModal");
        if (closeBtn) closeBtn.addEventListener("click", closeExtrato);
        extratoModal.addEventListener("click", (e) => {
            if (e.target === extratoModal) closeExtrato();
        });
    }

    const processFile = (file) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target.result;
            const ext = file.name.split(".").pop().toLowerCase();
            let items = [];
            if (ext === "ofx") {
                items = window.MFAutomation.parseOFX(content);
            } else {
                items = window.MFAutomation.parseCSV(content);
            }

            if (!items || items.length === 0) {
                if (typeof showToast === "function") showToast("Nenhuma transação válida encontrada no arquivo.");
                return;
            }

            parsedExtratoItems = items;
            renderExtratoPreview();
            if (btnConfirmImport) btnConfirmImport.disabled = false;
        };
        reader.readAsText(file);
    };

    function renderExtratoPreview() {
        if (!previewList) return;
        previewList.innerHTML = `
            <div class="extrato-table-wrap">
                <table class="extrato-table">
                    <thead>
                        <tr>
                            <th width="36"><input type="checkbox" id="extratoCheckAll" checked></th>
                            <th>Data</th>
                            <th>Descrição</th>
                            <th>Categoria</th>
                            <th>Valor</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${parsedExtratoItems.map((item, idx) => `
                            <tr>
                                <td><input type="checkbox" class="extrato-item-check" data-idx="${idx}" ${item.selected ? 'checked' : ''}></td>
                                <td>${typeof formatDate === 'function' ? formatDate(item.date) : item.date}</td>
                                <td><strong>${escapeHTML(item.description)}</strong></td>
                                <td><span class="category-tag">${item.category}</span></td>
                                <td class="${item.type === 'receita' ? 'income-text' : 'expense-text'}">
                                    ${item.type === 'receita' ? '+' : '-'}${typeof money === 'function' ? money(item.amount) : 'R$ ' + item.amount.toFixed(2)}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

        const checkAll = previewList.querySelector("#extratoCheckAll");
        if (checkAll) {
            checkAll.addEventListener("change", (e) => {
                const checked = e.target.checked;
                parsedExtratoItems.forEach(i => i.selected = checked);
                previewList.querySelectorAll(".extrato-item-check").forEach(c => c.checked = checked);
            });
        }

        previewList.querySelectorAll(".extrato-item-check").forEach(c => {
            c.addEventListener("change", (e) => {
                const idx = parseInt(e.target.dataset.idx, 10);
                if (parsedExtratoItems[idx]) parsedExtratoItems[idx].selected = e.target.checked;
            });
        });
    }

    if (fileInput) {
        fileInput.addEventListener("change", (e) => {
            if (e.target.files && e.target.files[0]) processFile(e.target.files[0]);
        });
    }

    if (dropZone) {
        dropZone.addEventListener("dragover", (e) => {
            e.preventDefault();
            dropZone.classList.add("drag-hover");
        });
        dropZone.addEventListener("dragleave", () => {
            dropZone.classList.remove("drag-hover");
        });
        dropZone.addEventListener("drop", (e) => {
            e.preventDefault();
            dropZone.classList.remove("drag-hover");
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                processFile(e.dataTransfer.files[0]);
            }
        });
    }

    if (btnConfirmImport) {
        btnConfirmImport.addEventListener("click", () => {
            const selectedItems = parsedExtratoItems.filter(i => i.selected);
            if (selectedItems.length === 0) {
                if (typeof showToast === "function") showToast("Selecione pelo menos um lançamento para importar.");
                return;
            }

            selectedItems.forEach(item => {
                data.transactions.push({
                    id: createId(),
                    type: item.type,
                    description: item.description,
                    amount: item.amount,
                    category: item.category,
                    date: item.date,
                    notes: "Importado via Extrato Bancário"
                });
            });

            saveData();
            localStorage.setItem("meuFinanceiro_used_ofx", "true");
            if (window.MFAchievements) window.MFAchievements.check();

            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "transactions",
                    "EXTRATO_IMPORTED",
                    "Extrato bancário importado",
                    `${selectedItems.length} lançamentos adicionados via extrato.`,
                    { count: selectedItems.length }
                );
            }

            closeExtrato();
            renderAll();
            if (typeof showToast === "function") showToast(`${selectedItems.length} lançamentos importados com sucesso! 🎉`);
        });
    }
}

/* =========================================
   CONFIGURAÇÃO DAS CONTAS RECORRENTES
========================================= */

function setupRecurringCategoryPicker() {
    const picker = $("#recurringCategoryPicker");
    const button = $("#recurringCategoryPickerButton");
    const options = $("#recurringCategoryOptions");
    const select = $("#recurringCategory");
    const label = $("#recurringCategoryPickerLabel");
    const customInput = $("#recurringCustomCategory");

    if (!picker || !button || !options || !select || !label || !customInput) {
        return;
    }

    function closeDrawer() {
        picker.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
        const form = $("#recurringForm");
        if (form) form.classList.remove("category-drawer-open");
        const field = picker.closest(".category-field");
        if (field) {
            field.classList.remove("category-drawer-open");
            field.style.zIndex = "";
            field.style.position = "";
        }
        const grid = form ? form.querySelector(".recurring-form-grid") : null;
        if (grid) {
            grid.style.zIndex = "";
            grid.style.pointerEvents = "";
        }
    }

    function openDrawer() {
        // Se o seletor de frequência estiver aberto, fecha antes
        const freqPicker = $("#recurringFrequencyPicker");
        if (freqPicker && freqPicker.classList.contains("open")) {
            freqPicker.classList.remove("open");
            const freqBtn = $("#recurringFrequencyPickerButton");
            if (freqBtn) freqBtn.setAttribute("aria-expanded", "false");
            const form = $("#recurringForm");
            if (form) form.classList.remove("frequency-drawer-open");
            const grid = form ? form.querySelector(".recurring-form-grid") : null;
            if (grid) {
                grid.style.zIndex = "";
                grid.style.position = "";
            }
        }

        picker.classList.add("open");
        button.setAttribute("aria-expanded", "true");
        const form = $("#recurringForm");
        if (form) form.classList.add("category-drawer-open");
        const field = picker.closest(".category-field");
        if (field) {
            field.classList.add("category-drawer-open");
            field.style.zIndex = "100000";
            field.style.position = "relative";
        }
        const grid = form ? form.querySelector(".recurring-form-grid") : null;
        if (grid) {
            grid.style.zIndex = "1";
            grid.style.pointerEvents = "none";
        }
    }

    function sync(val) {
        const option = [...select.options].find((item) => item.value === val);
        const iconEl = $("#recurringCategoryPickerIcon");
        if (option) {
            select.value = val;
            const pureText = option.textContent.replace(/^[\p{Emoji}\s]+/u, "").trim();
            label.textContent = pureText;
            const iconMatch = option.textContent.match(/^[\p{Emoji}\u200d]+/u);
            if (iconEl && iconMatch) iconEl.textContent = iconMatch[0].trim();
        } else {
            select.value = "Outros";
            label.textContent = "Outros";
            if (iconEl) iconEl.textContent = "📦";
            customInput.value = val || "";
        }

        options.querySelectorAll(".category-option").forEach((btn) => {
            const isSelected = btn.dataset.value === select.value;
            btn.classList.toggle("selected", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
        });
    }

    button.addEventListener("click", (e) => {
        e.stopPropagation();
        if (picker.classList.contains("open")) {
            closeDrawer();
        } else {
            openDrawer();
        }
    });

    options.addEventListener("click", (e) => {
        const optBtn = e.target.closest(".category-option");
        if (!optBtn) return;
        select.value = optBtn.dataset.value;
        customInput.value = "";
        sync(select.value);
        closeDrawer();
    });

    document.addEventListener("click", (e) => {
        if (!picker.contains(e.target)) {
            closeDrawer();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeDrawer();
    });

    customInput.addEventListener("input", () => {
        if (customInput.value.trim()) {
            closeDrawer();
        }
    });
}

let syncRecurringFrequencyPicker = null;

function setupRecurringFrequencyPicker() {
    const picker = $("#recurringFrequencyPicker");
    const button = $("#recurringFrequencyPickerButton");
    const options = $("#recurringFrequencyOptions");
    const select = $("#recurringFrequency");
    const label = $("#recurringFrequencyPickerLabel");

    if (!picker || !button || !options || !select || !label) {
        return;
    }

    function closeDrawer() {
        picker.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
        const form = $("#recurringForm");
        if (form) form.classList.remove("frequency-drawer-open");
        const grid = form ? form.querySelector(".recurring-form-grid") : null;
        if (grid) {
            grid.style.zIndex = "";
            grid.style.position = "";
        }
        const catField = form ? form.querySelector(".category-field") : null;
        if (catField) {
            catField.style.zIndex = "";
            catField.style.pointerEvents = "";
        }
    }

    function openDrawer() {
        // Se a categoria estiver aberta, fecha antes
        const catPicker = $("#recurringCategoryPicker");
        if (catPicker && catPicker.classList.contains("open")) {
            catPicker.classList.remove("open");
            const catBtn = $("#recurringCategoryPickerButton");
            if (catBtn) catBtn.setAttribute("aria-expanded", "false");
            const form = $("#recurringForm");
            if (form) form.classList.remove("category-drawer-open");
            const field = catPicker.closest(".category-field");
            if (field) {
                field.classList.remove("category-drawer-open");
                field.style.zIndex = "";
                field.style.position = "";
            }
        }

        picker.classList.add("open");
        button.setAttribute("aria-expanded", "true");
        const form = $("#recurringForm");
        if (form) form.classList.add("frequency-drawer-open");
        const grid = form ? form.querySelector(".recurring-form-grid") : null;
        if (grid) {
            grid.style.zIndex = "100000";
            grid.style.position = "relative";
        }
        const catField = form ? form.querySelector(".category-field") : null;
        if (catField) {
            catField.style.zIndex = "1";
            catField.style.pointerEvents = "none";
        }
    }

    function sync(val) {
        const targetVal = val || select.value || "monthly";
        const iconEl = $("#recurringFrequencyPickerIcon");
        const freqMap = {
            monthly: { icon: "🔄", text: "Mensal" },
            weekly: { icon: "📅", text: "Semanal" },
            biweekly: { icon: "🗓️", text: "Quinzenal" },
            bimonthly: { icon: "⏳", text: "Bimestral" },
            quarterly: { icon: "📈", text: "Trimestral" },
            semiannual: { icon: "📆", text: "Semestral" },
            annual: { icon: "🎯", text: "Anual" }
        };
        const cur = freqMap[targetVal] || freqMap.monthly;
        select.value = targetVal;
        label.textContent = cur.text;
        if (iconEl) iconEl.textContent = cur.icon;

        options.querySelectorAll(".category-option").forEach((btn) => {
            const isSelected = btn.dataset.value === select.value;
            btn.classList.toggle("selected", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
        });
    }

    syncRecurringFrequencyPicker = sync;

    button.addEventListener("click", (e) => {
        e.stopPropagation();
        if (picker.classList.contains("open")) {
            closeDrawer();
        } else {
            openDrawer();
        }
    });

    options.addEventListener("click", (e) => {
        const optBtn = e.target.closest(".category-option");
        if (!optBtn) return;
        select.value = optBtn.dataset.value;
        sync(select.value);
        closeDrawer();
    });

    document.addEventListener("click", (e) => {
        if (!picker.contains(e.target)) {
            closeDrawer();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeDrawer();
    });

    sync(select.value || "monthly");
}

function setupTransactionsPage() {
    const btnToggle = $("#btnToggleNewTransaction");
    const form = $("#transactionForm");
    const btnCancel = $("#cancelEditBtn");

    if (btnToggle && form) {
        btnToggle.addEventListener("click", () => {
            const descInput = $("#description");
            if (descInput) {
                descInput.focus();
                descInput.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            const dateInput = $("#transactionDate");
            if (dateInput && !dateInput.value) {
                dateInput.value = todayISO();
            }
            syncDatePicker();
        });
    }

    if (btnCancel) {
        if (!$("#editId")?.value) {
            btnCancel.classList.add("hidden");
        }
        btnCancel.addEventListener("click", () => {
            resetTransactionForm();
        });
    }
}

/* =========================================
   MODAL DE AJUSTE RÁPIDO DE PREÇO (VALOR VARIÁVEL)
========================================= */

function openEditBillAmountModal(billId) {
    const bill = (data.recurringBills || []).find((b) => b.id === billId);
    if (!bill) return;

    let modal = $("#editBillAmountModal");
    if (!modal) {
        const modalHtml = `
        <div id="editBillAmountModal" class="confirm-dialog" role="dialog" aria-modal="true"
            aria-labelledby="editBillModalTitle" aria-hidden="true">
            <div class="confirm-dialog-card edit-amount-dialog-card">
                <button type="button" id="editBillModalClose" class="confirm-dialog-close" aria-label="Fechar janela">×</button>
                <div class="confirm-dialog-icon" aria-hidden="true">⚡</div>
                <p class="confirm-dialog-eyebrow">AJUSTAR PREÇO</p>
                <h2 id="editBillModalTitle">Alterar valor da conta</h2>
                <p id="editBillModalSubtitle" class="confirm-dialog-message">Defina o novo valor para este mês ou atualize o valor padrão.</p>

                <form id="editBillAmountForm" class="edit-bill-amount-form">
                    <input type="hidden" id="editBillId">
                    <input type="hidden" id="editBillMonth">

                    <div class="field" style="margin-bottom: 16px; text-align: left;">
                        <label for="editBillNewAmount" style="display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px;">Novo valor (R$)</label>
                        <input type="number" id="editBillNewAmount" step="0.01" min="0.01" required placeholder="0,00" class="field-input" style="font-size: 18px; font-weight: 700; height: 48px; padding: 0 14px; width: 100%; border-radius: 10px; background: rgba(255,255,255,0.06); border: 1px solid var(--border); color: #fff;">
                    </div>

                    <div class="edit-amount-scope-options option-card-group">
                        <label class="scope-radio-label split-radio-option" for="scopeMonth">
                            <input type="radio" id="scopeMonth" name="editAmountScope" value="month" checked class="split-radio-native">
                            <div class="split-option-icon-box">🗓️</div>
                            <div class="split-option-text">
                                <strong class="split-option-title">Alterar somente neste mês (<span id="editBillMonthLabel">mês atual</span>)</strong>
                                <span class="split-option-desc">Ideal para contas que variam todo mês (água, luz, gás, cartão)</span>
                            </div>
                            <span class="split-radio-custom" aria-hidden="true"></span>
                        </label>

                        <label class="scope-radio-label split-radio-option" for="scopeAll">
                            <input type="radio" id="scopeAll" name="editAmountScope" value="all" class="split-radio-native">
                            <div class="split-option-icon-box">🔄</div>
                            <div class="split-option-text">
                                <strong class="split-option-title">Alterar valor padrão (todos os meses)</strong>
                                <span class="split-option-desc">Atualiza o valor base da assinatura/conta para sempre</span>
                            </div>
                            <span class="split-radio-custom" aria-hidden="true"></span>
                        </label>
                    </div>

                    <div style="text-align: left; margin-bottom: 18px;">
                        <label class="recurring-checkbox-card" for="editBillSetVariable" style="padding: 10px 12px;">
                            <input type="checkbox" id="editBillSetVariable" class="recurring-checkbox-native">
                            <span class="recurring-checkbox-custom" aria-hidden="true"></span>
                            <div class="recurring-checkbox-info">
                                <span class="recurring-checkbox-title" style="font-size: 13px;">Conta com valor variável</span>
                                <span class="recurring-checkbox-desc" style="font-size: 11.5px;">Destaca a conta com o selo de valor variável e facilita novos ajustes.</span>
                            </div>
                        </label>
                    </div>

                    <div class="confirm-dialog-actions">
                        <button type="button" id="editBillModalCancel" class="button button-secondary">Cancelar</button>
                        <button type="submit" class="button button-primary">Salvar novo valor</button>
                    </div>
                </form>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML("beforeend", modalHtml);
        modal = $("#editBillAmountModal");
    }

    bindEditBillAmountModalEvents();

    const curMonth = selectedMonth();
    const curAmount = getBillAmount(bill, curMonth);

    const titleEl = $("#editBillModalTitle");
    const subEl = $("#editBillModalSubtitle");
    const idInput = $("#editBillId");
    const monthInput = $("#editBillMonth");
    const amountInput = $("#editBillNewAmount");
    const monthLabel = $("#editBillMonthLabel");
    const variableCheck = $("#editBillSetVariable");

    if (titleEl) titleEl.textContent = `Ajustar preço: ${bill.name}`;
    if (subEl) subEl.textContent = `A conta "${bill.name}" está com valor de ${money(curAmount)} em ${formatMonthName(curMonth)}.`;
    if (idInput) idInput.value = bill.id;
    if (monthInput) monthInput.value = curMonth;
    if (amountInput) {
        amountInput.value = curAmount.toFixed(2);
    }
    if (monthLabel) {
        monthLabel.textContent = formatMonthName(curMonth);
    }
    if (variableCheck) {
        variableCheck.checked = Boolean(bill.isVariable);
    }

    const monthRadio = document.querySelector('input[name="editAmountScope"][value="month"]');
    if (monthRadio) monthRadio.checked = true;

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    setTimeout(() => {
        if (amountInput) {
            amountInput.focus();
            amountInput.select();
        }
    }, 60);
}

function closeEditBillAmountModal() {
    const modal = $("#editBillAmountModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
}

let _editBillModalEventsBound = false;
function bindEditBillAmountModalEvents() {
    const modal = $("#editBillAmountModal");
    if (!modal || _editBillModalEventsBound) return;
    _editBillModalEventsBound = true;

    const closeBtn = $("#editBillModalClose");
    const cancelBtn = $("#editBillModalCancel");
    const form = $("#editBillAmountForm");

    if (closeBtn) closeBtn.onclick = closeEditBillAmountModal;
    if (cancelBtn) cancelBtn.onclick = closeEditBillAmountModal;

    modal.onclick = (e) => {
        if (e.target === modal) closeEditBillAmountModal();
    };

    if (form) {
        form.onsubmit = (e) => {
            e.preventDefault();
            const billId = $("#editBillId")?.value;
            const targetMonth = $("#editBillMonth")?.value || selectedMonth();
            const rawAmount = String($("#editBillNewAmount")?.value || "").trim().replace("R$", "").trim();
            const normalized = rawAmount.includes(",") ? rawAmount.replace(/\./g, "").replace(",", ".") : rawAmount;
            const newAmount = Number(normalized);
            const scope = document.querySelector('input[name="editAmountScope"]:checked')?.value || "month";
            const isVariable = Boolean($("#editBillSetVariable")?.checked);

            if (!Number.isFinite(newAmount) || newAmount <= 0) {
                showToast("Informe um valor válido maior que zero.");
                return;
            }

            const bill = (data.recurringBills || []).find((b) => b.id === billId);
            if (!bill) {
                closeEditBillAmountModal();
                return;
            }

            bill.isVariable = isVariable || scope === "month";

            if (scope === "month") {
                if (!bill.monthlyAmounts || typeof bill.monthlyAmounts !== "object") {
                    bill.monthlyAmounts = {};
                }
                bill.monthlyAmounts[targetMonth] = newAmount;
                showToast(`Valor de "${bill.name}" atualizado para ${money(newAmount)} em ${formatMonthName(targetMonth)}!`);
            } else {
                bill.amount = newAmount;
                if (!bill.monthlyAmounts || typeof bill.monthlyAmounts !== "object") {
                    bill.monthlyAmounts = {};
                }
                bill.monthlyAmounts[targetMonth] = newAmount;
                showToast(`Valor padrão de "${bill.name}" atualizado para ${money(newAmount)}!`);
            }

            saveData();
            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "recurring",
                    "RECURRING_AMOUNT_ADJUSTED",
                    "Valor de conta fixa alterado",
                    `Conta "${bill.name}" alterada para ${money(newAmount)} (${scope === "month" ? "somente para " + formatMonthName(targetMonth) : "valor padrão"})`,
                    { id: bill.id, name: bill.name, newAmount, scope, targetMonth }
                );
            }
            closeEditBillAmountModal();
            renderAll();
        };
    }
}

function setupRecurringBills() {
    const btnToggle = $("#btnToggleNewRecurring");
    const form = $("#recurringForm");
    const btnCancel = $("#btnCancelRecurring");

    const initialTimeInput = $("#recurringTime");
    if (initialTimeInput) {
        const now = new Date();
        initialTimeInput.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    }

    setupRecurringCategoryPicker();
    setupRecurringFrequencyPicker();
    bindEditBillAmountModalEvents();

    if (btnToggle && form) {
        btnToggle.addEventListener("click", () => {
            const isHidden = form.classList.toggle("hidden");
            if (!isHidden) {
                form.scrollIntoView({ behavior: "smooth", block: "nearest" });
                const nameInput = $("#recurringName");
                if (nameInput) nameInput.focus();
                const dateInput = $("#recurringDate");
                if (dateInput && !dateInput.value) {
                    dateInput.value = todayISO();
                }
                const timeInput = $("#recurringTime");
                if (timeInput) {
                    const now = new Date();
                    timeInput.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
                }
                syncDatePicker();
            }
        });
    }

    if (btnCancel && form) {
        btnCancel.addEventListener("click", () => {
            form.reset();
            const timeInput = $("#recurringTime");
            if (timeInput) {
                const now = new Date();
                timeInput.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
            }
            if ($("#recurringIsVariable")) $("#recurringIsVariable").checked = false;
            syncDatePicker();
            if (syncRecurringFrequencyPicker) syncRecurringFrequencyPicker("monthly");
            form.classList.add("hidden");
        });
    }

    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = String($("#recurringName")?.value || "").trim();
            const rawAmount = String($("#recurringAmount")?.value || "").trim().replace("R$", "").trim();
            const normalized = rawAmount.includes(",") ? rawAmount.replace(/\./g, "").replace(",", ".") : rawAmount;
            const amount = Number(normalized);
            const startDate = String($("#recurringDate")?.value || "").trim();
            const subscriptionTime = String($("#recurringTime")?.value || "").trim() || "12:00";
            const frequency = String($("#recurringFrequency")?.value || "monthly");
            const customCategory = String($("#recurringCustomCategory")?.value || "").trim();
            const category = customCategory || String($("#recurringCategory")?.value || "Assinaturas");
            const isVariable = Boolean($("#recurringIsVariable")?.checked);

            if (!name) {
                showToast("Informe o nome da conta ou assinatura.");
                return;
            }
            if (!Number.isFinite(amount) || amount <= 0) {
                showToast("Informe um valor válido.");
                return;
            }
            if (!startDate) {
                showToast("Informe a data de vencimento.");
                return;
            }

            const dueDay = parseInt(startDate.slice(8, 10), 10) || 1;

            if (!Array.isArray(data.recurringBills)) {
                data.recurringBills = [];
            }

            const newBill = {
                id: createId(),
                name,
                amount,
                startDate,
                dueDay,
                subscriptionTime,
                frequency,
                category,
                isVariable,
                monthlyAmounts: {},
                paidDates: [],
                paidMonths: []
            };

            data.recurringBills.push(newBill);
            saveData();

            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "recurring",
                    "RECURRING_CREATED",
                    "Nova conta fixa cadastrada",
                    `Conta "${name}" de ${money(amount)} (Vencimento todo dia ${dueDay}, ${frequency})`,
                    { name, amount, dueDay, frequency, category, isVariable }
                );
            }

            form.reset();
            const timeInput = $("#recurringTime");
            if (timeInput) {
                const now = new Date();
                timeInput.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
            }
            if ($("#recurringIsVariable")) $("#recurringIsVariable").checked = false;
            syncDatePicker();
            if (syncRecurringFrequencyPicker) syncRecurringFrequencyPicker("monthly");
            form.classList.add("hidden");
            showToast(`Conta "${name}" cadastrada com sucesso!`);
            renderAll();
        });
    }

    document.addEventListener("click", (e) => {
        const trigger = e.target.closest("[data-action]");
        if (!trigger) return;
        const action = trigger.dataset.action;
        const id = trigger.dataset.id;
        const targetDate = trigger.dataset.date;

        if (action === "pay-recurring") {
            payRecurringBill(id, targetDate);
        } else if (action === "unpay-recurring") {
            unpayRecurringBill(id, targetDate);
        } else if (action === "delete-recurring") {
            deleteRecurringBill(id);
        } else if (action === "edit-bill-amount") {
            e.stopPropagation();
            openEditBillAmountModal(id);
        }
    });

    document.addEventListener("input", (e) => {
        if (e.target && (e.target.id === "searchRecurringRows" || e.target.classList.contains("search-recurring-input"))) {
            renderRecurringRowsList();
        }
    });

    const billsFilterCtrl = document.getElementById("billsStatusFilterControl");
    const billsFilterBtn = document.getElementById("billsStatusFilterButton");
    const billsFilterIcon = document.getElementById("billsStatusFilterIcon");
    const billsFilterLabel = document.getElementById("billsStatusFilterLabel");
    if (billsFilterCtrl && billsFilterBtn) {
        billsFilterBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const opening = !billsFilterCtrl.classList.contains("open");
            billsFilterCtrl.classList.toggle("open", opening);
            billsFilterBtn.setAttribute("aria-expanded", String(opening));
        });
        document.addEventListener("click", (e) => {
            if (!billsFilterCtrl.contains(e.target)) {
                billsFilterCtrl.classList.remove("open");
                billsFilterBtn.setAttribute("aria-expanded", "false");
            }
        });
    }

    const statusTabs = document.querySelectorAll(".bills-status-tab");
    statusTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            currentRecurringStatusFilter = tab.dataset.statusFilter || "all";
            statusTabs.forEach((t) => {
                const isSel = t === tab;
                t.classList.toggle("active", isSel);
                t.classList.toggle("selected", isSel);
                t.setAttribute("aria-selected", String(isSel));
            });
            if (billsFilterIcon && tab.dataset.icon) billsFilterIcon.textContent = tab.dataset.icon;
            if (billsFilterLabel && tab.dataset.label) billsFilterLabel.textContent = tab.dataset.label;
            if (billsFilterCtrl && billsFilterBtn) {
                billsFilterCtrl.classList.remove("open");
                billsFilterBtn.setAttribute("aria-expanded", "false");
            }
            renderRecurringBills();
        });
    });
}

/* =========================================
   MINI TUTORIAL E GUIA DE INÍCIO RÁPIDO
========================================= */

function setupWelcomeTutorial() {
    const overlay = $("#welcomeTutorial");
    const app = $(".app");

    // Registra clique no "Como usar" em qualquer página para guardar a página de origem
    document.querySelectorAll(".nav-link-tutorial").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const currentPath = window.location.pathname.split("/").pop() || "index.html";
            const currentPage = currentPath === "index.html"
                ? "index.html"
                : (currentPath + window.location.search);

            sessionStorage.setItem("meuFinanceiro.tutorialReturnUrl", currentPage);

            if (overlay) {
                // Se já estiver na página que tem o tutorial (index.html), abre in-place sem recarregar
                e.preventDefault();
                document.body.classList.remove("mobile-nav-open");
                const menuBtn = document.getElementById("mobileMenuBtn");
                if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
                openTutorial();
            }
            // Se estiver em outra página (agenda.html, etc.), deixa o link padrão navegar com returnUrl
        });
    });

    if (!overlay) return;

    const urlParams = new URLSearchParams(window.location.search);
    const forceTutorial = urlParams.get("tutorial") === "true" || urlParams.get("tutorial") === "1";
    const tutorialCompleted = localStorage.getItem("meuFinanceiro.tutorialCompleted") === "true";

    // O tutorial aparece automaticamente APENAS no primeiríssimo acesso
    // Nas próximas visitas, só abre se for requisitado explicitamente pelo menu "Como usar"
    const shouldShow = forceTutorial || !tutorialCompleted;

    // Se for o primeiríssimo acesso, já grava para nunca mais reabrir sozinho no futuro
    if (!tutorialCompleted) {
        localStorage.setItem("meuFinanceiro.tutorialCompleted", "true");
    }

    // Se abriu via parâmetro na URL, limpa a URL do navegador para que atualizar a página não reabra o tutorial
    if (forceTutorial && window.history && window.history.replaceState) {
        const cleanParams = new URLSearchParams(window.location.search);
        cleanParams.delete("tutorial");
        const remainingQuery = cleanParams.toString() ? `?${cleanParams.toString()}` : "";
        window.history.replaceState({}, document.title, window.location.pathname + remainingQuery);
    }

    if (!shouldShow) {
        overlay.classList.add("hidden");
        overlay.style.display = "none";
        if (app) {
            app.classList.remove("app-hidden-for-tutorial");
            app.style.display = "";
        }
    } else {
        // Esconde o app para mostrar o tutorial separado antes do site abrir
        if (app) {
            app.classList.add("app-hidden-for-tutorial");
            app.style.display = "none";
        }
        overlay.classList.remove("hidden");
        overlay.style.display = "flex";
    }

    let currentStep = 0;
    const slides = overlay.querySelectorAll(".tutorial-slide");
    const pills = overlay.querySelectorAll(".tutorial-nav-pill");
    const dots = overlay.querySelectorAll(".tutorial-dot");
    const prevBtn = $("#tutorialPrevBtn");
    const nextBtn = $("#tutorialNextBtn");
    const finishBtn = $("#tutorialFinishBtn");
    const skipBtn = $("#tutorialSkipBtn");

    function goToStep(index) {
        if (index < 0) index = 0;
        if (index >= slides.length) index = slides.length - 1;
        currentStep = index;

        slides.forEach((slide, i) => {
            const isActive = i === currentStep;
            slide.classList.toggle("active", isActive);
            slide.setAttribute("aria-hidden", String(!isActive));
        });

        pills.forEach((pill, i) => {
            const isActive = i === currentStep;
            pill.classList.toggle("active", isActive);
            pill.setAttribute("aria-selected", String(isActive));
            if (isActive) {
                pill.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
            }
        });

        dots.forEach((dot, i) => {
            const isActive = i === currentStep;
            dot.classList.toggle("active", isActive);
        });

        if (prevBtn) {
            prevBtn.disabled = currentStep === 0;
            prevBtn.classList.toggle("disabled", currentStep === 0);
        }

        const isLast = currentStep === slides.length - 1;
        if (nextBtn) {
            nextBtn.classList.toggle("hidden", isLast);
        }
        if (finishBtn) {
            finishBtn.classList.toggle("hidden", !isLast);
        }
    }

    function openTutorial() {
        if (app) {
            app.classList.add("app-hidden-for-tutorial");
            app.style.display = "none";
        }
        overlay.classList.remove("hidden");
        overlay.style.display = "flex";
        goToStep(0);
        window.scrollTo(0, 0);
    }

    function closeAndEnterApp() {
        localStorage.setItem("meuFinanceiro.tutorialCompleted", "true");

        const rawReturn = urlParams.get("returnUrl") || sessionStorage.getItem("meuFinanceiro.tutorialReturnUrl");
        sessionStorage.removeItem("meuFinanceiro.tutorialReturnUrl");

        const isAnotherPage = rawReturn &&
            rawReturn !== "index.html" &&
            !rawReturn.endsWith("/index.html") &&
            rawReturn !== "/";

        if (isAnotherPage) {
            window.location.href = rawReturn;
            return;
        }

        overlay.classList.add("tutorial-exiting");

        setTimeout(() => {
            overlay.classList.remove("tutorial-exiting");
            overlay.classList.add("hidden");
            overlay.style.display = "none";

            if (app) {
                app.classList.remove("app-hidden-for-tutorial");
                app.style.display = ""; // NUNCA flex: herda display de bloco nativo
                if (window.history && window.history.replaceState) {
                    const cleanUrl = window.location.pathname;
                    window.history.replaceState({}, document.title, cleanUrl);
                }
                renderAll();
                window.scrollTo(0, 0);
            }
        }, 350);
    }

    if (prevBtn) prevBtn.addEventListener("click", () => goToStep(currentStep - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goToStep(currentStep + 1));
    if (finishBtn) finishBtn.addEventListener("click", closeAndEnterApp);
    if (skipBtn) skipBtn.addEventListener("click", closeAndEnterApp);

    pills.forEach((pill) => {
        pill.addEventListener("click", () => {
            const step = parseInt(pill.dataset.step, 10);
            if (!isNaN(step)) goToStep(step);
        });
    });

    // Rolagem horizontal invisível das etapas do tutorial (roda do mouse e arrastar)
    const pillsContainer = overlay.querySelector(".tutorial-nav-pills");
    if (pillsContainer) {
        // Rolar horizontalmente com a roda do mouse (deltaY -> scrollLeft)
        pillsContainer.addEventListener("wheel", (e) => {
            if (e.deltaY !== 0) {
                e.preventDefault();
                pillsContainer.scrollLeft += e.deltaY;
            }
        }, { passive: false });

        // Arrastar para rolar no desktop (drag-to-scroll)
        let isDown = false;
        let startX = 0;
        let scrollStart = 0;

        pillsContainer.addEventListener("mousedown", (e) => {
            isDown = true;
            pillsContainer.classList.add("dragging");
            startX = e.pageX - pillsContainer.offsetLeft;
            scrollStart = pillsContainer.scrollLeft;
        });

        const stopDrag = () => {
            if (!isDown) return;
            isDown = false;
            pillsContainer.classList.remove("dragging");
        };

        pillsContainer.addEventListener("mouseleave", stopDrag);
        pillsContainer.addEventListener("mouseup", stopDrag);

        pillsContainer.addEventListener("mousemove", (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - pillsContainer.offsetLeft;
            const walk = (x - startX) * 1.5;
            pillsContainer.scrollLeft = scrollStart - walk;
        });
    }

    dots.forEach((dot) => {
        dot.addEventListener("click", () => {
            const step = parseInt(dot.dataset.step, 10);
            if (!isNaN(step)) goToStep(step);
        });
    });

    document.addEventListener("keydown", (e) => {
        if (overlay.classList.contains("hidden") || overlay.style.display === "none") return;
        if (e.key === "ArrowRight") goToStep(currentStep + 1);
        if (e.key === "ArrowLeft") goToStep(currentStep - 1);
        if (e.key === "Escape") closeAndEnterApp();
    });

    if (shouldShow) {
        goToStep(0);
    }
}

function renderOverviewExtraWidgets() {
    renderGhostExpensesWidget();
    renderNextAchievementWidget();
    renderUpcoming7DaysWidget();
    renderTop3CategoriesWidget();
}

function renderGhostExpensesWidget() {
    const el = $("#ghostExpensesCard");
    if (!el) return;

    const m = selectedMonth();
    const smallExpenses = (data.transactions || []).filter(t =>
        t.type === "despesa" &&
        !t.recurringBillId &&
        String(t.date || "").startsWith(m) &&
        Number(t.amount || 0) > 0 &&
        Number(t.amount || 0) <= 60
    );

    const totalSmall = smallExpenses.reduce((s, t) => s + Number(t.amount || 0), 0);
    const annualProj = totalSmall * 12;

    const catMap = {};
    smallExpenses.forEach(t => {
        const key = t.category || "Outros";
        catMap[key] = (catMap[key] || 0) + Number(t.amount || 0);
    });
    const topSmallCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 2);

    el.innerHTML = `
        <article class="panel overview-mini-widget">
            <div class="mini-widget-header">
                <div class="mini-widget-title-group">
                    <span class="mini-widget-icon">👻</span>
                    <div>
                        <h3>Gastos Fantasma</h3>
                        <p>Pequenas despesas (≤ ${money(60)}) no mês</p>
                    </div>
                </div>
                <span class="status-pill">${smallExpenses.length} registro${smallExpenses.length !== 1 ? "s" : ""}</span>
            </div>
            <div class="mini-widget-kpi-row">
                <div>
                    <span class="mini-kpi-label">Total acumulado no mês</span>
                    <strong class="mini-kpi-value sensitive-value" style="color: ${totalSmall > 0 ? "#fb7185" : "#34d399"};">${money(totalSmall)}</strong>
                </div>
                <div>
                    <span class="mini-kpi-label">Projeção anual (12x)</span>
                    <strong class="mini-kpi-value sensitive-value">${money(annualProj)}</strong>
                </div>
            </div>
            <div class="mini-widget-footer-note">
                ${topSmallCats.length > 0
                    ? `Maiores focos: <strong>${topSmallCats.map(([c, v]) => `${escapeHTML(c)} (${money(v)})`).join(" • ")}</strong>`
                    : "Nenhum gasto fantasma detectado neste mês. Excelente controle!"}
            </div>
        </article>
    `;
}

function renderNextAchievementWidget() {
    const el = $("#nextAchievementCard");
    if (!el) return;

    const ach = window.MFAchievements;
    if (!ach) {
        el.innerHTML = "";
        return;
    }

    const state = ach.getState();
    const levelInfo = ach.getLevel(state.totalXP || 0);
    const streak = ach.getStreak();
    const locked = (ach.definitions || []).filter(d => !(state.unlocked && state.unlocked[d.id]));
    const nextDef = locked.find(d => d.tier === "common") || locked[0] || null;
    const totalCount = (ach.definitions || []).length;
    const unlockedCount = Object.keys(state.unlocked || {}).length;

    el.innerHTML = `
        <article class="panel overview-mini-widget">
            <div class="mini-widget-header">
                <div class="mini-widget-title-group">
                    <span class="mini-widget-icon">🏆</span>
                    <div>
                        <h3>Nível ${levelInfo.level} • ${escapeHTML(levelInfo.title)}</h3>
                        <p>${unlockedCount}/${totalCount} conquistas • 🔥 ${streak} ${streak === 1 ? "dia seguido" : "dias seguidos"}</p>
                    </div>
                </div>
                <a href="conquistas.html" class="text-button">Ver todas →</a>
            </div>
            ${nextDef ? `
                <div class="next-ach-box">
                    <span class="next-ach-emoji">${nextDef.icon}</span>
                    <div class="next-ach-info">
                        <strong>Próximo marco: ${escapeHTML(nextDef.title)} (+${nextDef.xp} XP)</strong>
                        <span>${escapeHTML(nextDef.desc)}</span>
                    </div>
                </div>
            ` : `
                <div class="next-ach-box">
                    <span class="next-ach-emoji">👑</span>
                    <div class="next-ach-info">
                        <strong>Todas as conquistas desbloqueadas!</strong>
                        <span>Você dominou 100% dos desafios do BrilhaCash.</span>
                    </div>
                </div>
            `}
        </article>
    `;
}

function renderUpcoming7DaysWidget() {
    const el = $("#upcoming7DaysCard");
    if (!el) return;

    const todayStr = todayISO();
    const tToday = new Date(todayStr + "T12:00:00");
    const mStr = todayStr.slice(0, 7);
    const items = [];

    (data.recurringBills || []).forEach(b => {
        const occs = getBillOccurrencesInMonth(b, mStr);
        occs.forEach(dStr => {
            if (isBillOccurrencePaid(b, dStr)) return;
            const dObj = new Date(dStr + "T12:00:00");
            const diffDays = Math.ceil((dObj - tToday) / 86400000);
            if (diffDays >= 0 && diffDays <= 7) {
                items.push({
                    title: b.name,
                    date: dStr,
                    diffDays,
                    amount: getBillAmount(b, mStr),
                    icon: "📄"
                });
            }
        });
    });

    (data.customGoals || []).forEach(g => {
        if (!g.targetDate) return;
        const pct = (Number(g.currentAmount || 0) / Math.max(1, Number(g.targetAmount || 1))) * 100;
        if (pct >= 100) return;
        const dObj = new Date(g.targetDate + "T12:00:00");
        const diffDays = Math.ceil((dObj - tToday) / 86400000);
        if (diffDays >= 0 && diffDays <= 7) {
            items.push({
                title: `Meta: ${g.title}`,
                date: g.targetDate,
                diffDays,
                amount: Math.max(0, Number(g.targetAmount || 0) - Number(g.currentAmount || 0)),
                icon: g.icon || "🎯"
            });
        }
    });

    items.sort((a, b) => a.diffDays - b.diffDays);
    const totalDue = items.reduce((s, it) => s + Number(it.amount || 0), 0);

    el.innerHTML = `
        <article class="panel overview-mini-widget">
            <div class="mini-widget-header">
                <div class="mini-widget-title-group">
                    <span class="mini-widget-icon">⏳</span>
                    <div>
                        <h3>Próximos 7 Dias</h3>
                        <p>Total a vencer / metas na semana: <strong class="sensitive-value">${money(totalDue)}</strong></p>
                    </div>
                </div>
                <a href="agenda.html" class="text-button">Agenda →</a>
            </div>
            ${items.length > 0 ? `
                <div class="upcoming-7-list">
                    ${items.slice(0, 3).map(it => `
                        <div class="upcoming-7-row">
                            <span>${it.icon} <strong>${escapeHTML(it.title)}</strong> <small>(${it.diffDays === 0 ? "Hoje" : `em ${it.diffDays}d`})</small></span>
                            <strong class="sensitive-value">${money(it.amount)}</strong>
                        </div>
                    `).join("")}
                </div>
            ` : `
                <div class="mini-widget-footer-note">🎉 Nenhuma conta pendente ou meta vencendo nos próximos 7 dias!</div>
            `}
        </article>
    `;
}

function renderTop3CategoriesWidget() {
    const el = $("#top3CategoriesCard");
    if (!el) return;

    const mStr = selectedMonth();
    const catTotals = {};

    (data.transactions || [])
        .filter(t => t.type === "despesa" && !t.recurringBillId && String(t.date || "").startsWith(mStr))
        .forEach(t => {
            const cat = t.category || "Outros";
            catTotals[cat] = (catTotals[cat] || 0) + Number(t.amount || 0);
        });

    (data.recurringBills || []).forEach(b => {
        getBillOccurrencesInMonth(b, mStr).forEach(d => {
            if (isBillOccurrencePaid(b, d)) {
                const cat = b.category || "Assinaturas";
                catTotals[cat] = (catTotals[cat] || 0) + getBillAmount(b, mStr);
            }
        });
    });

    const sorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
    const totalAll = sorted.reduce((s, [, v]) => s + v, 0);
    const top3 = sorted.slice(0, 3);
    const barColors = ["#007E7A", "#007E7A", "#00B3A6"];

    el.innerHTML = `
        <article class="panel overview-mini-widget">
            <div class="mini-widget-header">
                <div class="mini-widget-title-group">
                    <span class="mini-widget-icon">🔥</span>
                    <div>
                        <h3>Top 3 Categorias</h3>
                        <p>Maiores pesos no orçamento de ${monthLabel(mStr)}</p>
                    </div>
                </div>
                <a href="relatorios.html" class="text-button">Detalhes →</a>
            </div>
            ${top3.length > 0 ? `
                <div class="top3-cats-list">
                    ${top3.map(([cat, val], idx) => {
                        const pct = totalAll > 0 ? (val / totalAll) * 100 : 0;
                        const col = barColors[idx % barColors.length];
                        return `
                            <div class="category-legend-item">
                                <div class="category-legend-row">
                                    <span class="category-legend-left">
                                        <span class="category-legend-dot" style="background:${col};"></span>
                                        <span>${idx + 1}. ${escapeHTML(cat)}</span>
                                    </span>
                                    <span class="category-legend-right">
                                        <span class="sensitive-value">${money(val)}</span>
                                        <span class="category-legend-pct">${formatPercent(pct)}</span>
                                    </span>
                                </div>
                                <div class="category-legend-bar-track">
                                    <div class="category-legend-bar-fill" style="width:${Math.min(100, pct).toFixed(1)}%; background:${col};"></div>
                                </div>
                            </div>
                        `;
                    }).join("")}
                </div>
            ` : `
                <div class="mini-widget-footer-note">Lance suas primeiras despesas para visualizar o ranking das 3 principais categorias.</div>
            `}
        </article>
    `;
}

function setupDashboardCustomization() {
    const btn = $("#btnCustomizeDashboard");
    const modal = $("#customizeDashboardModal");
    const closeBtn = $("#btnCloseCustomizeDash");
    const saveBtn = $("#btnSaveCustomizeDash");
    const resetBtn = $("#btnResetCustomizeDash");
    const listEl = $("#customizeDashList");

    const LAYOUT_KEY = "brilhaCash_dashboardLayout";
    const defaultLayout = {
        summaryCards: true,
        thermometerRadar: true,
        ghostAndNextAch: true,
        upcomingAndTop3: true,
        chartsSection: true,
        recentTransactions: true,
        recurringBills: true,
        sharedFinances: true
    };

    function getLayout() {
        try {
            const raw = localStorage.getItem(LAYOUT_KEY);
            if (raw) return { ...defaultLayout, ...JSON.parse(raw) };
        } catch (e) {}
        return { ...defaultLayout };
    }

    function applyLayout(layout) {
        document.querySelectorAll("[data-dash-section]").forEach(sec => {
            const key = sec.dataset.dashSection;
            if (key in layout) {
                sec.classList.toggle("hidden", !layout[key]);
            }
        });
        if (listEl) {
            listEl.querySelectorAll("input[data-section]").forEach(inp => {
                const key = inp.dataset.section;
                inp.checked = layout[key] !== false;
            });
        }
    }

    applyLayout(getLayout());

    if (!btn || !modal) return;

    function openModal() {
        applyLayout(getLayout());
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
    }

    function closeModal() {
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
    }

    btn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (saveBtn) saveBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
    });

    if (listEl) {
        listEl.addEventListener("change", (e) => {
            const inp = e.target.closest("input[data-section]");
            if (!inp) return;
            const layout = getLayout();
            layout[inp.dataset.section] = inp.checked;
            try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (err) {}
            applyLayout(layout);
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(defaultLayout)); } catch (err) {}
            applyLayout(defaultLayout);
            showToast("Layout padrão da Visão Geral restaurado!");
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.classList.contains("is-open")) {
            closeModal();
        }
    });
}

// ============================================================
// AVISO TRANSPARENTE DE PRIVACIDADE & ARMAZENAMENTO LOCAL
// ============================================================
function initPrivacyNoticeBanner() {
    const ACK_KEY = "brilhaCash_privacyNoticeAck";
    try {
        if (localStorage.getItem(ACK_KEY) === "true") return;
    } catch (e) {}

    if (document.getElementById("privacyNoticeBanner")) return;

    const banner = document.createElement("aside");
    banner.id = "privacyNoticeBanner";
    banner.className = "privacy-notice-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Aviso de privacidade e armazenamento local");
    banner.innerHTML = `
        <div class="privacy-notice-text">
            <strong>Privacidade &amp; Armazenamento:</strong> O BrilhaCash não usa cookies de rastreamento ou anúncios. Usamos apenas armazenamento local essencial para salvar suas finanças no navegador.
            <a href="legal.html#cookies">Política de Cookies</a> • <a href="legal.html#privacidade">Privacidade</a>
        </div>
        <button type="button" class="button button-primary privacy-notice-btn" id="privacyNoticeAckBtn">Entendi</button>
    `;
    document.body.appendChild(banner);

    const ackBtn = document.getElementById("privacyNoticeAckBtn");
    if (ackBtn) {
        ackBtn.addEventListener("click", () => {
            try { localStorage.setItem(ACK_KEY, "true"); } catch (e) {}
            banner.remove();
        });
    }
}

document.addEventListener("DOMContentLoaded", () => {
    init();
    initPrivacyNoticeBanner();
});

// Métodos auxiliares globais
window.renderAll = renderAll;
window.selectedMonth = selectedMonth;
window.showToast = showToast;
window.payRecurringBill = payRecurringBill;
window.unpayRecurringBill = unpayRecurringBill;


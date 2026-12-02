const FREQUENCY_LABELS = {
    weekly: "Semanal",
    biweekly: "Quinzenal",
    monthly: "Mensal",
    bimonthly: "Bimestral",
    quarterly: "Trimestral",
    semiannual: "Semestral",
    annual: "Anual"
};

function getFrequencyLabel(freq) {
    return FREQUENCY_LABELS[freq] || "Mensal";
}

function addCycleToDate(isoDate, frequency, step = 1) {
    if (!isoDate) return todayISO();
    const [y, m, d] = isoDate.split("-").map(Number);
    if (frequency === "weekly") {
        const dt = new Date(Date.UTC(y, m - 1, d + 7 * step));
        return dt.toISOString().slice(0, 10);
    }
    if (frequency === "biweekly") {
        const dt = new Date(Date.UTC(y, m - 1, d + 14 * step));
        return dt.toISOString().slice(0, 10);
    }
    let monthsToAdd = 1;
    if (frequency === "bimonthly") monthsToAdd = 2;
    else if (frequency === "quarterly") monthsToAdd = 3;
    else if (frequency === "semiannual") monthsToAdd = 6;
    else if (frequency === "annual") monthsToAdd = 12;

    monthsToAdd *= step;
    let newYear = y;
    let newMonth = m - 1 + monthsToAdd;
    newYear += Math.floor(newMonth / 12);
    newMonth = ((newMonth % 12) + 12) % 12;

    const maxDays = new Date(Date.UTC(newYear, newMonth + 1, 0)).getUTCDate();
    const newDay = Math.min(d, maxDays);
    return `${newYear}-${String(newMonth + 1).padStart(2, "0")}-${String(newDay).padStart(2, "0")}`;
}

function isBillOccurrencePaid(bill, dateStr) {
    if (!dateStr) return false;
    if (Array.isArray(bill.paidDates) && bill.paidDates.includes(dateStr)) {
        return true;
    }
    const month = dateStr.slice(0, 7);
    if ((!bill.frequency || bill.frequency === "monthly") && Array.isArray(bill.paidMonths) && bill.paidMonths.includes(month)) {
        return true;
    }
    return false;
}

function getBillOccurrencesInMonth(bill, monthStr) {
    const [targetY, targetM] = monthStr.split("-").map(Number);
    const startStr = bill.startDate || `${monthStr.slice(0, 4)}-01-${String(bill.dueDay || 1).padStart(2, "0")}`;
    const frequency = bill.frequency || "monthly";
    const daysInMonth = new Date(targetY, targetM, 0).getDate();
    const monthStartStr = `${monthStr}-01`;
    const monthEndStr = `${monthStr}-${String(daysInMonth).padStart(2, "0")}`;

    if (frequency === "monthly") {
        if (startStr.slice(0, 7) > monthStr) return [];
        const rawDay = bill.dueDay || parseInt(startStr.slice(8, 10), 10) || 1;
        const effectiveDay = Math.min(Math.max(1, rawDay), daysInMonth);
        return [`${monthStr}-${String(effectiveDay).padStart(2, "0")}`];
    }

    if (frequency === "weekly" || frequency === "biweekly") {
        const stepDays = frequency === "weekly" ? 7 : 14;
        const occurrences = [];
        let [sY, sM, sD] = startStr.split("-").map(Number);
        let curr = new Date(sY, sM - 1, sD, 12, 0, 0);
        const monthStart = new Date(targetY, targetM - 1, 1, 0, 0, 0);
        const monthEnd = new Date(targetY, targetM - 1, daysInMonth, 23, 59, 59);

        if (curr > monthEnd) return [];

        if (curr < monthStart) {
            const diffMs = monthStart.getTime() - curr.getTime();
            const diffDays = Math.floor(diffMs / 86400000);
            const steps = Math.floor(diffDays / stepDays);
            curr.setDate(curr.getDate() + steps * stepDays);
            while (curr < monthStart) {
                curr.setDate(curr.getDate() + stepDays);
            }
        }

        while (curr <= monthEnd) {
            const y = curr.getFullYear();
            const m = String(curr.getMonth() + 1).padStart(2, "0");
            const d = String(curr.getDate()).padStart(2, "0");
            occurrences.push(`${y}-${m}-${d}`);
            curr.setDate(curr.getDate() + stepDays);
        }

        return occurrences;
    }

    let interval = 1;
    if (frequency === "bimonthly") interval = 2;
    else if (frequency === "quarterly") interval = 3;
    else if (frequency === "semiannual") interval = 6;
    else if (frequency === "annual") interval = 12;

    const [sY, sM, sD] = startStr.split("-").map(Number);
    const monthsDiff = (targetY - sY) * 12 + (targetM - sM);
    if (monthsDiff < 0 || monthsDiff % interval !== 0) {
        return [];
    }

    const effectiveDay = Math.min(sD, daysInMonth);
    return [`${monthStr}-${String(effectiveDay).padStart(2, "0")}`];
}

function getNextUnpaidOccurrence(bill) {
    const today = todayISO();
    const frequency = bill.frequency || "monthly";
    let curr = bill.startDate || `${today.slice(0, 4)}-01-${String(bill.dueDay || 1).padStart(2, "0")}`;

    for (let i = 0; i < 300; i++) {
        if (!isBillOccurrencePaid(bill, curr)) {
            return curr;
        }
        curr = addCycleToDate(curr, frequency, 1);
    }
    return curr;
}

function getRecurringBillStatus(bill, month) {
    const occurrences = getBillOccurrencesInMonth(bill, month);
    const today = todayISO();
    const timeStr = bill.subscriptionTime || "12:00";

    if (occurrences.length === 0) {
        const nextOcc = getNextUnpaidOccurrence(bill);
        return {
            status: "pending",
            label: `Próximo: ${formatDate(nextOcc)}${bill.subscriptionTime ? ` às ${bill.subscriptionTime}` : ""}`,
            className: "status-pending",
            icon: "📅",
            isPaid: false,
            nextDueDate: nextOcc,
            dueTime: timeStr
        };
    }

    const unpaid = occurrences.filter((d) => !isBillOccurrencePaid(bill, d));
    const paid = occurrences.filter((d) => isBillOccurrencePaid(bill, d));

    if (unpaid.length === 0) {
        const lastPaid = paid[paid.length - 1];
        const nextAfterMonth = addCycleToDate(lastPaid, bill.frequency || "monthly", 1);
        return {
            status: "paid",
            label: `Paga (${formatDate(lastPaid)})`,
            className: "status-paid",
            icon: "✓",
            isPaid: true,
            lastPaidDate: lastPaid,
            nextDueDate: nextAfterMonth,
            dueTime: timeStr
        };
    }

    const nextTarget = unpaid[0];
    const now = new Date();
    const [tY, tM, tD] = nextTarget.split("-").map(Number);
    const [tH, tMin] = timeStr.split(":").map(Number);
    const targetDateTime = new Date(tY, (tM || 1) - 1, tD || 1, tH || 0, tMin || 0, 0);

    const diffMs = targetDateTime.getTime() - now.getTime();
    const diffMinutes = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMs / 3600000);

    if (nextTarget < today) {
        return {
            status: "overdue",
            label: `Venceu dia ${formatDate(nextTarget)}${bill.subscriptionTime ? ` às ${bill.subscriptionTime}` : ""}`,
            className: "status-overdue",
            icon: "⚠️",
            isPaid: false,
            nextDueDate: nextTarget,
            dueTime: timeStr
        };
    } else if (nextTarget === today) {
        // Vence HOJE: cálculo exato do horário da assinatura
        if (diffMs > 0) {
            let remText = "";
            if (diffMinutes < 60) {
                remText = `em ${Math.max(1, diffMinutes)} min`;
            } else {
                const remH = Math.floor(diffMinutes / 60);
                const remM = diffMinutes % 60;
                remText = `em ${remH}h${remM > 0 ? ` ${remM}m` : ""}`;
            }
            return {
                status: "today",
                label: `Vence Hoje às ${timeStr} (${remText})`,
                className: "status-today",
                icon: "🚨",
                isPaid: false,
                nextDueDate: nextTarget,
                dueTime: timeStr
            };
        } else {
            const passedMin = Math.abs(diffMinutes);
            let passedText = "";
            if (passedMin < 60) {
                passedText = `há ${Math.max(1, passedMin)} min`;
            } else {
                const pH = Math.floor(passedMin / 60);
                const pM = passedMin % 60;
                passedText = `há ${pH}h${pM > 0 ? ` ${pM}m` : ""}`;
            }
            return {
                status: "overdue",
                label: `Venceu Hoje às ${timeStr} (${passedText})`,
                className: "status-overdue",
                icon: "⚠️",
                isPaid: false,
                nextDueDate: nextTarget,
                dueTime: timeStr
            };
        }
    } else {
        if (diffHours <= 72) {
            let remText = "";
            if (diffHours < 24) {
                remText = `em ${Math.max(1, diffHours)}h`;
            } else {
                const days = Math.ceil(diffHours / 24);
                remText = `em ${days} ${days === 1 ? "dia" : "dias"}`;
            }
            return {
                status: "soon",
                label: `Vence ${remText} (${formatDate(nextTarget)}${bill.subscriptionTime ? ` às ${bill.subscriptionTime}` : ""})`,
                className: "status-soon",
                icon: "⏳",
                isPaid: false,
                nextDueDate: nextTarget,
                dueTime: timeStr
            };
        } else {
            return {
                status: "pending",
                label: `Vence dia ${formatDate(nextTarget)}${bill.subscriptionTime ? ` às ${bill.subscriptionTime}` : ""}`,
                className: "status-pending",
                icon: "📅",
                isPaid: false,
                nextDueDate: nextTarget,
                dueTime: timeStr
            };
        }
    }
}

function payRecurringBill(billId, targetDate) {
    const bill = (data.recurringBills || []).find((b) => b.id === billId);
    if (!bill) return;

    if (!Array.isArray(bill.paidDates)) {
        bill.paidDates = [];
    }
    if (!Array.isArray(bill.paidMonths)) {
        bill.paidMonths = [];
    }

    const dateToPay = targetDate || getNextUnpaidOccurrence(bill);
    if (!dateToPay) return;

    if (isBillOccurrencePaid(bill, dateToPay)) {
        showToast(`O vencimento de ${formatDate(dateToPay)} da conta "${bill.name}" já está marcado como pago.`);
        return;
    }

    bill.paidDates.push(dateToPay);
    const mStr = dateToPay.slice(0, 7);
    if (!bill.paidMonths.includes(mStr)) {
        bill.paidMonths.push(mStr);
    }

    saveData();
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "recurring",
            "RECURRING_PAID",
            "Conta fixa marcada como paga",
            `Conta "${bill.name}" marcada como paga para ${formatDate(dateToPay)}`,
            { id: bill.id, name: bill.name, date: dateToPay }
        );
    }
    if (window.MFNotifications && typeof window.MFNotifications.onBillPaid === "function") {
        window.MFNotifications.onBillPaid(bill, dateToPay);
    }
    if (window.MFAchievements && typeof window.MFAchievements.check === "function") {
        window.MFAchievements.check();
    }
    showToast(`Conta "${bill.name}" marcada como paga para ${formatDate(dateToPay)}!`);
    renderAll();
}

function unpayRecurringBill(billId, targetDate) {
    const bill = (data.recurringBills || []).find((b) => b.id === billId);
    if (!bill) return;

    const dateToUnpay = targetDate || (Array.isArray(bill.paidDates) && bill.paidDates.length ? bill.paidDates[bill.paidDates.length - 1] : null);
    const mStr = dateToUnpay ? dateToUnpay.slice(0, 7) : selectedMonth();

    if (Array.isArray(bill.paidDates) && dateToUnpay) {
        bill.paidDates = bill.paidDates.filter((d) => d !== dateToUnpay);
    }
    if (Array.isArray(bill.paidMonths)) {
        const stillHasPaidInMonth = (bill.paidDates || []).some((d) => d.startsWith(mStr));
        if (!stillHasPaidInMonth) {
            bill.paidMonths = bill.paidMonths.filter((m) => m !== mStr);
        }
    }

    saveData();
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "recurring",
            "RECURRING_UNPAID",
            "Pagamento de conta desmarcado",
            `Pagamento de "${bill.name}" desmarcado para ${formatDate(dateToUnpay || todayISO())}`,
            { id: bill.id, name: bill.name }
        );
    }
    showToast(`Pagamento de "${bill.name}" desmarcado.`);
    renderAll();
}

async function deleteRecurringBill(billId) {
    const bill = (data.recurringBills || []).find((b) => b.id === billId);
    if (!bill) return;

    const confirmed = await showConfirmDialog({
        title: "Excluir conta fixa?",
        message: `Tem certeza de que deseja remover "${bill.name}" das suas contas fixas?`,
        confirmLabel: "Excluir conta"
    });

    if (!confirmed) return;

    data.recurringBills = (data.recurringBills || []).filter((b) => b.id !== billId);
    addTombstone("bill", billId);
    saveData();
    if (window.MFAuth && typeof window.MFAuth.deleteRecurringBill === "function") {
        window.MFAuth.deleteRecurringBill(billId);
    }
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "recurring",
            "RECURRING_DELETED",
            "Conta fixa removida",
            `Conta "${bill.name}" de ${money(bill.amount)} removida das contas fixas`,
            { id: bill.id, name: bill.name, amount: bill.amount }
        );
    }
    showToast("Conta fixa excluída com sucesso.");
    renderAll();
}

let currentRecurringStatusFilter = "all"; // "all" | "overdue" | "pending" | "paid"

function renderRecurringBills() {
    const listEl = $("#recurringBillsList");
    const month = selectedMonth();
    const bills = data.recurringBills || [];

    let totalAmount = 0;
    let paidAmount = 0;
    let paidCount = 0;
    let occurrencesCount = 0;

    bills.forEach((b) => {
        const occs = getBillOccurrencesInMonth(b, month);
        const amt = getBillAmount(b, month);
        occs.forEach((occDate) => {
            occurrencesCount++;
            totalAmount += amt;
            if (isBillOccurrencePaid(b, occDate)) {
                paidAmount += amt;
                paidCount++;
            }
        });
    });

    const pendingAmount = Math.max(0, totalAmount - paidAmount);
    const pendingCount = Math.max(0, occurrencesCount - paidCount);

    const kpiTotal = $("#recurringKpiTotal");
    const kpiPaid = $("#recurringKpiPaid");
    const kpiPending = $("#recurringKpiPending");
    const kpiCount = $("#recurringKpiCount");
    const kpiPaidCount = $("#recurringKpiPaidCount");
    const kpiPendingCount = $("#recurringKpiPendingCount");

    if (kpiTotal) kpiTotal.textContent = money(totalAmount);
    if (kpiPaid) kpiPaid.textContent = money(paidAmount);
    if (kpiPending) kpiPending.textContent = money(pendingAmount);
    if (kpiCount) kpiCount.textContent = `${bills.length} ${bills.length === 1 ? "cadastrada" : "cadastradas"}`;
    if (kpiPaidCount) kpiPaidCount.textContent = `${paidCount} ${paidCount === 1 ? "paga" : "pagas"}`;
    if (kpiPendingCount) kpiPendingCount.textContent = `${pendingCount} ${pendingCount === 1 ? "pendente" : "pendentes"}`;

    const progressPct = occurrencesCount > 0 ? Math.round((paidCount / occurrencesCount) * 100) : (bills.length > 0 ? 100 : 0);
    const progressPctEl = $("#recurringProgressPct");
    const progressBarEl = $("#recurringProgressBar");
    if (progressPctEl) progressPctEl.textContent = `${progressPct}% concluído (${paidCount}/${occurrencesCount} pagas)`;
    if (progressBarEl) progressBarEl.style.width = `${progressPct}%`;

    if (listEl) {
        if (!bills.length) {
            listEl.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; padding: 32px 16px;">
                    <p>Nenhuma conta fixa ou assinatura cadastrada ainda.</p>
                    <p style="font-size: 13px; color: var(--muted); margin-top: 4px;">Cadastre seu aluguel, internet, contas de consumo e assinaturas para controlar o vencimento e pagar em 1 clique!</p>
                    <button type="button" class="button button-primary" id="btnEmptyAddRecurring" style="margin-top: 14px;">
                        + Cadastrar primeira conta fixa
                    </button>
                </div>
            `;
            const btnEmpty = $("#btnEmptyAddRecurring");
            if (btnEmpty) {
                btnEmpty.addEventListener("click", () => {
                    const form = $("#recurringForm");
                    if (form) {
                        form.classList.remove("hidden");
                        const nameInput = $("#recurringName");
                        if (nameInput) nameInput.focus();
                        const dateInput = $("#recurringDate");
                        if (dateInput && !dateInput.value) dateInput.value = todayISO();
                        syncDatePicker();
                    }
                });
            }
        } else {
            const sorted = [...bills].sort((a, b) => (a.dueDay || 1) - (b.dueDay || 1));

            // Atualiza estado visual das abas de filtro de status
            document.querySelectorAll(".bills-status-tab").forEach((tab) => {
                tab.classList.toggle("active", (tab.dataset.statusFilter || "all") === currentRecurringStatusFilter);
            });

            const filteredBills = sorted.filter((bill) => {
                const statusInfo = getRecurringBillStatus(bill, month);
                if (currentRecurringStatusFilter === "overdue") {
                    return !statusInfo.isPaid && statusInfo.status === "overdue";
                }
                if (currentRecurringStatusFilter === "pending") {
                    return !statusInfo.isPaid && (statusInfo.status === "pending" || statusInfo.status === "today");
                }
                if (currentRecurringStatusFilter === "paid") {
                    return statusInfo.isPaid === true;
                }
                return true;
            });

            if (!filteredBills.length) {
                const filterLabels = {
                    overdue: "Nenhuma conta vencida encontrada neste mês! 🎉",
                    pending: "Nenhuma conta pendente ou a vencer neste mês.",
                    paid: "Nenhuma conta marcada como paga ainda neste mês."
                };
                listEl.innerHTML = `
                    <div class="empty-state" style="grid-column: 1 / -1; padding: 32px 16px;">
                        <p>${filterLabels[currentRecurringStatusFilter] || "Nenhuma conta encontrada com este status."}</p>
                    </div>
                `;
            } else {
                listEl.innerHTML = filteredBills.map((bill) => {
                    const statusInfo = getRecurringBillStatus(bill, month);
                    const icon = CATEGORY_ICONS[bill.category] || "📄";
                    const freqName = getFrequencyLabel(bill.frequency);
                    const targetDueFormatted = statusInfo.nextDueDate ? formatDate(statusInfo.nextDueDate) : `Dia ${bill.dueDay}`;
                    const statusClass = statusInfo.isPaid ? "paid" : (statusInfo.status === "overdue" ? "overdue" : (statusInfo.status === "today" ? "today" : ""));

                    let badgeDisplay = statusInfo.label;
                    if (statusInfo.isPaid) {
                        badgeDisplay = statusInfo.lastPaidDate ? `✓ Paga (${formatDate(statusInfo.lastPaidDate)})` : "✓ Paga no mês";
                    } else if (statusInfo.status === "overdue") {
                        badgeDisplay = `⚠️ Vencida (${formatDate(statusInfo.nextDueDate)})`;
                    } else if (statusInfo.status === "today") {
                        badgeDisplay = statusInfo.label.startsWith("🚨") ? statusInfo.label : `🚨 ${statusInfo.label}`;
                    } else if (statusInfo.status === "soon") {
                        const cleanSoon = statusInfo.label.split("(")[0].trim();
                        badgeDisplay = `⏳ ${cleanSoon}`;
                    } else {
                        badgeDisplay = "⏳ A vencer";
                    }

                    const billAmount = getBillAmount(bill, month);

                    return `
                        <article class="recurring-card ${statusClass}">
                            <div class="recurring-card-header">
                                <div class="recurring-card-identity">
                                    <div class="recurring-card-icon" aria-hidden="true">${icon}</div>
                                    <div class="recurring-card-titles">
                                        <h4 title="${escapeHTML(bill.name)}">${escapeHTML(bill.name)}</h4>
                                        <div class="recurring-card-sub">
                                            <span class="recurring-cat-tag">${icon} ${escapeHTML(bill.category)}</span>
                                            <span class="recurring-dot" aria-hidden="true">•</span>
                                            <span class="recurring-freq-tag">${freqName}</span>
                                            ${bill.isVariable ? `<span class="recurring-variable-badge" title="Conta com valor variável todo mês">⚡ Variável</span>` : ""}
                                        </div>
                                    </div>
                                </div>
                                <div class="recurring-card-amount">
                                    <strong class="amount-val">${money(billAmount)}</strong>
                                </div>
                            </div>

                            <div class="recurring-card-body">
                                <div class="recurring-info-block">
                                    <div class="recurring-info-row">
                                        <span class="recurring-info-label">Vencimento</span>
                                        <div class="recurring-due-val">
                                            <span>📅 ${targetDueFormatted}</span>
                                            ${bill.subscriptionTime ? `<span class="recurring-time-pill">⏰ às ${bill.subscriptionTime}</span>` : ""}
                                        </div>
                                    </div>
                                    <div class="recurring-info-row">
                                        <span class="recurring-info-label">Status</span>
                                        <span class="recurring-status-badge ${statusInfo.className}">
                                            <span>${badgeDisplay}</span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div class="recurring-card-footer">
                                ${statusInfo.isPaid ? `
                                    <button type="button" class="btn-unpay-recurring" data-action="unpay-recurring" data-id="${bill.id}" data-date="${statusInfo.lastPaidDate || ""}" title="Desmarcar pagamento desta conta">
                                        ↩ Desmarcar pagamento
                                    </button>
                                ` : `
                                    <button type="button" class="btn-pay-recurring" data-action="pay-recurring" data-id="${bill.id}" data-date="${statusInfo.nextDueDate || ""}">
                                        ✓ Marcar como paga
                                    </button>
                                `}
                                <div class="recurring-card-footer-actions">
                                    <button type="button" class="btn-edit-bill-amount btn-action-pill" data-action="edit-bill-amount" data-id="${bill.id}" title="Alterar valor de ${escapeHTML(bill.name)}" aria-label="Alterar valor">
                                        ✏️
                                    </button>
                                    <button type="button" class="btn-delete-recurring btn-action-pill" data-action="delete-recurring" data-id="${bill.id}" title="Excluir conta fixa" aria-label="Excluir conta fixa">
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        </article>
                    `;
                }).join("");
            }
        }
    }

    renderRecurringRowsList();
}

function renderRecurringRowsList() {
    const containers = document.querySelectorAll("#recurringBillsRowsList, #indexRecurringBillsList, #historyRecurringBillsList, .recurring-rows-list");
    if (!containers.length) return;

    const month = selectedMonth();
    const bills = data.recurringBills || [];
    const searchInput = document.querySelector("#searchRecurringRows, .search-recurring-input");
    const query = searchInput ? searchInput.value.trim().toLocaleLowerCase("pt-BR") : "";

    const filtered = bills.filter((b) => {
        if (!query) return true;
        const text = [
            b.name || "",
            b.category || "",
            getFrequencyLabel(b.frequency) || ""
        ].join(" ").toLocaleLowerCase("pt-BR");
        return text.includes(query);
    });

    const sorted = [...filtered].sort((a, b) => (a.dueDay || 1) - (b.dueDay || 1));

    containers.forEach((container) => {
        const isDashboard = container.id === "indexRecurringBillsList";
        const visibleBills = isDashboard ? sorted.slice(0, 4) : sorted;

        if (!visibleBills.length) {
            container.innerHTML = `
                <div class="empty-state" style="padding: 24px 16px;">
                    <div style="font-size: 26px; margin-bottom: 6px;">📋</div>
                    <p style="font-size: 13px; margin: 0;">Nenhuma conta fixa ou assinatura ${query ? "encontrada" : "cadastrada para este período"}.</p>
                    <p style="font-size: 12px; color: var(--muted); margin-top: 4px;">
                        ${bills.length === 0 ? '<a href="contas-fixas.html" class="text-button">+ Cadastrar conta fixa</a>' : 'Altere sua busca para ver outros itens.'}
                    </p>
                </div>
            `;
            return;
        }

        container.innerHTML = visibleBills.map((bill) => {
            const statusInfo = getRecurringBillStatus(bill, month);
            const icon = CATEGORY_ICONS[bill.category] || "📄";
            const freqName = getFrequencyLabel(bill.frequency);
            const targetDueFormatted = statusInfo.nextDueDate ? formatDate(statusInfo.nextDueDate) : `Dia ${bill.dueDay}`;
            const dueWithTime = `${targetDueFormatted}${bill.subscriptionTime ? ` às ${bill.subscriptionTime}` : ""}`;
            const billAmount = getBillAmount(bill, month);

            return `
                <div class="transaction-item recurring-row-item ${statusInfo.isPaid ? "paid" : ""}">
                    <div class="transaction-icon">${icon}</div>

                    <div class="transaction-info">
                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            <h3 style="margin: 0; font-size: 13px; font-weight: 600;">${escapeHTML(bill.name)}</h3>
                            <span class="recurring-status-badge ${statusInfo.className}" style="font-size: 10px; padding: 2px 7px;">
                                <span>${statusInfo.icon}</span>
                                <span>${statusInfo.label}</span>
                            </span>
                        </div>

                        <p style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 4px; font-size: 11px; color: var(--muted);">
                            <span>${escapeHTML(bill.category)}</span>
                            <span>·</span>
                            <span class="recurring-frequency-badge" style="font-size: 10px; padding: 1px 6px;">${freqName}</span>
                            <span>·</span>
                            <span>Vence: <strong style="color: var(--text);">${dueWithTime}</strong></span>
                            ${bill.subscriptionTime ? `<span>·</span><span>⏰ Assinado às ${bill.subscriptionTime}</span>` : ""}
                        </p>
                    </div>

                    <div class="transaction-right">
                        <div class="recurring-amount-group">
                            ${bill.isVariable ? `<span class="recurring-variable-badge" title="Conta com valor variável todo mês">⚡ Variável</span>` : ""}
                            <span class="recurring-amount-val expense-text">−${money(billAmount)}</span>
                            <button type="button" class="btn-edit-bill-amount btn-edit-pill" data-action="edit-bill-amount" data-id="${bill.id}" title="Alterar valor desta conta neste mês (${formatMonthName(month)})" aria-label="Alterar valor de ${escapeHTML(bill.name)}">
                                ✏️
                            </button>
                        </div>

                        <div class="recurring-actions-group transaction-actions">
                            ${statusInfo.isPaid ? `
                                <button
                                    type="button"
                                    class="mini-button btn-unpay-recurring"
                                    data-action="unpay-recurring"
                                    data-id="${bill.id}"
                                    data-date="${statusInfo.lastPaidDate || ""}"
                                    title="Desmarcar pagamento desta conta">
                                    Desmarcar
                                </button>
                            ` : `
                                <button
                                    type="button"
                                    class="mini-button btn-pay-recurring"
                                    data-action="pay-recurring"
                                    data-id="${bill.id}"
                                    data-date="${statusInfo.nextDueDate || ""}"
                                    title="Pagar conta">
                                    ✓ Pagar
                                </button>
                            `}

                            <button
                                type="button"
                                class="btn-delete-recurring btn-action delete btn-delete-pill"
                                data-action="delete-recurring"
                                data-id="${bill.id}"
                                title="Excluir conta fixa"
                                aria-label="Excluir conta fixa">
                                🗑
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    });
}

function renderRecurringAlertBanner() {
    const banner = $("#recurringAlertBanner");
    if (!banner) return;

    const bills = data.recurringBills || [];
    if (!bills.length) {
        banner.classList.add("hidden");
        return;
    }

    const month = selectedMonth();
    let pendingCount = 0;
    let pendingTotal = 0;

    bills.forEach((b) => {
        const occs = getBillOccurrencesInMonth(b, month);
        occs.forEach((d) => {
            if (!isBillOccurrencePaid(b, d)) {
                pendingCount++;
                pendingTotal += getBillAmount(b, month);
            }
        });
    });

    banner.classList.remove("hidden");

    if (pendingCount > 0) {
        banner.classList.remove("all-paid");
        banner.innerHTML = `
            <div class="recurring-alert-content">
                <span class="recurring-alert-icon">🔔</span>
                <div>
                    <strong>Contas do mês a pagar:</strong> Você tem ${pendingCount} ${pendingCount === 1 ? "vencimento pendente" : "vencimentos pendentes"} somando ${money(pendingTotal)}.
                </div>
            </div>
            <a href="contas-fixas.html" class="recurring-alert-btn">Ver contas fixas →</a>
        `;
    } else {
        banner.classList.add("all-paid");
        banner.innerHTML = `
            <div class="recurring-alert-content">
                <span class="recurring-alert-icon">🎉</span>
                <div>
                    <strong>Tudo em dia!</strong> Todas as suas contas fixas deste mês (${bills.length}) estão pagas.
                </div>
            </div>
            <a href="contas-fixas.html" class="recurring-alert-btn">Gerenciar contas fixas →</a>
        `;
    }
}

function renderAll() {
    renderSummary();
    renderMonthlyChart();
    renderCategoryChart();
    renderTransactions();
    renderPlanning();
    if (typeof renderCustomGoals === "function") renderCustomGoals();
    renderSettings();
    renderAgenda();
    renderHistoricalReports();
    renderRecurringBills();
    renderRecurringAlertBanner();
    renderReports();
    setupDemoBanner();
    if (window.MFProjections && typeof window.MFProjections.renderDashboardWidgets === "function") {
        window.MFProjections.renderDashboardWidgets();
    }
    if (window.MFFinanceSplit && typeof window.MFFinanceSplit.renderSplitWidget === "function") {
        window.MFFinanceSplit.renderSplitWidget();
    }
}

/* ==============================
   SELETOR DE CATEGORIAS
================================ */

function closeCategoryDrawer() {
    const picker = $("#categoryPicker");
    const button = $("#categoryPickerButton");
    const form = $("#transactionForm");

    if (!picker || !button) return;

    picker.classList.remove("open");
    button.setAttribute("aria-expanded", "false");
    if (form) form.classList.remove("category-drawer-open");
}

function openCategoryDrawer() {
    const picker = $("#categoryPicker");
    const button = $("#categoryPickerButton");
    const form = $("#transactionForm");

    if (!picker || !button) return;

    picker.classList.add("open");
    button.setAttribute("aria-expanded", "true");
    if (form) form.classList.add("category-drawer-open");
}

function syncCategoryPicker(value) {
    const select = $("#category");
    const label = $("#categoryPickerLabel");
    const iconEl = $("#categoryPickerIcon");
    const customInput = $("#customCategory");

    if (!select || !label) return;

    const type = $("#type") ? $("#type").value : "despesa";
    const categories = type === "receita" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const cat = categories.find((c) => c.name === value) || { name: value || "Outros", icon: CATEGORY_ICONS[value] || "📦" };

    select.value = cat.name;
    label.textContent = cat.name;
    if (iconEl) iconEl.textContent = cat.icon;

    if (!categories.some((c) => c.name === value)) {
        if (customInput) customInput.value = value || "";
    }

    document.querySelectorAll(".category-option").forEach((button) => {
        const selected = button.dataset.value === select.value;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-selected", String(selected));
    });
}

function renderCategoryOptions(type = "despesa", selectedValue = null) {
    const select = $("#category");
    const drawer = $("#categoryOptions");
    const label = $("#categoryPickerLabel");
    const iconEl = $("#categoryPickerIcon");
    const customInput = $("#customCategory");

    if (!select || !drawer) return;

    const categories = type === "receita" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const currentVal = selectedValue || select.value;
    const isValidCategory = categories.some((c) => c.name === currentVal);
    const targetValue = isValidCategory
        ? currentVal
        : (categories.find((c) => c.name === "Outros") ? "Outros" : categories[0].name);

    select.innerHTML = "";
    categories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat.name;
        opt.textContent = `${cat.icon} ${cat.name}`;
        if (cat.name === targetValue) opt.selected = true;
        select.appendChild(opt);
    });

    drawer.innerHTML = "";
    categories.forEach((cat) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "category-option split-option";
        btn.setAttribute("role", "option");
        btn.dataset.value = cat.name;
        const isSelected = cat.name === targetValue;
        btn.classList.toggle("selected", isSelected);
        btn.setAttribute("aria-selected", String(isSelected));
        btn.innerHTML = `
            <div class="split-option-icon-box">${cat.icon}</div>
            <div class="split-option-text">
                <strong class="split-option-title">${cat.name}</strong>
                <span class="split-option-desc">${cat.desc || "Categoria de lançamento"}</span>
            </div>
            <span class="split-option-check" aria-hidden="true">✓</span>
        `;
        drawer.appendChild(btn);
    });

    const selectedCat = categories.find((c) => c.name === targetValue) || categories[0];
    if (iconEl) iconEl.textContent = selectedCat.icon;
    if (label) {
        label.textContent = selectedCat.name;
    }

    if (customInput) {
        customInput.placeholder = type === "receita"
            ? "Ex.: Consultoria, venda de artesanato..."
            : "Ex.: Academia, dentista...";
        if (!selectedValue) {
            customInput.value = "";
        }
    }
}

function setupCategoryPicker() {
    const picker = $("#categoryPicker");
    const button = $("#categoryPickerButton");
    const options = $("#categoryOptions");
    const select = $("#category");
    const customInput = $("#customCategory");

    if (!picker || !button || !options || !select || !customInput) {
        return;
    }

    const typeSelect = $("#type");
    if (typeSelect) {
        typeSelect.addEventListener("change", (e) => {
            renderCategoryOptions(e.target.value);
        });
    }

    button.addEventListener("click", () => {
        if (picker.classList.contains("open")) {
            closeCategoryDrawer();
        } else {
            openCategoryDrawer();
        }
    });

    options.addEventListener("click", (event) => {
        const optionButton = event.target.closest(".category-option");

        if (!optionButton) return;

        select.value = optionButton.dataset.value;
        customInput.value = "";

        syncCategoryPicker(select.value);
        closeCategoryDrawer();
    });

    document.addEventListener("click", (event) => {
        if (!picker.contains(event.target)) {
            closeCategoryDrawer();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeCategoryDrawer();
        }
    });

    customInput.addEventListener("input", () => {
        if (customInput.value.trim()) {
            closeCategoryDrawer();
        }
    });

    const initialType = typeSelect ? typeSelect.value : "despesa";
    renderCategoryOptions(initialType, select.value);
    setupCategoryAutoSuggestion();
}

function syncSplitPicker(value) {
    const select = $("#splitType");
    const label = $("#splitTypeLabel");
    const icon = $("#splitTypeIcon");
    if (!select) return;

    const val = value || select.value || "individual";
    select.value = val;

    const splitInfo = {
        individual: { icon: "👤", text: "Individual (100% meu)" },
        shared_50: { icon: "👥", text: "Compartilhado (50% meu / 50% parceiro)" },
        partner: { icon: "🤝", text: "Pago pelo parceiro(a) / colega" }
    };

    const current = splitInfo[val] || splitInfo.individual;
    if (label) label.textContent = current.text;
    if (icon) icon.textContent = current.icon;

    document.querySelectorAll(".split-option").forEach((btn) => {
        const isMatch = btn.dataset.value === val;
        btn.classList.toggle("selected", isMatch);
        btn.setAttribute("aria-selected", String(isMatch));
    });
}

function setupSplitTypePicker() {
    const picker = $("#splitTypePicker");
    const button = $("#splitTypeButton");
    const options = $("#splitTypeOptions");
    const select = $("#splitType");

    if (!picker || !button || !options || !select) return;

    syncSplitPicker(select.value);

    button.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = picker.classList.contains("open");
        if (isOpen) {
            picker.classList.remove("open");
            button.setAttribute("aria-expanded", "false");
        } else {
            if (typeof closeCategoryDrawer === "function") closeCategoryDrawer();
            picker.classList.add("open");
            button.setAttribute("aria-expanded", "true");
        }
    });

    options.addEventListener("click", (e) => {
        const opt = e.target.closest(".split-option");
        if (!opt) return;

        const val = opt.dataset.value;
        syncSplitPicker(val);
        select.dispatchEvent(new Event("change", { bubbles: true }));

        picker.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
    });

    document.addEventListener("click", (e) => {
        if (!picker.contains(e.target)) {
            picker.classList.remove("open");
            button.setAttribute("aria-expanded", "false");
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && picker.classList.contains("open")) {
            picker.classList.remove("open");
            button.setAttribute("aria-expanded", "false");
        }
    });

    const typeSelect = $("#type");
    const splitContainer = $("#splitFieldContainer");
    if (typeSelect && splitContainer) {
        const updateSplitVisibility = () => {
            const isExpense = typeSelect.value === "despesa";
            splitContainer.style.display = isExpense ? "" : "none";
        };
        typeSelect.addEventListener("change", updateSplitVisibility);
        updateSplitVisibility();
    }
}

function setupCategoryAutoSuggestion() {
    const descInput = $("#description");
    const catPicker = $("#categoryPicker");
    const catSelect = $("#category");
    const typeSelect = $("#type");

    if (!descInput || !catPicker || !catSelect) return;

    let pill = $("#categorySuggestionPill");
    if (!pill) {
        pill = document.createElement("div");
        pill.id = "categorySuggestionPill";
        pill.className = "category-suggestion-pill hidden";
        catPicker.parentElement.insertBefore(pill, catPicker);
    }

    function checkSuggestion() {
        const type = typeSelect ? typeSelect.value : "despesa";
        if (type !== "despesa") {
            pill.classList.add("hidden");
            pill.dataset.category = "";
            return;
        }

        const suggestedCat = suggestCategoryFromText(descInput.value);
        if (suggestedCat && suggestedCat !== catSelect.value) {
            const icon = CATEGORY_ICONS[suggestedCat] || "📦";
            pill.innerHTML = `
                <span class="suggestion-text">💡 Sugestão para sua descrição: <strong>${icon} ${escapeHTML(suggestedCat)}</strong></span>
                <button type="button" class="suggestion-apply-btn" id="btnApplySuggestedCat">Aplicar</button>
            `;
            pill.dataset.category = suggestedCat;
            pill.classList.remove("hidden");
        } else {
            pill.classList.add("hidden");
            pill.dataset.category = "";
        }
    }

    pill.addEventListener("click", () => {
        const cat = pill.dataset.category;
        if (cat) {
            syncCategoryPicker(cat);
            pill.classList.add("hidden");
            pill.dataset.category = "";
        }
    });

    descInput.addEventListener("input", checkSuggestion);
    descInput.addEventListener("change", checkSuggestion);
}

/* =========================================
   SISTEMA INTERNACIONAL DE IDIOMAS & DATAS (i18n)
========================================= */


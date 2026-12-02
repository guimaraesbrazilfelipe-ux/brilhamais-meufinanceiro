function renderSummary() {
    const balanceElement = $("#monthBalance");
    const incomeElement = $("#monthIncome");
    const expensesElement = $("#monthExpenses");
    const savingsElement = $("#savingsRate");
    const txCountPill = $("#txCountPill");
    const incomeCountPill = $("#incomeCountPill");
    const expenseCountPill = $("#expenseCountPill");
    const savingsProgressBar = $("#savingsProgressBar");

    const m = selectedMonth();
    const summary = getMonthlySummary(m);
    const monthTx = transactionsForMonth(m).filter((t) => !t.recurringBillId);
    const incomeCount = monthTx.filter(t => t.type === "receita").length;
    const expenseCount = monthTx.filter(t => t.type === "despesa").length;

    if (balanceElement) {
        balanceElement.textContent = money(summary.balance);
        balanceElement.style.color = summary.balance < 0 ? "var(--red)" : "var(--text)";
    }
    if (incomeElement) {
        incomeElement.textContent = money(summary.income);
    }
    if (expensesElement) {
        expensesElement.textContent = money(summary.expenses);
    }
    if (savingsElement) {
        savingsElement.textContent = formatPercent(summary.savingsRate);
    }
    if (txCountPill) {
        txCountPill.textContent = `${monthTx.length} lançamento${monthTx.length !== 1 ? "s" : ""}`;
    }
    if (incomeCountPill) {
        incomeCountPill.textContent = `${incomeCount} entrada${incomeCount !== 1 ? "s" : ""}`;
    }
    if (expenseCountPill) {
        expenseCountPill.textContent = `${expenseCount} saída${expenseCount !== 1 ? "s" : ""}`;
    }
    if (savingsProgressBar) {
        const clampedPct = Math.max(0, Math.min(100, summary.savingsRate));
        savingsProgressBar.style.width = `${clampedPct}%`;
    }

    // Comparador "Vs. Mês Anterior" nos 4 cards principais
    const [curYr, curMo] = m.split("-").map(Number);
    const prevDateObj = new Date(curYr, curMo - 2, 1, 12);
    const prevM = `${prevDateObj.getFullYear()}-${String(prevDateObj.getMonth() + 1).padStart(2, "0")}`;
    const prevSum = getMonthlySummary(prevM);

    function applyDeltaPill(elId, curVal, prevVal, { invertGood = false, isPercentPoints = false } = {}) {
        const el = $(elId);
        if (!el) return;
        el.className = "summary-delta-pill";
        if (curVal === 0 && prevVal === 0) {
            el.textContent = "• Sem histórico anterior";
            el.classList.add("delta-neutral");
            return;
        }
        if (isPercentPoints) {
            const diff = curVal - prevVal;
            const sign = diff > 0 ? "+" : "";
            const arrow = diff > 0 ? "▲" : (diff < 0 ? "▼" : "•");
            el.textContent = `${arrow} ${sign}${diff.toFixed(1).replace(".", ",")} p.p. vs. mês ant.`;
            el.classList.add(diff > 0.1 ? "delta-good" : (diff < -0.1 ? "delta-bad" : "delta-neutral"));
            return;
        }
        if (prevVal === 0) {
            el.textContent = curVal > 0 ? "▲ Novo neste mês" : "▼ Novo neste mês";
            el.classList.add(invertGood ? (curVal > 0 ? "delta-bad" : "delta-good") : (curVal > 0 ? "delta-good" : "delta-bad"));
            return;
        }
        const pct = ((curVal - prevVal) / Math.abs(prevVal)) * 100;
        const arrow = pct > 0.5 ? "▲" : (pct < -0.5 ? "▼" : "•");
        const sign = pct > 0 ? "+" : "";
        el.textContent = `${arrow} ${sign}${pct.toFixed(1).replace(".", ",")}% vs. mês ant.`;
        const isPositiveChange = pct > 0.5;
        const isNegativeChange = pct < -0.5;
        if (!isPositiveChange && !isNegativeChange) {
            el.classList.add("delta-neutral");
        } else {
            const good = invertGood ? isNegativeChange : isPositiveChange;
            el.classList.add(good ? "delta-good" : "delta-bad");
        }
    }

    applyDeltaPill("#deltaMonthBalance", summary.balance, prevSum.balance);
    applyDeltaPill("#deltaMonthIncome", summary.income, prevSum.income);
    applyDeltaPill("#deltaMonthExpenses", summary.expenses, prevSum.expenses, { invertGood: true });
    applyDeltaPill("#deltaSavingsRate", summary.savingsRate, prevSum.savingsRate, { isPercentPoints: true });

    renderContextualInsight(summary, m);
    renderDashboardBudgetBreakdown(summary, m);
    if (typeof renderWalletBalances === "function") renderWalletBalances(m);
    if (typeof renderOverviewExtraWidgets === "function") renderOverviewExtraWidgets();
}

function renderWalletBalances(monthStr) {
    const container = $("#walletBalancesSection");
    if (!container) return;

    const m = monthStr || selectedMonth();
    const txs = transactionsForMonth(m);
    const wallets = (typeof WALLET_OPTIONS !== "undefined") ? WALLET_OPTIONS : [
        { id: "conta", label: "Conta Corrente", icon: "🏦" },
        { id: "cartao", label: "Cartão de Crédito", icon: "💳" },
        { id: "dinheiro", label: "Dinheiro / Pix", icon: "💵" },
        { id: "reserva", label: "Reserva / Invest.", icon: "💎" }
    ];

    const totals = {};
    wallets.forEach(w => { totals[w.id] = { income: 0, expense: 0 }; });
    txs.forEach(t => {
        const wid = totals[t.wallet] ? t.wallet : "conta";
        if (t.type === "receita") totals[wid].income += Number(t.amount || 0);
        else totals[wid].expense += Number(t.amount || 0);
    });

    container.innerHTML = `
        <div class="panel wallet-balances-panel">
            <div class="panel-heading">
                <div>
                    <h2>🏦 Movimentação por Carteira (${monthLabel(m)})</h2>
                    <p>Distribuição de entradas e saídas por conta, cartão, dinheiro ou reserva no mês.</p>
                </div>
            </div>
            <div class="wallet-cards-grid">
                ${wallets.map(w => {
                    const st = totals[w.id];
                    const net = st.income - st.expense;
                    return `
                        <div class="wallet-mini-card">
                            <div class="wallet-mini-head">
                                <span>${w.icon} ${escapeHTML(w.label)}</span>
                            </div>
                            <strong class="wallet-mini-net ${net < 0 ? "text-danger" : ""}">${money(net)}</strong>
                            <span class="wallet-mini-sub">+${money(st.income)} • -${money(st.expense)}</span>
                        </div>
                    `;
                }).join("")}
            </div>
        </div>
    `;
}

function renderContextualInsight(summary, m, periodOptions = null) {
    const container = $("#contextInsightCard");
    if (!container) return;

    const income = Number(summary.income || 0);
    const expenses = Number(summary.expenses || 0);
    const balance = Number(summary.balance || 0);
    const savingsRate = Number(summary.savingsRate || 0);
    const pendingBills = Number(summary.pendingRecurringExpenses || 0);
    const projBal = Number(summary.projectedBalance !== undefined ? summary.projectedBalance : balance);
    const projRate = Number(summary.projectedSavingsRate !== undefined ? summary.projectedSavingsRate : savingsRate);

    const isYear = periodOptions && (periodOptions.mode === "this_year" || periodOptions.mode === "last_2_years");
    const isWeek = periodOptions && periodOptions.mode === "this_week";
    const periodName = isYear
        ? `no período (${periodOptions.label})`
        : (isWeek ? "nesta semana" : `neste mês (${monthLabel(m)})`);

    let messageHtml = "";
    let actionsHtml = "";
    let stateClass = "state-neutral";

    if (income === 0 && expenses === 0) {
        stateClass = "state-empty";
        messageHtml = `
            <div class="insight-msg">
                <span class="insight-icon">👋</span>
                <div>
                    <strong>Comece seu planejamento para ${isYear ? periodOptions.label : monthLabel(m)}</strong>
                    <p>Ainda não há receitas ou despesas cadastradas para este período. Cadastre sua renda líquida e primeiras contas para calcular o saldo previsto.</p>
                </div>
            </div>
        `;
        actionsHtml = `
            <a href="configuracoes.html" class="button button-primary insight-btn">💵 Cadastrar renda</a>
            <a href="lancamentos.html" class="button button-secondary insight-btn">+ Novo lançamento</a>
        `;
    } else if (income === 0 && expenses > 0) {
        stateClass = "state-warning";
        messageHtml = `
            <div class="insight-msg">
                <span class="insight-icon">ℹ️</span>
                <div>
                    <strong>Resultado parcial ${periodName}</strong>
                    <p>Seus gastos cadastrados somam <strong>${money(expenses)}</strong>, mas nenhuma renda líquida foi cadastrada para este período. Cadastre sua renda para saber seu saldo real.</p>
                </div>
            </div>
        `;
        actionsHtml = `
            <a href="configuracoes.html" class="button button-primary insight-btn">💵 Cadastrar salário líquido</a>
            <a href="lancamentos.html?type=receita" class="button button-secondary insight-btn">+ Receita extra</a>
        `;
    } else if (isYear && pendingBills > 0) {
        // Balanço Anual com contas a vencer / projeção realista (Item 2 e 3)
        stateClass = projBal >= 0 ? "state-success" : "state-warning";
        messageHtml = `
            <div class="insight-msg">
                <span class="insight-icon">📊</span>
                <div>
                    <strong>Balanço Anual para ${periodOptions.label}: Saldo projetado de ${money(projBal)} (${formatPercent(projRate)})</strong>
                    <p>Renda total de <strong>${money(income)}</strong>, com <strong>${money(expenses)}</strong> em despesas já pagas e <strong>${money(pendingBills)}</strong> em contas fixas a pagar no decorrer do ano. O saldo líquido projetado é de <strong>${money(projBal)}</strong>.${summary.yearGoalTotal > 0 ? ` Cumprindo a meta de economia anual de <strong>${money(summary.yearGoalTotal)}</strong>, restarão <strong>${money(summary.projectedFreeBalance)}</strong> de saldo livre.` : ""}</p>
                </div>
            </div>
        `;
        actionsHtml = `
            <a href="contas-fixas.html" class="button button-secondary insight-btn">⟳ Revisar contas fixas</a>
            <a href="planejamento.html" class="button button-secondary insight-btn">◎ Ajustar metas e limites</a>
        `;
    } else if (balance < 0) {
        stateClass = "state-danger";
        messageHtml = `
            <div class="insight-msg">
                <span class="insight-icon">⚠️</span>
                <div>
                    <strong>Seus gastos cadastrados superam a receita em ${money(Math.abs(balance))} ${periodName}</strong>
                    <p>Suas despesas cadastradas totalizam ${money(expenses)} contra ${money(income)} de receitas. Você pode revisar seus lançamentos ou adicionar entradas extras para equilibrar as contas.</p>
                </div>
            </div>
        `;
        actionsHtml = `
            <a href="lancamentos.html" class="button button-secondary insight-btn">🔍 Revisar despesas</a>
            <a href="lancamentos.html?type=receita" class="button button-secondary insight-btn">💰 Adicionar receita extra</a>
            <a href="contas-fixas.html" class="button button-secondary insight-btn">⟳ Conferir contas fixas</a>
        `;
    } else if (balance > 0) {
        stateClass = "state-success";
        const rateToDisplay = isYear ? projRate : savingsRate;
        const balToDisplay = isYear ? projBal : balance;
        messageHtml = `
            <div class="insight-msg">
                <span class="insight-icon">🎉</span>
                <div>
                    <strong>Você economizou ${money(balToDisplay)} (${formatPercent(rateToDisplay)}) ${periodName}</strong>
                    <p>Suas receitas cadastradas cobriram as despesas com saldo positivo restante. Uma ótima oportunidade para reforçar sua reserva de emergência.</p>
                </div>
            </div>
        `;
        actionsHtml = `
            <a href="relatorios.html" class="button button-secondary insight-btn">▥ Ver relatórios completos</a>
            <a href="planejamento.html" class="button button-secondary insight-btn">◎ Definir meta de economia</a>
        `;
    } else {
        stateClass = "state-neutral";
        messageHtml = `
            <div class="insight-msg">
                <span class="insight-icon">⚖️</span>
                <div>
                    <strong>Receitas e despesas equilibradas ${periodName}</strong>
                    <p>As entradas e saídas cadastradas estão no mesmo valor (${money(income)}).</p>
                </div>
            </div>
        `;
        actionsHtml = `
            <a href="historico.html" class="button button-secondary insight-btn">◷ Ver histórico de movimentações</a>
        `;
    }

    container.className = `context-insight-card ${stateClass}`;
    container.innerHTML = `
        <div class="insight-body">
            ${messageHtml}
            <div class="insight-actions">
                ${actionsHtml}
            </div>
        </div>
    `;
}

function renderDashboardBudgetBreakdown(summary, m) {
    const container = $("#dashboardBudgetBreakdown");
    if (!container) return;

    const income = Number(summary.income || 0);
    const monthTxs = (data.transactions || []).filter((t) => t.date.startsWith(m) && !t.recurringBillId);

    const manualExpenses = monthTxs.filter((t) => t.type === "despesa").reduce((sum, t) => sum + Number(t.amount || 0), 0);

    let recPaid = 0;
    let recPending = 0;
    const catTotals = {};

    monthTxs.filter((t) => t.type === "despesa").forEach((t) => {
        catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount || 0);
    });

    (data.recurringBills || []).forEach((b) => {
        const occs = getBillOccurrencesInMonth(b, m);
        const amt = getBillAmount(b, m);
        occs.forEach((d) => {
            const isPaid = isBillOccurrencePaid(b, d);
            if (isPaid) {
                recPaid += amt;
            } else {
                recPending += amt;
            }
            const cat = b.category || "Assinaturas";
            catTotals[cat] = (catTotals[cat] || 0) + amt;
        });
    });

    const totalPaid = manualExpenses + recPaid;
    const totalPending = recPending;
    const totalExpenses = totalPaid + totalPending;
    const available = income - totalExpenses;
    const compromisedPct = income > 0 ? (totalExpenses / income) * 100 : (totalExpenses > 0 ? 100 : 0);
    const clampedCompromised = Math.min(100, Math.max(0, compromisedPct));

    let progressColor = "#007E7A";
    let statusBadgeText = "Orçamento saudável";
    let badgeClass = "badge-success";
    if (compromisedPct >= 100) {
        progressColor = "#ef4444";
        statusBadgeText = "Gastos superam a renda";
        badgeClass = "badge-danger";
    } else if (compromisedPct >= 75) {
        progressColor = "#00B3A6";
        statusBadgeText = "Atenção: renda muito comprometida";
        badgeClass = "badge-warning";
    }

    const catEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

    container.innerHTML = `
        <div class="budget-breakdown-card">
            <div class="budget-breakdown-header">
                <div>
                    <span class="budget-tag ${badgeClass}">💰 Disponível após despesas cadastradas</span>
                    <h3 class="budget-available-value ${available < 0 ? "negative" : ""}">${money(available)}</h3>
                    <p class="budget-estimate-hint">
                        ℹ️ Estimativa baseada na renda e despesas cadastradas para ${monthLabel(m)}. O saldo projetado considera contas futuras e não reflete dinheiro imediatamente liberado na conta corrente.
                    </p>
                </div>
                <div class="budget-status-pill ${badgeClass}">
                    ${statusBadgeText}
                </div>
            </div>

            <!-- Progresso de Comprometimento da Renda -->
            <div class="compromised-section">
                <div class="compromised-header">
                    <span>Comprometimento da renda líquida:</span>
                    <strong>${formatPercent(compromisedPct)} (${money(totalExpenses)} de ${money(income)})</strong>
                </div>
                <div class="compromised-bar-bg">
                    <div class="compromised-bar-fill" style="width: ${clampedCompromised}%; background: ${progressColor};"></div>
                </div>
            </div>

            <!-- Divisão: Despesas Pagas vs Previstas a Vencer -->
            <div class="paid-vs-pending-grid">
                <div class="flow-kpi-item paid">
                    <span class="flow-kpi-icon">✓</span>
                    <div>
                        <span class="flow-kpi-label">Despesas já pagas</span>
                        <strong class="flow-kpi-value">${money(totalPaid)}</strong>
                    </div>
                </div>
                <div class="flow-kpi-item pending">
                    <span class="flow-kpi-icon">⏳</span>
                    <div>
                        <span class="flow-kpi-label">Despesas previstas a vencer</span>
                        <strong class="flow-kpi-value">${money(totalPending)}</strong>
                    </div>
                </div>
                <div class="flow-kpi-item income">
                    <span class="flow-kpi-icon">💵</span>
                    <div>
                        <span class="flow-kpi-label">Renda líquida do mês</span>
                        <strong class="flow-kpi-value">${money(income)}</strong>
                    </div>
                </div>
            </div>

            <!-- Distribuição de Gastos por Categoria na Visão Inicial -->
            <div class="dashboard-cat-distribution">
                <div class="dashboard-cat-header">
                    <h4>Distribuição por categorias de despesa</h4>
                    <a href="relatorios.html" class="text-button">Ver análise completa →</a>
                </div>
                ${!catEntries.length ? `
                    <p class="empty-state-text" style="font-size: 13px; color: var(--muted); margin: 6px 0 0;">Nenhuma despesa registrada para este mês ainda.</p>
                ` : `
                    <div class="dashboard-cat-list">
                        ${catEntries.slice(0, 5).map(([cat, amt], idx) => {
                            const icon = CATEGORY_ICONS[cat] || "📦";
                            const pct = totalExpenses > 0 ? (amt / totalExpenses) * 100 : 0;
                            const color = COLORS[idx % COLORS.length];
                            return `
                                <div class="dashboard-cat-row">
                                    <div class="dashboard-cat-info">
                                        <span>${icon} <strong>${escapeHTML(cat)}</strong></span>
                                        <span>${money(amt)} <small>(${formatPercent(pct)})</small></span>
                                    </div>
                                    <div class="dashboard-cat-bar-bg">
                                        <div class="dashboard-cat-bar-fill" style="width: ${pct}%; background: ${color};"></div>
                                    </div>
                                </div>
                            `;
                        }).join("")}
                    </div>
                `}
            </div>
        </div>
    `;
}

let indexChartMode = "6_months";

function getIndexChartReferenceDate() {
    const el = $("#indexChartDate");
    return (el && el.value) ? el.value : (selectedDate() || todayISO());
}

function setupIndexChartControls() {
    const dateInput = $("#indexChartDate");
    const dpContainer = $("#indexChartDatePickerContainer");
    const periodPicker = $("#indexChartPeriodPicker");
    const periodBtn = $("#indexChartPeriodButton");
    const periodIcon = $("#indexChartPeriodIcon");
    const periodLabel = $("#indexChartPeriodLabel");
    const periodOptions = $("#indexChartPeriodOptions");

    if (dateInput && !dateInput.value) {
        dateInput.value = selectedDate() || todayISO();
        if (dpContainer && dpContainer._syncDatePicker) dpContainer._syncDatePicker();
    }

    if (dateInput) {
        dateInput.addEventListener("change", () => {
            renderMonthlyChart();
            renderCategoryChart();
        });
    }

    if (periodBtn && periodPicker && periodOptions) {
        periodBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = periodPicker.classList.toggle("open");
            periodBtn.setAttribute("aria-expanded", String(isOpen));
        });

        periodOptions.addEventListener("click", (e) => {
            const opt = e.target.closest(".split-option");
            if (!opt) return;
            periodOptions.querySelectorAll(".split-option").forEach(o => {
                o.classList.remove("selected");
                o.setAttribute("aria-selected", "false");
            });
            opt.classList.add("selected");
            opt.setAttribute("aria-selected", "true");

            indexChartMode = opt.dataset.mode || "6_months";
            if (periodIcon) periodIcon.textContent = opt.dataset.icon || "📊";
            if (periodLabel) periodLabel.textContent = opt.dataset.label || "Últimos 6 meses";

            periodPicker.classList.remove("open");
            periodBtn.setAttribute("aria-expanded", "false");

            renderMonthlyChart();
            renderCategoryChart();
        });

        document.addEventListener("click", (e) => {
            if (!periodPicker.contains(e.target)) {
                periodPicker.classList.remove("open");
                periodBtn.setAttribute("aria-expanded", "false");
            }
        });
    }
}

function renderMonthlyChart() {
    const canvas = $("#monthlyChart");
    if (!canvas) return;

    const labels = [];
    const incomeValues = [];
    const expenseValues = [];

    const isReportsPage = !!$("#reportPeriodPicker");
    const filter = isReportsPage ? getReportDateFilter() : null;
    const refDate = isReportsPage ? (selectedDate() || todayISO()) : getIndexChartReferenceDate();
    const refMonth = refDate.slice(0, 7);
    const activeMode = isReportsPage ? (filter ? filter.mode : "6_months") : indexChartMode;

    const subEl = $("#monthlyChartSubtitle");
    if (subEl && !isReportsPage) {
        const modeTitles = {
            "6_months": `Últimos 6 meses até ${monthLabel(refMonth)} com tendência de saldo`,
            "this_month_daily": `Evolução diária em ${monthLabel(refMonth)}`,
            "this_year": `Comparativo anual de ${refMonth.slice(0, 4)} (12 meses)`,
            "last_2_years": `Histórico de 24 meses até ${monthLabel(refMonth)}`
        };
        subEl.textContent = modeTitles[activeMode] || modeTitles["6_months"];
    }

    if (activeMode === "this_week") {
        const days = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
        const d = new Date(`${refDate}T12:00:00`);
        const dayOfWeek = (d.getDay() + 6) % 7;
        const monday = new Date(d);
        monday.setDate(d.getDate() - dayOfWeek);

        for (let i = 0; i < 7; i++) {
            const curDay = new Date(monday);
            curDay.setDate(monday.getDate() + i);
            const iso = toISODate(curDay);
            const dayNum = String(curDay.getDate()).padStart(2, "0");
            const monNum = String(curDay.getMonth() + 1).padStart(2, "0");
            labels.push(`${days[i]} ${dayNum}/${monNum}`);

            const dayTxs = (data.transactions || []).filter(t => !t.recurringBillId && t.date === iso);
            const dayInc = dayTxs.filter(t => t.type === "receita").reduce((s, t) => s + t.amount, 0);
            let dayExp = dayTxs.filter(t => t.type === "despesa").reduce((s, t) => s + t.amount, 0);

            (data.recurringBills || []).forEach(b => {
                if (isBillOccurrencePaid(b, iso)) dayExp += getBillAmount(b, iso.slice(0, 7));
            });

            incomeValues.push(dayInc);
            expenseValues.push(dayExp);
        }
    } else if (activeMode === "this_month_daily") {
        const [y, m] = refMonth.split("-").map(Number);
        const daysInMonth = new Date(y, m, 0).getDate();
        const salDay = Number(data.salaryConfig?.day || 5);
        const salAmt = getSalaryForMonth(refMonth);

        for (let day = 1; day <= daysInMonth; day++) {
            const iso = `${refMonth}-${String(day).padStart(2, "0")}`;
            labels.push(String(day).padStart(2, "0"));
            const dayTxs = (data.transactions || []).filter(t => !t.recurringBillId && t.date === iso);
            let dayInc = dayTxs.filter(t => t.type === "receita").reduce((s, t) => s + t.amount, 0);
            if (day === salDay && salAmt > 0 && !dayTxs.some(t => t.type === "receita" && t.category === "Salário")) {
                dayInc += salAmt;
            }
            let dayExp = dayTxs.filter(t => t.type === "despesa").reduce((s, t) => s + t.amount, 0);
            (data.recurringBills || []).forEach(b => {
                if (isBillOccurrencePaid(b, iso)) dayExp += getBillAmount(b, refMonth);
            });
            incomeValues.push(dayInc);
            expenseValues.push(dayExp);
        }
    } else if (activeMode === "this_year") {
        const y = refMonth.slice(0, 4);
        const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
        for (let m = 1; m <= 12; m++) {
            const k = `${y}-${String(m).padStart(2, "0")}`;
            const sum = getMonthlySummary(k);
            labels.push(monthNames[m - 1]);
            incomeValues.push(sum.income);
            expenseValues.push(sum.expenses);
        }
    } else if (activeMode === "last_2_years") {
        const [year, month] = refMonth.split("-").map(Number);
        for (let i = 23; i >= 0; i--) {
            const date = new Date(year, month - 1 - i, 1, 12);
            const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0")].join("-");
            const sum = getMonthlySummary(key);
            labels.push(monthLabel(key));
            incomeValues.push(sum.income);
            expenseValues.push(sum.expenses);
        }
    } else {
        const [year, month] = refMonth.split("-").map(Number);
        for (let i = 5; i >= 0; i--) {
            const date = new Date(year, month - 1 - i, 1, 12);
            const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0")].join("-");
            const summary = getMonthlySummary(key);
            labels.push(monthLabel(key));
            incomeValues.push(summary.income);
            expenseValues.push(summary.expenses);
        }
    }

    const balanceTrendValues = incomeValues.map((inc, idx) => Number((inc - (expenseValues[idx] || 0)).toFixed(2)));

    const kpiPillsEl = $("#monthlyChartKpiPills");
    if (kpiPillsEl) {
        const totInc = incomeValues.reduce((a, b) => a + b, 0);
        const totExp = expenseValues.reduce((a, b) => a + b, 0);
        const totNet = totInc - totExp;
        kpiPillsEl.innerHTML = `
            <span class="chart-kpi-pill kpi-inc"><i></i> Receitas: <strong class="sensitive-value">${money(totInc)}</strong></span>
            <span class="chart-kpi-pill kpi-exp"><i></i> Despesas: <strong class="sensitive-value">${money(totExp)}</strong></span>
            <span class="chart-kpi-pill kpi-net"><i></i> Saldo: <strong class="sensitive-value">${money(totNet)}</strong></span>
        `;
    }

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    const ctx = canvas.getContext("2d");
    const incomeGrad = ctx.createLinearGradient(0, 0, 0, 260);
    incomeGrad.addColorStop(0, "rgba(52, 211, 153, 0.95)");
    incomeGrad.addColorStop(1, "rgba(5, 150, 105, 0.45)");

    const expenseGrad = ctx.createLinearGradient(0, 0, 0, 260);
    expenseGrad.addColorStop(0, "rgba(52, 220, 199, 0.95)");
    expenseGrad.addColorStop(1, "rgba(0, 77, 77, 0.45)");

    const trendGrad = ctx.createLinearGradient(0, 0, 0, 260);
    trendGrad.addColorStop(0, "rgba(166, 244, 234, 0.22)");
    trendGrad.addColorStop(1, "rgba(166, 244, 234, 0.0)");

    monthlyChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    type: "line",
                    label: "Saldo Líquido",
                    data: balanceTrendValues,
                    borderColor: "#A6F4EA",
                    backgroundColor: trendGrad,
                    borderWidth: 2.5,
                    tension: 0.42,
                    fill: true,
                    pointRadius: activeMode === "this_month_daily" ? 2 : 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: "#007E7A",
                    pointBorderColor: "#E8FFFB",
                    pointBorderWidth: 1.5,
                    order: 0
                },
                {
                    type: "bar",
                    label: "Receitas",
                    data: incomeValues,
                    backgroundColor: incomeGrad,
                    borderColor: "#34d399",
                    borderWidth: 1,
                    borderRadius: 8,
                    maxBarThickness: 26,
                    order: 1
                },
                {
                    type: "bar",
                    label: "Despesas",
                    data: expenseValues,
                    backgroundColor: expenseGrad,
                    borderColor: "#34DCC7",
                    borderWidth: 1,
                    borderRadius: 8,
                    maxBarThickness: 26,
                    order: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: "#cbd5e1",
                        usePointStyle: true,
                        boxWidth: 9,
                        padding: 16,
                        font: { size: 11, weight: "600" }
                    }
                },
                tooltip: {
                    backgroundColor: "rgba(15, 23, 42, 0.96)",
                    titleColor: "#f8fafc",
                    bodyColor: "#cbd5e1",
                    borderColor: "rgba(0, 179, 166, 0.45)",
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 12,
                    callbacks: {
                        label: (context) => ` ${context.dataset.label}: ${money(context.raw)}`,
                        afterBody: (items) => {
                            const incItem = items.find(i => i.dataset.label === "Receitas");
                            const expItem = items.find(i => i.dataset.label === "Despesas");
                            if (incItem && expItem && incItem.raw > 0) {
                                const rate = ((incItem.raw - expItem.raw) / incItem.raw) * 100;
                                return `\nTaxa de Economia: ${formatPercent(rate)}`;
                            }
                            return "";
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#94a3b8", font: { size: 10.5 } },
                    border: { display: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#94a3b8",
                        font: { size: 10 },
                        callback: (value) => {
                            if (Math.abs(value) >= 1000) {
                                return `R$ ${(value / 1000).toLocaleString("pt-BR")} mil`;
                            }
                            return `R$ ${value}`;
                        }
                    },
                    grid: { color: "rgba(148, 163, 184, 0.1)" },
                    border: { display: false }
                }
            }
        }
    });

    const hasData = incomeValues.some((v) => v > 0) || expenseValues.some((v) => v > 0);
    const parentContainer = canvas.parentElement;
    if (parentContainer) {
        let emptyOverlay = parentContainer.querySelector(".chart-empty-overlay");
        if (!hasData) {
            if (!emptyOverlay) {
                emptyOverlay = document.createElement("div");
                emptyOverlay.className = "chart-empty-overlay";
                parentContainer.style.position = "relative";
                parentContainer.appendChild(emptyOverlay);
            }
            emptyOverlay.innerHTML = `
                <div class="chart-empty-state">
                    <span class="chart-empty-icon">📈</span>
                    <p>Nenhuma movimentação registrada para este período.</p>
                    <a href="lancamentos.html" class="button button-primary empty-state-cta">+ Fazer lançamento</a>
                </div>
            `;
            emptyOverlay.style.display = "flex";
        } else if (emptyOverlay) {
            emptyOverlay.style.display = "none";
        }
    }
}

let currentReportPeriod = "this_month"; // "this_week" | "this_month" | "this_year" | "last_2_years"
let syncReportPeriodPicker = null;

function getReportDateFilter() {
    const curDate = selectedDate() || todayISO();
    const curMonth = selectedMonth() || currentMonth();
    const curYear = curMonth.slice(0, 4);

    if (currentReportPeriod === "this_week") {
        const d = new Date(`${curDate}T12:00:00`);
        const dayOfWeek = (d.getDay() + 6) % 7;
        const monday = new Date(d);
        monday.setDate(d.getDate() - dayOfWeek);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        const startISO = toISODate(monday);
        const endISO = toISODate(sunday);

        return {
            mode: "this_week",
            startDate: startISO,
            endDate: endISO,
            matchesDate: (isoDate) => Boolean(isoDate && isoDate >= startISO && isoDate <= endISO),
            label: `Esta semana (${String(monday.getDate()).padStart(2, "0")}/${String(monday.getMonth() + 1).padStart(2, "0")} a ${String(sunday.getDate()).padStart(2, "0")}/${String(sunday.getMonth() + 1).padStart(2, "0")})`,
            periodTitle: "da semana"
        };
    } else if (currentReportPeriod === "this_year") {
        return {
            mode: "this_year",
            year: curYear,
            matchesDate: (isoDate) => Boolean(isoDate && isoDate.startsWith(curYear)),
            label: `Ano de ${curYear}`,
            periodTitle: "do ano"
        };
    } else if (currentReportPeriod === "last_2_years") {
        const y = parseInt(curYear, 10);
        const y1 = String(y - 1);
        const y2 = String(y);
        return {
            mode: "last_2_years",
            years: [y1, y2],
            matchesDate: (isoDate) => Boolean(isoDate && (isoDate.startsWith(y1) || isoDate.startsWith(y2))),
            label: `Últimos 2 anos (${y1} - ${y2})`,
            periodTitle: "dos últimos 2 anos"
        };
    } else {
        return {
            mode: "this_month",
            month: curMonth,
            matchesDate: (isoDate) => Boolean(isoDate && isoDate.startsWith(curMonth)),
            label: monthLabel(curMonth),
            periodTitle: "do mês"
        };
    }
}

function setupReportPeriodPicker() {
    const picker = $("#reportPeriodPicker");
    const button = $("#reportPeriodPickerButton");
    const options = $("#reportPeriodOptions");
    const select = $("#reportPeriodSelect");
    const label = $("#reportPeriodPickerLabel");

    if (!picker || !button || !options || !select || !label) {
        return;
    }

    function closeDrawer() {
        picker.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
    }

    function openDrawer() {
        picker.classList.add("open");
        button.setAttribute("aria-expanded", "true");
    }

    function sync(val) {
        const targetVal = val || select.value || "this_month";
        currentReportPeriod = targetVal;
        select.value = targetVal;

        const iconEl = $("#reportPeriodPickerIcon");
        const periodMap = {
            this_week: { icon: "📅", text: "Esta semana" },
            this_month: { icon: "🗓️", text: "Este mês" },
            this_year: { icon: "📆", text: "Este ano" },
            last_2_years: { icon: "📈", text: "Últimos 2 anos" }
        };
        const cur = periodMap[targetVal] || periodMap.this_month;
        label.textContent = cur.text;
        if (iconEl) iconEl.textContent = cur.icon;

        options.querySelectorAll(".category-option").forEach((btn) => {
            const isSelected = btn.dataset.value === targetVal;
            btn.classList.toggle("selected", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
        });
    }

    syncReportPeriodPicker = sync;
    sync(currentReportPeriod);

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
        const val = optBtn.dataset.value;
        sync(val);
        closeDrawer();
        renderReports();
        renderMonthlyChart();
        renderCategoryChart();
    });

    document.addEventListener("click", (e) => {
        if (!picker.contains(e.target)) {
            closeDrawer();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && picker.classList.contains("open")) {
            closeDrawer();
            button.focus();
        }
    });
}

let currentReportFilter = "all"; // "all" | "lancamentos" | "contas-fixas"

function setReportFilter(filter) {
    currentReportFilter = filter;
    document.querySelectorAll(".report-filter-btn").forEach((btn) => {
        const isActive = btn.dataset.reportFilter === filter;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
    });
    renderCategoryChart();
    renderReports();
}

function renderCategoryChart() {
    const canvas = $("#categoryChart");
    const legend = $("#categoryLegend");
    if (!canvas) return;

    const isReportsPage = !!$("#reportPeriodPicker");
    const filter = isReportsPage ? getReportDateFilter() : null;
    const refDate = isReportsPage ? (selectedDate() || todayISO()) : getIndexChartReferenceDate();
    const mStr = refDate.slice(0, 7);
    const activeMode = isReportsPage ? (filter ? filter.mode : "6_months") : indexChartMode;
    const totals = {};

    const catSub = $("#categoryChartSubtitle");
    if (catSub && !isReportsPage) {
        catSub.textContent = activeMode === "this_year"
            ? `Distribuição das despesas em ${mStr.slice(0, 4)}`
            : `Distribuição das despesas em ${monthLabel(mStr)}`;
    }

    // 1. Lançamentos manuais de despesa (se não estiver filtrado apenas para contas fixas)
    if (currentReportFilter !== "contas-fixas") {
        const manualExpenses = (data.transactions || [])
            .filter((t) => {
                if (t.type !== "despesa" || t.recurringBillId) return false;
                if (filter) return filter.matchesDate(t.date);
                if (activeMode === "this_year") return String(t.date || "").startsWith(mStr.slice(0, 4));
                return String(t.date || "").startsWith(mStr);
            });
        manualExpenses.forEach((t) => {
            totals[t.category] = (totals[t.category] || 0) + Number(t.amount || 0);
        });
    }

    // 2. Contas fixas (se não estiver filtrado apenas para lançamentos)
    if (currentReportFilter !== "lancamentos") {
        (data.recurringBills || []).forEach((b) => {
            if ((filter && (filter.mode === "this_year" || filter.mode === "last_2_years")) || (!filter && activeMode === "this_year")) {
                const y = parseInt(mStr.slice(0, 4), 10);
                const years = (filter && filter.mode === "last_2_years") ? [y - 1, y] : [y];
                years.forEach(yr => {
                    for (let m = 1; m <= 12; m++) {
                        const k = `${yr}-${String(m).padStart(2, "0")}`;
                        getBillOccurrencesInMonth(b, k).forEach(d => {
                            if (isBillOccurrencePaid(b, d) || currentReportFilter === "contas-fixas") {
                                const cat = b.category || "Assinaturas";
                                totals[cat] = (totals[cat] || 0) + getBillAmount(b, k);
                            }
                        });
                    }
                });
            } else if (filter && filter.mode === "this_week") {
                getBillOccurrencesInMonth(b, mStr).forEach(d => {
                    if (filter.matchesDate(d) && (isBillOccurrencePaid(b, d) || currentReportFilter === "contas-fixas")) {
                        const cat = b.category || "Assinaturas";
                        totals[cat] = (totals[cat] || 0) + getBillAmount(b, mStr);
                    }
                });
            } else {
                const occs = getBillOccurrencesInMonth(b, mStr);
                occs.forEach((d) => {
                    const isPaid = isBillOccurrencePaid(b, d);
                    const shouldInclude = (currentReportFilter === "contas-fixas") ? true : isPaid;
                    if (shouldInclude) {
                        const cat = b.category || "Assinaturas";
                        totals[cat] = (totals[cat] || 0) + getBillAmount(b, mStr);
                    }
                });
            }
        });
    }

    const entries = Object.entries(totals)
        .sort((a, b) => b[1] - a[1]);

    const labels = entries.map(([category]) => category);
    const values = entries.map(([, value]) => value);
    const total = values.reduce((sum, value) => sum + value, 0);

    const MODERN_COLORS = [
        "#007E7A", "#007E7A", "#A6F4EA", "#00B3A6",
        "#f43f5e", "#ec4899", "#06b6d4", "#eab308"
    ];

    if (categoryChart) {
        categoryChart.destroy();
    }

    const centerTotalPlugin = {
        id: "centerTotalPlugin",
        afterDraw(chart) {
            const { ctx, chartArea } = chart;
            if (!chartArea) return;
            const cx = (chartArea.left + chartArea.right) / 2;
            const cy = (chartArea.top + chartArea.bottom) / 2;
            const meta = chart.getDatasetMeta(0);
            const innerR = (meta && meta.data && meta.data[0]) ? Math.max(24, meta.data[0].innerRadius - 6) : 44;

            ctx.save();
            // Anel interno sutil estilo fintech
            ctx.beginPath();
            ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(0, 179, 166, 0.25)";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = "#94a3b8";
            ctx.font = "700 9.5px Inter, system-ui, sans-serif";
            ctx.fillText("TOTAL GASTO", cx, cy - 11);
            ctx.fillStyle = total > 0 ? "#f8fafc" : "#cbd5e1";
            ctx.font = "800 15px Inter, system-ui, sans-serif";
            ctx.fillText(money(total), cx, cy + 9);
            ctx.restore();
        }
    };

    const isEmptyCat = entries.length === 0 || total <= 0;

    categoryChart = new Chart(canvas, {
        type: "doughnut",
        plugins: [centerTotalPlugin],
        data: {
            labels: isEmptyCat ? ["Sem despesas no período"] : labels,
            datasets: [{
                data: isEmptyCat ? [1] : values,
                backgroundColor: isEmptyCat
                    ? ["rgba(148, 163, 184, 0.14)"]
                    : labels.map((_, index) => MODERN_COLORS[index % MODERN_COLORS.length]),
                borderColor: isEmptyCat ? "rgba(0, 179, 166, 0.35)" : "#0f172a",
                borderWidth: isEmptyCat ? 2 : 3,
                hoverOffset: isEmptyCat ? 0 : 10,
                borderRadius: isEmptyCat ? 0 : 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "72%",
            plugins: {
                legend: { display: false },
                tooltip: {
                    enabled: !isEmptyCat,
                    backgroundColor: "rgba(15, 23, 42, 0.96)",
                    titleColor: "#f8fafc",
                    bodyColor: "#cbd5e1",
                    borderColor: "rgba(0, 179, 166, 0.45)",
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 12,
                    callbacks: {
                        label: (context) => {
                            const pct = total ? ((context.raw / total) * 100) : 0;
                            return ` ${context.label}: ${money(context.raw)} (${formatPercent(pct)})`;
                        }
                    }
                }
            }
        }
    });

    if (!legend) return;

    if (!entries.length) {
        legend.innerHTML = `
            <div class="chart-empty-compact">
                <span>🍰 Nenhuma despesa neste período.</span>
                <a href="lancamentos.html" class="button button-primary button-sm">+ Lançar</a>
            </div>
        `;
        return;
    }

    legend.innerHTML = entries.map(([category, value], index) => {
        const color = MODERN_COLORS[index % MODERN_COLORS.length];
        const pct = total ? (value / total) * 100 : 0;
        return `
            <div class="category-legend-item">
                <div class="category-legend-row">
                    <span class="category-legend-left">
                        <span class="category-legend-dot" style="background:${color}; box-shadow: 0 0 8px ${color}66;"></span>
                        <span>${escapeHTML(category)}</span>
                    </span>
                    <span class="category-legend-right">
                        <span class="sensitive-value">${money(value)}</span>
                        <span class="category-legend-pct">${formatPercent(pct)}</span>
                    </span>
                </div>
                <div class="category-legend-bar-track">
                    <div class="category-legend-bar-fill" style="width:${Math.min(100, pct).toFixed(1)}%; background:${color};"></div>
                </div>
            </div>
        `;
    }).join("");
}

function formatDate(dateString) {
    if (!dateString || typeof dateString !== "string") return "";
    const parts = dateString.split("-").map(Number);
    if (parts.length < 3) return dateString;
    const [year, month, day] = parts;

    return new Date(year, month - 1, day, 12)
        .toLocaleDateString("pt-BR");
}


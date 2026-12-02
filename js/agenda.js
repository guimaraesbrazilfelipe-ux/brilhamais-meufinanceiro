let agendaSelectedDate = todayISO();
let agendaCurrentView = "month"; // "month" | "week" | "day" | "schedule"
let agendaSearchQuery = "";
let agendaFilters = {
    income: true,
    expense: true,
    pending: true,
    paid: true
};
let gcalMiniMonth = currentMonth();

function formatChipMoney(value) {
    const val = Number(value || 0);
    if (val >= 10000) {
        return "R$" + Math.round(val / 1000) + "k";
    }
    if (val >= 1000) {
        return "R$" + (val / 1000).toFixed(1).replace(".0", "").replace(".", ",") + "k";
    }
    return "R$" + Math.round(val);
}

function getAgendaEventsForDate(dayIso, monthStr) {
    const mStr = monthStr || dayIso.slice(0, 7);
    const evts = [];

    // 1. Transações manuais (receitas e despesas)
    const dayTxs = (data.transactions || []).filter((t) => !t.recurringBillId && t.date === dayIso);
    dayTxs.forEach((t) => {
        const isIncome = t.type === "receita";
        if (isIncome && !agendaFilters.income) return;
        if (!isIncome && !agendaFilters.expense) return;

        evts.push({
            id: t.id,
            kind: "transaction",
            type: isIncome ? "income" : "expense",
            title: t.description || (isIncome ? "Receita extra" : "Despesa"),
            category: t.category || (isIncome ? "Outros" : "Geral"),
            amount: Number(t.amount || 0),
            date: dayIso,
            isPaid: true,
            notes: t.notes || "",
            raw: t
        });
    });

    // 2. Salário mensal configurado (cai no dia exato configurado pelo usuário)
    const salaryTargetDay = String(data.salaryConfig?.day || (data.salaryConfig?.date ? parseInt(data.salaryConfig.date.slice(8, 10), 10) : 5)).padStart(2, "0");
    if (agendaFilters.income && dayIso.slice(8, 10) === salaryTargetDay) {
        const salaryVal = getSalaryForMonth(mStr);
        const hasManualSalary = dayTxs.some((t) => t.category === "Salário" && t.type === "receita");
        if (salaryVal > 0 && !hasManualSalary) {
            evts.unshift({
                id: `salary-${mStr}`,
                kind: "salary",
                type: "income",
                title: "Salário do mês",
                category: "Salário",
                amount: salaryVal,
                date: dayIso,
                isPaid: true,
                notes: "Entrada principal configurada com depósito automático",
                raw: null
            });
        }
    }

    // 3. Contas fixas e assinaturas recorrentes
    (data.recurringBills || []).forEach((b) => {
        const occs = getBillOccurrencesInMonth(b, mStr);
        if (occs.includes(dayIso)) {
            const isPaid = isBillOccurrencePaid(b, dayIso);
            if (isPaid && !agendaFilters.paid) return;
            if (!isPaid && !agendaFilters.pending) return;

            evts.push({
                id: b.id,
                kind: "recurring",
                type: isPaid ? "paid" : "pending",
                title: b.name,
                category: b.category || "Assinaturas",
                amount: getBillAmount(b, mStr),
                date: dayIso,
                isPaid,
                frequency: b.frequency || "monthly",
                bill: b,
                raw: b
            });
        }
    });

    // 4. Filtrar por termo de busca se houver
    if (agendaSearchQuery) {
        const q = agendaSearchQuery.toLowerCase();
        return evts.filter((e) => {
            return (
                (e.title && e.title.toLowerCase().includes(q)) ||
                (e.category && e.category.toLowerCase().includes(q)) ||
                (e.notes && e.notes.toLowerCase().includes(q))
            );
        });
    }

    return evts;
}

function setupAgenda() {
    const agendaLayout = $("#agendaLayout");
    if (!agendaLayout) return;

    agendaSelectedDate = selectedDate() || todayISO();
    gcalMiniMonth = agendaSelectedDate.slice(0, 7);

    // Botão "Hoje"
    const todayBtn = $("#agendaTodayBtn");
    if (todayBtn) {
        todayBtn.addEventListener("click", () => {
            agendaSelectedDate = todayISO();
            const curM = currentMonth();
            sessionStorage.setItem("meuFinanceiro.date", agendaSelectedDate);
            sessionStorage.setItem("meuFinanceiro.month", curM);
            gcalMiniMonth = curM;
            renderAll();
        });
    }

    // Botões de navegação Anterior / Próximo
    const prevBtn = $("#agendaPrevMonthBtn");
    const nextBtn = $("#agendaNextMonthBtn");

    if (prevBtn) {
        prevBtn.addEventListener("click", () => {
            navigateAgendaPeriod(-1);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            navigateAgendaPeriod(1);
        });
    }

    // Seletor de Modo de Visualização (Mês, Semana, Dia, Programação)
    document.querySelectorAll(".gcal-view-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".gcal-view-btn").forEach((b) => {
                b.classList.remove("active");
                b.setAttribute("aria-selected", "false");
            });
            btn.classList.add("active");
            btn.setAttribute("aria-selected", "true");
            agendaCurrentView = btn.dataset.view || "month";
            renderAgenda();
        });
    });

    // Campo de busca em tempo real
    const searchInput = $("#gcalSearchInput");
    if (searchInput) {
        searchInput.addEventListener("input", () => {
            agendaSearchQuery = searchInput.value.trim();
            renderAgenda();
        });
    }

    // Filtros de visualização ("Minhas Finanças")
    const filterIncome = $("#gcalFilterIncome");
    const filterExpense = $("#gcalFilterExpense");
    const filterPending = $("#gcalFilterPending");
    const filterPaid = $("#gcalFilterPaid");

    [filterIncome, filterExpense, filterPending, filterPaid].forEach((chk) => {
        if (chk) {
            chk.addEventListener("change", () => {
                agendaFilters.income = !!(filterIncome && filterIncome.checked);
                agendaFilters.expense = !!(filterExpense && filterExpense.checked);
                agendaFilters.pending = !!(filterPending && filterPending.checked);
                agendaFilters.paid = !!(filterPaid && filterPaid.checked);
                renderAgenda();
            });
        }
    });

    // Mini-calendário navegação
    const miniPrev = $("#gcalMiniPrevBtn");
    const miniNext = $("#gcalMiniNextBtn");

    if (miniPrev) {
        miniPrev.addEventListener("click", () => {
            const [y, m] = gcalMiniMonth.split("-").map(Number);
            const prevD = new Date(y, m - 2, 1);
            gcalMiniMonth = `${prevD.getFullYear()}-${String(prevD.getMonth() + 1).padStart(2, "0")}`;
            renderGcalMiniCalendar();
        });
    }

    if (miniNext) {
        miniNext.addEventListener("click", () => {
            const [y, m] = gcalMiniMonth.split("-").map(Number);
            const nextD = new Date(y, m, 1);
            gcalMiniMonth = `${nextD.getFullYear()}-${String(nextD.getMonth() + 1).padStart(2, "0")}`;
            renderGcalMiniCalendar();
        });
    }

    // Botão Google "+ Criar"
    const createBtn = $("#gcalCreateBtn");
    if (createBtn) {
        createBtn.addEventListener("click", () => {
            openGcalQuickModal(agendaSelectedDate || todayISO());
        });
    }

    // Setup do Modal Rápido Google
    setupGcalQuickModal();

    // Setup do Modal de Detalhes
    setupGcalDetailModal();

    // Fechar popover ao clicar fora
    document.addEventListener("click", (e) => {
        const popover = $("#gcalMorePopover");
        if (popover && !popover.classList.contains("hidden")) {
            if (!popover.contains(e.target) && !e.target.closest(".gcal-chip-more")) {
                popover.classList.add("hidden");
            }
        }
    });
}

function navigateAgendaPeriod(direction) {
    if (agendaCurrentView === "month" || agendaCurrentView === "schedule") {
        const curM = selectedMonth() || currentMonth();
        const [y, m] = curM.split("-").map(Number);
        const newD = new Date(y, m - 1 + direction, 1);
        const isoM = `${newD.getFullYear()}-${String(newD.getMonth() + 1).padStart(2, "0")}`;
        const isoD = `${isoM}-01`;
        sessionStorage.setItem("meuFinanceiro.date", isoD);
        sessionStorage.setItem("meuFinanceiro.month", isoM);
        gcalMiniMonth = isoM;
        agendaSelectedDate = isoD;
    } else if (agendaCurrentView === "week") {
        const [y, m, d] = agendaSelectedDate.split("-").map(Number);
        const dt = new Date(y, m - 1, d + direction * 7);
        agendaSelectedDate = toISODate(dt);
        const isoM = agendaSelectedDate.slice(0, 7);
        sessionStorage.setItem("meuFinanceiro.date", agendaSelectedDate);
        sessionStorage.setItem("meuFinanceiro.month", isoM);
        gcalMiniMonth = isoM;
    } else if (agendaCurrentView === "day") {
        const [y, m, d] = agendaSelectedDate.split("-").map(Number);
        const dt = new Date(y, m - 1, d + direction);
        agendaSelectedDate = toISODate(dt);
        const isoM = agendaSelectedDate.slice(0, 7);
        sessionStorage.setItem("meuFinanceiro.date", agendaSelectedDate);
        sessionStorage.setItem("meuFinanceiro.month", isoM);
        gcalMiniMonth = isoM;
    }

    const dashInput = $("#dashboardMonth");
    if (dashInput) dashInput.value = agendaSelectedDate;
    syncDatePicker();
    renderAll();
}

function renderAgenda() {
    const agendaLayout = $("#agendaLayout");
    if (!agendaLayout) return;

    const currentM = selectedMonth() || currentMonth();
    const [y, m] = currentM.split("-").map(Number);

    // 1. Atualizar Título no Estilo Google Agenda
    const titleEl = $("#agendaMonthYearTitle");
    if (titleEl) {
        if (agendaCurrentView === "month") {
            titleEl.textContent = `${DP_MONTH_NAMES[m - 1]} de ${y}`;
        } else if (agendaCurrentView === "week") {
            const curDate = new Date(`${agendaSelectedDate}T12:00:00`);
            const dayOfWeek = (curDate.getDay() + 6) % 7;
            const monday = new Date(curDate);
            monday.setDate(curDate.getDate() - dayOfWeek);
            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);
            titleEl.textContent = `${monday.getDate()} a ${sunday.getDate()} de ${DP_MONTH_NAMES[sunday.getMonth()]} de ${sunday.getFullYear()}`;
        } else if (agendaCurrentView === "day") {
            const [dY, dM, dD] = agendaSelectedDate.split("-").map(Number);
            const dObj = new Date(dY, dM - 1, dD);
            const daysNames = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
            titleEl.textContent = `${dD} de ${DP_MONTH_NAMES[dM - 1]} de ${dY} (${daysNames[dObj.getDay()]})`;
        } else if (agendaCurrentView === "schedule") {
            titleEl.textContent = `Programação · ${DP_MONTH_NAMES[m - 1]} de ${y}`;
        }
    }

    // 2. Atualizar KPIs do Mês na Sidebar
    const monthSummary = getMonthlySummary(currentM);
    const monthIncomeEl = $("#agendaMonthIncome");
    const monthExpensesEl = $("#agendaMonthExpenses");
    const monthBalanceEl = $("#agendaMonthBalance");
    const monthCountEl = $("#agendaMonthCount");

    if (monthIncomeEl) monthIncomeEl.textContent = money(monthSummary.income);
    if (monthExpensesEl) monthExpensesEl.textContent = money(monthSummary.expenses);
    if (monthBalanceEl) {
        monthBalanceEl.textContent = money(monthSummary.balance);
        monthBalanceEl.style.color = monthSummary.balance >= 0 ? "var(--green)" : "var(--red)";
    }
    if (monthCountEl) {
        const count = monthSummary.transactions.length;
        monthCountEl.textContent = `${count} ${count === 1 ? "movimentação" : "movimentações"}`;
    }

    // 3. Renderizar Mini-Calendário da Sidebar
    renderGcalMiniCalendar();

    // 4. Renderizar o Canvas Conforme a View Selecionada
    const container = $("#gcalViewContainer");
    if (!container) return;
    container.innerHTML = "";

    if (agendaCurrentView === "month") {
        renderGoogleMonthView(container, y, m);
    } else if (agendaCurrentView === "week") {
        renderGoogleWeekView(container);
    } else if (agendaCurrentView === "day") {
        renderGoogleDayView(container);
    } else if (agendaCurrentView === "schedule") {
        renderGoogleScheduleView(container, currentM);
    }
}

/* =========================================
   RENDERERS DE CADA VISUALIZAÇÃO GOOGLE
========================================= */

function renderGcalMiniCalendar() {
    const miniTitle = $("#gcalMiniTitle");
    const miniGrid = $("#gcalMiniGrid");
    if (!miniGrid) return;

    const [y, m] = gcalMiniMonth.split("-").map(Number);
    if (miniTitle) {
        miniTitle.textContent = `${DP_MONTH_NAMES[m - 1]} de ${y}`;
    }

    miniGrid.innerHTML = "";
    const firstDayIdx = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const daysInPrevMonth = new Date(y, m - 1, 0).getDate();
    const todayStr = todayISO();

    // Dias do mês anterior
    for (let i = firstDayIdx - 1; i >= 0; i--) {
        const d = daysInPrevMonth - i;
        const prevM = m === 1 ? 12 : m - 1;
        const prevY = m === 1 ? y - 1 : y;
        const iso = `${prevY}-${String(prevM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

        const cell = document.createElement("div");
        cell.className = "gcal-mini-day other-month";
        cell.textContent = d;
        cell.addEventListener("click", () => {
            selectAgendaDate(iso);
        });
        miniGrid.appendChild(cell);
    }

    // Dias do mês atual
    for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const cell = document.createElement("div");
        cell.className = "gcal-mini-day";
        if (iso === todayStr) cell.classList.add("today");
        if (iso === agendaSelectedDate) cell.classList.add("selected");
        cell.textContent = d;
        cell.addEventListener("click", () => {
            selectAgendaDate(iso);
        });
        miniGrid.appendChild(cell);
    }

    // Dias do próximo mês
    const totalSlots = firstDayIdx + daysInMonth > 35 ? 42 : 35;
    const remaining = totalSlots - (firstDayIdx + daysInMonth);
    for (let d = 1; d <= remaining; d++) {
        const nextM = m === 12 ? 1 : m + 1;
        const nextY = m === 12 ? y + 1 : y;
        const iso = `${nextY}-${String(nextM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

        const cell = document.createElement("div");
        cell.className = "gcal-mini-day other-month";
        cell.textContent = d;
        cell.addEventListener("click", () => {
            selectAgendaDate(iso);
        });
        miniGrid.appendChild(cell);
    }
}

function selectAgendaDate(isoDate) {
    agendaSelectedDate = isoDate;
    const mStr = isoDate.slice(0, 7);
    sessionStorage.setItem("meuFinanceiro.date", isoDate);
    sessionStorage.setItem("meuFinanceiro.month", mStr);
    gcalMiniMonth = mStr;

    const dashInput = $("#dashboardMonth");
    if (dashInput) dashInput.value = isoDate;
    syncDatePicker();
    renderAll();
}

/* 1. Modo Mês Google Agenda */
function renderGoogleMonthView(container, y, m) {
    const wrapper = document.createElement("div");
    wrapper.className = "gcal-month-view";

    // Cabeçalho de dias da semana
    const weekdaysEl = document.createElement("div");
    weekdaysEl.className = "gcal-month-weekdays";
    ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].forEach((name) => {
        const span = document.createElement("span");
        span.textContent = name;
        weekdaysEl.appendChild(span);
    });
    wrapper.appendChild(weekdaysEl);

    // Grade do Mês
    const gridEl = document.createElement("div");
    gridEl.className = "gcal-month-grid";
    gridEl.id = "agendaCalendarGrid";

    const firstDayIdx = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const daysInPrevMonth = new Date(y, m - 1, 0).getDate();
    const todayStr = todayISO();

    function createDayCell(dNum, iso, isOtherMonth) {
        const cell = document.createElement("div");
        cell.className = `gcal-month-day agenda-day ${isOtherMonth ? "other-month" : ""}`;
        if (iso === todayStr) cell.classList.add("today");
        if (iso === agendaSelectedDate) cell.classList.add("selected");
        cell.dataset.date = iso;

        const evts = getAgendaEventsForDate(iso, iso.slice(0, 7));

        // Calcular saldo líquido do dia
        let dayNet = 0;
        evts.forEach((e) => {
            if (e.type === "income") dayNet += e.amount;
            else dayNet -= e.amount;
        });

        // Topo da célula (número do dia e saldo)
        const topEl = document.createElement("div");
        topEl.className = "gcal-day-top agenda-day-header";
        topEl.innerHTML = `
            <span class="gcal-day-num agenda-day-num ${iso === todayStr ? "today-circle" : ""}">${dNum}</span>
            ${dayNet !== 0 ? `<span class="gcal-day-balance-badge ${dayNet > 0 ? "pos" : "neg"}">${dayNet > 0 ? "+" : "−"}${formatChipMoney(Math.abs(dayNet))}</span>` : ""}
        `;
        cell.appendChild(topEl);

        // Lista de chips de eventos (máximo 3 visíveis no estilo Google)
        const listEl = document.createElement("div");
        listEl.className = "gcal-day-events-list agenda-day-chips";

        const maxVisible = 3;
        const visibleEvts = evts.slice(0, maxVisible);
        const remaining = evts.length - maxVisible;

        visibleEvts.forEach((evt) => {
            const chip = document.createElement("div");
            chip.className = `gcal-chip agenda-chip type-${evt.type}`;
            const icon = CATEGORY_ICONS[evt.category] || (evt.type === "income" ? "💰" : "📦");

            chip.innerHTML = `
                <div class="gcal-chip-left">
                    <span>${icon}</span>
                    <span class="gcal-chip-title chip-title">${escapeHTML(evt.title)}</span>
                </div>
                <span class="gcal-chip-val chip-val">${evt.type === "income" ? "+" : "−"}${formatChipMoney(evt.amount)}</span>
            `;
            chip.addEventListener("click", (e) => {
                e.stopPropagation();
                openGcalDetailModal(evt);
            });
            listEl.appendChild(chip);
        });

        if (remaining > 0) {
            const moreBtn = document.createElement("button");
            moreBtn.type = "button";
            moreBtn.className = "gcal-chip-more agenda-chip chip-more";
            moreBtn.textContent = `+${remaining} mais`;
            moreBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                openGcalMorePopover(evts, moreBtn, iso);
            });
            listEl.appendChild(moreBtn);
        }

        cell.appendChild(listEl);

        cell.addEventListener("click", () => {
            selectAgendaDate(iso);
        });

        cell.addEventListener("dblclick", () => {
            openGcalQuickModal(iso);
        });

        return cell;
    }

    // Dias do mês anterior
    for (let i = firstDayIdx - 1; i >= 0; i--) {
        const d = daysInPrevMonth - i;
        const prevM = m === 1 ? 12 : m - 1;
        const prevY = m === 1 ? y - 1 : y;
        const iso = `${prevY}-${String(prevM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        gridEl.appendChild(createDayCell(d, iso, true));
    }

    // Dias do mês atual
    for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        gridEl.appendChild(createDayCell(d, iso, false));
    }

    // Dias do próximo mês
    const totalSlots = firstDayIdx + daysInMonth > 35 ? 42 : 35;
    const remaining = totalSlots - (firstDayIdx + daysInMonth);
    for (let d = 1; d <= remaining; d++) {
        const nextM = m === 12 ? 1 : m + 1;
        const nextY = m === 12 ? y + 1 : y;
        const iso = `${nextY}-${String(nextM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        gridEl.appendChild(createDayCell(d, iso, true));
    }

    wrapper.appendChild(gridEl);
    container.appendChild(wrapper);
}

/* 2. Modo Semana Google Agenda */
function renderGoogleWeekView(container) {
    const curDate = new Date(`${agendaSelectedDate}T12:00:00`);
    const dayOfWeek = (curDate.getDay() + 6) % 7;
    const monday = new Date(curDate);
    monday.setDate(curDate.getDate() - dayOfWeek);

    const weekWrapper = document.createElement("div");
    weekWrapper.className = "gcal-week-view";

    const daysNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const todayStr = todayISO();

    for (let i = 0; i < 7; i++) {
        const curDay = new Date(monday);
        curDay.setDate(monday.getDate() + i);
        const iso = toISODate(curDay);
        const evts = getAgendaEventsForDate(iso);

        const col = document.createElement("div");
        col.className = `gcal-week-col ${iso === todayStr ? "today" : ""}`;

        // Topo da Coluna
        col.innerHTML = `
            <div class="gcal-week-col-header">
                <span class="gcal-week-col-name">${daysNames[i]}</span>
                <span class="gcal-week-col-num">${curDay.getDate()}</span>
            </div>
        `;

        const eventsContainer = document.createElement("div");
        eventsContainer.className = "gcal-week-col-events";

        if (!evts.length) {
            eventsContainer.innerHTML = `<p style="font-size: 11px; color: var(--muted); text-align: center; margin: 20px 0;">Sem eventos</p>`;
        } else {
            evts.forEach((evt) => {
                const icon = CATEGORY_ICONS[evt.category] || "📦";
                const card = document.createElement("div");
                card.className = "gcal-week-event-card";
                card.style.borderLeftColor = evt.type === "income" ? "#007E7A" : (evt.type === "paid" ? "#3b82f6" : (evt.type === "pending" ? "#00B3A6" : "#ef4444"));

                card.innerHTML = `
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 4px;">
                        <span>${icon} <strong>${escapeHTML(evt.title)}</strong></span>
                        <span class="${evt.type === "income" ? "income-text" : "expense-text"}">${evt.type === "income" ? "+" : "−"}${money(evt.amount)}</span>
                    </div>
                    <small style="color: var(--muted); font-size: 10px;">${escapeHTML(evt.category)} · ${evt.isPaid ? "Paga" : "A vencer"}</small>
                `;
                card.addEventListener("click", () => {
                    openGcalDetailModal(evt);
                });
                eventsContainer.appendChild(card);
            });
        }

        col.appendChild(eventsContainer);

        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "gcal-week-add-btn";
        addBtn.textContent = "+ Novo lançamento";
        addBtn.addEventListener("click", () => {
            openGcalQuickModal(iso);
        });
        col.appendChild(addBtn);

        weekWrapper.appendChild(col);
    }

    container.appendChild(weekWrapper);
}

/* 3. Modo Dia Google Agenda */
function renderGoogleDayView(container) {
    const iso = agendaSelectedDate;
    const parts = iso.split("-").map(Number);
    const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
    const daysNames = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

    const evts = getAgendaEventsForDate(iso);

    let incTotal = 0;
    let expTotal = 0;
    evts.forEach((e) => {
        if (e.type === "income") incTotal += e.amount;
        else expTotal += e.amount;
    });
    const netBal = incTotal - expTotal;

    const dayViewEl = document.createElement("div");
    dayViewEl.className = "gcal-day-view";

    dayViewEl.innerHTML = `
        <div class="gcal-day-view-header">
            <div>
                <p class="eyebrow" style="margin-bottom: 2px;">VISUALIZAÇÃO DO DIA</p>
                <h3 class="gcal-day-view-title" id="agendaSelectedDayTitle">${daysNames[dObj.getDay()]}, ${parts[2]} de ${DP_MONTH_NAMES[parts[1] - 1]} de ${parts[0]}</h3>
            </div>
            <button type="button" class="button button-primary" id="btnGcalAddDay">+ Adicionar para este dia</button>
        </div>

        <div class="gcal-day-kpis">
            <div class="gcal-day-kpi-card">
                <span class="gcal-day-kpi-label">Entradas do dia</span>
                <strong class="gcal-day-kpi-val income-text" id="agendaDayIncome">${money(incTotal)}</strong>
            </div>
            <div class="gcal-day-kpi-card">
                <span class="gcal-day-kpi-label">Saídas do dia</span>
                <strong class="gcal-day-kpi-val expense-text" id="agendaDayExpenses">${money(expTotal)}</strong>
            </div>
            <div class="gcal-day-kpi-card">
                <span class="gcal-day-kpi-label">Saldo líquido</span>
                <strong class="gcal-day-kpi-val" id="agendaDayBalance" style="color: ${netBal >= 0 ? "var(--green)" : "var(--red)"};">${money(netBal)}</strong>
            </div>
        </div>

        <div class="gcal-day-timeline">
            ${!evts.length ? `
                <div class="empty-state" style="padding: 36px 12px;">
                    <div style="font-size: 32px; margin-bottom: 8px;">📅</div>
                    <p>Nenhuma movimentação registrada para este dia.</p>
                </div>
            ` : evts.map((e) => {
                const icon = CATEGORY_ICONS[e.category] || "📦";
                const isInc = e.type === "income";
                return `
                    <div class="gcal-schedule-card" style="border-left-color: ${isInc ? "#007E7A" : (e.type === "paid" ? "#3b82f6" : (e.type === "pending" ? "#00B3A6" : "#ef4444"))};" data-id="${e.id}">
                        <div class="gcal-schedule-info">
                            <span class="gcal-schedule-icon">${icon}</span>
                            <div>
                                <div class="gcal-schedule-title">${escapeHTML(e.title)}</div>
                                <div class="gcal-schedule-sub">${escapeHTML(e.category)} · ${e.kind === "recurring" ? "Conta fixa" : (isInc ? "Receita" : "Despesa")} · ${e.isPaid ? "✓ Paga" : "⏳ A vencer"}</div>
                            </div>
                        </div>
                        <div class="gcal-schedule-right">
                            <div class="gcal-schedule-amount ${isInc ? "income-text" : "expense-text"}">
                                ${isInc ? "+" : "−"}${money(e.amount)}
                            </div>
                            <div style="margin-top: 6px; display: flex; gap: 6px; justify-content: flex-end; align-items: center;">
                                ${e.kind === "recurring" ? `
                                    <button type="button" class="btn-action ${e.isPaid ? "" : "income"}" data-action="toggle-bill" data-id="${e.id}" data-date="${e.date}" title="${e.isPaid ? "Desfazer pagamento" : "Marcar como paga"}">
                                        ${e.isPaid ? "Desfazer" : "✓ Pagar"}
                                    </button>
                                ` : (e.kind === "transaction" ? `
                                    <button type="button" class="btn-action edit btn-edit-pill" data-action="edit-tx" data-id="${e.id}" title="Editar lançamento" aria-label="Editar lançamento">✏️</button>
                                    <button type="button" class="btn-action delete btn-delete-pill" data-action="delete-tx" data-id="${e.id}" title="Excluir lançamento" aria-label="Excluir lançamento">🗑</button>
                                ` : "")}
                            </div>
                        </div>
                    </div>
                `;
            }).join("")}
        </div>
    `;

    // Eventos de clique nos botões do modo Dia
    const addDayBtn = dayViewEl.querySelector("#btnGcalAddDay");
    if (addDayBtn) {
        addDayBtn.addEventListener("click", () => {
            openGcalQuickModal(iso);
        });
    }

    dayViewEl.querySelectorAll("[data-action='toggle-bill']").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const bId = btn.dataset.id;
            const bDate = btn.dataset.date;
            const bill = (data.recurringBills || []).find((b) => b.id === bId);
            if (bill) {
                if (isBillOccurrencePaid(bill, bDate)) {
                    unpayRecurringBill(bId, bDate);
                } else {
                    payRecurringBill(bId, bDate);
                }
            }
        });
    });

    dayViewEl.querySelectorAll("[data-action='edit-tx']").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            editTransaction(btn.dataset.id);
        });
    });

    dayViewEl.querySelectorAll("[data-action='delete-tx']").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            deleteTransaction(btn.dataset.id);
        });
    });

    container.appendChild(dayViewEl);
}

/* 4. Modo Programação Google Agenda (Schedule Stream) */
function renderGoogleScheduleView(container, currentM) {
    const [y, m] = currentM.split("-").map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();

    const scheduleWrapper = document.createElement("div");
    scheduleWrapper.className = "gcal-schedule-view";

    let hasAnyEvents = false;
    const daysNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

    for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const evts = getAgendaEventsForDate(iso, currentM);
        if (!evts.length) continue;

        hasAnyEvents = true;
        const dObj = new Date(y, m - 1, d);

        const groupEl = document.createElement("div");
        groupEl.className = "gcal-schedule-group";

        groupEl.innerHTML = `
            <div class="gcal-schedule-date-badge">
                <span class="gcal-schedule-date-num">${d}</span>
                <span class="gcal-schedule-date-weekday">${daysNames[dObj.getDay()]}</span>
            </div>
            <div class="gcal-schedule-items">
                ${evts.map((e) => {
                    const icon = CATEGORY_ICONS[e.category] || "📦";
                    const isInc = e.type === "income";
                    return `
                        <div class="gcal-schedule-card" style="border-left-color: ${isInc ? "#007E7A" : (e.type === "paid" ? "#3b82f6" : (e.type === "pending" ? "#00B3A6" : "#ef4444"))};">
                            <div class="gcal-schedule-info">
                                <span class="gcal-schedule-icon">${icon}</span>
                                <div>
                                    <div class="gcal-schedule-title">${escapeHTML(e.title)}</div>
                                    <div class="gcal-schedule-sub">${escapeHTML(e.category)} · ${e.kind === "recurring" ? "Conta fixa" : (isInc ? "Receita" : "Despesa")} · ${e.isPaid ? "✓ Paga" : "⏳ A vencer"}</div>
                                </div>
                            </div>
                            <div class="gcal-schedule-right">
                                <div class="gcal-schedule-amount ${isInc ? "income-text" : "expense-text"}">
                                    ${isInc ? "+" : "−"}${money(e.amount)}
                                </div>
                            </div>
                        </div>
                    `;
                }).join("")}
            </div>
        `;

        // Clique no card abre o detalhe
        groupEl.querySelectorAll(".gcal-schedule-card").forEach((card, idx) => {
            card.addEventListener("click", () => {
                openGcalDetailModal(evts[idx]);
            });
        });

        scheduleWrapper.appendChild(groupEl);
    }

    if (!hasAnyEvents) {
        scheduleWrapper.innerHTML = `
            <div class="empty-state" style="padding: 40px 10px;">
                <div style="font-size: 36px; margin-bottom: 8px;">🗓️</div>
                <p>Nenhuma movimentação programada para ${DP_MONTH_NAMES[m - 1]} de ${y}.</p>
                <button type="button" class="button button-primary" id="btnScheduleQuickAdd" style="margin-top: 10px;">+ Criar movimentação</button>
            </div>
        `;
        const qAddBtn = scheduleWrapper.querySelector("#btnScheduleQuickAdd");
        if (qAddBtn) {
            qAddBtn.addEventListener("click", () => {
                openGcalQuickModal(todayISO());
            });
        }
    }

    container.appendChild(scheduleWrapper);
}

/* =========================================
   MODAIS E INTERATIVIDADE DO GOOGLE AGENDAS
========================================= */

let activeGcalModalType = "despesa"; // "despesa" | "receita" | "recorrente"

function setupGcalQuickModal() {
    const modal = $("#gcalQuickModal");
    const closeBtn = $("#gcalQuickModalClose");
    const cancelBtn = $("#gcalQuickModalCancel");
    const form = $("#gcalQuickForm");

    if (!modal || !form) return;

    // Elementos da Gaveta de Categoria do Modal da Agenda
    const catPicker = $("#gcalQuickCategoryPicker");
    const catBtn = $("#gcalQuickCategoryPickerButton");
    const catLabel = $("#gcalQuickCategoryPickerLabel");
    const catOptions = $("#gcalQuickCategoryOptions");
    const catSelect = $("#gcalQuickCategory");

    // Elementos da Gaveta de Frequência do Modal da Agenda
    const freqPicker = $("#gcalQuickFrequencyPicker");
    const freqBtn = $("#gcalQuickFrequencyPickerButton");
    const freqLabel = $("#gcalQuickFrequencyPickerLabel");
    const freqOptions = $("#gcalQuickFrequencyOptions");
    const freqSelect = $("#gcalQuickFrequency");

    const FREQ_LABEL_MAP = {
        monthly: "🔄 Mensal",
        weekly: "📅 Semanal",
        biweekly: "🗓️ Quinzenal",
        bimonthly: "⏳ Bimestral",
        quarterly: "📈 Trimestral",
        semiannual: "📆 Semestral",
        annual: "🎯 Anual"
    };

    function closeAllGcalDrawers() {
        if (catPicker) {
            catPicker.classList.remove("open");
            if (catBtn) catBtn.setAttribute("aria-expanded", "false");
        }
        if (freqPicker) {
            freqPicker.classList.remove("open");
            if (freqBtn) freqBtn.setAttribute("aria-expanded", "false");
        }
    }

    function syncGcalCategory(val) {
        if (!catSelect || !catLabel || !catOptions) return;
        catSelect.value = val;
        const iconEl = $("#gcalQuickCategoryPickerIcon");
        const opt = [...catSelect.options].find((o) => o.value === val);
        if (opt) {
            const pureText = opt.textContent.replace(/^[\p{Emoji}\s]+/u, "").trim();
            catLabel.textContent = pureText;
            const iconMatch = opt.textContent.match(/^[\p{Emoji}\u200d]+/u);
            if (iconEl && iconMatch) iconEl.textContent = iconMatch[0].trim();
        } else {
            catLabel.textContent = val;
            if (iconEl) iconEl.textContent = "📦";
        }

        catOptions.querySelectorAll(".category-option").forEach((btn) => {
            const isSelected = btn.dataset.value === val;
            btn.classList.toggle("selected", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
        });
    }

    function renderGcalCategoryOptions(type = "despesa", selectedValue = null) {
        if (!catSelect || !catOptions || !catLabel) return;

        let categories = EXPENSE_CATEGORIES;
        if (type === "receita") {
            categories = [
                { name: "Salário", icon: "💰", desc: "Remuneração mensal e adiantamentos" },
                ...INCOME_CATEGORIES
            ];
        }

        const currentVal = selectedValue || catSelect.value;
        const isValid = categories.some((c) => c.name === currentVal);
        const targetValue = isValid ? currentVal : (categories[0]?.name || "Outros");

        catSelect.innerHTML = "";
        categories.forEach((cat) => {
            const opt = document.createElement("option");
            opt.value = cat.name;
            opt.textContent = `${cat.icon} ${cat.name}`;
            if (cat.name === targetValue) opt.selected = true;
            catSelect.appendChild(opt);
        });

        catOptions.innerHTML = "";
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
            catOptions.appendChild(btn);
        });

        const activeCat = categories.find((c) => c.name === targetValue) || categories[0];
        const iconEl = $("#gcalQuickCategoryPickerIcon");
        if (iconEl && activeCat) iconEl.textContent = activeCat.icon;
        if (activeCat) {
            catLabel.textContent = activeCat.name;
        }
    }

    function syncGcalFrequency(val) {
        if (!freqSelect || !freqLabel || !freqOptions) return;
        const targetVal = val || "monthly";
        freqSelect.value = targetVal;
        const iconEl = $("#gcalQuickFrequencyPickerIcon");
        const map = {
            monthly: { icon: "🔄", text: "Mensal" },
            weekly: { icon: "📅", text: "Semanal" },
            biweekly: { icon: "🗓️", text: "Quinzenal" },
            bimonthly: { icon: "⏳", text: "Bimestral" },
            quarterly: { icon: "📈", text: "Trimestral" },
            semiannual: { icon: "📆", text: "Semestral" },
            annual: { icon: "🎯", text: "Anual" }
        };
        const cur = map[targetVal] || map.monthly;
        freqLabel.textContent = cur.text;
        if (iconEl) iconEl.textContent = cur.icon;

        freqOptions.querySelectorAll(".category-option").forEach((btn) => {
            const isSelected = btn.dataset.value === targetVal;
            btn.classList.toggle("selected", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
        });
    }

    // Toggle da gaveta de categoria
    if (catBtn && catPicker) {
        catBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = catPicker.classList.contains("open");
            closeAllGcalDrawers();
            if (!isOpen) {
                catPicker.classList.add("open");
                catBtn.setAttribute("aria-expanded", "true");
            }
        });
    }

    // Seleção de categoria na gaveta
    if (catOptions) {
        catOptions.addEventListener("click", (e) => {
            const optBtn = e.target.closest(".category-option");
            if (!optBtn) return;
            const val = optBtn.dataset.value;
            syncGcalCategory(val);
            closeAllGcalDrawers();
        });
    }

    // Toggle da gaveta de frequência
    if (freqBtn && freqPicker) {
        freqBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = freqPicker.classList.contains("open");
            closeAllGcalDrawers();
            if (!isOpen) {
                freqPicker.classList.add("open");
                freqBtn.setAttribute("aria-expanded", "true");
            }
        });
    }

    // Seleção de frequência na gaveta
    if (freqOptions) {
        freqOptions.addEventListener("click", (e) => {
            const optBtn = e.target.closest(".category-option");
            if (!optBtn) return;
            const val = optBtn.dataset.value;
            syncGcalFrequency(val);
            closeAllGcalDrawers();
        });
    }

    // Fechar gavetas ao clicar fora ou pressionar Escape
    document.addEventListener("click", (e) => {
        if (
            catPicker && !catPicker.contains(e.target) &&
            freqPicker && !freqPicker.contains(e.target)
        ) {
            closeAllGcalDrawers();
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeAllGcalDrawers();
        }
    });

    if (closeBtn) closeBtn.addEventListener("click", () => {
        closeAllGcalDrawers();
        modal.classList.add("hidden");
    });
    if (cancelBtn) cancelBtn.addEventListener("click", () => {
        closeAllGcalDrawers();
        modal.classList.add("hidden");
    });

    // Tabs de tipo no modal
    modal.querySelectorAll(".gcal-type-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
            modal.querySelectorAll(".gcal-type-tab").forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            activeGcalModalType = tab.dataset.type || "despesa";

            const freqGroup = $("#gcalRecurringFreqGroup");
            const timeGroup = $("#gcalRecurringTimeGroup");
            if (freqGroup) {
                freqGroup.classList.toggle("hidden", activeGcalModalType !== "recorrente");
            }
            if (timeGroup) {
                timeGroup.classList.toggle("hidden", activeGcalModalType !== "recorrente");
            }

            renderGcalCategoryOptions(activeGcalModalType);
            closeAllGcalDrawers();
        });
    });

    // Salvar movimentação diretamente da agenda
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const desc = String($("#gcalQuickDesc")?.value || "").trim();
        const amt = Number($("#gcalQuickAmount")?.value || 0);
        const dt = String($("#gcalQuickDate")?.value || "").trim() || todayISO();
        const cat = String($("#gcalQuickCategory")?.value || "Outros");
        const notes = String($("#gcalQuickNotes")?.value || "").trim();
        const freq = String($("#gcalQuickFrequency")?.value || "monthly");
        const subscriptionTime = String($("#gcalQuickTime")?.value || "").trim() || "12:00";

        if (!desc) {
            showToast("Informe o título ou descrição.");
            return;
        }
        if (amt <= 0) {
            showToast("Informe um valor válido maior que zero.");
            return;
        }

        if (activeGcalModalType === "recorrente") {
            const newBill = {
                id: createId(),
                name: desc,
                amount: amt,
                startDate: dt,
                subscriptionTime,
                dueDay: parseInt(dt.slice(8, 10), 10) || 1,
                frequency: freq,
                category: cat,
                paidDates: [],
                paidMonths: []
            };
            data.recurringBills.push(newBill);
            saveData();
            showToast(`Conta fixa "${desc}" adicionada à agenda!`);
        } else {
            const newTx = {
                id: createId(),
                type: activeGcalModalType,
                description: desc,
                amount: amt,
                category: cat,
                date: dt,
                notes
            };
            data.transactions.push(newTx);
            saveData();
            showToast(`Lançamento "${desc}" adicionado à agenda!`);
        }

        closeAllGcalDrawers();
        modal.classList.add("hidden");
        form.reset();
        renderAll();
    });

    // Inicializar opções iniciais
    renderGcalCategoryOptions("despesa");
    syncGcalFrequency("monthly");
}

function openGcalQuickModal(dateISO) {
    const modal = $("#gcalQuickModal");
    if (!modal) return;

    // Reset de tipo para despesa ao abrir novo modal
    activeGcalModalType = "despesa";
    modal.querySelectorAll(".gcal-type-tab").forEach((t) => {
        t.classList.toggle("active", t.dataset.type === "despesa");
    });
    const freqGroup = $("#gcalRecurringFreqGroup");
    if (freqGroup) freqGroup.classList.add("hidden");
    const timeGroup = $("#gcalRecurringTimeGroup");
    if (timeGroup) timeGroup.classList.add("hidden");

    const timeInput = $("#gcalQuickTime");
    if (timeInput) {
        const now = new Date();
        timeInput.value = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    }

    const dateInput = $("#gcalQuickDate");
    if (dateInput) {
        dateInput.value = dateISO || agendaSelectedDate || todayISO();
    }

    const catPicker = $("#gcalQuickCategoryPicker");
    const freqPicker = $("#gcalQuickFrequencyPicker");
    if (catPicker) catPicker.classList.remove("open");
    if (freqPicker) freqPicker.classList.remove("open");

    const catSelect = $("#gcalQuickCategory");
    const catLabel = $("#gcalQuickCategoryPickerLabel");
    if (catSelect && catLabel) {
        catSelect.value = "Alimentação";
        catLabel.textContent = "🍽️ Alimentação";
    }

    const freqSelect = $("#gcalQuickFrequency");
    const freqLabel = $("#gcalQuickFrequencyPickerLabel");
    if (freqSelect && freqLabel) {
        freqSelect.value = "monthly";
        freqLabel.textContent = "🔄 Mensal";
    }

    modal.classList.remove("hidden");
    const descInput = $("#gcalQuickDesc");
    if (descInput) {
        descInput.focus();
    }
}

let activeDetailEvent = null;

function setupGcalDetailModal() {
    const modal = $("#gcalDetailModal");
    const closeBtn = $("#gcalDetailModalClose");
    const togglePaidBtn = $("#gcalDetailTogglePaidBtn");
    const editBtn = $("#gcalDetailEditBtn");
    const deleteBtn = $("#gcalDetailDeleteBtn");

    if (!modal) return;

    if (closeBtn) closeBtn.addEventListener("click", () => modal.classList.add("hidden"));

    if (togglePaidBtn) {
        togglePaidBtn.addEventListener("click", () => {
            if (!activeDetailEvent || activeDetailEvent.kind !== "recurring") return;
            const b = activeDetailEvent.bill;
            const d = activeDetailEvent.date;
            if (isBillOccurrencePaid(b, d)) {
                unpayRecurringBill(b.id, d);
            } else {
                payRecurringBill(b.id, d);
            }
            modal.classList.add("hidden");
        });
    }

    if (editBtn) {
        editBtn.addEventListener("click", () => {
            if (!activeDetailEvent) return;
            modal.classList.add("hidden");
            if (activeDetailEvent.kind === "transaction") {
                window.location.href = `lancamentos.html?edit=${encodeURIComponent(activeDetailEvent.id)}`;
            } else if (activeDetailEvent.kind === "recurring") {
                window.location.href = "contas-fixas.html";
            }
        });
    }

    if (deleteBtn) {
        deleteBtn.addEventListener("click", async () => {
            if (!activeDetailEvent) return;
            const evt = activeDetailEvent;
            modal.classList.add("hidden");

            if (evt.kind === "transaction") {
                await deleteTransaction(evt.id);
            } else if (evt.kind === "recurring") {
                await deleteRecurringBill(evt.id);
            }
        });
    }
}

function openGcalDetailModal(evt) {
    activeDetailEvent = evt;
    const modal = $("#gcalDetailModal");
    if (!modal) return;

    const colorBar = $("#gcalDetailColorBar");
    const iconEl = $("#gcalDetailIcon");
    const titleEl = $("#gcalDetailTitle");
    const subtitleEl = $("#gcalDetailSubtitle");
    const amtEl = $("#gcalDetailAmount");
    const statusBadge = $("#gcalDetailStatusBadge");
    const metaEl = $("#gcalDetailMeta");
    const togglePaidBtn = $("#gcalDetailTogglePaidBtn");
    const editBtn = $("#gcalDetailEditBtn");
    const deleteBtn = $("#gcalDetailDeleteBtn");

    const isInc = evt.type === "income";
    const color = isInc ? "#007E7A" : (evt.type === "paid" ? "#3b82f6" : (evt.type === "pending" ? "#00B3A6" : "#ef4444"));

    if (colorBar) colorBar.style.background = color;
    if (iconEl) iconEl.textContent = CATEGORY_ICONS[evt.category] || "📦";
    if (titleEl) titleEl.textContent = evt.title;
    const subTime = evt.bill?.subscriptionTime || evt.raw?.subscriptionTime || "";
    if (subtitleEl) subtitleEl.textContent = `${evt.category} · ${formatDate(evt.date)}${subTime ? ` às ${subTime}` : ""}`;
    if (amtEl) {
        amtEl.textContent = `${isInc ? "+" : "−"}${money(evt.amount)}`;
        amtEl.style.color = isInc ? "var(--green)" : "var(--red)";
    }

    if (statusBadge) {
        statusBadge.textContent = evt.isPaid ? "✓ Paga" : "⏳ A vencer";
        statusBadge.className = `status-badge ${evt.isPaid ? "paid" : "pending"}`;
    }

    if (metaEl) {
        metaEl.innerHTML = `
            <p><strong>Tipo:</strong> ${evt.kind === "recurring" ? "Conta fixa recorrente" : (isInc ? "Receita extra" : "Despesa avulsa")}</p>
            ${evt.frequency ? `<p><strong>Frequência:</strong> ${getFrequencyLabel(evt.frequency)}</p>` : ""}
            ${subTime ? `<p><strong>Horário de renovação:</strong> ⏰ ${subTime}</p>` : ""}
            ${evt.notes ? `<p><strong>Observações:</strong> ${escapeHTML(evt.notes)}</p>` : ""}
        `;
    }

    // Botões de ação contextual
    if (togglePaidBtn) {
        if (evt.kind === "recurring") {
            togglePaidBtn.style.display = "";
            togglePaidBtn.textContent = evt.isPaid ? "Desfazer pagamento" : "✓ Marcar como paga";
        } else {
            togglePaidBtn.style.display = "none";
        }
    }

    if (editBtn) {
        editBtn.style.display = evt.kind === "salary" ? "none" : "";
    }
    if (deleteBtn) {
        deleteBtn.style.display = evt.kind === "salary" ? "none" : "";
    }

    modal.classList.remove("hidden");
}

function openGcalMorePopover(events, targetEl, dateISO) {
    const popover = $("#gcalMorePopover");
    if (!popover || !targetEl) return;

    const dayTitle = $("#gcalMoreDayTitle");
    const list = $("#gcalMoreList");

    if (dayTitle) dayTitle.textContent = formatDate(dateISO);
    if (list) {
        list.innerHTML = events.map((e) => {
            const icon = CATEGORY_ICONS[e.category] || "📦";
            const isInc = e.type === "income";
            return `
                <div class="gcal-chip agenda-chip type-${e.type}" data-id="${e.id}" style="cursor: pointer;">
                    <div class="gcal-chip-left">
                        <span>${icon}</span>
                        <span class="gcal-chip-title chip-title">${escapeHTML(e.title)}</span>
                    </div>
                    <span class="gcal-chip-val chip-val">${isInc ? "+" : "−"}${formatChipMoney(e.amount)}</span>
                </div>
            `;
        }).join("");

        list.querySelectorAll(".gcal-chip").forEach((chip, idx) => {
            chip.addEventListener("click", () => {
                popover.classList.add("hidden");
                openGcalDetailModal(events[idx]);
            });
        });
    }

    // Posicionar popover sobre o elemento clicado
    const rect = targetEl.getBoundingClientRect();
    const top = Math.min(rect.bottom + 6, window.innerHeight - 300);
    const left = Math.min(rect.left, window.innerWidth - 270);

    popover.style.top = `${Math.max(10, top)}px`;
    popover.style.left = `${Math.max(10, left)}px`;
    popover.classList.remove("hidden");
}

/* =========================================
   HISTÓRICO & RELATÓRIOS POR DIA, MÊS E ANO
========================================= */

let historyFilterMode = "month"; // 'month', 'day', 'year', 'all'

function setupHistoricalReports() {
    const tabs = document.querySelectorAll(".period-tab-btn");
    if (!tabs.length) return;

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            historyFilterMode = tab.dataset.mode || "month";
            renderHistoricalReports();
        });
    });
}

function renderHistoricalReports() {
    const container = $("#historicalReportsContainer");
    if (!container) return;

    const currentD = selectedDate() || todayISO();
    const currentM = selectedMonth() || currentMonth();
    const currentY = currentD.slice(0, 4);

    let periodLabel = "";
    let filteredTxs = [];
    let summary = {};

    if (historyFilterMode === "day") {
        const parts = currentD.split("-");
        const day = parseInt(parts[2], 10);
        const month = parseInt(parts[1], 10) - 1;
        const year = parseInt(parts[0], 10);
        periodLabel = `${day} de ${DP_MONTH_NAMES[month]} de ${year}`;
        filteredTxs = data.transactions.filter((t) => t.date === currentD);
        summary = getPeriodSummary("day", currentD);
    } else if (historyFilterMode === "month") {
        const parts = currentM.split("-");
        const month = parseInt(parts[1], 10) - 1;
        const year = parseInt(parts[0], 10);
        periodLabel = `${DP_MONTH_NAMES[month]} de ${year}`;
        filteredTxs = data.transactions.filter((t) => t.date.startsWith(currentM));
        summary = getMonthlySummary(currentM);
    } else if (historyFilterMode === "year") {
        periodLabel = `Ano de ${currentY}`;
        filteredTxs = data.transactions.filter((t) => t.date.startsWith(currentY));
        summary = getPeriodSummary("year", currentY);
    } else {
        periodLabel = "Todos os lançamentos";
        filteredTxs = [...data.transactions];
        summary = getPeriodSummary("all");
    }

    const titleEl = $("#historyCurrentPeriodLabel");
    if (titleEl) titleEl.textContent = periodLabel;

    const balEl = $("#historyPeriodBalance");
    const incEl = $("#historyPeriodIncome");
    const expEl = $("#historyPeriodExpenses");
    const savEl = $("#historyPeriodSavings");

    if (balEl) {
        balEl.textContent = money(summary.balance);
        balEl.style.color = summary.balance < 0 ? "var(--red)" : "var(--text)";
    }
    if (incEl) incEl.textContent = money(summary.income);
    if (expEl) expEl.textContent = money(summary.expenses);
    if (savEl) {
        const rateToDisplay = historyFilterMode === "year" ? (summary.projectedSavingsRate || summary.savingsRate) : summary.savingsRate;
        savEl.textContent = formatPercent(rateToDisplay);
    }

    // Painel de Projeção Anual no Histórico
    const histProjPanel = $("#historyProjectionPanel");
    if (histProjPanel) {
        if (historyFilterMode === "year" && summary.pendingRecurringExpenses > 0) {
            histProjPanel.style.display = "block";
            const rEl = $("#histProjRealized");
            const pEl = $("#histProjPending");
            const fEl = $("#histProjFinal");
            if (rEl) rEl.textContent = money(summary.balance);
            if (pEl) pEl.textContent = money(summary.pendingRecurringExpenses);
            if (fEl) {
                fEl.textContent = money(summary.projectedBalance);
                fEl.style.color = summary.projectedBalance < 0 ? "#ef4444" : "#34d399";
            }
        } else {
            histProjPanel.style.display = "none";
        }
    }

    // Category Breakdown Report (Despesas)
    const breakdownContainer = $("#historyCategoryBreakdown");
    if (breakdownContainer) {
        const expensesTxs = filteredTxs.filter((t) => t.type === "despesa");
        const catTotals = {};
        expensesTxs.forEach((t) => {
            catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount || 0);
        });

        // Inclui contas fixas pagas no período
        (data.recurringBills || []).forEach((b) => {
            const cat = b.category || "Assinaturas";
            if (historyFilterMode === "day") {
                const mStr = currentD.slice(0, 7);
                if (getBillOccurrencesInMonth(b, mStr).includes(currentD) && isBillOccurrencePaid(b, currentD)) {
                    catTotals[cat] = (catTotals[cat] || 0) + getBillAmount(b, mStr);
                }
            } else if (historyFilterMode === "month") {
                const occs = getBillOccurrencesInMonth(b, currentM);
                occs.forEach((d) => {
                    if (isBillOccurrencePaid(b, d)) {
                        catTotals[cat] = (catTotals[cat] || 0) + getBillAmount(b, currentM);
                    }
                });
            } else if (historyFilterMode === "year") {
                for (let mon = 1; mon <= 12; mon++) {
                    const mStr = `${currentY}-${String(mon).padStart(2, "0")}`;
                    getBillOccurrencesInMonth(b, mStr).forEach((d) => {
                        if (isBillOccurrencePaid(b, d)) {
                            catTotals[cat] = (catTotals[cat] || 0) + getBillAmount(b, mStr);
                        }
                    });
                }
            } else if (historyFilterMode === "all") {
                (b.paidDates || []).forEach((pDate) => {
                    catTotals[cat] = (catTotals[cat] || 0) + getBillAmount(b, pDate ? pDate.slice(0, 7) : selectedMonth());
                });
            }
        });

        const totalExp = Object.values(catTotals).reduce((sum, v) => sum + v, 0);
        const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

        if (!entries.length) {
            breakdownContainer.innerHTML = `<p style="font-size: 13px; color: var(--muted); margin: 0;">Nenhuma despesa registrada para ${escapeHTML(periodLabel)}.</p>`;
        } else {
            breakdownContainer.innerHTML = entries.map(([cat, amt], idx) => {
                const icon = CATEGORY_ICONS[cat] || "📦";
                const pct = totalExp > 0 ? (amt / totalExp) * 100 : 0;
                const color = COLORS[idx % COLORS.length];
                return `
                    <div class="breakdown-item">
                        <div class="breakdown-info">
                            <span>${icon} <strong>${escapeHTML(cat)}</strong></span>
                            <span>${money(amt)} <small style="color: var(--muted);">(${formatPercent(pct)})</small></span>
                        </div>
                        <div class="breakdown-bar-bg">
                            <div class="breakdown-bar-fill" style="width: ${pct}%; background: ${color};"></div>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // Category Breakdown Report (Receitas que Entraram)
    const incomeBreakdownContainer = $("#historyIncomeBreakdown");
    if (incomeBreakdownContainer) {
        const incomeTotals = {};
        if (summary.salary > 0) {
            incomeTotals["Salário"] = summary.salary;
        }

        const incomeTxs = filteredTxs.filter((t) => t.type === "receita");
        incomeTxs.forEach((t) => {
            if (t.category === "Salário" && summary.salary > 0) return; // evita duplicar salário já listado
            incomeTotals[t.category] = (incomeTotals[t.category] || 0) + Number(t.amount || 0);
        });

        const totalInc = Object.values(incomeTotals).reduce((sum, v) => sum + v, 0);
        const entries = Object.entries(incomeTotals).sort((a, b) => b[1] - a[1]);

        if (!entries.length) {
            incomeBreakdownContainer.innerHTML = `<p style="font-size: 13px; color: var(--muted); margin: 0;">Nenhuma receita registrada para ${escapeHTML(periodLabel)}.</p>`;
        } else {
            incomeBreakdownContainer.innerHTML = entries.map(([cat, amt], idx) => {
                const icon = CATEGORY_ICONS[cat] || "💰";
                const pct = totalInc > 0 ? (amt / totalInc) * 100 : 0;
                const color = ["#007E7A", "#004D4D", "#34d399", "#E8FFFB", "#047857"][idx % 5];
                return `
                    <div class="breakdown-item">
                        <div class="breakdown-info">
                            <span>${icon} <strong>${escapeHTML(cat)}</strong></span>
                            <span>${money(amt)} <small style="color: var(--muted);">(${formatPercent(pct)})</small></span>
                        </div>
                        <div class="breakdown-bar-bg">
                            <div class="breakdown-bar-fill" style="width: ${pct}%; background: ${color};"></div>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // Histórico de Contas Fixas e Assinaturas no Período
    const historyRecurringListEl = $("#historyRecurringList");
    if (historyRecurringListEl) {
        const periodBillsOccurrences = [];
        (data.recurringBills || []).forEach((b) => {
            if (historyFilterMode === "day") {
                const mStr = currentD.slice(0, 7);
                const occs = getBillOccurrencesInMonth(b, mStr);
                if (occs.includes(currentD)) {
                    periodBillsOccurrences.push({
                        bill: b,
                        date: currentD,
                        isPaid: isBillOccurrencePaid(b, currentD)
                    });
                }
            } else if (historyFilterMode === "month") {
                const occs = getBillOccurrencesInMonth(b, currentM);
                occs.forEach((d) => {
                    periodBillsOccurrences.push({
                        bill: b,
                        date: d,
                        isPaid: isBillOccurrencePaid(b, d)
                    });
                });
            } else if (historyFilterMode === "year") {
                for (let mon = 1; mon <= 12; mon++) {
                    const mStr = `${currentY}-${String(mon).padStart(2, "0")}`;
                    getBillOccurrencesInMonth(b, mStr).forEach((d) => {
                        periodBillsOccurrences.push({
                            bill: b,
                            date: d,
                            isPaid: isBillOccurrencePaid(b, d)
                        });
                    });
                }
            } else {
                // "all" - exibe o próximo vencimento e todos os pagos
                (b.paidDates || []).forEach((d) => {
                    periodBillsOccurrences.push({
                        bill: b,
                        date: d,
                        isPaid: true
                    });
                });
                const nextOcc = getNextUnpaidOccurrence(b);
                if (nextOcc) {
                    periodBillsOccurrences.push({
                        bill: b,
                        date: nextOcc,
                        isPaid: false
                    });
                }
            }
        });

        periodBillsOccurrences.sort((a, b) => a.date.localeCompare(b.date));

        if (!periodBillsOccurrences.length) {
            historyRecurringListEl.innerHTML = `
                <div class="empty-state" style="padding: 24px 10px;">
                    <div style="font-size: 28px; margin-bottom: 8px;">⟳</div>
                    <p>Nenhuma conta fixa ou assinatura encontrada para este período (${periodLabel}).</p>
                    <p><a href="contas-fixas.html" class="text-button">+ Cadastrar conta fixa</a></p>
                </div>
            `;
        } else {
            historyRecurringListEl.innerHTML = periodBillsOccurrences.map(({ bill, date, isPaid }) => {
                const icon = CATEGORY_ICONS[bill.category] || "📄";
                const freqName = getFrequencyLabel(bill.frequency);
                return `
                    <div class="transaction-item">
                        <div class="transaction-icon">${icon}</div>
                        <div class="transaction-info">
                            <h3>${escapeHTML(bill.name)}</h3>
                            <p>${escapeHTML(bill.category)} · ${freqName} · Vencimento: ${formatDate(date)}</p>
                        </div>
                        <div class="transaction-right">
                            <span class="recurring-status-badge ${isPaid ? "status-paid" : "status-pending"}" style="font-size: 11px;">
                                ${isPaid ? "✓ Paga" : "⏳ A vencer"}
                            </span>
                            <div class="transaction-amount expense-text">
                                ${money(getBillAmount(bill, date.slice(0, 7)))}
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // Receitas que Entraram no Período
    const historyIncomeListEl = $("#historyIncomeList");
    if (historyIncomeListEl) {
        const incomeItems = [];

        // Salário configurado/efetivo do período
        const salDay = String(data.salaryConfig?.day || (data.salaryConfig?.date ? parseInt(data.salaryConfig.date.slice(8, 10), 10) : 5)).padStart(2, "0");
        const salDate = historyFilterMode === "day" ? currentD : (historyFilterMode === "month" ? `${currentM}-${salDay}` : `${currentY}-01-${salDay}`);

        if (summary.salary > 0) {
            incomeItems.push({
                isSalary: true,
                title: "Salário Mensal (Depósito Automático)",
                category: "Salário",
                date: salDate,
                amount: summary.salary,
                notes: "Entrada principal configurada com depósito automático"
            });
        }

        // Lançamentos manuais de receita
        const incomeTxs = filteredTxs
            .filter((t) => t.type === "receita")
            .filter((t) => !(t.category === "Salário" && summary.salary > 0));

        incomeTxs.forEach((t) => {
            incomeItems.push({
                isSalary: false,
                id: t.id,
                title: t.description || "Receita avulsa",
                category: t.category || "Outros",
                date: t.date,
                amount: t.amount,
                notes: t.notes || ""
            });
        });

        incomeItems.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

        if (!incomeItems.length) {
            historyIncomeListEl.innerHTML = `
                <div class="empty-state" style="padding: 24px 10px;">
                    <div style="font-size: 28px; margin-bottom: 8px;">💰</div>
                    <p>Nenhuma receita registrada para este período (${periodLabel}).</p>
                    <p><a href="lancamentos.html" class="text-button">+ Registrar receita</a></p>
                </div>
            `;
        } else {
            historyIncomeListEl.innerHTML = incomeItems.map((item) => {
                const icon = CATEGORY_ICONS[item.category] || "💰";
                return `
                    <div class="transaction-item">
                        <div class="transaction-icon">${icon}</div>
                        <div class="transaction-info">
                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                <h3>${escapeHTML(item.title)}</h3>
                                ${item.isSalary ? `<span class="status-badge paid" style="font-size: 10px; padding: 1px 7px;">Depósito Ativo</span>` : ""}
                            </div>
                            <p>${escapeHTML(item.category)}${item.date ? ` · ${formatDate(item.date)}` : ""}${item.notes ? ` · <span style="opacity:0.8">${escapeHTML(item.notes)}</span>` : ""}</p>
                        </div>
                        <div class="transaction-right">
                            <div class="transaction-amount income-text">
                                +${money(item.amount)}
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // Filter transactions list with search and type (incluindo o salário configurado)
    const searchInput = $("#searchTransactions");
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const typeFilter = $("#typeFilter");
    const type = typeFilter ? typeFilter.value : "todos";

    const salDay = String(data.salaryConfig?.day || (data.salaryConfig?.date ? parseInt(data.salaryConfig.date.slice(8, 10), 10) : 5)).padStart(2, "0");
    const salDate = historyFilterMode === "day" ? currentD : (historyFilterMode === "month" ? `${currentM}-${salDay}` : `${currentY}-01-${salDay}`);
    const hasManualSalaryInFiltered = filteredTxs.some((t) => t.category === "Salário" && t.type === "receita");

    const allPeriodTxs = [...filteredTxs];
    if (summary.salary > 0 && !hasManualSalaryInFiltered) {
        allPeriodTxs.push({
            id: `salary-hist-${currentM}`,
            isSalary: true,
            type: "receita",
            description: "Salário Mensal (Depósito Automático)",
            category: "Salário",
            amount: summary.salary,
            date: salDate,
            notes: "Depósito automático ativo"
        });
    }

    let visible = allPeriodTxs.filter((t) => {
        const matchesQuery = !query || t.description.toLowerCase().includes(query) || t.category.toLowerCase().includes(query);
        const matchesType = type === "todos" || t.type === type;
        return matchesQuery && matchesType;
    });

    visible.sort((a, b) => new Date(b.date) - new Date(a.date));

    const countEl = $("#transactionCount");
    if (countEl) {
        countEl.textContent = `${visible.length} ${visible.length === 1 ? "lançamento encontrado" : "lançamentos encontrados"}`;
    }

    const listEl = $("#transactionList");
    if (listEl) {
        if (!visible.length) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <p>Nenhuma movimentação encontrada para o período selecionado (${periodLabel}).</p>
                    <p><a href="lancamentos.html" class="text-button">+ Fazer lançamento</a></p>
                </div>
            `;
        } else {
            listEl.innerHTML = visible.map((t) => {
                const isIncome = t.type === "receita";
                const icon = CATEGORY_ICONS[t.category] || (t.isSalary ? "💰" : "📦");
                return `
                    <div class="transaction-item ${t.isSalary ? "salary-item" : ""}">
                        <div class="transaction-icon">${icon}</div>
                        <div class="transaction-info">
                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                <h3>${escapeHTML(t.description)}</h3>
                                ${t.isSalary ? `<span class="status-badge paid" style="font-size: 10px; padding: 2px 7px;">Depósito Ativo</span>` : ""}
                            </div>
                            <p>${escapeHTML(t.category)} · ${formatDate(t.date)}${t.notes ? ` · <span style="opacity:0.8">${escapeHTML(t.notes)}</span>` : ""}</p>
                        </div>
                        <div class="transaction-right">
                            <div class="transaction-amount ${isIncome ? "income-text" : "expense-text"}">
                                ${isIncome ? "+" : "−"}${money(t.amount)}
                            </div>
                            <div class="transaction-actions">
                                ${t.isSalary ? `
                                    <a href="configuracoes.html" class="btn-action edit btn-edit-pill" title="Gerenciar salário nas configurações" aria-label="Gerenciar salário nas configurações" style="text-decoration: none;">⚙️</a>
                                ` : `
                                    <button type="button" class="btn-action edit btn-edit-pill" data-action="edit" data-id="${t.id}" title="Editar lançamento" aria-label="Editar lançamento">✏️</button>
                                    <button type="button" class="btn-action delete btn-delete-pill" data-action="delete" data-id="${t.id}" title="Excluir lançamento" aria-label="Excluir lançamento">🗑</button>
                                `}
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }
}

function renderReports() {
    const currentM = selectedMonth() || currentMonth();
    const filter = getReportDateFilter();
    let summary = {};

    if (filter.mode === "this_week") {
        const curDate = selectedDate() || todayISO();
        const d = new Date(`${curDate}T12:00:00`);
        const dayOfWeek = (d.getDay() + 6) % 7;
        const monday = new Date(d);
        monday.setDate(d.getDate() - dayOfWeek);

        const weekDates = [];
        for (let i = 0; i < 7; i++) {
            const curDay = new Date(monday);
            curDay.setDate(monday.getDate() + i);
            weekDates.push(toISODate(curDay));
        }

        const manualTxs = (data.transactions || []).filter((t) => !t.recurringBillId && weekDates.includes(t.date));
        const salaryFromTransactions = manualTxs.filter((t) => t.type === "receita" && t.category === "Salário").reduce((s, t) => s + t.amount, 0);
        const extraIncome = manualTxs.filter((t) => t.type === "receita" && t.category !== "Salário").reduce((s, t) => s + t.amount, 0);
        const effectiveSalary = salaryFromTransactions;
        const income = effectiveSalary + extraIncome;
        const manualExpenses = sumTransactions(manualTxs, "despesa");

        let paidRecurringTotal = 0;
        let allRecurringTotal = 0;
        (data.recurringBills || []).forEach((b) => {
            weekDates.forEach((iso) => {
                const mStr = iso.slice(0, 7);
                if (getBillOccurrencesInMonth(b, mStr).includes(iso)) {
                    const amt = getBillAmount(b, mStr);
                    allRecurringTotal += amt;
                    if (isBillOccurrencePaid(b, iso)) {
                        paidRecurringTotal += amt;
                    }
                }
            });
        });

        const expenses = manualExpenses + paidRecurringTotal;
        const balance = income - expenses;
        const pendingRecurringExpenses = Math.max(0, allRecurringTotal - paidRecurringTotal);
        const projectedBalance = balance - pendingRecurringExpenses;
        const savingsRate = income > 0 ? (balance / income) * 100 : 0;
        const projectedSavingsRate = income > 0 ? (projectedBalance / income) * 100 : 0;

        summary = {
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
            yearGoalTotal: 0,
            projectedFreeBalance: projectedBalance
        };
    } else if (filter.mode === "this_year") {
        summary = getPeriodSummary("year", filter.year);
    } else if (filter.mode === "last_2_years") {
        const sum1 = getPeriodSummary("year", filter.years[0]);
        const sum2 = getPeriodSummary("year", filter.years[1]);
        const totalIncome = sum1.income + sum2.income;
        const totalExpenses = sum1.expenses + sum2.expenses;
        const totalBal = totalIncome - totalExpenses;
        const totalPending = sum1.pendingRecurringExpenses + sum2.pendingRecurringExpenses;
        const projBal = totalBal - totalPending;
        const totalGoals = (sum1.yearGoalTotal || 0) + (sum2.yearGoalTotal || 0);
        summary = {
            salary: sum1.salary + sum2.salary,
            extraIncome: sum1.extraIncome + sum2.extraIncome,
            income: totalIncome,
            manualExpenses: sum1.manualExpenses + sum2.manualExpenses,
            paidRecurringExpenses: sum1.paidRecurringExpenses + sum2.paidRecurringExpenses,
            allRecurringExpenses: sum1.allRecurringExpenses + sum2.allRecurringExpenses,
            pendingRecurringExpenses: totalPending,
            expenses: totalExpenses,
            balance: totalBal,
            projectedBalance: projBal,
            savingsRate: totalIncome > 0 ? (totalBal / totalIncome) * 100 : 0,
            projectedSavingsRate: totalIncome > 0 ? (projBal / totalIncome) * 100 : 0,
            yearGoalTotal: totalGoals,
            projectedFreeBalance: projBal - totalGoals
        };
    } else {
        // "this_month"
        summary = getMonthlySummary(currentM);
    }

    // 1. Atualizar títulos, descrições e valores dos 4 Cards de Resumo
    const isAnnual = filter.mode === "this_year" || filter.mode === "last_2_years";
    const titleBal = $("#reportSummaryTitleBalance");
    const descBal = $("#reportSummaryDescBalance");
    const titleInc = $("#reportSummaryTitleIncome");
    const descInc = $("#reportSummaryDescIncome");
    const titleExp = $("#reportSummaryTitleExpenses");
    const descExp = $("#reportSummaryDescExpenses");
    const titleSav = $("#reportSummaryTitleSavings");
    const descSav = $("#reportSummaryDescSavings");

    if (titleBal) {
        titleBal.textContent = isAnnual ? `Saldo ${filter.periodTitle} (Realizado)` : `Saldo ${filter.periodTitle}`;
    }
    if (descBal) {
        if (isAnnual && summary.pendingRecurringExpenses > 0) {
            descBal.innerHTML = `Realizado: ${money(summary.balance)} • <strong>Projetado: ${money(summary.projectedBalance)}</strong>`;
        } else {
            descBal.textContent = `Receitas menos despesas (${filter.label})`;
        }
    }
    if (titleInc) titleInc.textContent = `Receitas ${filter.periodTitle}`;
    if (descInc) descInc.textContent = `Salário e entradas extras (${filter.label})`;
    if (titleExp) titleExp.textContent = `Despesas ${filter.periodTitle}`;
    if (descExp) descExp.textContent = `Saídas e contas quitadas (${filter.label})`;
    if (titleSav) {
        titleSav.textContent = isAnnual ? `Taxa de economia projetada` : `Taxa de economia`;
    }
    if (descSav) {
        descSav.textContent = isAnnual
            ? `Após todos os compromissos (${filter.label})`
            : `Percentual poupado (${filter.label})`;
    }

    const monthBalEl = $("#monthBalance");
    const monthIncEl = $("#monthIncome");
    const monthExpEl = $("#monthExpenses");
    const savingsEl = $("#savingsRate");

    if (monthBalEl) {
        monthBalEl.textContent = money(summary.balance);
        monthBalEl.style.color = summary.balance < 0 ? "var(--red)" : "var(--text)";
    }
    if (monthIncEl) monthIncEl.textContent = money(summary.income);
    if (monthExpEl) monthExpEl.textContent = money(summary.expenses);
    if (savingsEl) {
        const rateToDisplay = isAnnual ? (summary.projectedSavingsRate || summary.savingsRate) : summary.savingsRate;
        savingsEl.textContent = formatPercent(rateToDisplay);
    }

    // Atualizar Quadro de Projeção Realizada vs Projetada (Item 2 da Avaliação)
    const projPanel = $("#reportProjectionPanel");
    if (projPanel) {
        const projRealized = $("#projRealizedVal");
        const projPending = $("#projPendingVal");
        const projFinal = $("#projFinalVal");
        const projGoal = $("#projGoalVal");
        const projFree = $("#projFreeVal");
        const projRate = $("#projRateVal");
        const projTitle = $("#reportProjectionTitle");

        if (projRealized) projRealized.textContent = money(summary.balance);
        if (projPending) projPending.textContent = money(summary.pendingRecurringExpenses);
        if (projFinal) {
            projFinal.textContent = money(summary.projectedBalance);
            projFinal.style.color = summary.projectedBalance < 0 ? "#ef4444" : "#34d399";
        }
        if (projGoal) projGoal.textContent = money(summary.yearGoalTotal || 0);
        if (projFree) {
            const freeVal = summary.projectedFreeBalance !== undefined ? summary.projectedFreeBalance : (summary.projectedBalance - (summary.yearGoalTotal || 0));
            projFree.textContent = money(freeVal);
            projFree.style.color = freeVal < 0 ? "#ef4444" : "#34d399";
        }
        if (projRate) projRate.textContent = formatPercent(summary.projectedSavingsRate || summary.savingsRate);
        if (projTitle) {
            projTitle.textContent = isAnnual ? `Projeção Anual (${filter.label})` : `Projeção Financeira (${filter.label})`;
        }
    }

    // 2. Atualizar KPIs de detalhamento em relatórios
    const totalExpEl = $("#reportTotalExpensesSpent");
    const manExpEl = $("#reportManualExpensesVal");
    const manIncEl = $("#reportManualIncomeVal");
    const recPaidEl = $("#reportRecurringPaidVal");
    const recPendingEl = $("#reportRecurringPendingVal");
    const salaryEl = $("#reportSalaryBaseVal");

    if (totalExpEl) totalExpEl.textContent = money(summary.expenses);
    if (manExpEl) manExpEl.textContent = money(summary.manualExpenses);
    if (manIncEl) manIncEl.textContent = money(summary.extraIncome);
    if (recPaidEl) recPaidEl.textContent = money(summary.paidRecurringExpenses);
    if (recPendingEl) recPendingEl.textContent = money(summary.pendingRecurringExpenses);
    if (salaryEl) salaryEl.textContent = money(summary.salary);

    // 3. Controlar visibilidade de painéis conforme o filtro ativo
    const recPanel = $("#reportRecurringPanel");
    const txPanel = $("#reportTransactionsPanel");

    if (recPanel) {
        recPanel.style.display = (currentReportFilter === "lancamentos") ? "none" : "";
    }
    if (txPanel) {
        txPanel.style.display = (currentReportFilter === "contas-fixas") ? "none" : "";
    }

    const recurringListEl = $("#reportRecurringList");
    const transactionsListEl = $("#reportTransactionsList");

    // 4. Renderizar Lista de Contas Fixas e Assinaturas no Relatório conforme Período
    if (recurringListEl) {
        const periodBillsOccurrences = [];
        (data.recurringBills || []).forEach((b) => {
            if (filter.mode === "this_week") {
                const curDate = selectedDate() || todayISO();
                const d = new Date(`${curDate}T12:00:00`);
                const dayOfWeek = (d.getDay() + 6) % 7;
                const monday = new Date(d);
                monday.setDate(d.getDate() - dayOfWeek);
                for (let i = 0; i < 7; i++) {
                    const curDay = new Date(monday);
                    curDay.setDate(monday.getDate() + i);
                    const iso = toISODate(curDay);
                    const mStr = iso.slice(0, 7);
                    if (getBillOccurrencesInMonth(b, mStr).includes(iso)) {
                        periodBillsOccurrences.push({
                            bill: b,
                            date: iso,
                            isPaid: isBillOccurrencePaid(b, iso)
                        });
                    }
                }
            } else if (filter.mode === "this_year") {
                for (let mon = 1; mon <= 12; mon++) {
                    const mStr = `${filter.year}-${String(mon).padStart(2, "0")}`;
                    getBillOccurrencesInMonth(b, mStr).forEach((d) => {
                        periodBillsOccurrences.push({
                            bill: b,
                            date: d,
                            isPaid: isBillOccurrencePaid(b, d)
                        });
                    });
                }
            } else if (filter.mode === "last_2_years") {
                filter.years.forEach((yr) => {
                    for (let mon = 1; mon <= 12; mon++) {
                        const mStr = `${yr}-${String(mon).padStart(2, "0")}`;
                        getBillOccurrencesInMonth(b, mStr).forEach((d) => {
                            periodBillsOccurrences.push({
                                bill: b,
                                date: d,
                                isPaid: isBillOccurrencePaid(b, d)
                            });
                        });
                    }
                });
            } else {
                const occs = getBillOccurrencesInMonth(b, currentM);
                occs.forEach((d) => {
                    periodBillsOccurrences.push({
                        bill: b,
                        date: d,
                        isPaid: isBillOccurrencePaid(b, d)
                    });
                });
            }
        });

        periodBillsOccurrences.sort((a, b) => a.date.localeCompare(b.date));

        if (!periodBillsOccurrences.length) {
            recurringListEl.innerHTML = `
                <div class="empty-state" style="padding: 24px 10px;">
                    <div style="font-size: 28px; margin-bottom: 8px;">⟳</div>
                    <p>Nenhuma conta fixa ou assinatura encontrada para ${escapeHTML(filter.label)}.</p>
                    <p><a href="contas-fixas.html" class="text-button">+ Cadastrar conta fixa</a></p>
                </div>
            `;
        } else {
            recurringListEl.innerHTML = periodBillsOccurrences.map(({ bill, date, isPaid }) => {
                const icon = CATEGORY_ICONS[bill.category] || "📄";
                const freqName = getFrequencyLabel(bill.frequency);
                return `
                    <div class="transaction-item">
                        <div class="transaction-icon">${icon}</div>
                        <div class="transaction-info">
                            <h3>${escapeHTML(bill.name)}</h3>
                            <p>${escapeHTML(bill.category)} · ${freqName} · Vencimento: ${formatDate(date)}</p>
                        </div>
                        <div class="transaction-right">
                            <span class="recurring-status-badge ${isPaid ? "status-paid" : "status-pending"}" style="font-size: 11px;">
                                ${isPaid ? "✓ Paga" : "⏳ A vencer"}
                            </span>
                            <div class="transaction-amount expense-text">
                                ${money(getBillAmount(bill, date.slice(0, 7)))}
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // 5. Renderizar Lista de Lançamentos Avulsos no Relatório conforme Período
    if (transactionsListEl) {
        const periodTxs = (data.transactions || [])
            .filter((t) => !t.recurringBillId && filter.matchesDate(t.date))
            .sort((a, b) => b.date.localeCompare(a.date));

        if (!periodTxs.length) {
            transactionsListEl.innerHTML = `
                <div class="empty-state" style="padding: 24px 10px;">
                    <div style="font-size: 28px; margin-bottom: 8px;">🧾</div>
                    <p>Nenhum lançamento avulso registrado para ${escapeHTML(filter.label)}.</p>
                    <p><a href="lancamentos.html" class="text-button">+ Novo lançamento</a></p>
                </div>
            `;
        } else {
            transactionsListEl.innerHTML = periodTxs.map((t) => {
                const isIncome = t.type === "receita";
                const icon = CATEGORY_ICONS[t.category] || (isIncome ? "💰" : "📦");
                return `
                    <div class="transaction-item">
                        <div class="transaction-icon">${icon}</div>
                        <div class="transaction-info">
                            <h3>${escapeHTML(t.description)}</h3>
                            <p>${escapeHTML(t.category)} · ${formatDate(t.date)}${t.notes ? ` · <span style="opacity:0.8">${escapeHTML(t.notes)}</span>` : ""}</p>
                        </div>
                        <div class="transaction-right">
                            <div class="transaction-amount ${isIncome ? "income-text" : "expense-text"}">
                                ${isIncome ? "+" : "−"}${money(t.amount)}
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    renderContextualInsight(summary, currentM, { mode: filter.mode, label: filter.label, periodTitle: filter.periodTitle });
}

/* ==============================
   FORMULÁRIO DE LANÇAMENTOS
================================ */


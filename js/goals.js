function renderTransactions() {
    const list = $("#transactionList");
    if (!list) return;

    const searchInput = $("#searchTransactions");
    const search = searchInput ? searchInput.value.trim().toLocaleLowerCase("pt-BR") : "";

    const typeFilter = $("#typeFilter");
    const type = typeFilter ? typeFilter.value : "todos";

    const walletFilter = $("#walletFilter");
    const walletVal = walletFilter ? walletFilter.value : "todas";

    // Se estiver na Visão Geral (dashboard), limita automaticamente aos lançamentos mais recentes
    const isDashboard = !$("#searchTransactions");

    const filtered = [...data.transactions]
        .filter((transaction) => {
            const matchesSearch = [
                transaction.description,
                transaction.category,
                transaction.notes || ""
            ]
                .join(" ")
                .toLocaleLowerCase("pt-BR")
                .includes(search);

            const matchesType =
                type === "todos" || transaction.type === type;

            const matchesWallet =
                walletVal === "todas" || (transaction.wallet || "conta") === walletVal;

            return matchesSearch && matchesType && matchesWallet;
        })
        .sort((a, b) => {
            return b.date.localeCompare(a.date) ||
                b.id.localeCompare(a.id);
        });

    const maxItems = isDashboard ? 4 : Math.min(filtered.length, txVisibleLimit);
    const visible = filtered.slice(0, maxItems);

    if (!visible.length) {
        list.innerHTML = `
            <div class="empty-state">
                <div style="font-size:30px;margin-bottom:8px">🧾</div>
                <p>Nenhum lançamento encontrado.</p>
                <p>${isDashboard ? '<a href="lancamentos.html" class="text-button">+ Fazer lançamento</a>' : 'Adicione uma movimentação ou altere sua busca.'}</p>
            </div>
        `;
    } else {
        list.innerHTML = visible.map((transaction) => {
            const isIncome = transaction.type === "receita";
            const icon = CATEGORY_ICONS[transaction.category] || "📦";
            const wInfo = (typeof getWalletInfo === "function") ? getWalletInfo(transaction.wallet || "conta") : { icon: "🏦", label: "Conta" };
            const seriesBtn = transaction.installmentGroupId
                ? `<button type="button" class="btn-action delete btn-delete-series-pill" data-action="delete-series" data-group="${escapeHTML(transaction.installmentGroupId)}" title="Excluir toda a série parcelada" aria-label="Excluir série parcelada">🗑️ Série</button>`
                : "";

            return `
                <div class="transaction-item">
                    <div class="transaction-icon">${icon}</div>

                    <div class="transaction-info">
                        <h3>${escapeHTML(transaction.description)}</h3>

                        <p>
                            ${escapeHTML(transaction.category)} ·
                            ${formatDate(transaction.date)} ·
                            <span>${wInfo.icon} ${escapeHTML(wInfo.label)}</span>
                        </p>
                    </div>

                    <div class="transaction-right">
                        <div class="transaction-amount ${
                            isIncome ? "income-text" : "expense-text"
                        }">
                            ${isIncome ? "+" : "−"}${money(transaction.amount)}
                        </div>

                        <div class="transaction-actions">
                            <button
                                type="button"
                                class="btn-action edit btn-edit-pill"
                                data-action="edit"
                                data-id="${escapeHTML(transaction.id)}"
                                title="Editar lançamento"
                                aria-label="Editar lançamento">
                                ✏️
                            </button>

                            <button
                                type="button"
                                class="btn-action delete btn-delete-pill"
                                data-action="delete"
                                data-id="${escapeHTML(transaction.id)}"
                                title="Excluir lançamento"
                                aria-label="Excluir lançamento">
                                🗑
                            </button>
                            ${seriesBtn}
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    }

    const countElem = $("#transactionCount");
    if (countElem) {
        countElem.textContent = `${filtered.length} lançamento${filtered.length === 1 ? "" : "s"}`;
    }

    const showAllBtn = $("#showAllBtn");
    if (showAllBtn) {
        if (filtered.length <= 6) {
            showAllBtn.classList.add("hidden");
        } else {
            showAllBtn.classList.remove("hidden");
            const remaining = filtered.length - visible.length;
            showAllBtn.textContent = remaining > 0
                ? `Carregar mais (+${Math.min(50, remaining)} de ${remaining})`
                : "Mostrar menos";
        }
    }
}

function renderPlanning() {
    const budgetInput = $("#budget");
    if (!budgetInput) return;

    const month = selectedMonth();
    const summary = getMonthlySummary(month);

    const budget = Number(data.budgets[month] || 0);
    const spent = summary.expenses;

    budgetInput.value = budget || "";

    const budgetPercent = budget > 0 ? spent / budget * 100 : 0;

    const budgetProgress = $("#budgetProgress");
    if (budgetProgress) {
        budgetProgress.style.width = `${Math.min(100, budgetPercent)}%`;
        budgetProgress.style.background =
            budget > 0 && spent > budget ? "var(--red)" : "var(--purple)";
    }

    const budgetStatus = $("#budgetStatus");
    if (budgetStatus) {
        if (!budget) {
            budgetStatus.textContent = "Nenhum limite definido.";
        } else if (spent > budget) {
            budgetStatus.textContent =
                `Você ultrapassou o limite em ${money(spent - budget)}.`;
            if (window.MFNotifications && typeof window.MFNotifications.onBudgetAlert === "function") {
                window.MFNotifications.onBudgetAlert("Orçamento Geral", budgetPercent);
            }
        } else {
            budgetStatus.textContent =
                `${money(budget - spent)} disponíveis de ${money(budget)} (${formatPercent(budgetPercent)} utilizado).`;
        }
    }

    const goalInput = $("#goal");
    if (goalInput) {
        const goal = Number(data.goals[month] || 0);
        goalInput.value = goal || "";

        const saved = Math.max(0, summary.balance);
        const goalPercent = goal > 0 ? saved / goal * 100 : 0;

        const goalProgress = $("#goalProgress");
        if (goalProgress) {
            goalProgress.style.width = `${Math.min(100, goalPercent)}%`;
        }

        const goalStatus = $("#goalStatus");
        if (goalStatus) {
            if (!goal) {
                goalStatus.textContent = "Nenhuma meta definida.";
            } else if (saved >= goal) {
                goalStatus.textContent =
                    `Parabéns! Sua meta de ${money(goal)} foi alcançada.`;
            } else {
                goalStatus.textContent =
                    `Faltam ${money(goal - saved)} para sua meta de ${money(goal)}.`;
            }
        }
    }

    // Atualizar preview do painel de replicar planejamento
    const curYear = month.slice(0, 4);
    if ($("#repeatMonthName")) $("#repeatMonthName").textContent = formatMonthName(month);
    if ($("#repeatBudgetVal")) $("#repeatBudgetVal").textContent = money(budget);
    if ($("#repeatGoalVal")) $("#repeatGoalVal").textContent = money(Number(data.goals[month] || 0));
    if ($("#repeatYearBtnLabel")) $("#repeatYearBtnLabel").textContent = curYear;

    if (typeof renderCategoryBudgets === "function") {
        renderCategoryBudgets(month);
    }
}

function renderCategoryBudgets(monthStr) {
    const listEl = $("#categoryBudgetsList");
    const countPill = $("#categoryBudgetsCountPill");
    if (!listEl) return;

    const m = monthStr || selectedMonth();
    const catMap = (data.categoryBudgets && data.categoryBudgets[m]) ? data.categoryBudgets[m] : {};
    const entries = Object.entries(catMap).filter(([, limit]) => Number(limit) > 0);

    if (countPill) {
        countPill.textContent = entries.length === 1 ? "1 categoria" : `${entries.length} categorias`;
    }

    if (entries.length === 0) {
        listEl.innerHTML = `<p class="empty-state">Nenhum teto por categoria definido para ${monthLabel(m)}.</p>`;
        return;
    }

    const monthTxs = transactionsForMonth(m).filter(t => t.type === "despesa");
    const spentByCat = {};
    monthTxs.forEach(t => {
        spentByCat[t.category] = (spentByCat[t.category] || 0) + Number(t.amount || 0);
    });

    listEl.innerHTML = entries.map(([cat, rawLimit]) => {
        const limit = Number(rawLimit);
        const spent = Number(spentByCat[cat] || 0);
        const pct = limit > 0 ? (spent / limit) * 100 : 0;
        const barPct = Math.min(100, pct);
        const isOver = spent > limit;
        const isWarn = !isOver && pct >= 80;
        const fillClass = isOver ? "danger" : (isWarn ? "warn" : "ok");
        const icon = (typeof CATEGORY_ICONS !== "undefined" && CATEGORY_ICONS[cat]) ? CATEGORY_ICONS[cat] : "📦";

        if (pct >= 80 && m === currentMonth() && window.MFNotifications && typeof window.MFNotifications.onBudgetAlert === "function") {
            window.MFNotifications.onBudgetAlert(`Categoria: ${cat}`, pct);
        }

        return `
            <div class="cat-budget-item">
                <div class="cat-budget-top">
                    <span class="cat-budget-name">${icon} ${escapeHTML(cat)}</span>
                    <div class="cat-budget-meta">
                        <span class="cat-budget-values">${money(spent)} / ${money(limit)} (${formatPercent(pct)})</span>
                        <button type="button" class="button button-secondary button-sm cat-budget-del-btn" data-cat="${escapeHTML(cat)}" aria-label="Remover limite de ${escapeHTML(cat)}">✕</button>
                    </div>
                </div>
                <div class="progress-track">
                    <div class="progress-fill cat-budget-fill ${fillClass}" style="width: ${barPct}%;"></div>
                </div>
            </div>
        `;
    }).join("");
}

function setupCategoryBudgets() {
    const form = $("#categoryBudgetForm");
    const listEl = $("#categoryBudgetsList");
    const searchInput = $("#catBudgetSearchInput");
    const hiddenSelect = $("#catBudgetSelect");
    const picker = $("#catBudgetCategoryPicker");
    const pickerBtn = $("#catBudgetPickerButton");
    const pickerIcon = $("#catBudgetPickerIcon");
    const pickerLabel = $("#catBudgetPickerLabel");
    const drawer = $("#catBudgetCategoryDrawer");

    function normalizeSearch(s) {
        return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    }

    function filterDrawerOptions(query) {
        if (!drawer) return;
        const q = normalizeSearch(query);
        const opts = drawer.querySelectorAll(".category-option");
        let visibleCount = 0;
        opts.forEach((opt) => {
            const val = normalizeSearch(opt.dataset.value || opt.textContent);
            const match = !q || val.includes(q);
            opt.style.display = match ? "" : "none";
            if (match) visibleCount++;
        });
        return visibleCount;
    }

    function openBudgetDrawer() {
        if (!picker || !pickerBtn) return;
        picker.classList.add("open");
        pickerBtn.setAttribute("aria-expanded", "true");
    }

    function closeBudgetDrawer() {
        if (!picker || !pickerBtn) return;
        picker.classList.remove("open");
        pickerBtn.setAttribute("aria-expanded", "false");
    }

    if (pickerBtn && picker && drawer) {
        pickerBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = picker.classList.contains("open");
            if (isOpen) {
                closeBudgetDrawer();
            } else {
                filterDrawerOptions("");
                openBudgetDrawer();
            }
        });

        drawer.addEventListener("click", (e) => {
            const opt = e.target.closest(".category-option");
            if (!opt) return;
            const val = opt.dataset.value || opt.textContent.trim();
            const icon = opt.dataset.icon || "📦";
            drawer.querySelectorAll(".category-option").forEach((o) => {
                o.classList.remove("selected");
                o.setAttribute("aria-selected", "false");
            });
            opt.classList.add("selected");
            opt.setAttribute("aria-selected", "true");
            if (hiddenSelect) hiddenSelect.value = val;
            if (searchInput) searchInput.value = val;
            if (pickerIcon) pickerIcon.textContent = icon;
            if (pickerLabel) pickerLabel.textContent = val;
            filterDrawerOptions("");
            closeBudgetDrawer();
        });

        document.addEventListener("click", (e) => {
            if (!picker.contains(e.target) && e.target !== searchInput) {
                closeBudgetDrawer();
            }
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && picker.classList.contains("open")) {
                closeBudgetDrawer();
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener("focus", () => {
            filterDrawerOptions("");
            openBudgetDrawer();
        });

        searchInput.addEventListener("input", () => {
            const typed = searchInput.value.trim();
            if (hiddenSelect) hiddenSelect.value = typed;
            if (pickerLabel) pickerLabel.textContent = typed || "Escolha uma categoria";
            if (pickerIcon && typed) {
                const matched = drawer && Array.from(drawer.querySelectorAll(".category-option"))
                    .find((o) => normalizeSearch(o.dataset.value) === normalizeSearch(typed));
                pickerIcon.textContent = matched ? (matched.dataset.icon || "📦") : "🏷️";
            }
            const visible = filterDrawerOptions(typed);
            if (visible > 0) {
                openBudgetDrawer();
            } else {
                closeBudgetDrawer();
            }
        });
    }

    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const cat = (hiddenSelect?.value || searchInput?.value || "").trim().slice(0, 60);
            const amt = Number($("#catBudgetAmount")?.value || 0);
            if (!cat || !Number.isFinite(amt) || amt <= 0) {
                showToast("Informe uma categoria e um limite válido.");
                return;
            }
            const m = selectedMonth();
            if (!data.categoryBudgets || typeof data.categoryBudgets !== "object") data.categoryBudgets = {};
            if (!data.categoryBudgets[m] || typeof data.categoryBudgets[m] !== "object") data.categoryBudgets[m] = {};
            data.categoryBudgets[m][cat] = amt;
            if (!saveData()) return;
            if ($("#catBudgetAmount")) $("#catBudgetAmount").value = "";
            closeBudgetDrawer();
            renderCategoryBudgets(m);
            showToast(`Teto de ${cat} salvo: ${money(amt)}!`);
        });
    }

    if (listEl) {
        listEl.addEventListener("click", (e) => {
            const btn = e.target.closest(".cat-budget-del-btn");
            if (!btn) return;
            const cat = btn.dataset.cat;
            const m = selectedMonth();
            if (data.categoryBudgets && data.categoryBudgets[m] && cat in data.categoryBudgets[m]) {
                delete data.categoryBudgets[m][cat];
                saveData();
                renderCategoryBudgets(m);
                showToast(`Limite de ${cat} removido.`);
            }
        });
    }
}

function setupRepeatPlanning() {
    const btnAllYear = $("#btnRepeatAllYear");
    const btn12Months = $("#btnRepeat12Months");

    if (btnAllYear) {
        btnAllYear.addEventListener("click", () => {
            const m = selectedMonth();
            const budgetVal = Number($("#budget")?.value || data.budgets[m] || 0);
            const goalVal = Number($("#goal")?.value || data.goals[m] || 0);

            if (budgetVal <= 0 && goalVal <= 0) {
                showToast("Defina um limite de gastos ou meta de economia antes de replicar.");
                return;
            }

            const yr = m.slice(0, 4);
            for (let mon = 1; mon <= 12; mon++) {
                const k = `${yr}-${String(mon).padStart(2, "0")}`;
                if (budgetVal > 0) data.budgets[k] = budgetVal;
                if (goalVal > 0) data.goals[k] = goalVal;
            }

            saveData();
            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "planning",
                    "PLANNING_REPLICATED",
                    "Planejamento replicado no ano",
                    `Limite (${money(budgetVal)}) e meta (${money(goalVal)}) replicados para todos os 12 meses de ${yr}`,
                    { year: yr, budget: budgetVal, goal: goalVal }
                );
            }
            renderPlanning();
    if (typeof renderCustomGoals === "function") renderCustomGoals();
            showToast(`Planejamento replicado com sucesso para todos os 12 meses de ${yr}! 🎉`);
        });
    }

    if (btn12Months) {
        btn12Months.addEventListener("click", () => {
            const m = selectedMonth();
            const budgetVal = Number($("#budget")?.value || data.budgets[m] || 0);
            const goalVal = Number($("#goal")?.value || data.goals[m] || 0);

            if (budgetVal <= 0 && goalVal <= 0) {
                showToast("Defina um limite de gastos ou meta de economia antes de replicar.");
                return;
            }

            const [yStr, mStr] = m.split("-");
            let y = parseInt(yStr, 10);
            let mo = parseInt(mStr, 10);

            for (let i = 0; i < 12; i++) {
                let curM = mo + i;
                let curY = y;
                while (curM > 12) {
                    curM -= 12;
                    curY += 1;
                }
                const k = `${curY}-${String(curM).padStart(2, "0")}`;
                if (budgetVal > 0) data.budgets[k] = budgetVal;
                if (goalVal > 0) data.goals[k] = goalVal;
            }

            saveData();
            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "planning",
                    "PLANNING_REPLICATED",
                    "Planejamento replicado por 12 meses",
                    `Limite (${money(budgetVal)}) e meta (${money(goalVal)}) replicados para os próximos 12 meses`,
                    { budget: budgetVal, goal: goalVal }
                );
            }
            renderPlanning();
    if (typeof renderCustomGoals === "function") renderCustomGoals();
            showToast("Planejamento replicado com sucesso para os próximos 12 meses! 🎉");
        });
    }
}

/* ============================================================
   METAS & SONHOS PERSONALIZADOS (planejamento.html)
   ============================================================ */
function renderCustomGoals() {
    const listEl = $("#customGoalsList");
    const countPill = $("#customGoalsCountPill");
    if (!listEl) return;

    const goals = Array.isArray(data.customGoals) ? data.customGoals : [];
    if (countPill) {
        countPill.textContent = `${goals.length} ${goals.length === 1 ? "meta ativa" : "metas ativas"}`;
    }

    if (goals.length === 0) {
        listEl.innerHTML = `<div class="empty-state">Nenhuma meta personalizada criada ainda. Crie sua primeira meta acima (viagem, carro, reserva...)!</div>`;
        return;
    }

    const todayStr = (typeof todayISO === "function") ? todayISO() : new Date().toISOString().slice(0, 10);
    const tNow = new Date(todayStr + "T12:00:00");

    listEl.innerHTML = goals.map(g => {
        const target = Math.max(1, Number(g.targetAmount || 1));
        const current = Math.max(0, Number(g.currentAmount || 0));
        const pct = Math.min(100, Math.max(0, (current / target) * 100));
        const remaining = Math.max(0, target - current);
        const isDone = pct >= 100;

        let dateLabel = "Sem data alvo";
        let daysText = "";
        if (g.targetDate) {
            const parts = String(g.targetDate).split("-");
            if (parts.length === 3) {
                dateLabel = `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
            const tEnd = new Date(g.targetDate + "T12:00:00");
            const diffDays = Math.ceil((tEnd - tNow) / 86400000);
            if (isDone) {
                daysText = "✅ Concluída!";
            } else if (diffDays < 0) {
                daysText = `⚠️ Prazo vencido há ${Math.abs(diffDays)} dia(s)`;
            } else if (diffDays === 0) {
                daysText = "⏳ Vence hoje!";
            } else {
                const monthsLeft = Math.max(1, Math.ceil(diffDays / 30));
                const perMonth = remaining / monthsLeft;
                daysText = `⏳ Faltam ${diffDays} dia(s) · Guardar ~${money(perMonth)}/mês`;
            }
        }

        return `
            <article class="custom-goal-card ${isDone ? "goal-completed" : ""}" data-goal-id="${escapeHTML(g.id)}">
                <div class="custom-goal-card-top">
                    <div class="custom-goal-title-wrap">
                        <div class="custom-goal-icon-box">${escapeHTML(g.icon || "🎯")}</div>
                        <div>
                            <h3>${escapeHTML(g.title)} ${g.purpose ? `<span class="goal-purpose-tag">${escapeHTML(g.purpose)}</span>` : ""}</h3>
                            <span class="custom-goal-deadline-text">📅 Meta: ${dateLabel} ${daysText ? `• ${daysText}` : ""}</span>
                        </div>
                    </div>
                    <div class="custom-goal-card-actions">
                        <button type="button" class="button-icon btn-edit-custom-goal" data-id="${escapeHTML(g.id)}" title="Editar meta" aria-label="Editar meta">✏️</button>
                        <button type="button" class="button-icon btn-delete-custom-goal" data-id="${escapeHTML(g.id)}" title="Excluir meta" aria-label="Excluir meta">🗑️</button>
                    </div>
                </div>

                <div class="custom-goal-amounts">
                    <span class="custom-goal-saved sensitive-value">${money(current)}</span>
                    <span class="custom-goal-target sensitive-value">de ${money(target)}</span>
                </div>

                <div class="progress-track">
                    <div class="progress-fill goal-fill" style="width: ${pct.toFixed(1)}%;"></div>
                </div>

                <div class="custom-goal-pct-row">
                    <span>${Math.round(pct)}% concluído</span>
                    <span class="sensitive-value">${isDone ? "Objetivo 100% atingido! 🎉" : `Falta ${money(remaining)}`}</span>
                </div>

                <div class="goal-deposit-row">
                    <input type="number" class="goal-deposit-input" min="0.01" max="100000000" step="0.01" placeholder="Quantia para adicionar..." aria-label="Quantia para adicionar na meta ${escapeHTML(g.title)}">
                    <button type="button" class="goal-deposit-btn" data-id="${escapeHTML(g.id)}">+ Adicionar</button>
                </div>
            </article>
        `;
    }).join("");
}

function setupCustomGoals() {
    const form = $("#customGoalForm");
    const listEl = $("#customGoalsList");
    if (!form || !listEl) return;

    const editIdInput = $("#customGoalEditId");
    const iconInput = $("#customGoalIcon");
    const purposeInput = $("#customGoalPurpose");
    const customCatInput = $("#customGoalCustomCategory");
    const titleInput = $("#customGoalTitle");
    const targetInput = $("#customGoalTarget");
    const initialInput = $("#customGoalInitial");
    const dateInput = $("#customGoalDate");
    const submitBtn = $("#btnSaveCustomGoal");
    const cancelBtn = $("#btnCancelEditCustomGoal");

    // Gaveta de Categoria (split-picker)
    const catPicker = $("#customGoalCategoryPicker");
    const catBtn = $("#customGoalCategoryButton");
    const catIconEl = $("#customGoalCategoryIcon");
    const catLabelEl = $("#customGoalCategoryLabel");
    const catOptions = $("#customGoalCategoryOptions");

    // Gaveta de Prazo (split-picker)
    const dlPicker = $("#customGoalDeadlinePicker");
    const dlBtn = $("#customGoalDeadlineButton");
    const dlIconEl = $("#customGoalDeadlineIcon");
    const dlLabelEl = $("#customGoalDeadlineLabel");
    const dlOptions = $("#customGoalDeadlineOptions");

    function setGoalDateOffset({ days = 0, months = 0, years = 0 }) {
        if (!dateInput) return;
        const d = new Date();
        if (days) d.setDate(d.getDate() + days);
        if (months) d.setMonth(d.getMonth() + months);
        if (years) d.setFullYear(d.getFullYear() + years);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        dateInput.value = `${y}-${m}-${day}`;
        const dpContainer = $("#customGoalDatePickerContainer");
        if (dpContainer && dpContainer._syncDatePicker) dpContainer._syncDatePicker();
    }

    // Define data padrão (3 meses à frente) se vazia
    if (dateInput && !dateInput.value) {
        setGoalDateOffset({ months: 3 });
    }

    function closeGoalDrawers() {
        if (catPicker) {
            catPicker.classList.remove("open");
            if (catBtn) catBtn.setAttribute("aria-expanded", "false");
        }
        if (dlPicker) {
            dlPicker.classList.remove("open");
            if (dlBtn) dlBtn.setAttribute("aria-expanded", "false");
        }
    }

    if (catBtn && catPicker && catOptions) {
        catBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (dlPicker) {
                dlPicker.classList.remove("open");
                if (dlBtn) dlBtn.setAttribute("aria-expanded", "false");
            }
            const isOpen = catPicker.classList.toggle("open");
            catBtn.setAttribute("aria-expanded", String(isOpen));
        });

        catOptions.addEventListener("click", (e) => {
            const opt = e.target.closest(".split-option");
            if (!opt) return;
            catOptions.querySelectorAll(".split-option").forEach(o => {
                o.classList.remove("selected");
                o.setAttribute("aria-selected", "false");
            });
            opt.classList.add("selected");
            opt.setAttribute("aria-selected", "true");

            const icon = opt.dataset.icon || "🎯";
            const purpose = opt.dataset.purpose || "Meta";
            const label = opt.dataset.label || opt.querySelector(".split-option-title")?.textContent.trim() || purpose;

            if (iconInput) iconInput.value = icon;
            if (purposeInput) purposeInput.value = purpose;
            if (catIconEl) catIconEl.textContent = icon;
            if (catLabelEl) catLabelEl.textContent = label;
            if (customCatInput) customCatInput.value = "";
            if (titleInput && !titleInput.value.trim() && opt.dataset.suggest) {
                titleInput.value = opt.dataset.suggest;
            }
            closeGoalDrawers();
        });
    }

    if (dlBtn && dlPicker && dlOptions) {
        dlBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (catPicker) {
                catPicker.classList.remove("open");
                if (catBtn) catBtn.setAttribute("aria-expanded", "false");
            }
            const isOpen = dlPicker.classList.toggle("open");
            dlBtn.setAttribute("aria-expanded", String(isOpen));
        });

        dlOptions.addEventListener("click", (e) => {
            const opt = e.target.closest(".split-option");
            if (!opt) return;
            dlOptions.querySelectorAll(".split-option").forEach(o => {
                o.classList.remove("selected");
                o.setAttribute("aria-selected", "false");
            });
            opt.classList.add("selected");
            opt.setAttribute("aria-selected", "true");

            const icon = opt.dataset.icon || "📅";
            const label = opt.dataset.label || opt.querySelector(".split-option-title")?.textContent.trim() || "Prazo";
            if (dlIconEl) dlIconEl.textContent = icon;
            if (dlLabelEl) dlLabelEl.textContent = label;
            closeGoalDrawers();

            if (opt.dataset.custom === "true") {
                const trigger = $("#customGoalDatePickerTrigger");
                if (trigger) trigger.click();
                return;
            }
            const days = Number(opt.dataset.days || 0);
            const months = Number(opt.dataset.months || 0);
            const years = Number(opt.dataset.years || 0);
            setGoalDateOffset({ days, months, years });
        });
    }

    document.addEventListener("click", (e) => {
        if (catPicker && !catPicker.contains(e.target) && dlPicker && !dlPicker.contains(e.target)) {
            closeGoalDrawers();
        }
    });

    if (dateInput && dlOptions) {
        dateInput.addEventListener("change", () => {
            dlOptions.querySelectorAll(".split-option").forEach(o => {
                const isCust = o.dataset.custom === "true";
                o.classList.toggle("selected", isCust);
                o.setAttribute("aria-selected", String(isCust));
                if (isCust) {
                    if (dlIconEl) dlIconEl.textContent = "✏️";
                    if (dlLabelEl) dlLabelEl.textContent = "Data personalizada";
                }
            });
        });
    }

    function resetGoalForm() {
        if (editIdInput) editIdInput.value = "";
        if (titleInput) titleInput.value = "";
        if (targetInput) targetInput.value = "";
        if (initialInput) initialInput.value = "";
        if (customCatInput) customCatInput.value = "";
        if (submitBtn) submitBtn.textContent = "➕ Criar meta";
        if (cancelBtn) cancelBtn.classList.add("hidden");
    }

    if (cancelBtn) {
        cancelBtn.addEventListener("click", resetGoalForm);
    }

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = (titleInput?.value || "").trim();
        const targetAmount = Number(targetInput?.value || 0);
        const currentAmount = Math.max(0, Number(initialInput?.value || 0));
        const targetDate = dateInput?.value || "";
        const icon = iconInput?.value || "🎯";
        const typedCustomCat = (customCatInput?.value || "").trim();
        const purpose = typedCustomCat || (purposeInput?.value || "Meta");
        const editId = editIdInput?.value || "";

        if (!title) {
            showToast("Informe o nome da sua meta (ex.: Viagem, Carro).");
            return;
        }
        if (!targetAmount || targetAmount <= 0) {
            showToast("Informe um valor total válido para a meta.");
            return;
        }
        if (!targetDate) {
            showToast("Selecione a data alvo (dia, mês e ano).");
            return;
        }

        if (!Array.isArray(data.customGoals)) data.customGoals = [];
        let savedGoal = null;

        if (editId) {
            const idx = data.customGoals.findIndex(g => g.id === editId);
            if (idx !== -1) {
                data.customGoals[idx] = {
                    ...data.customGoals[idx],
                    title,
                    icon,
                    purpose,
                    targetAmount,
                    currentAmount,
                    targetDate
                };
                savedGoal = data.customGoals[idx];
            }
        } else {
            savedGoal = {
                id: "goal_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
                title,
                icon,
                purpose,
                targetAmount,
                currentAmount,
                targetDate,
                notifiedMilestones: { half: false, near: false, complete: false, deadline: false },
                createdAt: new Date().toISOString()
            };
            data.customGoals.unshift(savedGoal);
        }

        if (savedGoal && window.MFNotifications && typeof window.MFNotifications.checkCustomGoalMilestones === "function") {
            window.MFNotifications.checkCustomGoalMilestones(savedGoal);
        }

        saveData();
        if (window.MFActivityLogger) {
            window.MFActivityLogger.log(
                "planning",
                editId ? "CUSTOM_GOAL_UPDATED" : "CUSTOM_GOAL_CREATED",
                editId ? `Meta atualizada: ${title}` : `Nova meta criada: ${title}`,
                `Objetivo de ${money(targetAmount)} com prazo em ${targetDate}`,
                { goalId: savedGoal?.id, targetAmount, currentAmount, targetDate }
            );
        }

        if (window.MFAchievements && typeof window.MFAchievements.check === "function") {
            window.MFAchievements.check();
        }

        resetGoalForm();
        renderCustomGoals();
        showToast(editId ? "Meta atualizada com sucesso!" : "Meta criada com sucesso! 🎯");
    });

    listEl.addEventListener("click", async (e) => {
        const depositBtn = e.target.closest(".goal-deposit-btn");
        if (depositBtn) {
            const id = depositBtn.dataset.id;
            const card = depositBtn.closest(".custom-goal-card");
            const input = card?.querySelector(".goal-deposit-input");
            const addVal = Number(input?.value || 0);
            if (!addVal || addVal <= 0) {
                showToast("Digite uma quantia válida para adicionar na meta.");
                return;
            }
            const goal = (data.customGoals || []).find(g => g.id === id);
            if (!goal) return;

            goal.currentAmount = Number(goal.currentAmount || 0) + addVal;
            if (input) input.value = "";

            if (window.MFNotifications && typeof window.MFNotifications.checkCustomGoalMilestones === "function") {
                window.MFNotifications.checkCustomGoalMilestones(goal);
            }

            saveData();
            if (window.MFActivityLogger) {
                window.MFActivityLogger.log(
                    "planning",
                    "CUSTOM_GOAL_DEPOSIT",
                    `Aporte na meta: ${goal.title}`,
                    `Adicionado ${money(addVal)} (Total guardado: ${money(goal.currentAmount)} de ${money(goal.targetAmount)})`,
                    { goalId: goal.id, added: addVal, currentAmount: goal.currentAmount }
                );
            }
            if (window.MFAchievements && typeof window.MFAchievements.check === "function") {
                window.MFAchievements.check();
            }

            renderCustomGoals();
            showToast(`+${money(addVal)} adicionado à meta "${goal.title}"! 💚`);
            return;
        }

        const editBtn = e.target.closest(".btn-edit-custom-goal");
        if (editBtn) {
            const id = editBtn.dataset.id;
            const goal = (data.customGoals || []).find(g => g.id === id);
            if (!goal) return;

            if (editIdInput) editIdInput.value = goal.id;
            if (titleInput) titleInput.value = goal.title;
            if (targetInput) targetInput.value = goal.targetAmount;
            if (initialInput) initialInput.value = goal.currentAmount;
            if (iconInput) iconInput.value = goal.icon || "🎯";
            if (purposeInput) purposeInput.value = goal.purpose || "Meta";
            if (catOptions) {
                let matched = false;
                catOptions.querySelectorAll(".split-option").forEach(o => {
                    const isMatch = o.dataset.icon === (goal.icon || "🎯");
                    o.classList.toggle("selected", isMatch);
                    o.setAttribute("aria-selected", String(isMatch));
                    if (isMatch) {
                        matched = true;
                        if (catIconEl) catIconEl.textContent = o.dataset.icon || "🎯";
                        if (catLabelEl) catLabelEl.textContent = o.dataset.label || goal.purpose || "Meta";
                    }
                });
                if (customCatInput) {
                    const matchedOpt = catOptions.querySelector(".split-option.selected");
                    customCatInput.value = (matchedOpt && matchedOpt.dataset.purpose === goal.purpose) ? "" : (goal.purpose || "");
                }
            }
            if (dateInput) {
                dateInput.value = goal.targetDate || "";
                const dpContainer = $("#customGoalDatePickerContainer");
                if (dpContainer && dpContainer._syncDatePicker) dpContainer._syncDatePicker();
            }
            if (submitBtn) submitBtn.textContent = "💾 Salvar alterações";
            if (cancelBtn) cancelBtn.classList.remove("hidden");
            form.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        const delBtn = e.target.closest(".btn-delete-custom-goal");
        if (delBtn) {
            const id = delBtn.dataset.id;
            const goal = (data.customGoals || []).find(g => g.id === id);
            if (!goal) return;

            const confirmed = await showConfirmDialog({
                title: "Excluir meta?",
                message: `Tem certeza de que deseja remover a meta "${goal.title}"?`,
                confirmLabel: "Excluir meta"
            });
            if (!confirmed) return;

            addTombstone("goal", id);
            data.customGoals = (data.customGoals || []).filter(g => g.id !== id);
            saveData();
            if (window.MFAuth && typeof window.MFAuth.deleteCustomGoal === "function") {
                window.MFAuth.deleteCustomGoal(id);
            }
            if (window.MFAchievements && typeof window.MFAchievements.check === "function") {
                window.MFAchievements.check();
            }
            renderCustomGoals();
            showToast("Meta removida.");
        }
    });

    renderCustomGoals();
}

function renderSettings() {
    const salaryInput = $("#salary");
    const salaryDateInput = $("#salaryDate");
    const salaryGrossInput = $("#salaryGross");
    const salaryBenefitsInput = $("#salaryBenefits");
    const salaryCard = $("#salaryCalculationCard");

    const currentSalVal = (data.salaryConfig && Number(data.salaryConfig.amount) > 0)
        ? data.salaryConfig.amount
        : (data.salaries[selectedMonth()] || "");

    if (salaryInput && !salaryInput.value) {
        salaryInput.value = currentSalVal || "";
    }

    if (salaryGrossInput && !salaryGrossInput.value && data.salaryConfig?.grossAmount) {
        salaryGrossInput.value = data.salaryConfig.grossAmount;
    }

    if (salaryBenefitsInput && !salaryBenefitsInput.value && data.salaryConfig?.benefitsAmount) {
        salaryBenefitsInput.value = data.salaryConfig.benefitsAmount;
    }

    if (salaryDateInput) {
        if (data.salaryConfig && data.salaryConfig.date) {
            salaryDateInput.value = data.salaryConfig.date;
        } else if (data.salaryConfig && (data.salaryConfig.day || data.salaryConfig.payDay)) {
            const targetDay = data.salaryConfig.day || data.salaryConfig.payDay;
            const y = new Date().getFullYear();
            const m = String(new Date().getMonth() + 1).padStart(2, "0");
            const d = String(targetDay).padStart(2, "0");
            salaryDateInput.value = `${y}-${m}-${d}`;
        } else if (!salaryDateInput.value) {
            salaryDateInput.value = todayISO();
        }
        syncDatePicker();
    }

    const has13thCheck = $("#salaryHas13th");
    const thirteenthInput = $("#salary13thAmount");
    const thirteenthGroup = $("#salary13thGroup");

    if (has13thCheck) {
        has13thCheck.checked = Boolean(data.salaryConfig?.has13th);
        if (thirteenthGroup) {
            thirteenthGroup.style.display = has13thCheck.checked ? "grid" : "none";
        }
        has13thCheck.onchange = () => {
            if (thirteenthGroup) {
                thirteenthGroup.style.display = has13thCheck.checked ? "grid" : "none";
            }
        };
    }

    if (thirteenthInput && !thirteenthInput.value && data.salaryConfig?.thirteenthAmount) {
        thirteenthInput.value = data.salaryConfig.thirteenthAmount;
    }

    if (salaryCard) {
        renderSalaryCalculationCard(salaryCard);
    }
}

function renderSalaryCalculationCard(container) {
    if (!container) return;
    const calc = getSalaryNextDepositCalculation();

    if (!calc || !calc.amount) {
        container.innerHTML = `
            <div class="salary-calc-empty">
                <span style="font-size: 24px;">💡</span>
                <p style="margin: 0;">Informe o valor e a data em que seu salário cai acima. O sistema calculará os dias restantes e lançará o salário automaticamente no mês que vem e em todos os próximos meses sem você precisar lançar manualmente.</p>
            </div>
        `;
        return;
    }

    const nextMNum = parseInt(calc.nextPaydayISO.slice(5, 7), 10);
    const nextMName = (typeof DP_MONTH_NAMES !== "undefined" && DP_MONTH_NAMES[nextMNum - 1]) ? DP_MONTH_NAMES[nextMNum - 1] : "próximo mês";
    const nextMY = calc.nextPaydayISO.slice(0, 4);

    container.innerHTML = `
        <div class="salary-calc-header">
            <div class="salary-calc-badge">
                <span class="salary-pulse-dot"></span>
                <span>Depósito Automático Ativo</span>
            </div>
            <span class="salary-tag">Todo dia ${String(calc.day).padStart(2, "0")} de cada mês</span>
        </div>

        <div class="salary-calc-grid">
            <div class="salary-calc-item">
                <span class="salary-calc-label">Salário Base Mensal</span>
                <strong class="salary-calc-value green-text">${money(calc.amount)}</strong>
                <small>Disponibilizado todo mês no site</small>
            </div>

            <div class="salary-calc-item">
                <span class="salary-calc-label">Próximo Salário no Site</span>
                <strong class="salary-calc-value ${calc.isToday ? "green-text" : "purple-text"}">
                    ${calc.isToday ? `🎉 Cai Hoje (${calc.targetPaydayFormatted})!` : calc.targetPaydayFormatted}
                </strong>
                <small>${calc.isToday ? "Salário já disponível hoje no site!" : (calc.diffDays === 1 ? "Cai amanhã!" : `Cai em exatamente ${calc.diffDays} dias`)}</small>
            </div>

            <div class="salary-calc-item">
                <span class="salary-calc-label">Previsão Mês que Vem (${nextMName})</span>
                <strong class="salary-calc-value green-text">${money(calc.amount)}</strong>
                <small>Cai em ${calc.nextPaydayFormatted} (automático)</small>
            </div>
        </div>

        <div class="salary-calc-footer">
            <span class="salary-calc-info-icon" style="font-size: 16px;">ℹ️</span>
            <p>
                Calculado com precisão a partir do dia marcado (<strong>dia ${String(calc.day).padStart(2, "0")}</strong>): no próximo mês (<strong>${nextMName} de ${nextMY}</strong>), o seu salário de <strong>${money(calc.amount)}</strong> já cairá automaticamente no site na sua renda mensal, no resumo financeiro, nos orçamentos e na agenda sem você precisar cadastrar todo mês.
            </p>
        </div>
    `;
}

/* =========================================
   CONTAS FIXAS E ASSINATURAS RECORRENTES
========================================= */


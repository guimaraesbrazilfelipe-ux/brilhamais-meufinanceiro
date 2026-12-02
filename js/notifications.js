"use strict";
(function () {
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

})();

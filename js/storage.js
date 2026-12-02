function getTombstones() {
    try {
        const raw = localStorage.getItem("brilhaCash_tombstones");
        if (raw) {
            const parsed = JSON.parse(raw);
            return {
                txs: Array.isArray(parsed?.txs) ? parsed.txs : [],
                bills: Array.isArray(parsed?.bills) ? parsed.bills : [],
                goals: Array.isArray(parsed?.goals) ? parsed.goals : []
            };
        }
    } catch (e) {}
    return { txs: [], bills: [], goals: [] };
}

function addTombstone(type, id) {
    if (!id) return;
    try {
        const tb = getTombstones();
        if (type === "tx" && !tb.txs.includes(id)) {
            tb.txs.push(id);
        } else if (type === "bill" && !tb.bills.includes(id)) {
            tb.bills.push(id);
        } else if (type === "goal" && !tb.goals.includes(id)) {
            tb.goals.push(id);
        }
        localStorage.setItem("brilhaCash_tombstones", JSON.stringify(tb));
    } catch (e) {}
}

function removeTombstone(type, id) {
    try {
        const tb = getTombstones();
        if (type === "tx") {
            tb.txs = tb.txs.filter(i => i !== id);
        } else if (type === "bill") {
            tb.bills = tb.bills.filter(i => i !== id);
        } else if (type === "goal") {
            tb.goals = tb.goals.filter(i => i !== id);
        }
        localStorage.setItem("brilhaCash_tombstones", JSON.stringify(tb));
    } catch (e) {}
}

window.MFTombstones = {
    get: getTombstones,
    add: addTombstone,
    remove: removeTombstone
};

function defaultData() {
    return {
        transactions: [],
        salaries: {},
        salaryConfig: {
            amount: 0,
            grossAmount: 0,
            benefitsAmount: 0,
            date: "",
            day: 5,
            autoDeposit: true,
            has13th: false,
            thirteenthAmount: 0
        },
        budgets: {},
        categoryBudgets: {},
        goals: {},
        customGoals: [],
        recurringBills: [],
        preferences: {
            language: "auto",
            currency: "auto"
        },
        isDemoData: false
    };
}

function loadData() {
    try {
        let saved = localStorage.getItem(STORAGE_KEY);

        if (!saved) {
            const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
            if (legacy) {
                saved = legacy;
                try { localStorage.setItem(STORAGE_KEY, legacy); } catch (e) {}
            }
        }

        if (!saved) {
            return defaultData();
        }

        const data = JSON.parse(saved);

        if (!data || !Array.isArray(data.transactions)) {
            throw new Error("Dados inválidos");
        }

        const tombstones = getTombstones();

        return {
            transactions: (data.transactions || []).filter((t) => !t.recurringBillId && !tombstones.txs.includes(t.id)),
            salaries: data.salaries || {},
            salaryConfig: {
                amount: Number(data.salaryConfig?.amount || 0),
                grossAmount: Number(data.salaryConfig?.grossAmount || 0),
                benefitsAmount: Number(data.salaryConfig?.benefitsAmount || 0),
                date: data.salaryConfig?.date || "",
                day: Number(data.salaryConfig?.day || 5),
                autoDeposit: data.salaryConfig?.autoDeposit !== false,
                has13th: Boolean(data.salaryConfig?.has13th),
                thirteenthAmount: Number(data.salaryConfig?.thirteenthAmount || 0)
            },
            budgets: data.budgets || {},
            categoryBudgets: (data.categoryBudgets && typeof data.categoryBudgets === "object") ? data.categoryBudgets : {},
            goals: data.goals || {},
            customGoals: Array.isArray(data.customGoals) ? data.customGoals.map(g => ({
                ...g,
                targetAmount: Number(g.targetAmount || 0),
                currentAmount: Number(g.currentAmount || 0),
                notifiedMilestones: (g.notifiedMilestones && typeof g.notifiedMilestones === "object")
                    ? g.notifiedMilestones
                    : { half: false, near: false, complete: false, deadline: false }
            })) : [],
            preferences: {
                language: data.preferences?.language || "auto",
                currency: data.preferences?.currency || "auto"
            },
            isDemoData: Boolean(data.isDemoData),
            recurringBills: (Array.isArray(data.recurringBills) ? data.recurringBills : [])
                .filter((b) => !tombstones.bills.includes(b.id))
                .map((b) => ({
                    ...b,
                    isVariable: Boolean(b.isVariable),
                    monthlyAmounts: (b.monthlyAmounts && typeof b.monthlyAmounts === "object") ? b.monthlyAmounts : {}
                }))
        };
    } catch (error) {
        console.error("Não foi possível carregar os dados:", error);
        window.__mfLoadDataError = true;
        return defaultData();
    }
}

let data = loadData();

// Exposição controlada no escopo global para integração perfeita com Supabase, auditoria e automação
Object.defineProperty(window, "data", {
    get: () => data,
    set: (val) => { data = val; },
    configurable: true
});
window.defaultData = defaultData;
window.loadData = loadData;
window.saveData = saveData;

let monthlyChart = null;
let categoryChart = null;
let showAllTransactions = false;
let txVisibleLimit = 6;
let toastTimeout;
let quotaWarnedThisSession = false;

function estimateLocalStorageBytes() {
    let total = 0;
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i) || "";
            const v = localStorage.getItem(k) || "";
            total += (k.length + v.length) * 2;
        }
    } catch (e) {}
    return total;
}

function saveData(fromCloudPull = false) {
    try {
        if (!fromCloudPull && data && typeof data === "object") {
            const nowIso = new Date().toISOString();
            data.settingsUpdatedAt = nowIso;
            data.plansUpdatedAt = nowIso;
            if (Array.isArray(data.transactions)) {
                data.transactions.forEach(t => { if (t && !t.updatedAt) t.updatedAt = nowIso; });
            }
            if (Array.isArray(data.recurringBills)) {
                data.recurringBills.forEach(b => { if (b && !b.updatedAt) b.updatedAt = nowIso; });
            }
            if (Array.isArray(data.customGoals)) {
                data.customGoals.forEach(g => { if (g && !g.updatedAt) g.updatedAt = nowIso; });
            }
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        if (!quotaWarnedThisSession && estimateLocalStorageBytes() > 3.8 * 1024 * 1024) {
            quotaWarnedThisSession = true;
            showToast("Armazenamento local acima de 75%. Recomendamos exportar um backup JSON em Configurações.");
        }
        if (window.MFAuth && typeof window.MFAuth.scheduleSync === "function") {
            window.MFAuth.scheduleSync();
        }
        return true;
    } catch (error) {
        console.error("Erro ao salvar:", error);

        const isQuota = error && (error.name === "QuotaExceededError" || error.code === 22);
        showToast(
            isQuota
                ? "Limite de espaço do navegador atingido! Exporte um backup JSON e limpe registros antigos."
                : "Não foi possível salvar. Exporte seus dados e verifique o espaço disponível."
        );

        return false;
    }
}


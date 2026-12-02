"use strict";

// Captura global antecipada do evento de instalação do PWA
window.deferredPwaPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    window.deferredPwaPrompt = e;
    window.dispatchEvent(new CustomEvent("mf:pwa-prompt-available"));
});
window.addEventListener("appinstalled", () => {
    window.deferredPwaPrompt = null;
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "system",
            "PWA_INSTALLED",
            "Aplicativo instalado",
            "O BrilhaCash foi instalado com sucesso no dispositivo"
        );
    }
    window.dispatchEvent(new CustomEvent("mf:pwa-installed"));
});

const $ = (selector) => document.querySelector(selector);

const STORAGE_KEY = "brilhaCash.v1";
const LEGACY_STORAGE_KEY = "meuFinanceiro.v1";

const COLORS = [
    "#00B3A6", "#45d6a0", "#61a5ff", "#ff7485",
    "#f7bd62", "#46c7d9", "#ed86d1", "#a4c66b",
    "#b4a0ff", "#e99b70", "#6ca4ec", "#9ca9bd"
];

const EXPENSE_CATEGORIES = [
    { name: "Alimentação", icon: "🛒", desc: "Supermercado, feiras, delivery e restaurantes" },
    { name: "Moradia", icon: "🏠", desc: "Aluguel, condomínio, IPTU e reparos" },
    { name: "Contas da casa", icon: "💡", desc: "Energia elétrica, água, gás e internet" },
    { name: "Transporte", icon: "🚗", desc: "Combustível, Uber, transporte público e IPVA" },
    { name: "Saúde", icon: "💊", desc: "Farmácia, consultas, exames e plano de saúde" },
    { name: "Comunicação", icon: "📱", desc: "Plano de celular, recargas e telefonia" },
    { name: "Dívidas & Empréstimos", icon: "💳", desc: "Fatura de cartão, empréstimos e parcelamentos" },
    { name: "Educação", icon: "📚", desc: "Cursos, faculdade, livros e materiais" },
    { name: "Lazer", icon: "🎮", desc: "Cinema, viagens, passeios, jogos e bares" },
    { name: "Compras", icon: "🛍️", desc: "Roupas, calçados, eletrônicos e presentes" },
    { name: "Cuidados Pessoais", icon: "✂️", desc: "Barbearia, salão, cosméticos e higiene" },
    { name: "Assinaturas", icon: "📲", desc: "Netflix, Spotify, Prime, YouTube e apps" },
    { name: "Investimentos", icon: "📈", desc: "Aportes em reserva, renda fixa e ações" },
    { name: "Outros", icon: "📦", desc: "Despesas diversas e imprevistos diários" }
];

const INCOME_CATEGORIES = [
    { name: "Freelance / Bico", icon: "💻", desc: "Serviços extras e projetos autônomos" },
    { name: "Vendas / Desapego", icon: "🏷️", desc: "Venda de produtos, usados e desapegos" },
    { name: "Rendimentos / Dividendos", icon: "📈", desc: "Rendimento de investimentos, CDI e juros" },
    { name: "Bônus / Premiação", icon: "🎁", desc: "PLR, bonificações e comissões extras" },
    { name: "Reembolso", icon: "🔄", desc: "Devoluções de dinheiro e estornos" },
    { name: "Presente / Doação", icon: "🎉", desc: "Valores recebidos de amigos e familiares" },
    { name: "Aluguel / Locação", icon: "🔑", desc: "Renda de imóveis e locação de bens" },
    { name: "Prestação de serviços", icon: "🛠️", desc: "Consultorias, manutenções e suporte" },
    { name: "Outros", icon: "📦", desc: "Outras entradas de receita extra" }
];

const CATEGORY_ICONS = {
    // Categorias de Despesas
    "Alimentação": "🛒",
    "Moradia": "🏠",
    "Contas da casa": "💡",
    "Água e luz": "💡",
    "Transporte": "🚗",
    "Saúde": "💊",
    "Comunicação": "📱",
    "Dívidas & Empréstimos": "💳",
    "Dívidas": "💳",
    "Empréstimos": "💳",
    "Educação": "📚",
    "Lazer": "🎮",
    "Compras": "🛍️",
    "Cuidados Pessoais": "✂️",
    "Assinaturas": "📲",
    "Investimentos": "📈",
    // Categorias de Receitas Extras
    "Freelance / Bico": "💻",
    "Freelance": "💻",
    "Bico": "💻",
    "Vendas / Desapego": "🏷️",
    "Vendas": "🏷️",
    "Rendimentos / Dividendos": "📈",
    "Rendimentos": "📈",
    "Bônus / Premiação": "🎁",
    "Bônus": "🎁",
    "Reembolso": "🔄",
    "Presente / Doação": "🎉",
    "Presente": "🎉",
    "Aluguel / Locação": "🔑",
    "Prestação de serviços": "🛠️",
    "Serviços": "🛠️",
    "Salário": "💰",
    "Outros": "📦"
};

const CATEGORY_KEYWORDS = [
    {
        category: "Alimentação",
        keywords: ["mercado", "supermercado", "padaria", "acougue", "açougue", "feira", "sacolao", "sacolão", "almoco", "almoço", "jantar", "lanche", "ifood", "restaurante", "mcdonald", "burger", "pao", "pão", "cafe", "café", "pizza", "comida", "hortifruti", "delivery"]
    },
    {
        category: "Moradia",
        keywords: ["aluguel", "condominio", "condomínio", "iptu", "imobiliaria", "imobiliária", "aluguer", "prestacao ap", "prestação ap"]
    },
    {
        category: "Contas da casa",
        keywords: ["luz", "energia", "enel", "cpfl", "cemig", "light", "copel", "agua", "água", "sabesp", "sanepar", "cedae", "gas", "gás", "ultragaz", "internet", "wifi", "fibra", "banda larga", "claro net", "vivo fibra"]
    },
    {
        category: "Transporte",
        keywords: ["uber", "99", "gasolina", "combustivel", "combustível", "etanol", "posto", "ipva", "estacionamento", "onibus", "ônibus", "metro", "metrô", "pedagio", "pedágio", "oficina", "mecanico", "mecânico", "troca de oleo", "troca de óleo", "passagem", "tarifa"]
    },
    {
        category: "Comunicação",
        keywords: ["celular", "recarga", "tim", "vivo", "claro", "oi", "plano celular", "telefonia", "telefone"]
    },
    {
        category: "Saúde",
        keywords: ["farmacia", "farmácia", "drogaria", "droga raia", "pacheco", "sao paulo", "remedio", "remédio", "medico", "médico", "consulta", "dentista", "exame", "hospital", "clinica", "clínica", "plano de saude", "plano de saúde", "unimed", "sulamerica", "psicologo", "psicólogo", "terapia"]
    },
    {
        category: "Dívidas & Empréstimos",
        keywords: ["cartao", "cartão", "fatura", "emprestimo", "empréstimo", "divida", "dívida", "financiamento", "parcela", "consignado", "cheque especial", "juros", "renegociacao", "renegociação", "nubank", "inter", "itau", "bradesco", "santander"]
    },
    {
        category: "Educação",
        keywords: ["curso", "faculdade", "escola", "livro", "mensalidade", "idiomas", "ingles", "inglês", "material escolar", "udemy", "alura", "apostila", "pos-graduacao", "pós-graduação"]
    },
    {
        category: "Assinaturas",
        keywords: ["netflix", "spotify", "amazon prime", "disney", "youtube premium", "deezer", "apple", "globo play", "hbo", "max", "paramount", "icloud", "chatgpt", "midjourney"]
    },
    {
        category: "Cuidados Pessoais",
        keywords: ["cabelo", "barbearia", "barba", "salao", "salão", "cabeleireiro", "manicure", "pedicure", "depilacao", "depilação", "cosmetico", "cosmético", "perfume", "boticario", "boticário", "natura", "maquiagem", "academia", "smart fit", "bluefit"]
    },
    {
        category: "Lazer",
        keywords: ["cinema", "filme", "show", "ingresso", "viagem", "hotel", "pousada", "praia", "passeio", "bar", "balada", "churrasco", "cerveja", "chopp", "steam", "playstation", "xbox", "game"]
    },
    {
        category: "Compras",
        keywords: ["shopee", "mercado livre", "shein", "roupa", "calcado", "calçado", "tenis", "tênis", "eletronico", "eletrônico", "presente", "loja", "magazine", "amazon"]
    },
    {
        category: "Investimentos",
        keywords: ["investimento", "tesouro", "cdb", "acoes", "ações", "fii", "cripto", "bitcoin", "poupanca", "poupança", "reserva"]
    }
];

function suggestCategoryFromText(text) {
    if (!text || typeof text !== "string") return null;
    const clean = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    for (const group of CATEGORY_KEYWORDS) {
        for (const kw of group.keywords) {
            const cleanKw = kw.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const regex = new RegExp(`\\b${cleanKw}\\b`, "i");
            if (regex.test(clean) || (cleanKw.length >= 4 && clean.includes(cleanKw))) {
                return group.category;
            }
        }
    }
    return null;
}

const CATEGORY_OPTIONS = [
    ...EXPENSE_CATEGORIES.map((c) => c.name),
    ...INCOME_CATEGORIES.map((c) => c.name)
];

function todayISO() {
    const now = new Date();
    const local = new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    );

    return local.toISOString().slice(0, 10);
}

function toISODate(d) {
    if (!d) return todayISO();
    if (typeof d === "string") return d.slice(0, 10);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function yesterdayISO() {
    const now = new Date();
    now.setDate(now.getDate() - 1);
    const local = new Date(
        now.getTime() - now.getTimezoneOffset() * 60000
    );

    return local.toISOString().slice(0, 10);
}

function currentMonth() {
    return todayISO().slice(0, 7);
}

/**
 * Detecção inteligente do país, idioma e moeda com base no dispositivo e sistema
 */
function detectDeviceRegionalSettings() {
    const lang = (navigator.language || (navigator.languages && navigator.languages[0]) || "pt-BR").toLowerCase();
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").toLowerCase();

    let detectedCountry = "Brasil";
    let countryCode = "BR";
    let flag = "🇧🇷";
    let detectedLang = "pt-BR";
    let detectedCurrency = "BRL";

    if (lang.startsWith("es") || tz.includes("madrid") || tz.includes("buenos_aires") || tz.includes("bogota") || tz.includes("mexico") || tz.includes("santiago")) {
        detectedLang = "es-ES";
        if (tz.includes("madrid") || tz.includes("europe")) {
            detectedCountry = "España";
            countryCode = "ES";
            flag = "🇪🇸";
            detectedCurrency = "EUR";
        } else if (tz.includes("buenos_aires")) {
            detectedCountry = "Argentina";
            countryCode = "AR";
            flag = "🇦🇷";
            detectedCurrency = "USD";
        } else if (tz.includes("mexico")) {
            detectedCountry = "México";
            countryCode = "MX";
            flag = "🇲🇽";
            detectedCurrency = "USD";
        } else {
            detectedCountry = "Hispanoamérica";
            countryCode = "LATAM";
            flag = "🌎";
            detectedCurrency = "USD";
        }
    } else if (lang.startsWith("en") || tz.includes("new_york") || tz.includes("los_angeles") || tz.includes("chicago") || tz.includes("london") || tz.includes("toronto")) {
        detectedLang = "en-US";
        if (tz.includes("london") || lang.includes("gb")) {
            detectedCountry = "United Kingdom";
            countryCode = "GB";
            flag = "🇬🇧";
            detectedCurrency = "GBP";
        } else if (tz.includes("toronto") || tz.includes("vancouver") || lang.includes("ca")) {
            detectedCountry = "Canada";
            countryCode = "CA";
            flag = "🇨🇦";
            detectedCurrency = "USD";
        } else {
            detectedCountry = "United States";
            countryCode = "US";
            flag = "🇺🇸";
            detectedCurrency = "USD";
        }
    } else if (lang.startsWith("fr") || tz.includes("paris")) {
        detectedCountry = "France";
        countryCode = "FR";
        flag = "🇫🇷";
        detectedLang = "fr-FR";
        detectedCurrency = "EUR";
    } else if (lang.startsWith("de") || tz.includes("berlin") || tz.includes("vienna") || tz.includes("zurich")) {
        detectedCountry = "Deutschland";
        countryCode = "DE";
        flag = "🇩🇪";
        detectedLang = "de-DE";
        detectedCurrency = "EUR";
    } else if (tz.includes("lisbon") || (lang.startsWith("pt") && !lang.includes("br"))) {
        detectedCountry = "Portugal";
        countryCode = "PT";
        flag = "🇵🇹";
        detectedLang = "pt-BR";
        detectedCurrency = "EUR";
    } else if (tz.includes("europe") || tz.includes("rome")) {
        detectedCountry = "Europa";
        countryCode = "EU";
        flag = "🇪🇺";
        detectedLang = "en-US";
        detectedCurrency = "EUR";
    }

    return {
        detectedLang,
        detectedCurrency,
        detectedCountry,
        countryCode,
        flag,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
    };
}

function getActiveLocaleAndCurrency() {
    const d = (typeof data !== "undefined" && data) ? data : (typeof loadData === "function" ? loadData() : null);
    const pref = (d && d.preferences) ? d.preferences : {};
    const auto = detectDeviceRegionalSettings();

    let lang = pref.language || "auto";
    if (lang === "auto") lang = auto.detectedLang;

    let currency = pref.currency || "auto";
    if (currency === "auto") currency = auto.detectedCurrency;

    let locale = "pt-BR";
    if (lang === "en-US") locale = "en-US";
    else if (lang === "es-ES") locale = "es-ES";
    else if (lang === "fr-FR") locale = "fr-FR";
    else if (lang === "de-DE") locale = "de-DE";
    else if (currency === "USD") locale = "en-US";
    else if (currency === "EUR") locale = (lang === "es-ES" ? "es-ES" : (lang === "pt-BR" ? "pt-PT" : (lang === "fr-FR" ? "fr-FR" : (lang === "de-DE" ? "de-DE" : "de-DE"))));
    else if (currency === "GBP") locale = "en-GB";

    return { lang, currency, locale, autoInfo: auto };
}

function money(value) {
    const { locale, currency } = getActiveLocaleAndCurrency();
    try {
        return Number(value || 0).toLocaleString(locale, {
            style: "currency",
            currency: currency
        });
    } catch (e) {
        return `R$ ${Number(value || 0).toFixed(2)}`;
    }
}

function formatPercent(value, decimals = 1) {
    const { locale } = getActiveLocaleAndCurrency();
    const num = Number(value) || 0;
    return `${num.toLocaleString(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    })}%`;
}

function monthLabel(month) {
    const { locale } = getActiveLocaleAndCurrency();
    const [year, number] = month.split("-").map(Number);
    const date = new Date(year, number - 1, 1, 12);

    return date.toLocaleDateString(locale, {
        month: "short",
        year: "2-digit"
    }).replace(".", "");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function createId() {
    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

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

        alert(
            "Não foi possível ler os dados salvos. " +
            "Seus dados antigos não foram apagados automaticamente."
        );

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

function saveData() {
    try {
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
        .filter((transaction) => transaction.type === type)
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
        .filter((t) => t.type === "receita" && t.category !== "Salário")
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
    const toast = $("#toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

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
    if (typeof renderOverviewExtraWidgets === "function") renderOverviewExtraWidgets();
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

function renderTransactions() {
    const list = $("#transactionList");
    if (!list) return;

    const searchInput = $("#searchTransactions");
    const search = searchInput ? searchInput.value.trim().toLocaleLowerCase("pt-BR") : "";

    const typeFilter = $("#typeFilter");
    const type = typeFilter ? typeFilter.value : "todos";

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

            return matchesSearch && matchesType;
        })
        .sort((a, b) => {
            return b.date.localeCompare(a.date) ||
                b.id.localeCompare(a.id);
        });

    const maxItems = isDashboard ? 4 : (showAllTransactions ? filtered.length : 6);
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

            return `
                <div class="transaction-item">
                    <div class="transaction-icon">${icon}</div>

                    <div class="transaction-info">
                        <h3>${escapeHTML(transaction.description)}</h3>

                        <p>
                            ${escapeHTML(transaction.category)} ·
                            ${formatDate(transaction.date)}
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
        showAllBtn.textContent = showAllTransactions
            ? "Mostrar menos"
            : "Ver todos";

        showAllBtn.classList.toggle("hidden", filtered.length <= 6);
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
                daysText = `⏳ Faltam ${diffDays} dia(s)`;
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

const I18N_TRANSLATIONS = {
    "pt-BR": {
        "nav_overview": "Visão geral",
        "nav_transactions": "Novo lançamento",
        "nav_bills": "Contas fixas",
        "nav_agenda": "Agenda",
        "nav_reports": "Relatórios",
        "nav_history": "Histórico",
        "nav_planning": "Planejamento",
        "nav_achievements": "Conquistas",
        "nav_settings": "Configurações",
        "nav_tutorial": "Como usar",
        "nav_collapse": "Recolher menu",
        "nav_expand": "Expandir menu",
        "month_balance": "Saldo do mês",
        "month_income": "Receitas do mês",
        "month_expenses": "Despesas do mês",
        "savings_rate": "Taxa de economia",
        "balance_desc": "Receitas menos despesas",
        "income_desc": "Salário e outras entradas",
        "expense_desc": "Total das saídas registradas",
        "savings_desc": "Parte da receita que sobrou",
        "dp_today": "Hoje",
        "dp_yesterday": "Ontem",
        "privacy_hide": "Ocultar valores na tela",
        "privacy_show": "Mostrar valores na tela"
    },
    "en-US": {
        "nav_overview": "Overview",
        "nav_transactions": "New Entry",
        "nav_bills": "Recurring Bills",
        "nav_agenda": "Calendar",
        "nav_reports": "Reports",
        "nav_history": "History",
        "nav_planning": "Planning",
        "nav_achievements": "Achievements",
        "nav_settings": "Settings",
        "nav_tutorial": "How to Use",
        "nav_collapse": "Collapse menu",
        "nav_expand": "Expand menu",
        "month_balance": "Month Balance",
        "month_income": "Month Income",
        "month_expenses": "Month Expenses",
        "savings_rate": "Savings Rate",
        "balance_desc": "Income minus expenses",
        "income_desc": "Salary and extra income",
        "expense_desc": "Total tracked outflows",
        "savings_desc": "Portion of income saved",
        "dp_today": "Today",
        "dp_yesterday": "Yesterday",
        "privacy_hide": "Hide values on screen",
        "privacy_show": "Show values on screen"
    },
    "es-ES": {
        "nav_overview": "Visión general",
        "nav_transactions": "Nuevo registro",
        "nav_bills": "Cuentas fijas",
        "nav_agenda": "Agenda",
        "nav_reports": "Informes",
        "nav_history": "Historial",
        "nav_planning": "Planificación",
        "nav_achievements": "Logros",
        "nav_settings": "Configuración",
        "nav_tutorial": "Cómo usar",
        "nav_collapse": "Plegar menú",
        "nav_expand": "Expandir menú",
        "month_balance": "Saldo del mes",
        "month_income": "Ingresos del mes",
        "month_expenses": "Gastos del mes",
        "savings_rate": "Tasa de ahorro",
        "balance_desc": "Ingresos menos gastos",
        "income_desc": "Salario y otros ingresos",
        "expense_desc": "Total de salidas registradas",
        "savings_desc": "Parte de ingresos ahorrada",
        "dp_today": "Hoy",
        "dp_yesterday": "Ayer",
        "privacy_hide": "Ocultar importes",
        "privacy_show": "Mostrar importes"
    },
    "fr-FR": {
        "nav_overview": "Vue d'ensemble",
        "nav_transactions": "Nouvelle opération",
        "nav_bills": "Charges fixes",
        "nav_agenda": "Calendrier",
        "nav_reports": "Rapports",
        "nav_history": "Historique",
        "nav_planning": "Budget",
        "nav_achievements": "Succès",
        "nav_settings": "Paramètres",
        "nav_tutorial": "Mode d'emploi",
        "nav_collapse": "Réduire menu",
        "nav_expand": "Agrandir menu",
        "month_balance": "Solde du mois",
        "month_income": "Revenus du mois",
        "month_expenses": "Dépenses du mois",
        "savings_rate": "Taux d'épargne",
        "balance_desc": "Revenus moins dépenses",
        "income_desc": "Salaire et rentrées",
        "expense_desc": "Total des sorties",
        "savings_desc": "Part des revenus épargnée",
        "dp_today": "Aujourd'hui",
        "dp_yesterday": "Hier",
        "privacy_hide": "Masquer les montants",
        "privacy_show": "Afficher les montants"
    },
    "de-DE": {
        "nav_overview": "Übersicht",
        "nav_transactions": "Neuer Eintrag",
        "nav_bills": "Fixkosten",
        "nav_agenda": "Kalender",
        "nav_reports": "Berichte",
        "nav_history": "Verlauf",
        "nav_planning": "Planung",
        "nav_achievements": "Erfolge",
        "nav_settings": "Einstellungen",
        "nav_tutorial": "Anleitung",
        "nav_collapse": "Menü einklappen",
        "nav_expand": "Menü ausklappen",
        "month_balance": "Monatssaldo",
        "month_income": "Einnahmen",
        "month_expenses": "Ausgaben",
        "savings_rate": "Sparquote",
        "balance_desc": "Einnahmen minus Ausgaben",
        "income_desc": "Gehalt und sonstige Einnahmen",
        "expense_desc": "Gesamtausgaben",
        "savings_desc": "Gesparter Einkommensanteil",
        "dp_today": "Heute",
        "dp_yesterday": "Gestern",
        "privacy_hide": "Beträge verbergen",
        "privacy_show": "Beträge anzeigen"
    }
};

const DP_I18N = {
    "pt-BR": {
        months: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
        monthsShort: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
        weekdays: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
    },
    "en-US": {
        months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
        monthsShort: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    },
    "es-ES": {
        months: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
        monthsShort: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dic"],
        weekdays: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"]
    },
    "fr-FR": {
        months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
        monthsShort: ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"],
        weekdays: ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"]
    },
    "de-DE": {
        months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
        monthsShort: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
        weekdays: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]
    }
};

let DP_MONTH_NAMES = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

let DP_MONTH_NAMES_SHORT = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez"
];

function applyLanguageTranslations() {
    const { lang } = getActiveLocaleAndCurrency();
    const t = I18N_TRANSLATIONS[lang] || I18N_TRANSLATIONS["pt-BR"];
    const dp = DP_I18N[lang] || DP_I18N["pt-BR"];

    document.documentElement.lang = lang;

    if (Array.isArray(DP_MONTH_NAMES)) {
        DP_MONTH_NAMES.splice(0, 12, ...dp.months);
    }
    if (Array.isArray(DP_MONTH_NAMES_SHORT)) {
        DP_MONTH_NAMES_SHORT.splice(0, 12, ...dp.monthsShort);
    }

    const navMap = [
        { href: "index.html", key: "nav_overview" },
        { href: "lancamentos.html", key: "nav_transactions" },
        { href: "contas-fixas.html", key: "nav_bills" },
        { href: "agenda.html", key: "nav_agenda" },
        { href: "relatorios.html", key: "nav_reports" },
        { href: "historico.html", key: "nav_history" },
        { href: "planejamento.html", key: "nav_planning" },
        { href: "conquistas.html", key: "nav_achievements" },
        { href: "configuracoes.html", key: "nav_settings" },
        { href: "index.html?tutorial=true", key: "nav_tutorial" }
    ];

    navMap.forEach(({ href, key }) => {
        document.querySelectorAll(`a.nav-link[href="${href}"]`).forEach(a => {
            const label = a.querySelector(".nav-label");
            if (label && t[key]) label.textContent = t[key];
            if (t[key]) a.setAttribute("data-tooltip", t[key]);
        });
    });

    const toggleLabel = document.querySelector(".toggle-label");
    if (toggleLabel) {
        const isCollapsed = document.documentElement.classList.contains("sidebar-collapsed");
        toggleLabel.textContent = isCollapsed ? t.nav_expand : t.nav_collapse;
    }

    document.querySelectorAll(".dp-today-btn").forEach(btn => {
        btn.textContent = t.dp_today;
    });
    document.querySelectorAll(".dp-yesterday-btn").forEach(btn => {
        btn.textContent = t.dp_yesterday;
    });

    document.querySelectorAll(".dp-weekdays").forEach(wrap => {
        const spans = wrap.querySelectorAll("span");
        if (spans.length === 7) {
            dp.weekdays.forEach((wd, i) => {
                spans[i].textContent = wd;
            });
        }
    });

    const cardTotalTitle = document.querySelector(".card-total .summary-title");
    if (cardTotalTitle) cardTotalTitle.textContent = t.month_balance;
    const cardTotalDesc = document.querySelector(".card-total .summary-description");
    if (cardTotalDesc) cardTotalDesc.textContent = t.balance_desc;

    const cardIncomeTitle = document.querySelector(".card-income .summary-title");
    if (cardIncomeTitle) cardIncomeTitle.textContent = t.month_income;
    const cardIncomeDesc = document.querySelector(".card-income .summary-description");
    if (cardIncomeDesc) cardIncomeDesc.textContent = t.income_desc;

    const cardExpenseTitle = document.querySelector(".card-expense .summary-title");
    if (cardExpenseTitle) cardExpenseTitle.textContent = t.month_expenses;
    const cardExpenseDesc = document.querySelector(".card-expense .summary-description");
    if (cardExpenseDesc) cardExpenseDesc.textContent = t.expense_desc;

    const cardPurpleTitle = document.querySelector(".card-purple .summary-title");
    if (cardPurpleTitle) cardPurpleTitle.textContent = t.savings_rate;
    const cardPurpleDesc = document.querySelector(".card-purple .summary-description");
    if (cardPurpleDesc) cardPurpleDesc.textContent = t.savings_desc;

    document.querySelectorAll(".privacy-btn").forEach(btn => {
        const isPressed = btn.getAttribute("aria-pressed") === "true";
        btn.setAttribute("title", isPressed ? t.privacy_show : t.privacy_hide);
        btn.setAttribute("aria-label", isPressed ? t.privacy_show : t.privacy_hide);
    });
}

/* =========================================
   SELETOR DE DATAS MODERNO UNIVERSAL (DIA, MÊS E ANO)
========================================= */

function syncDatePicker() {
    document.querySelectorAll(".custom-datepicker").forEach((c) => {
        if (c._syncDatePicker) c._syncDatePicker();
    });
}

function syncMonthPicker() {
    syncDatePicker();
}

function setupDatePicker() {
    const containers = document.querySelectorAll(".custom-datepicker");
    containers.forEach((container) => {
        initSingleDatePicker(container);
    });
}

function setupMonthPicker() {
    setupDatePicker();
}

function initSingleDatePicker(container) {
    if (container._dpInitialized) {
        if (container._syncDatePicker) container._syncDatePicker();
        return;
    }
    container._dpInitialized = true;

    const input = container.querySelector(".datepicker-native-input") || container.querySelector("input[type='date'], input[type='month']");
    const trigger = container.querySelector(".datepicker-trigger") || container.querySelector("button");
    const label = container.querySelector(".datepicker-text");
    const backdrop = container.querySelector(".datepicker-backdrop");
    const closeBtn = container.querySelector(".dp-close-btn") || container.querySelector("#dpCloseBtn");
    const prevBtn = container.querySelector(".dp-prev-btn") || container.querySelector("#dpPrevBtn");
    const nextBtn = container.querySelector(".dp-next-btn") || container.querySelector("#dpNextBtn");
    const viewBtn = container.querySelector(".dp-btn-view") || container.querySelector("#dpViewBtn");
    const todayBtn = container.querySelector(".dp-today-btn") || container.querySelector("#dpTodayBtn");
    const yesterdayBtn = container.querySelector(".dp-yesterday-btn") || container.querySelector("#dpYesterdayBtn");
    const prevYearBtn = container.querySelector(".dp-prev-year-btn") || container.querySelector("#dpPrevYearBtn");
    const nextYearBtn = container.querySelector(".dp-next-year-btn") || container.querySelector("#dpNextYearBtn");
    const daysGrid = container.querySelector(".dp-grid") || container.querySelector("#dpGrid");
    const monthsGrid = container.querySelector(".dp-months-grid") || container.querySelector("#dpMonthsGrid");
    const headerTitle = container.querySelector(".dp-current-month-year") || container.querySelector("#dpCurrentMonthYear") || container.querySelector(".dp-btn-view span:first-child");
    const yearDisplay = container.querySelector(".dp-year-display") || container.querySelector("#dpSelectedYear");
    const daysView = container.querySelector(".dp-days-view") || container.querySelector("#dpDaysView");
    const monthsView = container.querySelector(".dp-months-view") || container.querySelector("#dpMonthsView");
    const viewBtnChevron = container.querySelector(".dp-view-chevron");

    if (!input || !trigger) return;

    let localYear = new Date().getFullYear();
    let localMonth = new Date().getMonth();
    let viewMode = "days";
    let lastRenderedDaysKey = "";

    function parseInputValue() {
        let val = input.value;
        if (!val) {
            if (input.id === "dashboardMonth") {
                val = sessionStorage.getItem("meuFinanceiro.date") || todayISO();
                input.value = val;
            } else {
                val = todayISO();
                input.value = val;
            }
        }
        const parts = val.split("-");
        if (parts.length === 3) {
            localYear = parseInt(parts[0], 10);
            localMonth = parseInt(parts[1], 10) - 1;
            return { year: localYear, month: localMonth, day: parseInt(parts[2], 10), val };
        } else if (parts.length === 2) {
            localYear = parseInt(parts[0], 10);
            localMonth = parseInt(parts[1], 10) - 1;
            return { year: localYear, month: localMonth, day: 1, val };
        }
        return { year: localYear, month: localMonth, day: 1, val: todayISO() };
    }

    function sync() {
        const info = parseInputValue();
        if (!label) return;

        const todayStr = todayISO();
        const yesterdayStr = yesterdayISO();

        let suffix = "";
        if (info.val === todayStr) suffix = " (Hoje)";
        else if (info.val === yesterdayStr) suffix = " (Ontem)";

        if (container.id === "recurringDatePickerContainer") {
            label.textContent = `${info.day} de ${DP_MONTH_NAMES[info.month].toLowerCase()} de ${info.year}${suffix}`;
        } else {
            label.textContent = `${info.day} de ${DP_MONTH_NAMES[info.month].toLowerCase()} de ${info.year}${suffix}`;
        }
        renderDays();
    }
    container._syncDatePicker = sync;

    function renderDays() {
        if (!daysGrid) return;
        if (headerTitle) {
            headerTitle.textContent = `${DP_MONTH_NAMES[localMonth]} de ${localYear}`;
        }

        const selectedVal = input.value || todayISO();
        const todayStr = todayISO();
        const renderKey = `${localYear}-${localMonth}`;

        // Otimização de performance: se o mês/ano já foi renderizado, apenas atualiza estados
        if (lastRenderedDaysKey === renderKey && daysGrid.children.length > 0) {
            const dayButtons = daysGrid.querySelectorAll(".dp-day");
            dayButtons.forEach(btn => {
                const iso = btn.dataset.iso;
                btn.classList.toggle("selected", iso === selectedVal);
                btn.classList.toggle("today", iso === todayStr);
            });
            return;
        }

        lastRenderedDaysKey = renderKey;

        const firstDayIndex = new Date(localYear, localMonth, 1).getDay();
        const daysInMonth = new Date(localYear, localMonth + 1, 0).getDate();
        const daysInPrevMonth = new Date(localYear, localMonth, 0).getDate();

        const fragment = document.createDocumentFragment();

        // Dias do mês anterior
        for (let i = firstDayIndex - 1; i >= 0; i--) {
            const dayNum = daysInPrevMonth - i;
            const prevM = localMonth === 0 ? 11 : localMonth - 1;
            const prevY = localMonth === 0 ? localYear - 1 : localYear;
            const iso = `${prevY}-${String(prevM + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dp-day other-month";
            btn.textContent = String(dayNum);
            btn.dataset.iso = iso;
            fragment.appendChild(btn);
        }

        // Dias do mês atual
        for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
            const iso = `${localYear}-${String(localMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dp-day";
            btn.textContent = String(dayNum);
            btn.dataset.iso = iso;

            if (iso === todayStr) btn.classList.add("today");
            if (iso === selectedVal) btn.classList.add("selected");

            fragment.appendChild(btn);
        }

        // Dias do próximo mês
        const currentSlots = firstDayIndex + daysInMonth;
        const totalSlots = currentSlots > 35 ? 42 : 35;
        const remainingSlots = totalSlots - currentSlots;
        for (let dayNum = 1; dayNum <= remainingSlots; dayNum++) {
            const nextM = localMonth === 11 ? 0 : localMonth + 1;
            const nextY = localMonth === 11 ? localYear + 1 : localYear;
            const iso = `${nextY}-${String(nextM + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dp-day other-month";
            btn.textContent = String(dayNum);
            btn.dataset.iso = iso;
            fragment.appendChild(btn);
        }

        daysGrid.innerHTML = "";
        daysGrid.appendChild(fragment);
    }

    // Delegação de evento no grid de dias para evitar alocação excessiva de listeners
    if (daysGrid && !daysGrid._dpDelegated) {
        daysGrid._dpDelegated = true;
        daysGrid.addEventListener("click", (e) => {
            const btn = e.target.closest(".dp-day");
            if (btn && btn.dataset.iso) {
                selectDate(btn.dataset.iso);
            }
        });
    }

    function renderMonths() {
        if (!monthsGrid) return;
        if (yearDisplay) yearDisplay.textContent = String(localYear);

        const fragment = document.createDocumentFragment();
        DP_MONTH_NAMES_SHORT.forEach((name, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dp-month-btn";
            btn.dataset.monthIndex = String(idx);
            if (idx === localMonth) btn.classList.add("selected");
            btn.textContent = name;
            fragment.appendChild(btn);
        });

        monthsGrid.innerHTML = "";
        monthsGrid.appendChild(fragment);
    }

    if (monthsGrid && !monthsGrid._dpDelegated) {
        monthsGrid._dpDelegated = true;
        monthsGrid.addEventListener("click", (e) => {
            const btn = e.target.closest(".dp-month-btn");
            if (btn && btn.dataset.monthIndex !== undefined) {
                localMonth = parseInt(btn.dataset.monthIndex, 10);
                lastRenderedDaysKey = "";
                switchView("days");
                renderDays();
            }
        });
    }

    function switchView(mode) {
        viewMode = mode;
        if (mode === "months") {
            if (daysView) daysView.classList.add("hidden");
            if (monthsView) monthsView.classList.remove("hidden");
            if (viewBtnChevron) viewBtnChevron.textContent = "▴";
            renderMonths();
        } else {
            if (monthsView) monthsView.classList.add("hidden");
            if (daysView) daysView.classList.remove("hidden");
            if (viewBtnChevron) viewBtnChevron.textContent = "▾";
            renderDays();
        }
    }

    function selectDate(isoString) {
        input.value = isoString;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        sync();
        close();
    }

    function open() {
        switchView("days");
        parseInputValue();
        renderDays();
        requestAnimationFrame(() => {
            container.classList.add("open");
            trigger.setAttribute("aria-expanded", "true");
        });
    }

    function close() {
        container.classList.remove("open");
        trigger.setAttribute("aria-expanded", "false");
    }

    trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        if (container.classList.contains("open")) close();
        else open();
    });

    if (backdrop) backdrop.addEventListener("click", close);
    if (closeBtn) closeBtn.addEventListener("click", close);

    if (prevBtn) {
        prevBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (localMonth === 0) {
                localMonth = 11;
                localYear--;
            } else {
                localMonth--;
            }
            renderDays();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (localMonth === 11) {
                localMonth = 0;
                localYear++;
            } else {
                localMonth++;
            }
            renderDays();
        });
    }

    if (viewBtn) {
        viewBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            switchView(viewMode === "days" ? "months" : "days");
        });
    }

    if (prevYearBtn) {
        prevYearBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            localYear--;
            renderMonths();
        });
    }

    if (nextYearBtn) {
        nextYearBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            localYear++;
            renderMonths();
        });
    }

    if (todayBtn) {
        todayBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            selectDate(todayISO());
        });
    }

    if (yesterdayBtn) {
        yesterdayBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            selectDate(yesterdayISO());
        });
    }

    document.addEventListener("click", (e) => {
        if (!container.contains(e.target)) close();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && container.classList.contains("open")) close();
    });

    input.addEventListener("change", (e) => {
        sync();
        if (input.id === "dashboardMonth") {
            sessionStorage.setItem("meuFinanceiro.date", input.value);
            sessionStorage.setItem("meuFinanceiro.month", input.value.slice(0, 7));
            renderAll();
        }
    });

    sync();
}

/* =========================================
   SELETOR DE HORÁRIO MODERNO (CUSTOM TIMEPICKER)
========================================= */

function getTimePeriodInfo(hourStr, minuteStr) {
    const h = parseInt(hourStr, 10) || 0;
    const m = parseInt(minuteStr, 10) || 0;
    if (h >= 0 && h < 6) return { icon: "🌙", label: "Madrugada" };
    if (h >= 6 && h < 12) return { icon: "☀️", label: "Manhã" };
    if (h === 12 && m === 0) return { icon: "🕛", label: "Meio-dia" };
    if (h >= 12 && h < 18) return { icon: "☕", label: "Tarde" };
    return { icon: "🌙", label: "Noite" };
}

function initSingleTimePicker(container) {
    if (container._tpInitialized) {
        if (container._syncTimePicker) container._syncTimePicker();
        return;
    }
    container._tpInitialized = true;

    const input = container.querySelector(".timepicker-native-input") || container.querySelector("input[type='time']");
    const trigger = container.querySelector(".timepicker-trigger");
    const timeDisplay = container.querySelector(".timepicker-time-display");
    const periodTag = container.querySelector(".timepicker-period-tag");
    const backdrop = container.querySelector(".timepicker-backdrop");
    const popover = container.querySelector(".timepicker-popover");
    const btnClose = container.querySelector(".tp-btn-close");
    const hourBtn = container.querySelector(".tp-hour-btn");
    const minuteBtn = container.querySelector(".tp-minute-btn");
    const hourText = container.querySelector(".tp-hour-text");
    const minuteText = container.querySelector(".tp-minute-text");
    const previewPeriod = container.querySelector(".tp-preview-period");
    const hoursList = container.querySelector(".tp-hours-list");
    const minutesList = container.querySelector(".tp-minutes-list");
    const btnNow = container.querySelector(".tp-btn-now");
    const btnConfirm = container.querySelector(".tp-btn-confirm");
    const presetChips = container.querySelectorAll(".tp-preset-chip");

    if (!input || !trigger || !popover) return;

    let currentHour = "12";
    let currentMinute = "00";

    function parseTime() {
        const val = String(input.value || "12:00").trim();
        const parts = val.split(":");
        let h = parts[0] ? String(parseInt(parts[0], 10)).padStart(2, "0") : "12";
        let m = parts[1] ? String(parseInt(parts[1], 10)).padStart(2, "0") : "00";
        if (parseInt(h, 10) < 0 || parseInt(h, 10) > 23) h = "12";
        if (parseInt(m, 10) < 0 || parseInt(m, 10) > 59) m = "00";
        currentHour = h;
        currentMinute = m;
    }

    function renderOptions() {
        if (hoursList && !hoursList.children.length) {
            let hHtml = "";
            for (let i = 0; i < 24; i++) {
                const s = String(i).padStart(2, "0");
                hHtml += `<button type="button" class="tp-item-btn tp-hour-item" data-hour="${s}">${s}</button>`;
            }
            hoursList.innerHTML = hHtml;
        }

        if (minutesList && !minutesList.children.length) {
            let mHtml = "";
            for (let i = 0; i < 60; i++) {
                const s = String(i).padStart(2, "0");
                mHtml += `<button type="button" class="tp-item-btn tp-minute-item" data-minute="${s}">${s}</button>`;
            }
            minutesList.innerHTML = mHtml;
        }
    }

    function updateUI(syncInput = true) {
        const timeStr = `${currentHour}:${currentMinute}`;
        const period = getTimePeriodInfo(currentHour, currentMinute);

        if (timeDisplay) timeDisplay.textContent = timeStr;
        if (periodTag) periodTag.textContent = `${period.icon} ${period.label}`;
        if (hourText) hourText.textContent = currentHour;
        if (minuteText) minuteText.textContent = currentMinute;
        if (previewPeriod) previewPeriod.textContent = `${period.icon} ${period.label}`;

        if (hoursList) {
            hoursList.querySelectorAll(".tp-hour-item").forEach((btn) => {
                const isSel = btn.dataset.hour === currentHour;
                btn.classList.toggle("selected", isSel);
            });
        }

        if (minutesList) {
            minutesList.querySelectorAll(".tp-minute-item").forEach((btn) => {
                const isSel = btn.dataset.minute === currentMinute;
                btn.classList.toggle("selected", isSel);
            });
        }

        if (syncInput && input.value !== timeStr) {
            input.value = timeStr;
            input.dispatchEvent(new Event("change", { bubbles: true }));
            input.dispatchEvent(new Event("input", { bubbles: true }));
        }
    }

    function openPopover() {
        parseTime();
        renderOptions();
        updateUI(false);
        popover.classList.remove("hidden");
        if (backdrop) backdrop.classList.remove("hidden");
        trigger.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");

        setTimeout(() => {
            const selH = hoursList ? hoursList.querySelector(".tp-hour-item.selected") : null;
            if (selH) selH.scrollIntoView({ block: "center" });
            const selM = minutesList ? minutesList.querySelector(".tp-minute-item.selected") : null;
            if (selM) selM.scrollIntoView({ block: "center" });
        }, 50);
    }

    function closePopover() {
        popover.classList.add("hidden");
        if (backdrop) backdrop.classList.add("hidden");
        trigger.classList.remove("is-open");
        trigger.setAttribute("aria-expanded", "false");
    }

    renderOptions();
    parseTime();
    updateUI(false);

    trigger.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (popover.classList.contains("hidden")) {
            openPopover();
        } else {
            closePopover();
        }
    });

    if (backdrop) {
        backdrop.addEventListener("click", closePopover);
    }

    if (btnClose) {
        btnClose.addEventListener("click", closePopover);
    }

    if (btnConfirm) {
        btnConfirm.addEventListener("click", (e) => {
            e.preventDefault();
            updateUI(true);
            closePopover();
        });
    }

    if (btnNow) {
        btnNow.addEventListener("click", (e) => {
            e.preventDefault();
            const now = new Date();
            currentHour = String(now.getHours()).padStart(2, "0");
            currentMinute = String(now.getMinutes()).padStart(2, "0");
            updateUI(true);
        });
    }

    presetChips.forEach((chip) => {
        chip.addEventListener("click", (e) => {
            e.preventDefault();
            const val = chip.dataset.time;
            if (val === "now") {
                const now = new Date();
                currentHour = String(now.getHours()).padStart(2, "0");
                currentMinute = String(now.getMinutes()).padStart(2, "0");
            } else if (val) {
                const parts = val.split(":");
                currentHour = parts[0];
                currentMinute = parts[1];
            }
            updateUI(true);
        });
    });

    if (hoursList) {
        hoursList.addEventListener("click", (e) => {
            const btn = e.target.closest(".tp-hour-item");
            if (!btn) return;
            currentHour = btn.dataset.hour;
            updateUI(true);
        });
    }

    if (minutesList) {
        minutesList.addEventListener("click", (e) => {
            const btn = e.target.closest(".tp-minute-item");
            if (!btn) return;
            currentMinute = btn.dataset.minute;
            updateUI(true);
        });
    }

    if (hourBtn) {
        hourBtn.addEventListener("click", () => {
            hourBtn.classList.add("active");
            if (minuteBtn) minuteBtn.classList.remove("active");
            if (hoursList) {
                const sel = hoursList.querySelector(".tp-hour-item.selected");
                if (sel) sel.scrollIntoView({ block: "center", behavior: "smooth" });
            }
        });
    }

    if (minuteBtn) {
        minuteBtn.addEventListener("click", () => {
            minuteBtn.classList.add("active");
            if (hourBtn) hourBtn.classList.remove("active");
            if (minutesList) {
                const sel = minutesList.querySelector(".tp-minute-item.selected");
                if (sel) sel.scrollIntoView({ block: "center", behavior: "smooth" });
            }
        });
    }

    // Intercept native input value changes so UI automatically reflects external changes
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    if (descriptor && descriptor.set) {
        const originalSet = descriptor.set;
        Object.defineProperty(input, "value", {
            get() {
                return descriptor.get.call(this);
            },
            set(val) {
                originalSet.call(this, val);
                parseTime();
                updateUI(false);
            }
        });
    }

    input.addEventListener("change", () => {
        parseTime();
        updateUI(false);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !popover.classList.contains("hidden")) {
            closePopover();
        }
    });

    document.addEventListener("click", (e) => {
        if (!popover.classList.contains("hidden") && !container.contains(e.target)) {
            closePopover();
        }
    });

    container._syncTimePicker = () => {
        parseTime();
        updateUI(false);
    };
}

function setupTimePickers() {
    const containers = document.querySelectorAll(".custom-timepicker");
    containers.forEach((c) => initSingleTimePicker(c));
}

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
            breakdownContainer.innerHTML = `<p style="font-size: 13px; color: var(--muted); margin: 0;">Nenhuma despesa registrada para ${periodLabel}.</p>`;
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
            incomeBreakdownContainer.innerHTML = `<p style="font-size: 13px; color: var(--muted); margin: 0;">Nenhuma receita registrada para ${periodLabel}.</p>`;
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


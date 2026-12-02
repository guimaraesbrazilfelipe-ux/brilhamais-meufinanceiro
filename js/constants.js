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

const WALLET_OPTIONS = [
    { id: "conta", label: "Conta Corrente", icon: "🏦" },
    { id: "cartao", label: "Cartão de Crédito", icon: "💳" },
    { id: "dinheiro", label: "Dinheiro / Pix", icon: "💵" },
    { id: "reserva", label: "Reserva / Invest.", icon: "💎" }
];

function getWalletInfo(walletId) {
    return WALLET_OPTIONS.find(w => w.id === walletId) || WALLET_OPTIONS[0];
}

function addMonthsToISO(isoDate, monthsToAdd) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
    const [y, m, d] = isoDate.split("-").map(Number);
    const targetMonthIndex = (m - 1) + monthsToAdd;
    const targetYear = y + Math.floor(targetMonthIndex / 12);
    const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
    const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(d, lastDay);
    return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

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


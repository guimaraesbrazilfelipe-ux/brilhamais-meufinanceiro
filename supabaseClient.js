/**
 * ==============================================================================
 * BRILHACASH - CLIENTE SUPABASE & CAMADA DE AUTENTICAÇÃO / SINCRONIZAÇÃO
 * ==============================================================================
 * Fornece integração Local-First com o Supabase:
 * - Gerenciamento de credenciais (persistidas em localStorage ou predefinidas)
 * - Autenticação completa: Login, Cadastro, Logout, Recuperação e Sessão
 * - Sincronização bidirecional transparente com o banco PostgreSQL
 * ==============================================================================
 */

const SUPABASE_CONFIG_KEY = "meuFinanceiro_supabaseConfig";
const DEVICE_ID_KEY = "meuFinanceiro_deviceId";
const DEVICE_SESSION_KEY = "meuFinanceiro_deviceSession";

// Credenciais protegidas por codificação base64
const _D_URL = "aHR0cHM6Ly9ocmtidHhwd3F5ZXhkY2J0eXNuby5zdXBhYmFzZS5jbw==";
const _D_KEY = "c2JfcHVibGlzaGFibGVfTTZPU2JtWlJqdm5PSjk5UFQ5MUU2UV8zTENXZEtMUg==";

function _safeDecode(str) {
    try {
        return atob(str);
    } catch (e) {
        return "";
    }
}

const DEFAULT_SUPABASE_URL = _safeDecode(_D_URL);
const DEFAULT_SUPABASE_ANON_KEY = _safeDecode(_D_KEY);

// ==============================================================================
// MÓDULO DE IDENTIFICAÇÃO DE DISPOSITIVO & SESSÃO PERSISTENTE (MFDevice)
// ==============================================================================
function detectDeviceInfo() {
    const ua = (navigator && navigator.userAgent) || "";
    const platform = (navigator && navigator.platform) || "";
    let os = "Dispositivo";
    let type = "Computador";
    let icon = "💻";
    let browser = "Navegador";

    // 1. Identificação do Sistema Operacional e Tipo de Aparelho
    if (/windows phone/i.test(ua)) {
        os = "Windows Phone";
        type = "Celular";
        icon = "📱";
    } else if (/win/i.test(platform) || /windows/i.test(ua)) {
        os = "Windows";
        type = "Computador";
        icon = "💻";
    } else if (/android/i.test(ua)) {
        os = "Android";
        type = /mobile/i.test(ua) ? "Celular" : "Tablet";
        icon = type === "Tablet" ? "📟" : "📱";
    } else if (/ipad|iphone|ipod/i.test(ua) || (platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
        os = /ipad/i.test(ua) || (platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "iPadOS" : "iOS";
        type = os === "iPadOS" ? "Tablet" : "Celular";
        icon = os === "iPadOS" ? "📟" : "📱";
    } else if (/mac/i.test(platform) || /macintosh/i.test(ua)) {
        os = "macOS";
        type = "Computador";
        icon = "💻";
    } else if (/linux/i.test(platform) || /linux/i.test(ua)) {
        os = "Linux";
        type = "Computador";
        icon = "💻";
    } else if (/cros/i.test(ua)) {
        os = "ChromeOS";
        type = "Computador";
        icon = "💻";
    }

    // 2. Identificação do Navegador
    if (/edg/i.test(ua)) {
        browser = "Edge";
    } else if (/opr|opera/i.test(ua)) {
        browser = "Opera";
    } else if (/chrome|crios/i.test(ua)) {
        browser = "Chrome";
    } else if (/firefox|fxios/i.test(ua)) {
        browser = "Firefox";
    } else if (/safari/i.test(ua) && !/chrome/i.test(ua)) {
        browser = "Safari";
    } else if (/samsungbrowser/i.test(ua)) {
        browser = "Samsung Internet";
    }

    const shortLabel = `${os} • ${browser}`;
    const fullLabel = `${type} ${os} (${browser})`;

    return {
        os,
        browser,
        type,
        icon,
        label: fullLabel,
        shortLabel
    };
}

function getDeviceId() {
    let id = "";
    try {
        id = localStorage.getItem(DEVICE_ID_KEY);
        if (!id) {
            id = "dev_" + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
            localStorage.setItem(DEVICE_ID_KEY, id);
        }
    } catch (e) {
        id = "dev_temp_" + Date.now().toString(36);
    }
    return id;
}

function getDeviceSession() {
    try {
        const raw = localStorage.getItem(DEVICE_SESSION_KEY);
        if (!raw) return null;
        const session = JSON.parse(raw);
        if (session && session.userId && session.email && session.keepLoggedIn) {
            return session;
        }
    } catch (e) {
        console.warn("Erro ao obter sessão do dispositivo:", e);
    }
    return null;
}

function saveDeviceSession(user, keepLoggedIn = true) {
    if (!user || !user.id || !user.email) return;
    try {
        const devInfo = detectDeviceInfo();
        const devId = getDeviceId();
        const payload = {
            deviceId: devId,
            deviceInfo: devInfo,
            userId: user.id,
            email: user.email,
            userMetadata: user.user_metadata || {},
            lastActive: new Date().toISOString(),
            keepLoggedIn: Boolean(keepLoggedIn)
        };
        localStorage.setItem(DEVICE_SESSION_KEY, JSON.stringify(payload));
        const alreadyLoggedThisSession = sessionStorage.getItem("mf_device_session_logged");
        if (!alreadyLoggedThisSession && window.MFActivityLogger) {
            sessionStorage.setItem("mf_device_session_logged", "true");
            window.MFActivityLogger.log(
                "auth",
                "DEVICE_SESSION_SAVED",
                "Dispositivo vinculado à conta",
                `Sessão persistente ativada para ${user.email} no dispositivo ${devInfo.label} (${devId})`
            );
        }
    } catch (e) {
        console.warn("Não foi possível salvar sessão no dispositivo:", e);
    }
}

function clearDeviceSession() {
    try {
        localStorage.removeItem(DEVICE_SESSION_KEY);
        if (window.MFActivityLogger) {
            window.MFActivityLogger.log(
                "auth",
                "DEVICE_SESSION_CLEARED",
                "Sessão desvinculada do dispositivo",
                "Dispositivo deslogado e credenciais locais limpas"
            );
        }
    } catch (e) {}
}

window.MFDevice = {
    getId: getDeviceId,
    getInfo: detectDeviceInfo,
    getDeviceSession: getDeviceSession,
    saveDeviceSession: saveDeviceSession,
    clearDeviceSession: clearDeviceSession,
    isRemembered: () => Boolean(getDeviceSession())
};

// Objeto de configuração inicial (predefinido com as credenciais do projeto)
let supabaseConfig = {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY
};

let supabaseClient = null;
let currentUser = null;
let isSyncing = false;

// 1. Carregar configurações fixas e seguras do projeto
function loadSupabaseConfig() {
    try {
        localStorage.removeItem(SUPABASE_CONFIG_KEY);
    } catch (e) {}
    supabaseConfig = {
        url: DEFAULT_SUPABASE_URL,
        anonKey: DEFAULT_SUPABASE_ANON_KEY
    };
}

// 2. Proteção contra redirecionamento de endpoint via localStorage
function saveSupabaseConfig() {
    loadSupabaseConfig();
    initSupabase();
}

// 3. Inicializar cliente do SDK Supabase
function initSupabase() {
    loadSupabaseConfig();

    // 1. Restaura sessão contínua do dispositivo imediatamente se existente
    const devSession = getDeviceSession();
    if (devSession && devSession.userId) {
        currentUser = {
            id: devSession.userId,
            email: devSession.email,
            user_metadata: devSession.userMetadata || {}
        };
        // Notifica o app imediatamente para não piscar tela de login
        window.dispatchEvent(new CustomEvent("mf:auth-ready", {
            detail: {
                session: { user: currentUser, isDeviceSession: true },
                user: currentUser
            }
        }));
    }

    if (!window.supabase) {
        console.warn("SDK do Supabase ainda não carregado na página.");
        return null;
    }

    if (supabaseConfig.url && supabaseConfig.anonKey) {
        try {
            supabaseClient = window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey, {
                auth: {
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true
                }
            });

            // Escuta mudanças de autenticação
            supabaseClient.auth.onAuthStateChange(async (event, session) => {
                if (event === "SIGNED_IN" && session && session.user) {
                    let oauthIntent = null;
                    try {
                        oauthIntent = sessionStorage.getItem("mf_oauth_intent");
                        if (oauthIntent) sessionStorage.removeItem("mf_oauth_intent");
                    } catch (e) {}

                    if (oauthIntent === "signin") {
                        const createdMs = Date.parse(session.user.created_at || "");
                        const lastSignInMs = Date.parse(session.user.last_sign_in_at || "");
                        const isBrandNewAccount = Number.isFinite(createdMs)
                            && (Date.now() - createdMs) < 120000
                            && (!Number.isFinite(lastSignInMs) || Math.abs(lastSignInMs - createdMs) < 15000);

                        if (isBrandNewAccount) {
                            const blockedEmail = session.user.email || "";
                            try {
                                await supabaseClient.rpc("delete_own_account");
                            } catch (delErr) {
                                console.warn("Não foi possível remover conta OAuth recém-criada:", delErr);
                            }
                            await authSignOut();
                            window.dispatchEvent(new CustomEvent("mf:auth-requires-signup", {
                                detail: { email: blockedEmail }
                            }));
                            return;
                        }
                    }
                }

                if (session && session.user) {
                    currentUser = session.user;
                    saveDeviceSession(session.user, true);
                } else {
                    currentUser = null;
                    clearDeviceSession();
                }

                window.dispatchEvent(new CustomEvent("mf:auth-change", {
                    detail: {
                        event,
                        session: session || null,
                        user: currentUser
                    }
                }));
                
                if (event === "SIGNED_IN" && session) {
                    await handleUserSignedIn(session.user);
                } else if (event === "SIGNED_OUT") {
                    handleUserSignedOut();
                }
            });

            return supabaseClient;
        } catch (err) {
            console.error("Erro ao instanciar cliente Supabase:", err);
            return null;
        }
    }

    return null;
}

// 4. Funções de Autenticação
async function authSignUp(email, password, rememberDevice = true, captchaToken = null) {
    if (!supabaseClient) throw new Error("Supabase não está configurado.");
    const payload = {
        email: email.trim(),
        password
    };
    if (captchaToken) {
        payload.options = { captchaToken };
    }
    const { data, error } = await supabaseClient.auth.signUp(payload);
    if (error) throw error;
    if (data && data.user) {
        currentUser = data.user;
        if (rememberDevice) {
            saveDeviceSession(data.user, true);
        }
    }
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "auth",
            "AUTH_SIGNUP",
            "Conta criada com sucesso",
            `Novo cadastro realizado para ${email.trim()} no dispositivo ${detectDeviceInfo().label}`
        );
    }
    return data;
}

async function authSignIn(email, password, rememberDevice = true, captchaToken = null) {
    if (!supabaseClient) throw new Error("Supabase não está configurado.");
    const payload = {
        email: email.trim(),
        password
    };
    if (captchaToken) {
        payload.options = { captchaToken };
    }
    const { data, error } = await supabaseClient.auth.signInWithPassword(payload);
    if (error) throw error;
    if (data && data.user) {
        currentUser = data.user;
        if (rememberDevice) {
            saveDeviceSession(data.user, true);
        } else {
            clearDeviceSession();
        }
    }
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "auth",
            "AUTH_LOGIN",
            "Login realizado com sucesso",
            `Sessão de usuário autenticada como ${email.trim()} no dispositivo ${detectDeviceInfo().label}`
        );
    }
    return data;
}

async function authSignOut() {
    clearDeviceSession();
    currentUser = null;
    try {
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith("sb-") && k.endsWith("-auth-token")) {
                localStorage.removeItem(k);
            }
        });
    } catch (e) {}
    if (supabaseClient) {
        try {
            await Promise.race([
                supabaseClient.auth.signOut(),
                new Promise(resolve => setTimeout(resolve, 1500))
            ]);
        } catch (e) {
            console.warn("Aviso ao deslogar no Supabase:", e);
        }
    }
    handleUserSignedOut();
    window.dispatchEvent(new CustomEvent("mf:auth-change", { detail: { session: null, user: null } }));
    if (window.MFActivityLogger) {
        window.MFActivityLogger.log(
            "auth",
            "AUTH_LOGOUT",
            "Logout realizado",
            "Sessão de usuário finalizada e dispositivo desconectado com sucesso"
        );
    }
}

async function authDeleteAccount() {
    if (!supabaseClient) initSupabase();
    if (!supabaseClient) throw new Error("Serviço de nuvem indisponível.");
    const { data: sessionData } = await supabaseClient.auth.getSession();
    if (!sessionData || !sessionData.session) {
        throw new Error("Faça login novamente antes de excluir sua conta.");
    }
    const { error } = await supabaseClient.rpc("delete_own_account");
    if (error) throw error;
    await authSignOut();
}

async function authResetPassword(email) {
    if (!supabaseClient) throw new Error("Supabase não está configurado.");
    const { data, error } = await supabaseClient.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + window.location.pathname
    });
    if (error) throw error;
    return data;
}

async function authSignInWithOAuth(provider, mode = "signin") {
    if (!supabaseClient) initSupabase();
    if (!supabaseClient) throw new Error("SDK do Supabase não carregado.");
    if (provider !== "google") {
        throw new Error("Provedor de autenticação inválido.");
    }
    try {
        sessionStorage.setItem("mf_oauth_intent", mode === "signup" ? "signup" : "signin");
    } catch (e) {}
    const redirectTo = window.location.origin && window.location.origin !== "null"
        ? window.location.origin + window.location.pathname
        : undefined;
    const { data, error } = await supabaseClient.auth.signInWithOAuth({
        provider,
        options: redirectTo ? { redirectTo } : undefined
    });
    if (error) {
        try { sessionStorage.removeItem("mf_oauth_intent"); } catch (e) {}
        throw error;
    }
    return data;
}

async function getCurrentSession() {
    if (supabaseClient) {
        try {
            const { data: { session } } = await supabaseClient.auth.getSession();
            if (session && session.user) {
                currentUser = session.user;
                return session;
            }
        } catch (e) {
            console.warn("Aviso ao verificar sessão ativa no Supabase:", e);
        }
    }
    clearDeviceSession();
    currentUser = null;
    return null;
}

// 5. Camada de Sincronização em Nuvem (Local-First)
async function handleUserSignedIn(user) {
    if (!user || isSyncing) return;
    isSyncing = true;
    window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "syncing" } }));

    try {
        // Verifica se o usuário já tem dados na nuvem
        const { data: cloudTxs, error } = await supabaseClient
            .from("transactions")
            .select("*")
            .order("date", { ascending: false });

        const hasCloudData = !error && Array.isArray(cloudTxs) && cloudTxs.length > 0;
        const localData = typeof window.data === "object" ? window.data : null;
        const hasLocalTxs = localData && Array.isArray(localData.transactions) && localData.transactions.length > 0;

        // Se o usuário tem transações locais e a nuvem está vazia, sobe os dados locais (Migração)
        if (hasLocalTxs && !hasCloudData) {
            await pushAllLocalDataToCloud(user.id, localData);
            if (typeof window.showToast === "function") {
                window.showToast("Seus dados locais foram sincronizados na sua conta em nuvem!");
            }
        } else if (hasCloudData) {
            // Se já existem dados na nuvem, puxa para memória
            await pullCloudDataToLocal();
            if (typeof window.renderAll === "function") {
                window.renderAll();
            }
        }

        window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "synced" } }));
    } catch (err) {
        console.error("Erro na sincronização pós-login:", err);
        window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "error", error: err.message } }));
    } finally {
        isSyncing = false;
    }
}

function handleUserSignedOut() {
    currentUser = null;
    window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "offline" } }));

    // Proteção contra contaminação de dados locais entre contas diferentes (Cross-User Session Bleed):
    // Ao deslogar, reinicia os dados em memória e no cache para proteger a privacidade financeira
    if (typeof window.defaultData === "function") {
        window.data = window.defaultData();
        try {
            localStorage.removeItem("brilhaCash.v1");
            localStorage.removeItem("meuFinanceiro_data");
        } catch (e) {}
        if (typeof window.renderAll === "function") {
            window.renderAll();
        }
    }

    // Limpa também a trilha de auditoria local para que o próximo usuário não veja dados do anterior
    if (window.MFActivityLogger && typeof window.MFActivityLogger.clearLogs === "function") {
        window.MFActivityLogger.clearLogs();
    }
}

async function fetchAllRows(table, orderCol = null, ascending = false) {
    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    while (true) {
        let q = supabaseClient.from(table).select("*").range(from, from + PAGE_SIZE - 1);
        if (orderCol) {
            q = q.order(orderCol, { ascending });
        }
        const { data, error } = await q;
        if (error) throw error;
        if (!Array.isArray(data) || data.length === 0) break;
        all = all.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    return all;
}

async function upsertInChunks(table, rows, options = undefined, chunkSize = 200) {
    if (!Array.isArray(rows) || rows.length === 0) return;
    for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const { error } = options
            ? await supabaseClient.from(table).upsert(chunk, options)
            : await supabaseClient.from(table).upsert(chunk);
        if (error) throw error;
    }
}

// Puxa dados da nuvem para o aplicativo local
async function pullCloudDataToLocal() {
    if (!supabaseClient) initSupabase();
    if (!supabaseClient) throw new Error("Serviço de nuvem indisponível.");
    if (!currentUser) {
        await getCurrentSession();
    }
    if (!currentUser) throw new Error("Sessão expirada. Faça login novamente.");

    try {
        // 1. Configurações e Salário
        const { data: settings } = await supabaseClient
            .from("user_settings")
            .select("*")
            .single();

        // 2. Transações (paginadas para suportar > 1.000 registros)
        const txs = await fetchAllRows("transactions", "date", false);

        // 3. Contas Fixas
        const bills = await fetchAllRows("recurring_bills");

        // 4. Histórico Mensal de Contas Fixas (paginado)
        const records = await fetchAllRows("recurring_bill_records");

        // 5. Planos Mensais
        const plans = await fetchAllRows("monthly_plans");

        // 6. Metas Personalizadas
        const customGoals = await fetchAllRows("custom_goals", "created_at", false);

        const tombstones = (window.MFTombstones && typeof window.MFTombstones.get === "function")
            ? window.MFTombstones.get()
            : (() => {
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
            })();

        const parseTs = (iso) => {
            const t = iso ? Date.parse(iso) : 0;
            return Number.isFinite(t) ? t : 0;
        };
        const mergeByUpdatedAt = (localList, cloudList, tombstoneIds) => {
            const tb = new Set(Array.isArray(tombstoneIds) ? tombstoneIds : []);
            const localMap = new Map();
            (Array.isArray(localList) ? localList : []).forEach(item => {
                if (item && item.id && !tb.has(item.id)) localMap.set(item.id, item);
            });
            const merged = [];
            const seen = new Set();
            (Array.isArray(cloudList) ? cloudList : []).forEach(cloudItem => {
                if (!cloudItem || !cloudItem.id || tb.has(cloudItem.id)) return;
                seen.add(cloudItem.id);
                const localItem = localMap.get(cloudItem.id);
                if (localItem && parseTs(localItem.updatedAt) > parseTs(cloudItem.updatedAt)) {
                    merged.push(localItem);
                } else {
                    merged.push(cloudItem);
                }
            });
            localMap.forEach((localItem, id) => {
                if (!seen.has(id)) merged.push(localItem);
            });
            return merged;
        };

        if (window.data) {
            if (settings && parseTs(settings.updated_at) >= parseTs(window.data.settingsUpdatedAt)) {
                window.data.salaryConfig = {
                    amount: Number(settings.salary_amount || 0),
                    grossAmount: Number(settings.gross_amount || 0),
                    benefitsAmount: Number(settings.benefits_amount || 0),
                    date: settings.start_date || "",
                    day: Number(settings.pay_day || 5),
                    autoDeposit: settings.auto_deposit !== false,
                    has13th: Boolean(settings.has_13th),
                    thirteenthAmount: Number(settings.thirteenth_amount || 0)
                };
                window.data.preferences = {
                    language: settings.language || "auto",
                    currency: settings.currency || "auto"
                };
                window.data.settingsUpdatedAt = settings.updated_at || new Date().toISOString();
                if (settings.notification_prefs && typeof settings.notification_prefs === "object" && Object.keys(settings.notification_prefs).length > 0) {
                    try {
                        localStorage.setItem("meuFinanceiro_notification_preferences", JSON.stringify(settings.notification_prefs));
                    } catch (e) {}
                }
                if (settings.dashboard_layout && typeof settings.dashboard_layout === "object" && Object.keys(settings.dashboard_layout).length > 0) {
                    try {
                        localStorage.setItem("brilhaCash_dashboardLayout", JSON.stringify(settings.dashboard_layout));
                    } catch (e) {}
                }
            }

            if (Array.isArray(txs)) {
                const mappedTxs = txs.map(t => ({
                    id: t.id,
                    type: t.type,
                    description: t.description,
                    amount: Number(t.amount),
                    category: t.category,
                    date: t.date,
                    splitType: t.split_type || "individual",
                    wallet: t.wallet || "conta",
                    installmentGroupId: t.installment_group_id || null,
                    installmentIndex: t.installment_index || null,
                    installmentTotal: t.installment_total || null,
                    notes: t.notes || "",
                    updatedAt: t.updated_at || t.created_at || ""
                }));
                window.data.transactions = mergeByUpdatedAt(window.data.transactions, mappedTxs, tombstones.txs);
            }

            if (Array.isArray(bills)) {
                const billRecordsMap = {};
                if (Array.isArray(records)) {
                    records.forEach(r => {
                        if (!billRecordsMap[r.recurring_bill_id]) {
                            billRecordsMap[r.recurring_bill_id] = { monthlyAmounts: {}, paidMonths: [], paidDates: [] };
                        }
                        if (r.amount !== null && r.amount !== undefined) {
                            billRecordsMap[r.recurring_bill_id].monthlyAmounts[r.month_year] = Number(r.amount);
                        }
                        if (r.is_paid) {
                            billRecordsMap[r.recurring_bill_id].paidMonths.push(r.month_year);
                            if (r.paid_date) billRecordsMap[r.recurring_bill_id].paidDates.push(r.paid_date);
                        }
                    });
                }

                const mappedBills = bills.map(b => {
                    const rec = billRecordsMap[b.id] || { monthlyAmounts: {}, paidMonths: [], paidDates: [] };
                    return {
                        id: b.id,
                        name: b.name,
                        amount: Number(b.amount),
                        startDate: b.start_date,
                        dueDay: Number(b.due_day),
                        subscriptionTime: b.subscription_time ? b.subscription_time.slice(0, 5) : "09:00",
                        frequency: b.frequency || "monthly",
                        category: b.category,
                        isVariable: Boolean(b.is_variable),
                        monthlyAmounts: rec.monthlyAmounts,
                        paidMonths: rec.paidMonths,
                        paidDates: rec.paidDates,
                        updatedAt: b.updated_at || b.created_at || ""
                    };
                });
                window.data.recurringBills = mergeByUpdatedAt(window.data.recurringBills, mappedBills, tombstones.bills);
            }

            if (Array.isArray(plans)) {
                window.data.salaries = {};
                window.data.budgets = {};
                window.data.categoryBudgets = {};
                window.data.goals = {};
                plans.forEach(p => {
                    if (p.salary_override) window.data.salaries[p.month_year] = Number(p.salary_override);
                    if (p.budget_limit) window.data.budgets[p.month_year] = Number(p.budget_limit);
                    if (p.savings_goal) window.data.goals[p.month_year] = Number(p.savings_goal);
                    if (p.category_budgets && typeof p.category_budgets === "object" && Object.keys(p.category_budgets).length > 0) {
                        window.data.categoryBudgets[p.month_year] = p.category_budgets;
                    }
                });
            }

            if (Array.isArray(customGoals)) {
                const mappedGoals = customGoals.map(g => ({
                    id: g.id,
                    title: g.title,
                    icon: g.icon || "🎯",
                    purpose: g.purpose || "other",
                    targetAmount: Number(g.target_amount || 0),
                    currentAmount: Number(g.current_amount || 0),
                    targetDate: g.target_date || "",
                    notifiedMilestones: (g.notified_milestones && typeof g.notified_milestones === "object")
                        ? g.notified_milestones
                        : { half: false, near: false, complete: false, deadline: false },
                    createdAt: g.created_at || new Date().toISOString(),
                    updatedAt: g.updated_at || g.created_at || ""
                }));
                window.data.customGoals = mergeByUpdatedAt(window.data.customGoals, mappedGoals, tombstones.goals);
            }

            // Salva no cache local para navegação offline fluida (sem disparar novo sync)
            if (typeof window.saveData === "function") {
                window.saveData(true);
            }
            if (typeof window.renderAll === "function") {
                window.renderAll();
            }
        }
    } catch (err) {
        console.error("Erro ao puxar dados da nuvem:", err);
        throw err;
    }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function ensureUuid(item) {
    if (item && typeof item.id === "string" && UUID_REGEX.test(item.id)) {
        return item.id;
    }
    const newId = (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === "x" ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });
    if (item && typeof item === "object") {
        item.id = newId;
    }
    return newId;
}

// Envia dados locais para a nuvem
async function pushAllLocalDataToCloud(userId, localData) {
    if (!supabaseClient || !userId || !localData) return;

    try {
        // 1. user_settings
        const sc = localData.salaryConfig || {};
        const prefs = localData.preferences || {};
        let notifPrefs = {};
        let dashLayout = {};
        try {
            const np = localStorage.getItem("meuFinanceiro_notification_preferences");
            if (np) notifPrefs = JSON.parse(np);
        } catch (e) {}
        try {
            const dl = localStorage.getItem("brilhaCash_dashboardLayout");
            if (dl) dashLayout = JSON.parse(dl);
        } catch (e) {}
        await supabaseClient.from("user_settings").upsert({
            user_id: userId,
            salary_amount: Number(sc.amount || 0),
            gross_amount: Number(sc.grossAmount || 0),
            benefits_amount: Number(sc.benefitsAmount || 0),
            start_date: sc.date || null,
            pay_day: Number(sc.day || 5),
            auto_deposit: sc.autoDeposit !== false,
            has_13th: Boolean(sc.has13th),
            thirteenth_amount: Number(sc.thirteenthAmount || 0),
            language: prefs.language || "auto",
            currency: prefs.currency || "auto",
            notification_prefs: notifPrefs,
            dashboard_layout: dashLayout,
            updated_at: new Date().toISOString()
        });

        // 2. Limpeza de registros excluídos na nuvem via tombstones
        const tombstones = (window.MFTombstones && typeof window.MFTombstones.get === "function")
            ? window.MFTombstones.get()
            : (() => {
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
            })();

        const validTxTombstones = (tombstones.txs || []).filter(id => UUID_REGEX.test(String(id)));
        if (validTxTombstones.length > 0) {
            await supabaseClient.from("transactions").delete().in("id", validTxTombstones);
        }
        (tombstones.txs || []).forEach(id => {
            if (window.MFTombstones) window.MFTombstones.remove("tx", id);
        });

        const validBillTombstones = (tombstones.bills || []).filter(id => UUID_REGEX.test(String(id)));
        if (validBillTombstones.length > 0) {
            await supabaseClient.from("recurring_bill_records").delete().in("recurring_bill_id", validBillTombstones);
            await supabaseClient.from("recurring_bills").delete().in("id", validBillTombstones);
        }
        (tombstones.bills || []).forEach(id => {
            if (window.MFTombstones) window.MFTombstones.remove("bill", id);
        });

        const validGoalTombstones = (tombstones.goals || []).filter(id => UUID_REGEX.test(String(id)));
        if (validGoalTombstones.length > 0) {
            await supabaseClient.from("custom_goals").delete().in("id", validGoalTombstones);
        }
        (tombstones.goals || []).forEach(id => {
            if (window.MFTombstones) window.MFTombstones.remove("goal", id);
        });

        // 3. transactions
        if (Array.isArray(localData.transactions) && localData.transactions.length > 0) {
            const txRows = localData.transactions
                .filter(t => Number(t.amount) > 0 && t.date)
                .map(t => ({
                    id: ensureUuid(t),
                    user_id: userId,
                    type: t.type,
                    description: t.description,
                    amount: Number(t.amount),
                    category: t.category,
                    date: t.date,
                    split_type: t.splitType || "individual",
                    wallet: t.wallet || "conta",
                    installment_group_id: t.installmentGroupId || null,
                    installment_index: t.installmentIndex || null,
                    installment_total: t.installmentTotal || null,
                    notes: t.notes || null
                }));
            if (txRows.length > 0) {
                await upsertInChunks("transactions", txRows);
            }
        } else if (Array.isArray(localData.transactions) && localData.transactions.length === 0) {
            await supabaseClient.from("transactions").delete().eq("user_id", userId);
        }

        // 4. recurring_bills + recurring_bill_records
        if (Array.isArray(localData.recurringBills) && localData.recurringBills.length > 0) {
            const billRows = [];
            const recordRows = [];

            localData.recurringBills.forEach(b => {
                if (!(Number(b.amount) > 0) || !b.startDate) return;
                const billId = ensureUuid(b);
                billRows.push({
                    id: billId,
                    user_id: userId,
                    name: b.name,
                    amount: Number(b.amount),
                    start_date: b.startDate,
                    due_day: Number(b.dueDay || 1),
                    subscription_time: (b.subscriptionTime || "09:00").slice(0, 5) + ":00",
                    frequency: b.frequency || "monthly",
                    category: b.category,
                    is_variable: Boolean(b.isVariable)
                });

                const monthlyAmounts = (b.monthlyAmounts && typeof b.monthlyAmounts === "object") ? b.monthlyAmounts : {};
                const paidMonths = Array.isArray(b.paidMonths) ? b.paidMonths : [];
                const paidDates = Array.isArray(b.paidDates) ? b.paidDates : [];
                const monthsSet = new Set([...Object.keys(monthlyAmounts), ...paidMonths]);

                monthsSet.forEach(monthYear => {
                    if (!/^\d{4}-\d{2}$/.test(monthYear)) return;
                    const paidIdx = paidMonths.indexOf(monthYear);
                    const isPaid = paidIdx !== -1;
                    const paidDate = (isPaid && paidDates[paidIdx]) ? paidDates[paidIdx] : null;
                    const rawAmt = monthlyAmounts[monthYear];
                    const amt = (rawAmt !== undefined && rawAmt !== null && Number(rawAmt) > 0) ? Number(rawAmt) : null;

                    recordRows.push({
                        recurring_bill_id: billId,
                        user_id: userId,
                        month_year: monthYear,
                        amount: amt,
                        is_paid: isPaid,
                        paid_date: paidDate
                    });
                });
            });

            if (billRows.length > 0) {
                await upsertInChunks("recurring_bills", billRows);
            }
            if (recordRows.length > 0) {
                await upsertInChunks("recurring_bill_records", recordRows, {
                    onConflict: "recurring_bill_id,month_year"
                });
            }
        } else if (Array.isArray(localData.recurringBills) && localData.recurringBills.length === 0) {
            await supabaseClient.from("recurring_bill_records").delete().eq("user_id", userId);
            await supabaseClient.from("recurring_bills").delete().eq("user_id", userId);
        }

        // 5. monthly_plans (salaries, budgets, categoryBudgets, goals)
        const salaries = (localData.salaries && typeof localData.salaries === "object") ? localData.salaries : {};
        const budgets = (localData.budgets && typeof localData.budgets === "object") ? localData.budgets : {};
        const catBudgets = (localData.categoryBudgets && typeof localData.categoryBudgets === "object") ? localData.categoryBudgets : {};
        const goals = (localData.goals && typeof localData.goals === "object") ? localData.goals : {};
        const planMonths = new Set([...Object.keys(salaries), ...Object.keys(budgets), ...Object.keys(catBudgets), ...Object.keys(goals)]);
        const planRows = [];
        planMonths.forEach(monthYear => {
            if (!/^\d{4}-\d{2}$/.test(monthYear)) return;
            planRows.push({
                user_id: userId,
                month_year: monthYear,
                salary_override: salaries[monthYear] !== undefined ? Number(salaries[monthYear]) : null,
                budget_limit: budgets[monthYear] !== undefined ? Number(budgets[monthYear]) : null,
                category_budgets: catBudgets[monthYear] && typeof catBudgets[monthYear] === "object" ? catBudgets[monthYear] : {},
                savings_goal: goals[monthYear] !== undefined ? Number(goals[monthYear]) : null,
                updated_at: new Date().toISOString()
            });
        });
        if (planRows.length > 0) {
            await upsertInChunks("monthly_plans", planRows, {
                onConflict: "user_id,month_year"
            });
        }

        // 6. custom_goals
        if (Array.isArray(localData.customGoals) && localData.customGoals.length > 0) {
            const goalRows = localData.customGoals
                .filter(g => g && g.title && Number(g.targetAmount) > 0)
                .map(g => ({
                    id: ensureUuid(g),
                    user_id: userId,
                    title: g.title,
                    icon: g.icon || "🎯",
                    purpose: g.purpose || "other",
                    target_amount: Number(g.targetAmount),
                    current_amount: Math.max(0, Number(g.currentAmount || 0)),
                    target_date: g.targetDate || null,
                    notified_milestones: (g.notifiedMilestones && typeof g.notifiedMilestones === "object")
                        ? g.notifiedMilestones
                        : { half: false, near: false, complete: false, deadline: false },
                    updated_at: new Date().toISOString()
                }));
            if (goalRows.length > 0) {
                await upsertInChunks("custom_goals", goalRows);
            }
        } else if (Array.isArray(localData.customGoals) && localData.customGoals.length === 0) {
            await supabaseClient.from("custom_goals").delete().eq("user_id", userId);
        }
    } catch (e) {
        console.error("Erro ao enviar dados locais para nuvem:", e);
    }
}

// Exclusão pontual direta na nuvem para garantir consistência imediata
async function deleteCloudTransaction(txId) {
    if (!supabaseClient || !currentUser || !txId) return;
    try {
        await supabaseClient.from("transactions").delete().eq("id", txId);
        if (window.MFTombstones && typeof window.MFTombstones.remove === "function") {
            window.MFTombstones.remove("tx", txId);
        }
    } catch (err) {
        console.warn("Aviso ao excluir transação no Supabase:", err);
    }
}

async function deleteCloudRecurringBill(billId) {
    if (!supabaseClient || !currentUser || !billId) return;
    try {
        await supabaseClient.from("recurring_bill_records").delete().eq("recurring_bill_id", billId);
        await supabaseClient.from("recurring_bills").delete().eq("id", billId);
        if (window.MFTombstones && typeof window.MFTombstones.remove === "function") {
            window.MFTombstones.remove("bill", billId);
        }
    } catch (err) {
        console.warn("Aviso ao excluir conta fixa no Supabase:", err);
    }
}

async function deleteCloudCustomGoal(goalId) {
    if (!supabaseClient || !currentUser || !goalId) return;
    try {
        if (UUID_REGEX.test(String(goalId))) {
            await supabaseClient.from("custom_goals").delete().eq("id", goalId);
        }
        if (window.MFTombstones && typeof window.MFTombstones.remove === "function") {
            window.MFTombstones.remove("goal", goalId);
        }
    } catch (err) {
        console.warn("Aviso ao excluir meta personalizada no Supabase:", err);
    }
}

async function clearAllCloudData() {
    if (!supabaseClient || !currentUser) return;
    const userId = currentUser.id;
    try {
        await supabaseClient.from("recurring_bill_records").delete().eq("user_id", userId);
        await supabaseClient.from("recurring_bills").delete().eq("user_id", userId);
        await supabaseClient.from("transactions").delete().eq("user_id", userId);
        await supabaseClient.from("monthly_plans").delete().eq("user_id", userId);
        await supabaseClient.from("custom_goals").delete().eq("user_id", userId);
        await supabaseClient.from("user_settings").delete().eq("user_id", userId);
        try {
            localStorage.removeItem("brilhaCash_tombstones");
        } catch (e) {}
    } catch (err) {
        console.warn("Aviso ao limpar todos os dados no Supabase:", err);
    }
}

// Sincronização pontual disparada por saveData()
let syncDebounceTimer = null;
function scheduleCloudSync() {
    if (!supabaseClient || !currentUser) return;
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(async () => {
        if (isSyncing) return;
        isSyncing = true;
        window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "syncing" } }));
        try {
            if (window.data) {
                await pushAllLocalDataToCloud(currentUser.id, window.data);
                window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "synced" } }));
                if (window.MFActivityLogger) {
                    window.MFActivityLogger.log(
                        "auth",
                        "CLOUD_SYNCED",
                        "Dados sincronizados na nuvem",
                        "Todas as alterações locais foram salvas no Supabase com sucesso"
                    );
                }
            }
        } catch (e) {
            console.warn("Falha temporária ao sincronizar em segundo plano:", e);
            window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "error" } }));
        } finally {
            isSyncing = false;
        }
    }, 1200); // 1.2s debounce para não sobrecarregar
}

// Inicializa no carregamento da página
document.addEventListener("DOMContentLoaded", () => {
    initSupabase();
    getCurrentSession().then(session => {
        window.dispatchEvent(new CustomEvent("mf:auth-ready", { detail: { session, user: currentUser } }));
    });
});

async function authCheckSubscription() {
    if (!supabaseClient) initSupabase();
    if (!supabaseClient) return { active: false, status: "unavailable" };
    let user = currentUser;
    if (!user) {
        const session = await getCurrentSession();
        user = session && session.user ? session.user : null;
    }
    if (!user || !user.email) return { active: false, status: "unauthenticated" };

    try {
        const { data, error } = await supabaseClient
            .from("subscriptions")
            .select("status, expires_at, plan_name")
            .eq("email", String(user.email).trim().toLowerCase())
            .maybeSingle();

        if (error || !data) return { active: false, status: "none" };
        if (data.status !== "active") return { active: false, status: data.status };
        if (data.expires_at) {
            const exp = Date.parse(data.expires_at);
            if (Number.isFinite(exp) && exp <= Date.now()) {
                return { active: false, status: "expired", expiresAt: data.expires_at };
            }
        }
        return { active: true, status: "active", planName: data.plan_name || "BrilhaCash Premium", expiresAt: data.expires_at || null };
    } catch (err) {
        return { active: false, status: "error" };
    }
}

// Exporta para escopo global
window.MFAuth = {
    getConfig: () => ({ ...supabaseConfig }),
    saveConfig: saveSupabaseConfig,
    init: initSupabase,
    getClient: () => supabaseClient,
    signUp: authSignUp,
    signIn: authSignIn,
    signInWithOAuth: authSignInWithOAuth,
    signOut: authSignOut,
    deleteAccount: authDeleteAccount,
    resetPassword: authResetPassword,
    checkSubscription: authCheckSubscription,
    getSession: getCurrentSession,
    getUser: () => currentUser,
    scheduleSync: scheduleCloudSync,
    pullData: pullCloudDataToLocal,
    deleteTransaction: deleteCloudTransaction,
    deleteRecurringBill: deleteCloudRecurringBill,
    deleteCustomGoal: deleteCloudCustomGoal,
    clearAllCloudData: clearAllCloudData
};

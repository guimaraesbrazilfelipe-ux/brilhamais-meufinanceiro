/**
 * ==============================================================================
 * BRILHACASH - MODAL DE AUTENTICAÇÃO E PERFIL DO USUÁRIO
 * ==============================================================================
 * Injeta o componente modal de login/cadastro/configuração e o botão na topbar
 * ==============================================================================
 */

(function () {
    // 1. Injeta o HTML do Modal no final do body
    function injectAuthModalHtml() {
        if (document.getElementById("authModal")) return;

        const modalHtml = `
        <div id="authModal" class="auth-modal-backdrop hidden" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="authModalTitle">
            <div class="auth-modal-card">
                <button type="button" class="auth-modal-close" id="authModalCloseBtn" aria-label="Fechar janela">✕</button>

                <div class="auth-modal-header">
                    <h2 id="authModalTitle">Acesse sua conta</h2>
                    <p id="authModalSubtitle">Sincronize suas finanças e mantenha-se conectado neste aparelho.</p>
                </div>

                <!-- Abas: Entrar e Criar conta -->
                <div class="auth-tabs" role="tablist">
                    <button type="button" class="auth-tab active" data-auth-tab="signin" role="tab">Entrar</button>
                    <button type="button" class="auth-tab" data-auth-tab="signup" role="tab">Criar conta</button>
                </div>

                <div id="authAlertBox" class="auth-alert hidden"></div>

                <!-- Login Social (Google) para Entrar e Criar conta -->
                <div class="auth-oauth-group">
                    <button type="button" class="auth-oauth-btn auth-oauth-google" id="btnOAuthGoogle">
                        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
                            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"/>
                            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"/>
                            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"/>
                        </svg>
                        <span>Continuar com Google</span>
                    </button>
                </div>

                <div class="auth-divider" aria-hidden="true"><span>ou</span></div>

                <!-- Formulário de Login -->
                <form id="authSignInForm" class="auth-form" novalidate>
                    <div class="field">
                        <label for="authSignInEmail">E-mail</label>
                        <input type="email" id="authSignInEmail" placeholder="seu@email.com" required autocomplete="email">
                    </div>
                    <div class="field">
                        <div class="label-with-link">
                            <label for="authSignInPassword">Senha</label>
                            <button type="button" id="authForgotPwdBtn" class="auth-text-link">Esqueceu a senha?</button>
                        </div>
                        <input type="password" id="authSignInPassword" placeholder="Sua senha" required autocomplete="current-password">
                    </div>

                    <div class="auth-remember-row">
                        <label class="auth-checkbox-label" for="authSignInRemember">
                            <input type="checkbox" id="authSignInRemember" checked>
                            <span>Continuar logado neste dispositivo</span>
                        </label>
                    </div>

                    <div id="authTurnstileSignIn" class="auth-turnstile-wrap"></div>

                    <button type="submit" class="button button-primary auth-submit-btn" id="btnSubmitSignIn">
                        <span>Entrar</span>
                    </button>
                </form>

                <!-- Formulário de Cadastro -->
                <form id="authSignUpForm" class="auth-form hidden" novalidate>
                    <div class="field">
                        <label for="authSignUpEmail">E-mail</label>
                        <input type="email" id="authSignUpEmail" placeholder="seu@email.com" required autocomplete="email">
                    </div>
                    <div class="field">
                        <label for="authSignUpPassword">Criar senha</label>
                        <input type="password" id="authSignUpPassword" placeholder="Mín. 8 caracteres (letras e números)" required minlength="8" autocomplete="new-password">
                    </div>
                    <div class="field">
                        <label for="authSignUpPasswordConfirm">Confirmar senha</label>
                        <input type="password" id="authSignUpPasswordConfirm" placeholder="Repita sua senha" required minlength="8" autocomplete="new-password">
                    </div>

                    <div class="auth-remember-row">
                        <label class="auth-checkbox-label" for="authSignUpRemember">
                            <input type="checkbox" id="authSignUpRemember" checked>
                            <span>Lembrar e manter conectado neste dispositivo</span>
                        </label>
                    </div>

                    <div class="auth-remember-row auth-consent-row">
                        <label class="auth-checkbox-label" for="authSignUpConsent">
                            <input type="checkbox" id="authSignUpConsent" required>
                            <span>Li e concordo com a <a href="legal.html#privacidade" target="_blank" rel="noopener noreferrer" class="auth-legal-link">Política de Privacidade</a> e os <a href="legal.html#termos" target="_blank" rel="noopener noreferrer" class="auth-legal-link">Termos de Uso</a>.</span>
                        </label>
                    </div>

                    <div id="authTurnstileSignUp" class="auth-turnstile-wrap"></div>

                    <button type="submit" class="button button-primary auth-submit-btn" id="btnSubmitSignUp">
                        <span>Criar minha conta</span>
                    </button>
                    <p class="auth-footnote">Ao cadastrar, suas finanças locais serão vinculadas com isolamento seguro (RLS) e mantidas salvas neste dispositivo.</p>
                </form>

                <div class="auth-modal-footer">
                    <span class="auth-security-badge">🔒 Conexão Segura & Criptografia Ponta a Ponta</span>
                </div>
            </div>
        </div>
        `;

        document.body.insertAdjacentHTML("beforeend", modalHtml);
        setupAuthModalEvents();
    }

    // 2. Injeta o Botão/Perfil de Auth na Topbar
    function injectTopbarAuthElement() {
        const topbarActions = document.querySelector(".topbar-actions");
        if (!topbarActions || document.getElementById("topbarAuthContainer")) return;

        const authContainer = document.createElement("div");
        authContainer.id = "topbarAuthContainer";
        authContainer.className = "topbar-auth-container";

        authContainer.innerHTML = `
            <!-- Botão quando deslogado -->
            <button type="button" class="auth-trigger-btn" id="authTriggerBtn" title="Entrar ou criar conta para sincronizar na nuvem">
                <span class="auth-trigger-icon">☁️</span>
                <span class="auth-trigger-text">Entrar</span>
            </button>

            <!-- Dropdown quando logado -->
            <div class="user-profile-widget hidden" id="userProfileWidget">
                <button type="button" class="user-profile-btn" id="userProfileBtn" aria-expanded="false" aria-haspopup="menu">
                    <span class="user-avatar" id="userAvatarChar">U</span>
                    <span class="user-email-label" id="userEmailLabel">usuario@email.com</span>
                    <span class="sync-dot" id="syncStatusDot" title="Sincronizado com a nuvem"></span>
                    <span class="dropdown-arrow">▾</span>
                </button>
                <div class="user-profile-dropdown hidden" id="userProfileDropdown" role="menu">
                    <div class="user-dropdown-header">
                        <strong id="userDropdownEmail">usuario@email.com</strong>
                        <span class="user-status-text" id="userSyncStatusText">● Sincronizado</span>
                    </div>
                    <div class="user-dropdown-divider"></div>
                    <button type="button" class="user-dropdown-item" id="btnSyncNow">
                        <span>🔄 Sincronizar agora</span>
                    </button>
                    <a href="configuracoes.html" class="user-dropdown-item">
                        <span>⚙️ Configurações</span>
                    </a>
                    <div class="user-dropdown-divider"></div>
                    <button type="button" class="user-dropdown-item text-danger" id="btnLogout">
                        <span>🚪 Sair da conta</span>
                    </button>
                    <button type="button" class="user-dropdown-item text-danger" id="btnDeleteCloudAccount">
                        <span>🗑️ Excluir conta da nuvem</span>
                    </button>
                </div>
            </div>
        `;

        // Insere logo antes do botão de privacidade 👁️ ou no final
        const privacyBtn = topbarActions.querySelector(".privacy-btn");
        if (privacyBtn) {
            topbarActions.insertBefore(authContainer, privacyBtn);
        } else {
            topbarActions.appendChild(authContainer);
        }

        // Se já existe sessão persistente salva neste dispositivo, exibe o perfil imediatamente
        if (window.MFDevice) {
            const devSession = window.MFDevice.getDeviceSession();
            if (devSession && devSession.email) {
                const trigger = authContainer.querySelector("#authTriggerBtn");
                const widget = authContainer.querySelector("#userProfileWidget");
                if (trigger) trigger.classList.add("hidden");
                if (widget) {
                    widget.classList.remove("hidden");
                    const emailLabel = widget.querySelector("#userEmailLabel");
                    const dropdownEmail = widget.querySelector("#userDropdownEmail");
                    const avatarChar = widget.querySelector("#userAvatarChar");
                    if (emailLabel) emailLabel.textContent = devSession.email;
                    if (dropdownEmail) dropdownEmail.textContent = devSession.email;
                    if (avatarChar) avatarChar.textContent = devSession.email.charAt(0).toUpperCase();
                }
            }
        }

        setupTopbarEvents();
    }

    // 3. Gerenciamento de eventos do Modal
    function setupAuthModalEvents() {
        const modal = document.getElementById("authModal");
        const closeBtn = document.getElementById("authModalCloseBtn");
        const tabs = document.querySelectorAll(".auth-tab");
        const alertBox = document.getElementById("authAlertBox");

        const formSignIn = document.getElementById("authSignInForm");
        const formSignUp = document.getElementById("authSignUpForm");

        function showAlert(msg, isSuccess = false) {
            if (!alertBox) return;
            alertBox.textContent = msg;
            alertBox.className = `auth-alert ${isSuccess ? "alert-success" : "alert-error"}`;
            alertBox.classList.remove("hidden");
        }

        function clearAlert() {
            if (alertBox) alertBox.classList.add("hidden");
        }

        function switchTab(target) {
            tabs.forEach(t => t.classList.toggle("active", t.dataset.authTab === target));
            clearAlert();

            formSignIn.classList.toggle("hidden", target !== "signin");
            formSignUp.classList.toggle("hidden", target !== "signup");

            const title = document.getElementById("authModalTitle");
            const sub = document.getElementById("authModalSubtitle");

            if (target === "signin") {
                title.textContent = "Acesse sua conta";
                sub.textContent = "Sincronize suas finanças e mantenha-se conectado neste aparelho.";
            } else if (target === "signup") {
                title.textContent = "Criar conta gratuita";
                sub.textContent = "Cadastre-se para manter suas finanças salvas na nuvem com isolamento.";
            }
        }

        tabs.forEach(t => {
            t.addEventListener("click", () => switchTab(t.dataset.authTab));
        });

        // Fechar modal
        function closeModal() {
            modal.classList.add("hidden");
            modal.setAttribute("aria-hidden", "true");
            clearAlert();
        }

        if (closeBtn) closeBtn.addEventListener("click", closeModal);
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeModal();
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && !modal.classList.contains("hidden")) {
                closeModal();
            }
        });

        // Cloudflare Turnstile (Anti-Bot)
        const TURNSTILE_SITE_KEY = "0x4AAAAAAGdlfwAaUNmdEAHn";
        let turnstileSignInId = null;
        let turnstileSignUpId = null;
        let turnstileTokens = { signin: "", signup: "" };

        function renderTurnstileWidgets() {
            if (!window.turnstile || typeof window.turnstile.render !== "function") return;
            const elIn = document.getElementById("authTurnstileSignIn");
            const elUp = document.getElementById("authTurnstileSignUp");
            if (elIn && turnstileSignInId === null) {
                turnstileSignInId = window.turnstile.render(elIn, {
                    sitekey: TURNSTILE_SITE_KEY,
                    theme: "dark",
                    callback: (t) => { turnstileTokens.signin = t || ""; },
                    "expired-callback": () => { turnstileTokens.signin = ""; }
                });
            }
            if (elUp && turnstileSignUpId === null) {
                turnstileSignUpId = window.turnstile.render(elUp, {
                    sitekey: TURNSTILE_SITE_KEY,
                    theme: "dark",
                    callback: (t) => { turnstileTokens.signup = t || ""; },
                    "expired-callback": () => { turnstileTokens.signup = ""; }
                });
            }
        }

        function ensureTurnstileLoaded() {
            if (window.location.protocol === "file:") return;
            if (window.turnstile) {
                renderTurnstileWidgets();
                return;
            }
            if (!document.getElementById("cf-turnstile-script")) {
                const s = document.createElement("script");
                s.id = "cf-turnstile-script";
                s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
                s.async = true;
                s.defer = true;
                s.onload = renderTurnstileWidgets;
                document.head.appendChild(s);
            }
        }

        function getTurnstileToken(mode) {
            if (!window.turnstile) return "";
            const wid = mode === "signup" ? turnstileSignUpId : turnstileSignInId;
            if (wid !== null && typeof window.turnstile.getResponse === "function") {
                return window.turnstile.getResponse(wid) || turnstileTokens[mode] || "";
            }
            return turnstileTokens[mode] || "";
        }

        function resetTurnstileWidget(mode) {
            turnstileTokens[mode] = "";
            if (!window.turnstile || typeof window.turnstile.reset !== "function") return;
            const wid = mode === "signup" ? turnstileSignUpId : turnstileSignInId;
            if (wid !== null) {
                try { window.turnstile.reset(wid); } catch (e) {}
            }
        }

        ensureTurnstileLoaded();

        // Submit Sign In
        formSignIn.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearAlert();
            const email = document.getElementById("authSignInEmail").value;
            const pwd = document.getElementById("authSignInPassword").value;
            const remember = document.getElementById("authSignInRemember") ? document.getElementById("authSignInRemember").checked : true;
            const btn = document.getElementById("btnSubmitSignIn");

            if (!email || !pwd) {
                showAlert("Informe seu email e senha.");
                return;
            }

            const captchaToken = getTurnstileToken("signin");
            if (window.turnstile && turnstileSignInId !== null && !captchaToken) {
                showAlert("Complete a verificação de segurança abaixo antes de entrar.");
                return;
            }

            try {
                btn.disabled = true;
                btn.innerHTML = `<span class="auth-spinner"></span> Entrando...`;
                await window.MFAuth.signIn(email, pwd, remember, captchaToken || null);
                closeModal();
                if (typeof window.showToast === "function") {
                    window.showToast("Login realizado com sucesso!");
                }
            } catch (err) {
                console.warn("Falha de login:", err && err.message);
                const raw = String((err && err.message) || "");
                const msg = raw.includes("Invalid login credentials")
                    ? "Conta não encontrada ou senha incorreta. Para entrar, é preciso ter uma conta criada — verifique seus dados ou acesse 'Criar conta'."
                    : (raw.includes("Email not confirmed")
                        ? "E-mail não confirmado. Verifique sua caixa de entrada."
                        : (raw.includes("captcha")
                            ? "Verificação anti-bot expirada. Marque novamente e tente outra vez."
                            : (raw.includes("rate limit") || raw.includes("Too many")
                                ? "Muitas tentativas. Aguarde alguns instantes e tente novamente."
                                : "Não foi possível entrar na conta. Tente novamente.")));
                showAlert(msg);
            } finally {
                resetTurnstileWidget("signin");
                btn.disabled = false;
                btn.innerHTML = `<span>Entrar</span>`;
            }
        });

        // Submit Sign Up
        formSignUp.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearAlert();
            const email = document.getElementById("authSignUpEmail").value;
            const pwd = document.getElementById("authSignUpPassword").value;
            const pwdConfirm = document.getElementById("authSignUpPasswordConfirm").value;
            const remember = document.getElementById("authSignUpRemember") ? document.getElementById("authSignUpRemember").checked : true;
            const consentEl = document.getElementById("authSignUpConsent");
            const btn = document.getElementById("btnSubmitSignUp");

            if (!email || !pwd) {
                showAlert("Preencha todos os campos.");
                return;
            }

            if (consentEl && !consentEl.checked) {
                showAlert("Para criar sua conta, concorde com a Política de Privacidade e os Termos de Uso.");
                consentEl.focus();
                return;
            }

            if (pwd.length < 8 || !/[a-zA-Z]/.test(pwd) || !/[0-9]/.test(pwd)) {
                showAlert("A senha deve ter pelo menos 8 caracteres, incluindo letras e números.");
                return;
            }

            if (["12345678", "123456789", "password1", "qwerty123"].includes(pwd.toLowerCase())) {
                showAlert("Escolha uma senha mais segura.");
                return;
            }

            if (pwd !== pwdConfirm) {
                showAlert("As senhas digitadas não coincidem.");
                return;
            }

            const captchaToken = getTurnstileToken("signup");
            if (window.turnstile && turnstileSignUpId !== null && !captchaToken) {
                showAlert("Complete a verificação de segurança abaixo antes de cadastrar.");
                return;
            }

            try {
                btn.disabled = true;
                btn.innerHTML = `<span class="auth-spinner"></span> Cadastrando...`;
                const res = await window.MFAuth.signUp(email, pwd, remember, captchaToken || null);
                
                if (res.session) {
                    closeModal();
                    if (typeof window.showToast === "function") {
                        window.showToast("Conta criada e sincronizada com sucesso!");
                    }
                } else {
                    // Sem necessidade de confirmação por email: efetua login direto automático
                    try {
                        await window.MFAuth.signIn(email, pwd, remember);
                        closeModal();
                        if (typeof window.showToast === "function") {
                            window.showToast("Conta criada e sincronizada com sucesso!");
                        }
                    } catch (signInErr) {
                        showAlert("Conta criada com sucesso! Faça login com seu email e senha.", true);
                        formSignUp.reset();
                        setTimeout(() => switchTab("signin"), 1200);
                    }
                }
            } catch (err) {
                console.warn("Falha no cadastro:", err && err.message);
                const raw = String((err && err.message) || "");
                const msg = raw.includes("rate limit") || raw.includes("Too many")
                    ? "Muitas tentativas. Aguarde alguns instantes e tente novamente."
                    : "Não foi possível concluir o cadastro. Verifique os dados ou tente entrar na sua conta.";
                showAlert(msg);
            } finally {
                resetTurnstileWidget("signup");
                btn.disabled = false;
                btn.innerHTML = `<span>Criar minha conta</span>`;
            }
        });

        // Login Social (Google)
        async function handleOAuthClick(provider, btnEl) {
            clearAlert();
            const isSignUpActive = formSignUp && !formSignUp.classList.contains("hidden");
            const consentEl = document.getElementById("authSignUpConsent");
            if (isSignUpActive && consentEl && !consentEl.checked) {
                showAlert("Para criar sua conta, concorde com a Política de Privacidade e os Termos de Uso.");
                consentEl.focus();
                return;
            }
            if (!window.MFAuth || typeof window.MFAuth.signInWithOAuth !== "function") {
                showAlert("Serviço de autenticação indisponível no momento.");
                return;
            }
            const originalHtml = btnEl ? btnEl.innerHTML : "";
            try {
                if (btnEl) {
                    btnEl.disabled = true;
                    btnEl.innerHTML = `<span class="auth-spinner"></span> Conectando...`;
                }
                await window.MFAuth.signInWithOAuth(provider, isSignUpActive ? "signup" : "signin");
            } catch (err) {
                console.warn("Falha OAuth:", err && err.message);
                const raw = String((err && err.message) || "").toLowerCase();
                let msg = "Não foi possível conectar com o Google. Tente novamente.";
                if (raw.includes("provider") || raw.includes("unsupported") || raw.includes("not enabled")) {
                    msg = "Login com Google ainda não está ativado no painel do Supabase. Use e-mail e senha.";
                } else if (raw.includes("supabase") || raw.includes("sdk") || raw.includes("configurado")) {
                    msg = "Conexão com o servidor ainda está carregando ou em cache antigo. Recarregue com Ctrl+F5.";
                } else if (raw.includes("redirect")) {
                    msg = "URL do site não autorizada em Redirect URLs no painel do Supabase.";
                }
                showAlert(msg);
                if (btnEl) {
                    btnEl.disabled = false;
                    btnEl.innerHTML = originalHtml;
                }
            }
        }

        const btnOAuthGoogle = document.getElementById("btnOAuthGoogle");
        if (btnOAuthGoogle) btnOAuthGoogle.addEventListener("click", () => handleOAuthClick("google", btnOAuthGoogle));

        // Esqueci a senha (com cooldown de 60s contra disparo repetido)
        const forgotBtn = document.getElementById("authForgotPwdBtn");
        let lastResetAt = 0;
        if (forgotBtn) {
            forgotBtn.addEventListener("click", async () => {
                const now = Date.now();
                if (now - lastResetAt < 60000) {
                    const secs = Math.ceil((60000 - (now - lastResetAt)) / 1000);
                    showAlert(`Aguarde ${secs}s antes de solicitar outro e-mail de recuperação.`);
                    return;
                }
                const email = document.getElementById("authSignInEmail").value.trim();
                if (!email) {
                    showAlert("Digite seu e-mail no campo acima para recuperar a senha.");
                    return;
                }
                try {
                    await window.MFAuth.resetPassword(email);
                    lastResetAt = Date.now();
                    showAlert("Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação.", true);
                } catch (err) {
                    console.warn("Falha reset senha:", err && err.message);
                    showAlert("Não foi possível solicitar a recuperação agora. Tente novamente.");
                }
            });
        }
    }

    // 4. Gerenciamento da Topbar e Dropdown
    function setupTopbarEvents() {
        const triggerBtn = document.getElementById("authTriggerBtn");
        const profileBtn = document.getElementById("userProfileBtn");
        const dropdown = document.getElementById("userProfileDropdown");
        const btnLogout = document.getElementById("btnLogout");
        const btnSyncNow = document.getElementById("btnSyncNow");

        if (triggerBtn) {
            triggerBtn.addEventListener("click", () => {
                const modal = document.getElementById("authModal");
                if (modal) {
                    modal.classList.remove("hidden");
                    modal.setAttribute("aria-hidden", "false");
                }
            });
        }

        if (profileBtn && dropdown) {
            profileBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                const isOpen = !dropdown.classList.contains("hidden");
                dropdown.classList.toggle("hidden", isOpen);
                profileBtn.setAttribute("aria-expanded", String(!isOpen));
            });

            document.addEventListener("click", (e) => {
                if (!profileBtn.contains(e.target) && !dropdown.contains(e.target)) {
                    dropdown.classList.add("hidden");
                    profileBtn.setAttribute("aria-expanded", "false");
                }
            });
        }

        if (btnLogout) {
            btnLogout.addEventListener("click", async () => {
                dropdown.classList.add("hidden");
                if (profileBtn) profileBtn.setAttribute("aria-expanded", "false");
                try {
                    if (window.MFAuth) {
                        await window.MFAuth.signOut();
                    }
                    updateAuthUi(null, null);
                    updateSyncDot("offline");
                    if (typeof window.showToast === "function") {
                        window.showToast("Você saiu da conta.");
                    }
                } catch (err) {
                    if (typeof window.showToast === "function") {
                        window.showToast("Erro ao sair da conta. Tente novamente.");
                    }
                }
            });
        }

        if (btnSyncNow) {
            btnSyncNow.addEventListener("click", async () => {
                dropdown.classList.add("hidden");
                if (profileBtn) profileBtn.setAttribute("aria-expanded", "false");
                if (!window.MFAuth) return;
                window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "syncing" } }));
                try {
                    await window.MFAuth.pullData();
                    window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "synced" } }));
                    if (typeof window.showToast === "function") {
                        window.showToast("Dados sincronizados com a nuvem!");
                    }
                } catch (err) {
                    window.dispatchEvent(new CustomEvent("mf:sync-status", { detail: { status: "error" } }));
                    if (typeof window.showToast === "function") {
                        window.showToast((err && err.message) ? err.message : "Falha ao sincronizar com a nuvem.");
                    }
                }
            });
        }

        const btnDeleteCloudAccount = document.getElementById("btnDeleteCloudAccount");
        if (btnDeleteCloudAccount) {
            btnDeleteCloudAccount.addEventListener("click", async () => {
                dropdown.classList.add("hidden");
                if (profileBtn) profileBtn.setAttribute("aria-expanded", "false");
                if (!window.MFAuth || typeof window.MFAuth.deleteAccount !== "function") {
                    if (typeof window.showToast === "function") {
                        window.showToast("Serviço de conta indisponível no momento.", "error");
                    }
                    return;
                }

                const askConfirm = (title, message, confirmLabel) => {
                    if (typeof window.showConfirmDialog === "function") {
                        return window.showConfirmDialog({ title, message, confirmLabel, cancelLabel: "Cancelar", danger: true });
                    }
                    return Promise.resolve(window.confirm(message));
                };

                const firstConfirm = await askConfirm(
                    "Excluir conta da nuvem?",
                    "ATENÇÃO: Isso excluirá permanentemente sua conta na nuvem e TODOS os seus dados sincronizados (lançamentos, metas e configurações). Seus dados locais neste navegador não serão apagados automaticamente.",
                    "Continuar"
                );
                if (!firstConfirm) return;

                await new Promise(r => setTimeout(r, 60));

                const secondConfirm = await askConfirm(
                    "Confirmação final",
                    "Esta ação é irreversível. Tem certeza absoluta que deseja excluir sua conta da nuvem?",
                    "Excluir definitivamente"
                );
                if (!secondConfirm) return;

                btnDeleteCloudAccount.disabled = true;
                try {
                    await window.MFAuth.deleteAccount();
                    if (typeof window.showToast === "function") {
                        window.showToast("Conta da nuvem excluída com sucesso.");
                    }
                } catch (err) {
                    if (typeof window.showToast === "function") {
                        window.showToast(
                            (err && err.message) ? err.message : "Erro ao excluir conta da nuvem.",
                            "error"
                        );
                    }
                } finally {
                    btnDeleteCloudAccount.disabled = false;
                }
            });
        }
    }

    // 5. Atualiza a UI quando a sessão muda
    function updateAuthUi(session, user) {
        const triggerBtn = document.getElementById("authTriggerBtn");
        const profileWidget = document.getElementById("userProfileWidget");
        const emailLabel = document.getElementById("userEmailLabel");
        const dropdownEmail = document.getElementById("userDropdownEmail");
        const avatarChar = document.getElementById("userAvatarChar");

        if (session && user) {
            if (triggerBtn) triggerBtn.classList.add("hidden");
            if (profileWidget) profileWidget.classList.remove("hidden");

            const email = user.email || "Usuário";
            if (emailLabel) emailLabel.textContent = email;
            if (dropdownEmail) dropdownEmail.textContent = email;
            if (avatarChar) avatarChar.textContent = email.charAt(0).toUpperCase();
        } else {
            if (triggerBtn) triggerBtn.classList.remove("hidden");
            if (profileWidget) profileWidget.classList.add("hidden");
        }
    }

    // 6. Atualiza dot de status de sincronização
    function updateSyncDot(status) {
        const dot = document.getElementById("syncStatusDot");
        const statusText = document.getElementById("userSyncStatusText");
        if (!dot) return;

        dot.className = `sync-dot sync-${status}`;
        if (statusText) {
            if (status === "syncing") statusText.textContent = "⏳ Sincronizando...";
            else if (status === "synced") statusText.textContent = "● Sincronizado";
            else if (status === "error") statusText.textContent = "⚠️ Falha ao sincronizar";
            else statusText.textContent = "○ Modo local";
        }
    }

    // 7. Listeners de eventos customizados
    window.addEventListener("mf:auth-ready", (e) => {
        updateAuthUi(e.detail.session, e.detail.user);
    });

    window.addEventListener("mf:auth-change", (e) => {
        updateAuthUi(e.detail.session, e.detail.user);
    });

    window.addEventListener("mf:sync-status", (e) => {
        updateSyncDot(e.detail.status);
    });

    window.addEventListener("mf:auth-requires-signup", (e) => {
        updateAuthUi(null, null);
        updateSyncDot("offline");
        const modal = document.getElementById("authModal");
        const signupTab = document.querySelector('.auth-tab[data-auth-tab="signup"]');
        if (signupTab) signupTab.click();
        const emailInput = document.getElementById("authSignUpEmail");
        if (emailInput && e.detail && e.detail.email) {
            emailInput.value = e.detail.email;
        }
        const alertBox = document.getElementById("authAlertBox");
        if (alertBox) {
            alertBox.textContent = "Nenhuma conta encontrada para este Google. Para entrar, crie uma conta primeiro.";
            alertBox.className = "auth-alert alert-error";
            alertBox.classList.remove("hidden");
        }
        if (modal) {
            modal.classList.remove("hidden");
            modal.setAttribute("aria-hidden", "false");
        }
    });

    // Injeção ao carregar o DOM
    document.addEventListener("DOMContentLoaded", () => {
        injectAuthModalHtml();
        injectTopbarAuthElement();
        if (window.MFDevice && window.MFDevice.getDeviceSession()) {
            const devSession = window.MFDevice.getDeviceSession();
            updateAuthUi({ user: { id: devSession.userId, email: devSession.email } }, { id: devSession.userId, email: devSession.email });
        }
        if (window.MFAuth) {
            window.MFAuth.getSession().then(s => {
                updateAuthUi(s, window.MFAuth.getUser());
                if (!s) updateSyncDot("offline");
            });
        }
    });

    // Fallback caso script execute após DOMContentLoaded
    if (document.readyState === "interactive" || document.readyState === "complete") {
        injectAuthModalHtml();
        injectTopbarAuthElement();
        if (window.MFDevice && window.MFDevice.getDeviceSession()) {
            const devSession = window.MFDevice.getDeviceSession();
            updateAuthUi({ user: { id: devSession.userId, email: devSession.email } }, { id: devSession.userId, email: devSession.email });
        }
    }
})();

/**
 * ==============================================================================
 * BRILHACASH - CONFIGURAÇÃO COMERCIAL & PAYWALL (KIWIFY)
 * ==============================================================================
 * Quando cadastrar seu produto na Kiwify e rodar a tabela `subscriptions` no
 * Supabase:
 *   1. Cole seu link de checkout em KIWIFY_CHECKOUT_URL (ex: "https://pay.kiwify.com.br/SEU_ID")
 *   2. Altere PAYWALL_ENABLED para true
 * ==============================================================================
 */
(function () {
    const CONFIG = {
        PAYWALL_ENABLED: false,
        KIWIFY_CHECKOUT_URL: "",
        PRICE_DISPLAY: "R$ 19,90",
        SUPPORT_EMAIL: "suporte@brilhacash.com.br"
    };

    window.MFCommercialConfig = Object.freeze({ ...CONFIG });

    function isCheckoutConfigured() {
        return /^https:\/\/(pay\.kiwify\.com\.br|kiwify\.app)\//i.test(CONFIG.KIWIFY_CHECKOUT_URL || "");
    }

    function openCheckout() {
        if (isCheckoutConfigured()) {
            window.open(CONFIG.KIWIFY_CHECKOUT_URL, "_blank", "noopener,noreferrer");
            return true;
        }
        if (typeof window.showToast === "function") {
            window.showToast("Configure KIWIFY_CHECKOUT_URL em js/commercial-config.js antes de publicar.", "error");
        }
        return false;
    }

    function removePaywallOverlay() {
        const existing = document.getElementById("pbPaywallOverlay");
        if (existing) existing.remove();
        document.body.classList.remove("pb-paywall-locked");
    }

    function showPaywallOverlay(reason) {
        if (document.getElementById("pbPaywallOverlay")) return;
        const overlay = document.createElement("div");
        overlay.id = "pbPaywallOverlay";
        overlay.className = "pb-paywall-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "pbPaywallTitle");

        const isLoggedOut = reason === "unauthenticated";
        const subtitle = isLoggedOut
            ? "Entre com a mesma conta usada na compra ou libere seu acesso agora."
            : "Sua conta ainda não possui uma licença ativa do BrilhaCash.";

        overlay.innerHTML = `
            <div class="pb-paywall-card">
                <div class="pb-paywall-badge">Acesso Exclusivo</div>
                <h2 id="pbPaywallTitle" class="pb-paywall-title">BrilhaCash Private</h2>
                <p class="pb-paywall-sub"></p>
                <div class="pb-paywall-price">
                    <span class="pb-paywall-currency">R$</span>
                    <span class="pb-paywall-amount">19,90</span>
                </div>
                <div class="pb-paywall-actions">
                    <button type="button" class="button button-primary pb-paywall-buy" id="pbPaywallBuyBtn">
                        Liberar acesso na Kiwify
                    </button>
                    <button type="button" class="button button-secondary pb-paywall-login" id="pbPaywallLoginBtn">
                        ${isLoggedOut ? "Já comprei — Entrar" : "Verificar pagamento / Trocar conta"}
                    </button>
                </div>
                <a href="vendas.html" class="pb-paywall-link">Conhecer detalhes e garantia de 7 dias</a>
            </div>
        `;
        overlay.querySelector(".pb-paywall-sub").textContent = subtitle;

        document.body.appendChild(overlay);
        document.body.classList.add("pb-paywall-locked");

        const buyBtn = overlay.querySelector("#pbPaywallBuyBtn");
        const loginBtn = overlay.querySelector("#pbPaywallLoginBtn");
        if (buyBtn) buyBtn.addEventListener("click", openCheckout);
        if (loginBtn) {
            loginBtn.addEventListener("click", async () => {
                if (isLoggedOut) {
                    const trigger = document.getElementById("authTriggerBtn");
                    if (trigger) trigger.click();
                } else {
                    await verifyAccess();
                }
            });
        }
    }

    async function verifyAccess() {
        if (!CONFIG.PAYWALL_ENABLED) {
            removePaywallOverlay();
            return { allowed: true, reason: "paywall_disabled" };
        }
        if (!window.MFAuth || typeof window.MFAuth.checkSubscription !== "function") {
            return { allowed: false, reason: "auth_unavailable" };
        }
        const sub = await window.MFAuth.checkSubscription();
        if (sub && sub.active) {
            removePaywallOverlay();
            return { allowed: true, reason: "active", subscription: sub };
        }
        showPaywallOverlay((sub && sub.status) || "inactive");
        return { allowed: false, reason: (sub && sub.status) || "inactive" };
    }

    window.MFCommercial = {
        verifyAccess,
        openCheckout,
        isCheckoutConfigured
    };

    if (CONFIG.PAYWALL_ENABLED) {
        window.addEventListener("mf:auth-ready", () => { verifyAccess(); });
        window.addEventListener("mf:auth-change", () => { verifyAccess(); });
        document.addEventListener("DOMContentLoaded", () => { verifyAccess(); });
    }
})();

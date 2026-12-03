document.addEventListener("DOMContentLoaded", () => {
    const alertBox = document.getElementById("vendasAlert");
    const buttons = document.querySelectorAll("[data-kiwify-checkout]");

    function showNotice(msg) {
        if (!alertBox) return;
        alertBox.textContent = msg;
        alertBox.classList.remove("hidden");
    }

    buttons.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            const cfg = window.MFCommercialConfig || {};
            const url = String(cfg.KIWIFY_CHECKOUT_URL || "").trim();
            if (/^https:\/\/(pay\.kiwify\.com\.br|kiwify\.app)\//i.test(url)) {
                window.open(url, "_blank", "noopener,noreferrer");
                return;
            }
            showNotice("Link da Kiwify ainda não configurado: cole sua URL em js/commercial-config.js (KIWIFY_CHECKOUT_URL).");
        });
    });
});

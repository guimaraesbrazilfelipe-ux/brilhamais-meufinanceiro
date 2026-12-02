"use strict";

/**
 * BrilhaCash — Micro-interações & Animação do Anel de Economia ("Private Banking Noite")
 */
(function () {
    function syncSavingsRing() {
        const rateEl = document.getElementById("savingsRate");
        const ringEl = document.getElementById("pbSavingsRingFill");
        if (!rateEl || !ringEl) return;

        const raw = (rateEl.textContent || "0").replace(/[^\d,.-]/g, "").replace(",", ".");
        const pct = Math.max(0, Math.min(100, parseFloat(raw) || 0));
        const r = 16;
        const circumference = 2 * Math.PI * r;
        ringEl.style.strokeDasharray = `${circumference}`;
        ringEl.style.strokeDashoffset = `${circumference * (1 - pct / 100)}`;
    }

    document.addEventListener("DOMContentLoaded", () => {
        setTimeout(syncSavingsRing, 120);
        const rateEl = document.getElementById("savingsRate");
        if (rateEl && typeof MutationObserver === "function") {
            const obs = new MutationObserver(syncSavingsRing);
            obs.observe(rateEl, { childList: true, characterData: true, subtree: true });
        }
    });
})();

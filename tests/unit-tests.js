/**
 * BrilhaCash — Suíte de Testes Unitários (executada via Edge Headless)
 */
(() => {
    const results = [];
    function test(name, fn) {
        try {
            fn();
            results.push({ name, pass: true });
        } catch (err) {
            results.push({ name, pass: false, error: err && err.message ? err.message : String(err) });
        }
    }
    function assertEqual(actual, expected, msg) {
        if (actual !== expected) {
            throw new Error(`${msg || "Assertion failed"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
        }
    }
    function assertTrue(cond, msg) {
        if (!cond) throw new Error(msg || "Expected truthy value");
    }

    test("js/shell.js montou sidebar com link ativo", () => {
        const links = document.querySelectorAll("#appSidebarMount .nav-link");
        assertTrue(links.length >= 9, "Deveria renderizar links de navegação");
        const active = document.querySelector("#appSidebarMount .nav-link.active");
        assertTrue(!!active, "Deveria marcar link ativo");
    });

    test("suggestCategoryFromText identifica categorias corretamente", () => {
        assertEqual(suggestCategoryFromText("Compra no supermercado"), "Alimentação");
        assertEqual(suggestCategoryFromText("Assinatura Netflix"), "Assinaturas");
        assertEqual(suggestCategoryFromText("Corrida Uber centro"), "Transporte");
    });

    test("escapeHTML previne XSS em texto", () => {
        const escaped = escapeHTML('<img src=x onerror="alert(1)">');
        assertTrue(!escaped.includes("<") && !escaped.includes(">"), "Não pode conter < ou >");
    });

    test("sumTransactions soma receitas e despesas e ignora transferências", () => {
        const txs = [
            { type: "receita", amount: 1500, category: "Salário" },
            { type: "receita", amount: 500, category: "Transferência entre carteiras" },
            { type: "despesa", amount: 200, category: "Alimentação" },
            { type: "despesa", amount: 500, category: "Transferência entre carteiras" },
            { type: "despesa", amount: 50.5, category: "Outros" }
        ];
        assertEqual(sumTransactions(txs, "receita"), 1500);
        assertEqual(sumTransactions(txs, "despesa"), 250.5);
    });

    test("getBillAmount respeita contas fixas e overrides mensais", () => {
        const fixed = { amount: 120, isVariable: false, monthlyAmounts: {} };
        const variable = { amount: 120, isVariable: true, monthlyAmounts: { "2026-12": 185.75 } };
        assertEqual(getBillAmount(fixed, "2026-12"), 120);
        assertEqual(getBillAmount(variable, "2026-12"), 185.75);
        assertEqual(getBillAmount(variable, "2026-11"), 120);
    });

    test("MFTombstones gerencia txs, bills e goals", () => {
        const before = MFTombstones.get();
        MFTombstones.add("goal", "test-goal-id-1");
        const afterAdd = MFTombstones.get();
        assertTrue(afterAdd.goals.includes("test-goal-id-1"), "Deveria incluir goal tombstone");
        MFTombstones.remove("goal", "test-goal-id-1");
        const afterRem = MFTombstones.get();
        assertTrue(!afterRem.goals.includes("test-goal-id-1"), "Deveria remover goal tombstone");
        assertTrue(Array.isArray(before.txs) && Array.isArray(before.bills), "Estrutura de tombstones íntegra");
    });

    test("estimateLocalStorageBytes e MFAuth APIs existem", () => {
        assertTrue(typeof estimateLocalStorageBytes === "function", "estimateLocalStorageBytes ausente");
        assertTrue(estimateLocalStorageBytes() >= 0, "Estimativa de bytes inválida");
        assertTrue(window.MFAuth && typeof window.MFAuth.deleteAccount === "function", "MFAuth.deleteAccount ausente");
        assertTrue(window.MFAuth && typeof window.MFAuth.deleteCustomGoal === "function", "MFAuth.deleteCustomGoal ausente");
        assertTrue(typeof window.showConfirmDialog === "function", "window.showConfirmDialog ausente");
        assertTrue(window.MFNotifications && typeof window.MFNotifications.getPreferences === "function", "MFNotifications ausente");
        assertTrue(window.MFAchievements && typeof window.MFAchievements.check === "function", "MFAchievements ausente");
        assertTrue(window.MFSecurity && typeof window.MFSecurity.isLockEnabled === "function", "MFSecurity ausente");
    });

    test("addMonthsToISO avança meses sem estourar fim de mês", () => {
        assertEqual(addMonthsToISO("2026-01-31", 1), "2026-02-28");
        assertEqual(addMonthsToISO("2026-11-15", 2), "2027-01-15");
    });

    test("getWalletInfo e mobileBottomNav existem", () => {
        assertEqual(getWalletInfo("cartao").icon, "💳");
        assertEqual(getWalletInfo("inexistente").id, "conta");
        const bNav = document.getElementById("mobileBottomNav");
        assertTrue(!!bNav, "mobileBottomNav ausente");
        assertEqual(bNav.querySelectorAll(".mobile-bottom-link").length, 5);
        assertTrue(!!document.getElementById("walletBalancesSection"), "walletBalancesSection ausente em index.html");
    });

    test("sanitizeSameOriginReturnUrl bloqueia Open Redirect e javascript:", () => {
        assertTrue(typeof window.sanitizeSameOriginReturnUrl === "function", "sanitizeSameOriginReturnUrl ausente");
        assertEqual(window.sanitizeSameOriginReturnUrl("https://evil.com/phishing"), null);
        assertEqual(window.sanitizeSameOriginReturnUrl("//evil.com/phishing"), null);
        assertEqual(window.sanitizeSameOriginReturnUrl("javascript:alert(1)"), null);
        assertEqual(window.sanitizeSameOriginReturnUrl("data:text/html,<script>1</script>"), null);
        assertTrue(!!window.sanitizeSameOriginReturnUrl("lancamentos.html"), "Deveria permitir caminho relativo local");
    });

    const failed = results.filter(r => !r.pass);
    return JSON.stringify({
        total: results.length,
        passed: results.length - failed.length,
        failed: failed.length,
        results
    });
})();

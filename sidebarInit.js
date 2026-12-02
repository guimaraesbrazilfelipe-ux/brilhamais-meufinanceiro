try {
    if (localStorage.getItem("brilhaCash_sidebarCollapsed") === "true" || localStorage.getItem("meuFinanceiro_sidebarCollapsed") === "true") {
        document.documentElement.classList.add("sidebar-collapsed");
    }
} catch (e) {}

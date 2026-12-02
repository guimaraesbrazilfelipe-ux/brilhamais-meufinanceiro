"use strict";

/**
 * BrilhaCash — Componente único da barra lateral (Sidebar Shell)
 * Elimina a duplicação do menu em todas as páginas HTML e aplica a classe .active automaticamente.
 */
(function () {
    const mount = document.getElementById("appSidebarMount");
    if (!mount) return;

    const rawPath = (window.location.pathname || "").toLowerCase();
    const file = rawPath.split("/").pop() || "index.html";
    const normalized = file === "" ? "index.html" : (file.endsWith(".html") ? file : `${file}.html`);

    const NAV_ITEMS = [
        {
            href: "index.html",
            label: "Visão geral",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>'
        },
        {
            href: "lancamentos.html",
            label: "Novo lançamento",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>'
        },
        {
            href: "contas-fixas.html",
            label: "Contas fixas",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>'
        },
        {
            href: "agenda.html",
            label: "Agenda",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/></svg>'
        },
        {
            href: "relatorios.html",
            label: "Relatórios",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg>'
        },
        {
            href: "historico.html",
            label: "Histórico",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>'
        },
        {
            href: "planejamento.html",
            label: "Planejamento",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'
        },
        {
            href: "conquistas.html",
            label: "Conquistas",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'
        },
        {
            href: "configuracoes.html",
            label: "Configurações",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>'
        },
        {
            href: "index.html?tutorial=true",
            label: "Como usar",
            extraClass: "nav-link-tutorial",
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>'
        }
    ];

    const navHtml = NAV_ITEMS.map((item) => {
        const isActive = !item.extraClass && normalized === item.href;
        const cls = ["nav-link", item.extraClass || "", isActive ? "active" : ""].filter(Boolean).join(" ");
        return `<a href="${item.href}" class="${cls}" data-tooltip="${item.label}"><span class="nav-icon">${item.icon}</span><span class="nav-label">${item.label}</span></a>`;
    }).join("");

    mount.innerHTML = `
        <div class="sidebar-header">
            <a href="index.html" class="brand">
                <span class="brand-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg>
                </span>
                <span class="brand-text">Brilha<span class="brand-accent">Cash</span></span>
            </a>
            <button type="button" class="sidebar-toggle-btn header-toggle-btn" id="headerSidebarToggleBtn" aria-label="Minimizar menu lateral" title="Minimizar menu lateral (Ctrl+B)">
                <span class="sidebar-toggle-lines" aria-hidden="true">
                    <span class="line line-1"></span>
                    <span class="line line-2"></span>
                    <span class="line line-3"></span>
                </span>
            </button>
            <button type="button" class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Abrir menu de navegação" aria-expanded="false" aria-controls="mobileMenuDrawer">
                <span class="hamburger-icon" aria-hidden="true">
                    <span></span>
                    <span></span>
                    <span></span>
                </span>
                <span class="mobile-menu-text">Menu</span>
            </button>
        </div>
        <p class="menu-label">MENU PRINCIPAL</p>
        <nav class="navigation desktop-navigation">
            ${navHtml}
        </nav>
        <div class="sidebar-bottom">
            <button type="button" class="sidebar-toggle-btn bottom-toggle-btn" id="sidebarToggleBtn" aria-label="Minimizar menu lateral" title="Minimizar menu lateral (Ctrl+B)">
                <span class="toggle-icon-wrap" aria-hidden="true">
                    <svg class="icon-collapse" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                    <svg class="icon-expand" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                </span>
                <span class="toggle-label">Recolher menu</span>
            </button>
            <p class="sidebar-footer">SEU DINHEIRO, SUAS REGRAS.</p>
        </div>
    `;

    // Barra de navegação inferior fixa exclusiva para mobile (<= 768px)
    if (!document.getElementById("mobileBottomNav")) {
        const bottomItems = [
            { href: "index.html", label: "Início", icon: NAV_ITEMS[0].icon },
            { href: "contas-fixas.html", label: "Contas", icon: NAV_ITEMS[2].icon },
            { href: "lancamentos.html", label: "Novo lançamento", isFab: true, icon: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>' },
            { href: "agenda.html", label: "Agenda", icon: NAV_ITEMS[3].icon },
            { href: "planejamento.html", label: "Planos", icon: NAV_ITEMS[6].icon }
        ];
        const bNav = document.createElement("nav");
        bNav.id = "mobileBottomNav";
        bNav.className = "mobile-bottom-nav";
        bNav.setAttribute("aria-label", "Navegação rápida mobile");
        bNav.innerHTML = bottomItems.map((it) => {
            const activeCls = normalized === it.href ? " active" : "";
            const fabCls = it.isFab ? " is-fab" : "";
            return `<a href="${it.href}" class="mobile-bottom-link${activeCls}${fabCls}" aria-label="${it.label}"><span class="mobile-bottom-icon" aria-hidden="true">${it.icon}</span><span class="mobile-bottom-label">${it.label}</span></a>`;
        }).join("");
        document.body.appendChild(bNav);
    }
})();

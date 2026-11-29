(() => {
    const styleId = 'kixuz-nav-unified-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            header {
                position: sticky !important;
                top: 0 !important;
                z-index: 1000 !important;
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                flex-wrap: nowrap !important;
                gap: 10px !important;
                padding: 10px 22px !important;
                height: 60px !important;
                background: rgba(21, 10, 36, 0.94) !important;
                backdrop-filter: blur(12px) !important;
                border-bottom: 1px solid rgba(108, 60, 224, 0.35) !important;
                box-shadow: none !important;
                transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), background 0.25s !important;
            }
            html[data-theme="light"] header {
                background: rgba(244, 241, 250, 0.95) !important;
                border-bottom: 1px solid rgba(108, 60, 224, 0.22) !important;
            }
            header.kixuz-header-hidden {
                transform: translateY(-105%) !important;
            }
            header .brand, header .logo {
                display: inline-flex !important;
                align-items: center !important;
                flex-shrink: 0 !important;
                text-decoration: none !important;
            }
            header .nav-links {
                display: flex !important;
                align-items: center !important;
                gap: 6px !important;
                flex-wrap: nowrap !important;
                flex-shrink: 0 !important;
            }
            header .nav-links a {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                gap: 6px !important;
                height: 36px !important;
                padding: 0 11px !important;
                border-radius: 10px !important;
                font-family: 'Space Grotesk', sans-serif !important;
                font-weight: 600 !important;
                font-size: 13.5px !important;
                color: var(--texto, #EDE7E0) !important;
                text-decoration: none !important;
                white-space: nowrap !important;
                background: transparent !important;
                transition: background 0.2s, color 0.2s !important;
            }
            header .nav-links a.nav-icon-only {
                width: 36px !important;
                padding: 0 !important;
            }
            header .nav-links a:hover, header .nav-links a.active {
                background: rgba(108, 60, 224, 0.28) !important;
                color: var(--acento, #2DD4C4) !important;
            }
            header .user-menu {
                display: flex !important;
                align-items: center !important;
                gap: 8px !important;
                flex-wrap: nowrap !important;
                flex-shrink: 0 !important;
            }
            header .user-menu select,
            header .user-menu .dropdown,
            header #activeCharSelect {
                height: 36px !important;
                max-width: 210px !important;
                padding: 0 10px !important;
                border-radius: 10px !important;
                border: 1px solid rgba(108, 60, 224, 0.45) !important;
                background: rgba(34, 17, 61, 0.92) !important;
                color: var(--texto, #EDE7E0) !important;
                font-family: 'Space Grotesk', sans-serif !important;
                font-weight: 600 !important;
                font-size: 12.5px !important;
                outline: none !important;
                cursor: pointer !important;
            }
            html[data-theme="light"] header .user-menu select,
            html[data-theme="light"] header #activeCharSelect {
                background: #FFFFFF !important;
                color: #150A24 !important;
                border-color: rgba(108, 60, 224, 0.28) !important;
            }
            header .kixuz-auth-btn {
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                width: 36px !important;
                height: 36px !important;
                border-radius: 10px !important;
                background: var(--acento, #2DD4C4) !important;
                color: #150A24 !important;
                text-decoration: none !important;
                flex-shrink: 0 !important;
                border: none !important;
            }
            @media (max-width: 860px) {
                header { padding: 8px 12px !important; gap: 6px !important; }
                header .nav-links a span { display: none !important; }
                header .nav-links a { width: 34px !important; padding: 0 !important; }
                header .user-menu select { max-width: 145px !important; }
            }
        `;
        document.head.appendChild(style);
    }

    const SVGS = {
        inicio: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>`,
        personaje: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>`,
        universos: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-25 12 12)"/></svg>`,
        familia: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v6c0 5-3.5 7.8-8 9-4.5-1.2-8-4-8-9V7l8-4z"/></svg>`,
        entrar: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>`
    };

    function sincronizarDesplegableCuentaMaestra() {
        const header = document.querySelector('header');
        if (!header) return;
        header.querySelectorAll('a[href*="cuenta-maestra.html"]').forEach(a => a.remove());

        const sel = document.getElementById('activeCharSelect');
        if (!sel) return;

        let optCM = Array.from(sel.options).find(o => o.value === '__cuenta_maestra__');
        if (!optCM) {
            optCM = document.createElement('option');
            optCM.value = '__cuenta_maestra__';
            optCM.textContent = 'Mi Cuenta Maestra';
            sel.appendChild(optCM);
        }

        if (!sel.dataset.cmNavBound) {
            sel.dataset.cmNavBound = '1';
            sel.addEventListener('change', () => {
                if (sel.value === '__cuenta_maestra__') {
                    window.location.href = 'cuenta-maestra.html';
                }
            }, true);
        }
    }

    function initNavbar() {
        const header = document.querySelector('header');
        if (!header) return;

        const brand = header.querySelector('.brand, .logo');
        if (brand) {
            brand.innerHTML = `<img src="img/logo-kixuz.png" alt="Logo KIXUZ" style="height: 34px; width: auto; display: block;">`;
        }

        const paginaActual = window.location.pathname.split('/').pop() || 'index.html';
        const nav = header.querySelector('.nav-links');
        if (nav) {
            nav.innerHTML = `
                <a href="index.html" class="nav-icon-only ${paginaActual === 'index.html' ? 'active' : ''}" title="Inicio" aria-label="Inicio">
                    ${SVGS.inicio}
                </a>
                <a href="perfil.html" class="nav-icon-only ${paginaActual === 'perfil.html' ? 'active' : ''}" title="Mi Personaje" aria-label="Mi Personaje">
                    ${SVGS.personaje}
                </a>
                <a href="universo.html" class="${paginaActual === 'universo.html' ? 'active' : ''}" title="Universos">
                    ${SVGS.universos}
                    <span>Universos</span>
                </a>
                <a href="familia.html" class="${paginaActual === 'familia.html' ? 'active' : ''}" title="Familia / Clan">
                    ${SVGS.familia}
                    <span>Familia / Clan</span>
                </a>
            `;
        }

        const authLink = header.querySelector('a[href*="registro.html"]');
        if (authLink) {
            authLink.className = 'kixuz-auth-btn';
            authLink.setAttribute('title', 'Entrar / Registro');
            authLink.setAttribute('aria-label', 'Entrar / Registro');
            authLink.innerHTML = SVGS.entrar;
        }

        sincronizarDesplegableCuentaMaestra();

        if (!window._kixuzScrollBound) {
            window._kixuzScrollBound = true;
            let lastScrollY = window.scrollY;
            window.addEventListener('scroll', () => {
                const currentY = window.scrollY;
                if (currentY > 70 && currentY > lastScrollY) {
                    header.classList.add('kixuz-header-hidden');
                } else if (currentY < lastScrollY || currentY <= 40) {
                    header.classList.remove('kixuz-header-hidden');
                }
                lastScrollY = currentY;
            }, { passive: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNavbar);
    } else {
        initNavbar();
    }
    window.addEventListener('kixuz:personajes-actualizados', sincronizarDesplegableCuentaMaestra);
    window.addEventListener('load', initNavbar);
})();

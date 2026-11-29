(() => {
    const STORAGE_KEY = 'kixuz_theme';
    const root = document.documentElement;

    function getTemaInicial() {
        try {
            const guardado = localStorage.getItem(STORAGE_KEY);
            if (guardado === 'light' || guardado === 'dark') return guardado;
        } catch {}
        return 'dark';
    }

    function aplicarTema(tema) {
        root.setAttribute('data-theme', tema);
        try { localStorage.setItem(STORAGE_KEY, tema); } catch {}
        const btn = document.getElementById('kixuzThemeSwitch');
        if (btn) {
            btn.setAttribute('data-state', tema);
            btn.setAttribute('aria-label', tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
            btn.setAttribute('title', tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
        }
    }

    aplicarTema(getTemaInicial());

    const styleId = 'kixuz-theme-switch-style';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            .kixuz-theme-switch {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: space-between;
                width: 58px;
                height: 30px;
                padding: 0 7px;
                border-radius: 999px;
                border: 1px solid rgba(108, 60, 224, 0.55);
                background: rgba(34, 17, 61, 0.95);
                color: #EDE7E0;
                cursor: pointer;
                flex-shrink: 0;
                transition: background 0.25s, border-color 0.25s;
            }
            html[data-theme="light"] .kixuz-theme-switch {
                background: #EAE3F8;
                border-color: rgba(108, 60, 224, 0.35);
                color: #150A24;
            }
            .kixuz-theme-switch svg {
                width: 14px;
                height: 14px;
                z-index: 1;
                pointer-events: none;
                transition: opacity 0.25s, color 0.25s;
            }
            .kixuz-theme-switch .icon-sun { color: #F59E0B; opacity: 0.55; }
            .kixuz-theme-switch .icon-moon { color: #2DD4C4; opacity: 1; }
            html[data-theme="light"] .kixuz-theme-switch .icon-sun { opacity: 1; }
            html[data-theme="light"] .kixuz-theme-switch .icon-moon { color: #6C3CE0; opacity: 0.5; }
            .kixuz-theme-switch .switch-thumb {
                position: absolute;
                top: 3px;
                left: 3px;
                width: 22px;
                height: 22px;
                border-radius: 50%;
                background: #2DD4C4;
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), background 0.25s;
            }
            html[data-theme="light"] .kixuz-theme-switch .switch-thumb {
                transform: translateX(28px);
                background: #6C3CE0;
            }
        `;
        document.head.appendChild(style);
    }

    function montarSwitch() {
        const header = document.querySelector('header');
        if (!header) return;

        header.querySelectorAll('#themeToggle, .theme-toggle, .theme-btn, [data-theme-toggle]').forEach(el => {
            if (el.id !== 'kixuzThemeSwitch') el.remove();
        });

        const menu = header.querySelector('.user-menu') || header;
        if (document.getElementById('kixuzThemeSwitch')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'kixuzThemeSwitch';
        btn.className = 'kixuz-theme-switch';
        btn.innerHTML = `
            <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
            </svg>
            <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
            <span class="switch-thumb"></span>
        `;

        btn.addEventListener('click', () => {
            const actual = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            aplicarTema(actual === 'dark' ? 'light' : 'dark');
        });

        menu.appendChild(btn);
        aplicarTema(getTemaInicial());
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montarSwitch);
    } else {
        montarSwitch();
    }
    window.addEventListener('load', montarSwitch);
})();

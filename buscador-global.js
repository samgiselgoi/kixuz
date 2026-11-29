(() => {
    const styleId = 'kixuz-global-search-style';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            .kixuz-search-wrap {
                position: relative;
                display: inline-flex;
                align-items: center;
                flex-shrink: 0;
            }
            .kixuz-search-toggle {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 36px;
                height: 36px;
                border-radius: 10px;
                border: 1px solid rgba(108, 60, 224, 0.45);
                background: rgba(34, 17, 61, 0.92);
                color: var(--texto, #EDE7E0);
                cursor: pointer;
                transition: border-color 0.2s, color 0.2s, background 0.2s;
            }
            html[data-theme="light"] .kixuz-search-toggle {
                background: #FFFFFF;
                color: #150A24;
                border-color: rgba(108, 60, 224, 0.28);
            }
            .kixuz-search-toggle:hover, .kixuz-search-wrap.open .kixuz-search-toggle {
                border-color: var(--acento, #2DD4C4);
                color: var(--acento, #2DD4C4);
            }
            .kixuz-search-popover {
                position: absolute;
                top: calc(100% + 10px);
                right: 0;
                width: 325px;
                max-width: 88vw;
                background: #1F1135;
                border: 1px solid rgba(45, 212, 196, 0.55);
                border-radius: 14px;
                padding: 10px;
                box-shadow: 0 14px 34px rgba(0, 0, 0, 0.48);
                z-index: 1200;
                display: none;
            }
            html[data-theme="light"] .kixuz-search-popover {
                background: #FFFFFF;
                box-shadow: 0 14px 34px rgba(21, 10, 36, 0.16);
            }
            .kixuz-search-wrap.open .kixuz-search-popover {
                display: block;
            }
            .kixuz-search-input-row {
                display: flex;
                align-items: center;
                gap: 6px;
                background: rgba(0, 0, 0, 0.34);
                border: 1px solid rgba(108, 60, 224, 0.45);
                border-radius: 10px;
                padding: 0 10px;
                height: 36px;
            }
            html[data-theme="light"] .kixuz-search-input-row {
                background: #F4F1FA;
            }
            .kixuz-search-input-row input {
                flex: 1;
                border: none;
                background: transparent;
                color: var(--texto, #EDE7E0);
                font-family: 'Inter', sans-serif;
                font-size: 13px;
                outline: none;
            }
            .kixuz-search-clear {
                border: none;
                background: transparent;
                color: var(--texto, #EDE7E0);
                opacity: 0.7;
                cursor: pointer;
                font-size: 13px;
                display: none;
            }
            .kixuz-search-results {
                margin-top: 8px;
                max-height: 280px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            .kixuz-search-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 8px;
                padding: 8px 10px;
                border-radius: 9px;
                background: rgba(108, 60, 224, 0.16);
                color: var(--texto, #EDE7E0);
                text-decoration: none;
                font-size: 12.5px;
            }
            .kixuz-search-item:hover {
                background: rgba(45, 212, 196, 0.2);
                color: var(--acento, #2DD4C4);
            }
        `;
        document.head.appendChild(style);
    }

    const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const normH = v => {
        const s = String(v || '').trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, '_');
        return s ? '@' + s : '';
    };

    async function obtenerCatalogoBusqueda() {
        const mapa = new Map();
        const add = (p, origen = 'Personaje') => {
            if (!p) return;
            const rawHandle = p.handle || p.usuario || p.nombreMaestro || '';
            const h = normH(rawHandle);
            const n = String(p.nombre || p.nombreMaestro || h.replace(/^@/, '')).trim();
            if (!h || h === '@cypher_hacker' || h === '@nuevo_personaje' || h === '@sin_ficha') return;
            if (!mapa.has(h)) {
                mapa.set(h, { nombre: n, handle: h, tipo: origen });
            }
        };

        try {
            const loc = JSON.parse(localStorage.getItem('kixuz_subpersonajes') || '[]');
            if (Array.isArray(loc)) loc.forEach(p => add(p, 'Personaje'));
        } catch {}

        if (window.KIXUZ_DB?.listarPersonajesPublicos) {
            try {
                const pubs = await window.KIXUZ_DB.listarPersonajesPublicos();
                if (Array.isArray(pubs)) {
                    pubs.forEach(p => add(p, p.esCuentaMaestra ? 'Cuenta' : 'Personaje'));
                }
            } catch {}
        }

        if (window.KIXUZ_DB?.configurado && window.KIXUZ_DB?.db) {
            try {
                const { collection, getDocs } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
                const snapChars = await getDocs(collection(window.KIXUZ_DB.db, 'personajes'));
                snapChars.forEach(d => add({ id: d.id, ...d.data() }, 'Personaje'));

                const snapCuentas = await getDocs(collection(window.KIXUZ_DB.db, 'cuentas'));
                snapCuentas.forEach(d => {
                    const c = d.data() || {};
                    const nombreC = String(c.nombreMaestro || '').trim();
                    if (nombreC) {
                        add({ nombre: nombreC, handle: normH(nombreC), esCuentaMaestra: true }, 'Cuenta');
                    }
                });
            } catch {}
        }

        return Array.from(mapa.values());
    }

    function montarBuscador() {
        const header = document.querySelector('header');
        if (!header) return;

        header.querySelectorAll('.global-search-bar, #globalSearchBox, .kixuz-search-bar').forEach(el => el.remove());

        const menu = header.querySelector('.user-menu') || header;
        if (document.getElementById('kixuzSearchWrap')) return;

        const wrap = document.createElement('div');
        wrap.id = 'kixuzSearchWrap';
        wrap.className = 'kixuz-search-wrap';
        wrap.innerHTML = `
            <button type="button" class="kixuz-search-toggle" id="kixuzSearchToggle" title="Buscar personajes, usuarios o universos" aria-label="Buscar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7"/>
                    <line x1="20" y1="20" x2="16.2" y2="16.2"/>
                </svg>
            </button>
            <div class="kixuz-search-popover" id="kixuzSearchPopover">
                <div class="kixuz-search-input-row">
                    <input type="text" id="kixuzSearchInput" placeholder="Buscar usuario, personaje o #universo..." autocomplete="off">
                    <button type="button" class="kixuz-search-clear" id="kixuzSearchClear" aria-label="Limpiar">✕</button>
                </div>
                <div class="kixuz-search-results" id="kixuzSearchResults"></div>
            </div>
        `;

        const selectEl = menu.querySelector('#activeCharSelect, select');
        if (selectEl) menu.insertBefore(wrap, selectEl);
        else menu.prepend(wrap);

        const toggleBtn = document.getElementById('kixuzSearchToggle');
        const input = document.getElementById('kixuzSearchInput');
        const clearBtn = document.getElementById('kixuzSearchClear');
        const resultsEl = document.getElementById('kixuzSearchResults');

        async function renderResultados() {
            const q = input.value.trim().toLowerCase().replace(/^@+/, '');
            clearBtn.style.display = input.value.trim() ? 'inline-block' : 'none';
            if (!q) {
                resultsEl.innerHTML = `<div style="font-size:12px;opacity:0.7;padding:4px 2px;">Escribí un nombre, @usuario o #universo.</div>`;
                return;
            }
            if (q.startsWith('#')) {
                const slug = q.replace(/^#+/, '');
                resultsEl.innerHTML = `
                    <a class="kixuz-search-item" href="universo.html?u=${encodeURIComponent(slug)}">
                        <span><strong>#${esc(slug)}</strong></span>
                        <span style="opacity:0.75;font-size:11px;">Universo</span>
                    </a>
                `;
                return;
            }
            const lista = await obtenerCatalogoBusqueda();
            const filtrados = lista.filter(p =>
                p.nombre.toLowerCase().includes(q) || p.handle.toLowerCase().replace(/^@/, '').includes(q)
            ).slice(0, 12);

            resultsEl.innerHTML = filtrados.length
                ? filtrados.map(p => `
                    <a class="kixuz-search-item" href="perfil.html?char=${encodeURIComponent(p.handle)}">
                        <span><strong>${esc(p.nombre)}</strong> <span style="opacity:0.75;">${esc(p.handle)}</span></span>
                        <span style="opacity:0.75;font-size:11px;">${esc(p.tipo)}</span>
                    </a>
                `).join('')
                : `<div style="font-size:12px;opacity:0.7;padding:4px 2px;">Sin resultados para "${esc(input.value)}".</div>`;
        }

        toggleBtn.addEventListener('click', e => {
            e.stopPropagation();
            const abierto = wrap.classList.toggle('open');
            if (abierto) {
                renderResultados();
                setTimeout(() => input.focus(), 30);
            }
        });

        input.addEventListener('input', renderResultados);
        clearBtn.addEventListener('click', () => {
            input.value = '';
            renderResultados();
            input.focus();
        });

        document.addEventListener('click', e => {
            if (!wrap.contains(e.target)) wrap.classList.remove('open');
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montarBuscador);
    } else {
        montarBuscador();
    }
    window.addEventListener('load', montarBuscador);
})();

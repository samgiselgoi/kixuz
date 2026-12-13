(() => {
    document.querySelectorAll('.chat-trigger, .chat-sidebar, .kixuz-chat-trigger, .kixuz-chat-sidebar, .kixuz-chat-modal-backdrop').forEach(el => el.remove());

    const STORAGE_KEY = 'kixuz_chat_conversaciones_v5';
    const ALL_CHAT_KEYS = [
        'kixuz_chats_v1',
        'kixuz_chats_v2',
        'kixuz_chat_conversaciones_v1',
        'kixuz_chat_conversaciones_v3',
        'kixuz_chat_conversaciones_v4',
        'kixuz_chat_conversaciones_v5'
    ];
    const STORAGE_LEIDOS = 'kixuz_chat_leidos_v1';
    const STORAGE_BORRADOS = 'kixuz_chat_eliminados_v1';

    const esc = str => String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const normToken = v => String(v || '').trim().toLowerCase();
    const normHandle = h => {
        const s = normToken(h).replace(/^@+/, '').replace(/\s+/g, '_');
        return s ? '@' + s : '';
    };

    const SVG_CHAT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;
    const SVG_LOCK = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px;"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
    const SVG_GROUP = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px;"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 20a5 5 0 0 1 6 0"/></svg>`;
    const SVG_MORE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`;

    const style = document.createElement('style');
    style.id = 'kixuz-chat-styles';
    style.textContent = `
        .kixuz-chat-trigger {
            position: fixed; right: 20px; bottom: 20px; z-index: 9998;
            width: 56px; height: 56px; border-radius: 50%;
            background-color: var(--bg-secundario, #6C3CE0);
            border: 2.5px solid var(--acento, #2DD4C4);
            cursor: pointer; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.65);
            transition: transform 0.2s ease; display: flex; align-items: center; justify-content: center;
            color: var(--texto, #EDE7E0);
        }
        .kixuz-chat-trigger:hover { transform: scale(1.06); }
        .kixuz-chat-trigger svg { width: 24px; height: 24px; }
        .kixuz-chat-badge {
            position: absolute; top: -4px; right: -4px; background-color: #e03c6c; color: #fff;
            font-size: 11px; font-weight: 700; min-width: 21px; height: 21px; padding: 0 5px;
            border-radius: 999px; font-family: 'Space Grotesk', sans-serif;
            border: 2px solid var(--bg-principal, #150A24);
            display: flex; align-items: center; justify-content: center;
        }
        .kixuz-chat-sidebar {
            position: fixed; top: 0; right: -430px; width: 390px; max-width: 100vw;
            height: 100vh; height: 100dvh;
            background-color: rgba(21, 10, 36, 0.98); backdrop-filter: blur(16px);
            border-left: 2px solid var(--acento, #2DD4C4); box-shadow: -6px 0 30px rgba(0, 0, 0, 0.75);
            transition: right 0.28s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            z-index: 9999; display: flex; flex-direction: column; overflow: hidden;
            font-family: 'Inter', sans-serif; color: var(--texto, #EDE7E0);
        }
        html[data-theme="light"] .kixuz-chat-sidebar { background-color: rgba(244, 241, 250, 0.98); color: #150A24; }
        .kixuz-chat-sidebar.active { right: 0; }
        .kixuz-chat-header {
            position: relative;
            padding: 12px 14px; border-bottom: 1px solid rgba(108, 60, 224, 0.45);
            display: flex; justify-content: space-between; align-items: center; gap: 8px;
            background: rgba(0, 0, 0, 0.22); flex-shrink: 0;
        }
        .kixuz-chat-header h3 { font-family: 'Space Grotesk', sans-serif; margin: 0; color: var(--acento, #2DD4C4); font-size: 16px; }
        .kixuz-chat-icon-btn {
            background: none; border: none; color: inherit; font-size: 16px; cursor: pointer;
            padding: 5px 7px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center;
        }
        .kixuz-chat-icon-btn:hover { background: rgba(108, 60, 224, 0.26); color: var(--acento, #2DD4C4); }
        .kixuz-more-wrap { position: relative; display: inline-flex; align-items: center; }
        .kixuz-more-menu {
            display: none; position: absolute; top: calc(100% + 6px); right: 0; min-width: 195px;
            background: #1D0F34; border: 1px solid var(--acento, #2DD4C4); border-radius: 12px;
            padding: 6px; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.72); z-index: 10020;
            flex-direction: column; gap: 2px;
        }
        html[data-theme="light"] .kixuz-more-menu { background: #FFFFFF; box-shadow: 0 10px 24px rgba(21, 10, 36, 0.18); }
        .kixuz-more-wrap.open .kixuz-more-menu { display: flex; }
        .kixuz-more-item {
            background: none; border: none; color: var(--texto, #EDE7E0);
            font-family: 'Space Grotesk', sans-serif; font-size: 12.5px; font-weight: 600;
            padding: 8px 10px; border-radius: 8px; text-align: left; cursor: pointer; width: 100%;
        }
        html[data-theme="light"] .kixuz-more-item { color: #150A24; }
        .kixuz-more-item:hover { background: rgba(108, 60, 224, 0.28); color: var(--acento, #2DD4C4); }
        .kixuz-more-item.danger { color: #ff9bb4; }
        .kixuz-more-item.danger:hover { background: rgba(224, 60, 108, 0.24); color: #ffb8c9; }
        .kixuz-chat-toolbar {
            padding: 10px 14px; border-bottom: 1px solid rgba(108, 60, 224, 0.35);
            background: rgba(0, 0, 0, 0.2); display: flex; gap: 8px; align-items: center; flex-shrink: 0;
        }
        .kixuz-chat-toolbar input {
            flex: 1 1 auto; min-width: 0; padding: 9px 12px; border-radius: 10px;
            background: rgba(0, 0, 0, 0.45); border: 1px solid var(--bg-secundario, #6C3CE0);
            color: var(--texto, #EDE7E0); font-family: 'Inter', sans-serif; font-size: 16px; outline: none;
        }
        html[data-theme="light"] .kixuz-chat-toolbar input { background: #fff; color: #150A24; }
        .kixuz-plus-btn {
            width: 38px; height: 38px; border-radius: 11px; background: var(--acento, #2DD4C4); color: #150A24;
            border: none; font-family: 'Space Grotesk', sans-serif; font-size: 21px; font-weight: 700;
            cursor: pointer; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
        }
        .kixuz-chat-list { flex: 1 1 auto; overflow-y: auto; }
        .kixuz-chat-empty { padding: 26px 18px; text-align: center; font-size: 13.5px; opacity: 0.75; }
        .kixuz-chat-item {
            display: flex; gap: 11px; padding: 12px 15px; border-bottom: 1px solid rgba(108, 60, 224, 0.2);
            cursor: pointer; transition: background 0.18s; align-items: center;
        }
        .kixuz-chat-item:hover { background: rgba(108, 60, 224, 0.22); }
        .kixuz-chat-avatar {
            width: 38px; height: 38px; border-radius: 50%; background-color: var(--bg-secundario, #6C3CE0);
            border: 2px solid var(--acento, #2DD4C4); flex-shrink: 0;
            display: flex; align-items: center; justify-content: center;
            font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 15px; color: #EDE7E0;
        }
        .kixuz-chat-info { flex-grow: 1; min-width: 0; }
        .kixuz-chat-info h4 { font-family: 'Space Grotesk', sans-serif; margin: 0 0 2px 0; color: var(--acento, #2DD4C4); font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; }
        .kixuz-chat-info p { margin: 0; font-size: 12px; opacity: 0.78; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .kixuz-unread-pill {
            background: #e03c6c; color: #fff; font-family: 'Space Grotesk', sans-serif;
            font-size: 11px; font-weight: 700; min-width: 20px; height: 20px; padding: 0 6px;
            border-radius: 999px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
        }
        .kixuz-conv-meta-strip {
            padding: 6px 14px; font-size: 11.5px; background: rgba(108, 60, 224, 0.14);
            border-bottom: 1px solid rgba(108, 60, 224, 0.3);
            display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-shrink: 0;
        }
        .kixuz-chat-messages {
            flex: 1 1 auto; padding: 14px 15px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; font-size: 14px;
        }
        .kixuz-msg {
            padding: 10px 12px; border-radius: 12px; max-width: 84%; word-wrap: break-word;
            display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;
        }
        .kixuz-msg.me {
            align-self: flex-end; background-color: rgba(108, 60, 224, 0.44);
            border: 1px solid rgba(45, 212, 196, 0.35); border-bottom-right-radius: 3px; text-align: left;
        }
        .kixuz-msg.other {
            align-self: flex-start; background-color: rgba(255, 255, 255, 0.07);
            border-bottom-left-radius: 3px; border-left: 3px solid var(--acento, #2DD4C4); text-align: left;
        }
        html[data-theme="light"] .kixuz-msg.other { background-color: rgba(108, 60, 224, 0.1); }
        .kixuz-msg-text { white-space: pre-wrap; }
        .kixuz-msg-time { display: block; font-size: 10.5px; opacity: 0.65; margin-top: 4px; }
        .kixuz-msg-del { background: none; border: none; color: #ff9bb4; font-size: 11px; cursor: pointer; padding: 0 2px; flex-shrink: 0; }
        .kixuz-chat-input {
            padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
            border-top: 1px solid rgba(108, 60, 224, 0.5);
            display: flex; gap: 8px; background: rgba(21, 10, 36, 0.96); flex-shrink: 0;
        }
        html[data-theme="light"] .kixuz-chat-input { background: rgba(244, 241, 250, 0.98); }
        .kixuz-chat-input input {
            flex-grow: 1; min-width: 0; padding: 10px 12px; background: rgba(0, 0, 0, 0.45);
            border: 1px solid var(--bg-secundario, #6C3CE0); color: var(--texto, #EDE7E0);
            border-radius: 10px; font-family: 'Inter', sans-serif; font-size: 16px; outline: none;
        }
        html[data-theme="light"] .kixuz-chat-input input { background: #fff; color: #150A24; }
        .kixuz-chat-input button {
            background-color: var(--acento, #2DD4C4); color: #150A24; border: none; padding: 0 15px;
            border-radius: 10px; font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 14px; cursor: pointer;
        }
        .kixuz-chat-modal-backdrop {
            position: fixed; inset: 0; background: rgba(10, 4, 20, 0.72); backdrop-filter: blur(3px); z-index: 10000;
            display: none; align-items: flex-start; justify-content: flex-end; padding: 62px 16px 16px;
        }
        .kixuz-chat-modal-backdrop.open { display: flex; }
        .kixuz-chat-modal {
            width: 100%; max-width: 350px; background: var(--bg-principal, #150A24); color: var(--texto, #EDE7E0);
            border: 1px solid var(--acento, #2DD4C4); border-radius: 14px; padding: 14px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
        }
        html[data-theme="light"] .kixuz-chat-modal { background: #F4F1FA; color: #150A24; }
        .kixuz-chat-modal-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
        .kixuz-chat-modal-top h4 { font-family: 'Space Grotesk', sans-serif; font-size: 15px; color: var(--acento, #2DD4C4); margin: 0; }
        .kixuz-chat-modal label { display: block; font-family: 'Space Grotesk', sans-serif; font-size: 12px; font-weight: 700; margin-bottom: 4px; }
        .kixuz-chat-modal select, .kixuz-chat-modal input {
            width: 100%; padding: 8px 10px; border-radius: 8px; margin-bottom: 8px;
            background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(108, 60, 224, 0.6);
            color: var(--texto, #EDE7E0); font-family: 'Inter', sans-serif; font-size: 16px; outline: none;
        }
        html[data-theme="light"] .kixuz-chat-modal select, html[data-theme="light"] .kixuz-chat-modal input { background: #fff; color: #150A24; }
        .kixuz-added-members-box { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; min-height: 10px; }
        .kixuz-member-pill {
            display: inline-flex; align-items: center; gap: 6px;
            background: rgba(45, 212, 196, 0.16); border: 1px solid var(--acento, #2DD4C4);
            color: var(--acento, #2DD4C4); border-radius: 999px; padding: 3px 9px;
            font-family: 'Space Grotesk', sans-serif; font-size: 12px; font-weight: 700;
        }
        .kixuz-member-pill button {
            background: none; border: none; color: inherit; font-weight: 700; cursor: pointer; padding: 0; font-size: 12px; line-height: 1;
        }
        .kixuz-quick-handles { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; }
        .kixuz-chip-btn {
            background: rgba(108, 60, 224, 0.24); border: 1px solid rgba(108, 60, 224, 0.5);
            color: inherit; border-radius: 999px; padding: 3px 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;
        }
        .kixuz-chip-btn:hover { border-color: var(--acento, #2DD4C4); color: var(--acento, #2DD4C4); }
        .kixuz-chat-modal-actions { display: flex; justify-content: flex-end; gap: 8px; }
        .kixuz-modal-btn-cancel { background: transparent; border: 1px solid rgba(108, 60, 224, 0.6); color: inherit; padding: 7px 12px; border-radius: 8px; font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 12.5px; cursor: pointer; }
        .kixuz-modal-btn-create { background: var(--acento, #2DD4C4); color: #150A24; border: none; padding: 7px 14px; border-radius: 8px; font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 12.5px; cursor: pointer; }
    `;

    // --- UTILIDADES DE TIEMPO UNIVERSAL Y HUSO HORARIO DEL LECTOR ---
    function extraerTimestampMensaje(m, fallbackIdx = 0) {
        if (!m || typeof m !== 'object') return fallbackIdx;
        if (typeof m.ts === 'number' && Number.isFinite(m.ts) && m.ts > 0) return m.ts;
        if (typeof m.timestamp === 'number' && Number.isFinite(m.timestamp) && m.timestamp > 0) return m.timestamp;
        if (m.timestamp && typeof m.timestamp.toMillis === 'function') {
            try { return m.timestamp.toMillis(); } catch {}
        }
        if (m.timestamp && typeof m.timestamp.seconds === 'number') {
            return m.timestamp.seconds * 1000 + Math.floor((m.timestamp.nanoseconds || 0) / 1e6);
        }
        if (m.fechaISO) {
            const parsed = Date.parse(m.fechaISO);
            if (!Number.isNaN(parsed)) return parsed;
        }
        if (m.id && typeof m.id === 'string') {
            const match = m.id.match(/(\d{12,15})/);
            if (match) return Number(match[1]);
        }
        return fallbackIdx;
    }

    function normalizarYOrdenarMensajes(listaA = [], listaB = []) {
        const combinados = [...(Array.isArray(listaA) ? listaA : []), ...(Array.isArray(listaB) ? listaB : [])];
        const mapa = new Map();

        combinados.forEach((raw, idx) => {
            if (!raw || typeof raw !== 'object') return;
            const ts = extraerTimestampMensaje(raw, idx + 1);
            const idMsg = raw.id
                ? String(raw.id)
                : `${normToken(raw.autorHandle || raw.autor)}|${ts}|${String(raw.texto || '').trim()}`;

            const normalizado = {
                ...raw,
                id: idMsg,
                ts,
                fechaISO: raw.fechaISO || (ts > 100000000000 ? new Date(ts).toISOString() : '')
            };

            if (!mapa.has(idMsg)) {
                mapa.set(idMsg, normalizado);
            } else {
                const prev = mapa.get(idMsg);
                mapa.set(idMsg, { ...prev, ...normalizado, ts: Math.min(prev.ts, normalizado.ts) });
            }
        });

        return Array.from(mapa.values()).sort((a, b) => {
            if (a.ts !== b.ts) return a.ts - b.ts;
            return String(a.id).localeCompare(String(b.id));
        });
    }

    // Formatea la hora exacta en la zona horaria local de quien está leyendo el chat
    function formatearHoraParaLector(msg) {
        const ts = extraerTimestampMensaje(msg, 0);
        if (ts > 100000000000) {
            try {
                const fechaMsg = new Date(ts);
                const ahora = new Date();
                const horaLocal = fechaMsg.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const mismoDia =
                    fechaMsg.getFullYear() === ahora.getFullYear() &&
                    fechaMsg.getMonth() === ahora.getMonth() &&
                    fechaMsg.getDate() === ahora.getDate();

                if (mismoDia) return horaLocal;

                const diaMes = fechaMsg.toLocaleDateString([], { day: '2-digit', month: '2-digit' });
                return `${diaMes} ${horaLocal}`;
            } catch {}
        }
        return msg?.hora || '';
    }

    function leerArregloSeguro(key) {
        try {
            const parsed = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch { return []; }
    }

    function leerBorradosPersistentes() {
        try {
            const arr = JSON.parse(localStorage.getItem(STORAGE_BORRADOS) || '[]');
            return new Set(Array.isArray(arr) ? arr.map(String) : []);
        } catch { return new Set(); }
    }

    function guardarBorradosPersistentes(setIds) {
        try {
            localStorage.setItem(STORAGE_BORRADOS, JSON.stringify(Array.from(setIds)));
        } catch {}
    }

    function normalizarConversacion(raw, idx = 0) {
        if (!raw || typeof raw !== 'object') return null;
        const id = String(raw.id || raw.convId || `chat_rec_${idx}_${Date.now()}`);
        const nombre = String(raw.nombre || raw.titulo || raw.usuario || 'Chat').trim();
        const usuario = normHandle(raw.usuario || nombre);
        const rawMsgs = Array.isArray(raw.mensajes) ? raw.mensajes : (Array.isArray(raw.messages) ? raw.messages : []);
        const msgs = normalizarYOrdenarMensajes(rawMsgs);
        return { ...raw, id, nombre, usuario, tipo: raw.tipo === 'grupo' ? 'grupo' : 'privado', mensajes: msgs };
    }

    function cargarLocal(borradosSet) {
        const mapa = new Map();
        ALL_CHAT_KEYS.forEach((k, kIdx) => {
            const filtrados = leerArregloSeguro(k).filter(item => !borradosSet.has(String(item?.id || item?.convId || '')));
            try { localStorage.setItem(k, JSON.stringify(filtrados)); } catch {}
            filtrados.forEach((item, i) => {
                const normConv = normalizarConversacion(item, kIdx * 100 + i);
                if (!normConv || borradosSet.has(String(normConv.id))) return;
                const prev = mapa.get(normConv.id);
                if (!prev) {
                    mapa.set(normConv.id, normConv);
                } else {
                    mapa.set(normConv.id, {
                        ...prev,
                        ...normConv,
                        mensajes: normalizarYOrdenarMensajes(prev.mensajes, normConv.mensajes)
                    });
                }
            });
        });
        const combinadas = Array.from(mapa.values());
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(combinadas)); } catch {}
        return combinadas;
    }

    function guardarLocal(conversaciones, borradosSet) {
        const activas = conversaciones
            .filter(c => !borradosSet.has(String(c.id)))
            .map(c => ({ ...c, mensajes: normalizarYOrdenarMensajes(c.mensajes) }));
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(activas));
            ALL_CHAT_KEYS.forEach(k => {
                const arr = leerArregloSeguro(k).filter(item => !borradosSet.has(String(item?.id || item?.convId || '')));
                localStorage.setItem(k, JSON.stringify(arr));
            });
        } catch {}
    }

    function leerLeidos() {
        try { return JSON.parse(localStorage.getItem(STORAGE_LEIDOS) || '{}'); } catch { return {}; }
    }

    function guardarLeidos(obj) {
        try { localStorage.setItem(STORAGE_LEIDOS, JSON.stringify(obj)); } catch {}
    }

    let idsEliminadosRecientemente = leerBorradosPersistentes();
    let conversaciones = cargarLocal(idsEliminadosRecientemente);
    let chatActivoId = null;

    function montarChatUI() {
        if (!document.body) return;
        if (!document.getElementById('kixuz-chat-styles')) {
            document.head.appendChild(style);
        }

        document.querySelectorAll('.chat-trigger, .chat-sidebar, .kixuz-chat-trigger, .kixuz-chat-sidebar, .kixuz-chat-modal-backdrop').forEach(el => el.remove());

        let miembrosPendientes = [];

        const trigger = document.createElement('div');
        trigger.className = 'kixuz-chat-trigger';
        trigger.title = 'Abrir comunicaciones';
        trigger.innerHTML = `${SVG_CHAT}<div class="kixuz-chat-badge" id="kixuzChatBadge" style="display:none;">0</div>`;

        const sidebar = document.createElement('aside');
        sidebar.className = 'kixuz-chat-sidebar';
        sidebar.innerHTML = `
            <div id="kixuzListView" style="display: flex; flex-direction: column; height: 100%;">
                <div class="kixuz-chat-header">
                    <h3>Comunicaciones</h3>
                    <button class="kixuz-chat-icon-btn" id="kixuzClose1" title="Cerrar">✕</button>
                </div>
                <div class="kixuz-chat-toolbar">
                    <input type="text" id="kixuzSearchInput" placeholder="Buscar chat...">
                    <button type="button" class="kixuz-plus-btn" id="kixuzOpenCreateModalBtn" title="Nuevo chat">+</button>
                </div>
                <div class="kixuz-chat-list" id="kixuzChatList"></div>
            </div>
            <div id="kixuzConvView" style="display: none; flex-direction: column; height: 100%;">
                <div class="kixuz-chat-header">
                    <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                        <button class="kixuz-chat-icon-btn" id="kixuzBackBtn" title="Volver">←</button>
                        <div style="min-width: 0;">
                            <h3 id="kixuzConvTitle" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Chat</h3>
                            <span id="kixuzConvSub" style="font-size: 11.5px; opacity: 0.75; display: block;">Conectado</span>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
                        <div class="kixuz-more-wrap" id="kixuzMoreWrap">
                            <button type="button" class="kixuz-chat-icon-btn" id="kixuzMoreBtn" title="Opciones" aria-label="Opciones">${SVG_MORE}</button>
                            <div class="kixuz-more-menu" id="kixuzMoreMenu" role="menu"></div>
                        </div>
                        <button class="kixuz-chat-icon-btn" id="kixuzClose2" title="Cerrar">✕</button>
                    </div>
                </div>
                <div class="kixuz-conv-meta-strip">
                    <span id="kixuzSpeakingAs">Hablando como: —</span>
                    <span id="kixuzMembersCount">Privado</span>
                </div>
                <div class="kixuz-chat-messages" id="kixuzMessagesBox"></div>
                <div class="kixuz-chat-input">
                    <input type="text" id="kixuzMsgInput" placeholder="Escribe un mensaje..." autocomplete="off">
                    <button id="kixuzSendBtn" title="Enviar">▶</button>
                </div>
            </div>
        `;

        const modalBackdrop = document.createElement('div');
        modalBackdrop.className = 'kixuz-chat-modal-backdrop';
        modalBackdrop.id = 'kixuzChatModalBackdrop';
        modalBackdrop.innerHTML = `
            <div class="kixuz-chat-modal" role="dialog" aria-modal="true">
                <div class="kixuz-chat-modal-top">
                    <h4>Nuevo chat</h4>
                    <button type="button" class="kixuz-chat-icon-btn" id="kixuzCancelModalBtn" aria-label="Cerrar">✕</button>
                </div>
                <label for="kixuzModalChatTipo">Modalidad</label>
                <select id="kixuzModalChatTipo">
                    <option value="privado">1×1 Privado</option>
                    <option value="grupo">Grupo</option>
                </select>
                <label for="kixuzModalNewChatInput">Agregar @usuario (tocá Enter para sumar)</label>
                <input type="text" id="kixuzModalNewChatInput" placeholder="Ej. @personaje2 y presioná Enter..." autocomplete="off">
                <div class="kixuz-added-members-box" id="kixuzAddedMembersBox"></div>
                <div class="kixuz-quick-handles" id="kixuzQuickHandles"></div>
                <div class="kixuz-chat-modal-actions">
                    <button type="button" class="kixuz-modal-btn-create" id="kixuzConfirmCreateBtn">Crear</button>
                </div>
            </div>
        `;

        document.body.appendChild(trigger);
        document.body.appendChild(sidebar);
        document.body.appendChild(modalBackdrop);

        const listView = sidebar.querySelector('#kixuzListView');
        const convView = sidebar.querySelector('#kixuzConvView');
        const chatListEl = sidebar.querySelector('#kixuzChatList');
        const searchInput = sidebar.querySelector('#kixuzSearchInput');
        const newChatInput = modalBackdrop.querySelector('#kixuzModalNewChatInput');
        const chatTipoSelect = modalBackdrop.querySelector('#kixuzModalChatTipo');
        const confirmCreateBtn = modalBackdrop.querySelector('#kixuzConfirmCreateBtn');
        const addedMembersBox = modalBackdrop.querySelector('#kixuzAddedMembersBox');
        const quickHandlesEl = modalBackdrop.querySelector('#kixuzQuickHandles');
        const messagesBox = sidebar.querySelector('#kixuzMessagesBox');
        const msgInput = sidebar.querySelector('#kixuzMsgInput');
        const badgeEl = trigger.querySelector('#kixuzChatBadge');
        const moreWrap = sidebar.querySelector('#kixuzMoreWrap');
        const moreBtn = sidebar.querySelector('#kixuzMoreBtn');
        const moreMenu = sidebar.querySelector('#kixuzMoreMenu');

        async function eliminarChatDefinitivo(id) {
            const strId = String(id);
            idsEliminadosRecientemente.add(strId);
            guardarBorradosPersistentes(idsEliminadosRecientemente);
            conversaciones = conversaciones.filter(x => String(x.id) !== strId);
            guardarLocal(conversaciones, idsEliminadosRecientemente);
            actualizarBadge();
            if (chatActivoId === strId) volverLista();
            else renderLista(searchInput.value);
            if (window.KIXUZ_DB?.eliminarConversacionChat) {
                try { await window.KIXUZ_DB.eliminarConversacionChat(strId); } catch {}
            }
        }

        function renderMiembrosPendientes() {
            addedMembersBox.innerHTML = miembrosPendientes.map((m, idx) => `
                <span class="kixuz-member-pill">
                    <span>${esc(m)}</span>
                    <button type="button" data-remove-member="${idx}" title="Quitar">✕</button>
                </span>
            `).join('');
            addedMembersBox.querySelectorAll('[data-remove-member]').forEach(btn => {
                btn.addEventListener('click', () => {
                    miembrosPendientes.splice(Number(btn.dataset.removeMember), 1);
                    renderMiembrosPendientes();
                });
            });
        }

        function sumarTextoComoMiembro(textoRaw) {
            const piezas = String(textoRaw || '').split(',').map(s => s.trim()).filter(Boolean);
            let agregado = false;
            piezas.forEach(p => {
                const limpio = normHandle(p) || normToken(p);
                if (limpio && !miembrosPendientes.includes(limpio)) {
                    miembrosPendientes.push(limpio);
                    agregado = true;
                }
            });
            if (agregado) renderMiembrosPendientes();
            return agregado;
        }

        function obtenerChatActivo() {
            return chatActivoId ? conversaciones.find(c => String(c.id) === String(chatActivoId)) || null : null;
        }

        function obtenerClavesPersonajeActivo() {
            const set = new Set();
            const add = v => {
                const s = normToken(v);
                if (!s) return;
                set.add(s);
                if (s.startsWith('@')) set.add(s.slice(1));
                else set.add('@' + s.replace(/\s+/g, '_'));
            };
            add(window.KIXUZ_ACTIVE_CHAR?.handle);
            add(window.KIXUZ_ACTIVE_CHAR?.nombre);
            try {
                const act = JSON.parse(localStorage.getItem('kixuz_personaje_activo') || 'null');
                if (act) { add(act.handle); add(act.nombre); }
            } catch {}
            const selectEl = document.getElementById('activeCharSelect');
            if (selectEl && selectEl.value && !selectEl.value.startsWith('__')) {
                add(selectEl.value);
                const txt = selectEl.options[selectEl.selectedIndex]?.textContent || '';
                const paren = txt.match(/\((@[^)]+)\)/);
                if (paren && paren[1]) add(paren[1]);
            }
            return set;
        }

        function esImplicado(conv) {
            if (!conv || idsEliminadosRecientemente.has(String(conv.id))) return false;
            const misPjClaves = obtenerClavesPersonajeActivo();
            if (!misPjClaves.size) return false;
            const participantes = [
                ...(Array.isArray(conv.participantes) ? conv.participantes : []),
                ...(Array.isArray(conv.miembros) ? conv.miembros : [])
            ].map(normToken).filter(x => x && x !== 'todos');
            if (participantes.length > 0) {
                return participantes.some(p => misPjClaves.has(p) || misPjClaves.has(normHandle(p)));
            }
            const dest = normToken(conv.usuario);
            return Boolean(dest && (misPjClaves.has(dest) || misPjClaves.has(normHandle(dest))));
        }

        function esMensajeMio(msg) {
            if (!msg) return false;
            const misPjClaves = obtenerClavesPersonajeActivo();
            const mHandle = normToken(msg.autorHandle || msg.handle);
            const mAutor = normToken(msg.autor);
            return Boolean((mHandle && misPjClaves.has(mHandle)) || (mAutor && misPjClaves.has(mAutor)));
        }

        function contarNoLeidosDeChat(conv) {
            if (!conv || !esImplicado(conv)) return 0;
            const msgs = Array.isArray(conv.mensajes) ? conv.mensajes : [];
            const leidosCount = Number(leerLeidos()[conv.id] || 0);
            const recibidos = msgs.filter(m => !esMensajeMio(m)).length;
            return Math.max(0, recibidos - leidosCount);
        }

        function marcarChatComoLeido(conv) {
            if (!conv?.id) return;
            const msgs = Array.isArray(conv.mensajes) ? conv.mensajes : [];
            const obj = leerLeidos();
            obj[conv.id] = msgs.filter(m => !esMensajeMio(m)).length;
            guardarLeidos(obj);
        }

        function actualizarBadge() {
            const total = conversaciones
                .filter(c => esImplicado(c))
                .reduce((acc, c) => acc + contarNoLeidosDeChat(c), 0);
            badgeEl.textContent = String(total);
            badgeEl.style.display = total > 0 ? 'flex' : 'none';
        }

        function construirMenuOpciones(conv) {
            if (!conv) return;
            const esGrupo = conv.tipo === 'grupo';
            moreMenu.innerHTML = esGrupo
                ? `
                    <button type="button" class="kixuz-more-item" data-act="rename">Editar nombre</button>
                    <button type="button" class="kixuz-more-item" data-act="add-person">Agregar persona</button>
                    <button type="button" class="kixuz-more-item" data-act="remove-person">Eliminar persona</button>
                    <button type="button" class="kixuz-more-item danger" data-act="delete">Eliminar chat</button>
                `
                : `
                    <button type="button" class="kixuz-more-item" data-act="rename">Editar nombre</button>
                    <button type="button" class="kixuz-more-item danger" data-act="delete">Eliminar chat</button>
                `;

            moreMenu.querySelector('[data-act="rename"]')?.addEventListener('click', () => {
                moreWrap.classList.remove('open');
                const nuevoNombre = prompt('Nuevo nombre para el chat:', conv.nombre || '');
                if (nuevoNombre !== null && nuevoNombre.trim()) {
                    conv.nombre = nuevoNombre.trim();
                    guardarLocal(conversaciones, idsEliminadosRecientemente);
                    actualizarCabeceraConversacion(conv);
                    renderLista(searchInput.value);
                }
            });

            moreMenu.querySelector('[data-act="add-person"]')?.addEventListener('click', () => {
                moreWrap.classList.remove('open');
                const dato = prompt('Escribe el @usuario a agregar al grupo:');
                if (!dato || !dato.trim()) return;
                const h = normHandle(dato) || normToken(dato);
                conv.participantes = Array.from(new Set([...(conv.participantes || []), h]));
                conv.miembros = Array.from(new Set([...(conv.miembros || []), h]));
                guardarLocal(conversaciones, idsEliminadosRecientemente);
                actualizarCabeceraConversacion(conv);
            });

            moreMenu.querySelector('[data-act="remove-person"]')?.addEventListener('click', () => {
                moreWrap.classList.remove('open');
                const parts = (conv.participantes || []).filter(p => p && p !== 'todos');
                if (!parts.length) return;
                const dato = prompt(`Participantes actuales: ${parts.join(', ')}\nEscribe el @usuario que deseas quitar:`);
                if (!dato || !dato.trim()) return;
                const target = normToken(dato);
                const targetH = normHandle(dato);
                conv.participantes = parts.filter(p => normToken(p) !== target && normToken(p) !== targetH);
                conv.miembros = [...conv.participantes];
                guardarLocal(conversaciones, idsEliminadosRecientemente);
                if (!esImplicado(conv)) volverLista();
                else actualizarCabeceraConversacion(conv);
            });

            moreMenu.querySelector('[data-act="delete"]')?.addEventListener('click', () => {
                moreWrap.classList.remove('open');
                eliminarChatDefinitivo(conv.id);
            });
        }

        function renderSugerenciasRapidas() {
            const handles = new Set();
            try {
                leerArregloSeguro('kixuz_subpersonajes').forEach(p => { if (p?.handle) handles.add(normHandle(p.handle)); });
            } catch {}
            quickHandlesEl.innerHTML = Array.from(handles).filter(Boolean).slice(0, 6).map(h =>
                `<button type="button" class="kixuz-chip-btn" data-h="${esc(h)}">${esc(h)}</button>`
            ).join('');
            quickHandlesEl.querySelectorAll('.kixuz-chip-btn').forEach(b => {
                b.addEventListener('click', () => {
                    const h = b.dataset.h;
                    if (!miembrosPendientes.includes(h)) {
                        miembrosPendientes.push(h);
                        renderMiembrosPendientes();
                    }
                    newChatInput.value = '';
                    newChatInput.focus();
                });
            });
        }

        function volverLista() {
            moreWrap.classList.remove('open');
            chatActivoId = null;
            convView.style.display = 'none';
            listView.style.display = 'flex';
            renderLista(searchInput.value);
            actualizarBadge();
        }

        function renderLista(filtro = '') {
            chatListEl.innerHTML = '';
            const texto = filtro.toLowerCase();
            const filtradas = conversaciones
                .filter(c => esImplicado(c))
                .filter(c => (c.nombre || '').toLowerCase().includes(texto) || (c.usuario || '').toLowerCase().includes(texto))
                .sort((a, b) => {
                    const msgsA = normalizarYOrdenarMensajes(a.mensajes);
                    const msgsB = normalizarYOrdenarMensajes(b.mensajes);
                    const lastA = msgsA.length ? msgsA[msgsA.length - 1].ts : extraerTimestampMensaje(a, 0);
                    const lastB = msgsB.length ? msgsB[msgsB.length - 1].ts : extraerTimestampMensaje(b, 0);
                    return lastB - lastA;
                });

            if (!filtradas.length) {
                chatListEl.innerHTML = `<div class="kixuz-chat-empty">Solo los personajes implicados pueden leer este chat.<br>Toca <strong>+</strong> para crear una conversación.</div>`;
                return;
            }

            filtradas.forEach(c => {
                const msgs = normalizarYOrdenarMensajes(c.mensajes);
                c.mensajes = msgs;
                const ultimo = msgs[msgs.length - 1];
                const noLeidos = contarNoLeidosDeChat(c);
                const item = document.createElement('div');
                item.className = 'kixuz-chat-item';
                const inicial = c.tipo === 'grupo' ? '#' : ((c.nombre || 'C').replace(/^[@#]/, '').charAt(0).toUpperCase() || 'C');
                item.innerHTML = `
                    <div class="kixuz-chat-avatar">${esc(inicial)}</div>
                    <div class="kixuz-chat-info">
                        <h4>${c.tipo === 'grupo' ? SVG_GROUP : SVG_LOCK}${esc(c.nombre)}</h4>
                        <p>${ultimo ? `<strong>${esc(ultimo.autor)}:</strong> ${esc(ultimo.texto)}` : (c.tipo === 'grupo' ? 'Grupo · Solo implicados' : '1×1 Privado · Solo implicados')}</p>
                    </div>
                    ${noLeidos > 0 ? `<span class="kixuz-unread-pill">${noLeidos}</span>` : ''}
                `;
                item.addEventListener('click', () => abrirConversacion(c));
                chatListEl.appendChild(item);
            });
        }

        function actualizarCabeceraConversacion(conv) {
            const pj = window.KIXUZ_ACTIVE_CHAR && !window.KIXUZ_ACTIVE_CHAR.esPlaceholder ? window.KIXUZ_ACTIVE_CHAR : { nombre: 'Personaje' };
            sidebar.querySelector('#kixuzConvTitle').textContent = conv.nombre || 'Chat';
            sidebar.querySelector('#kixuzConvSub').textContent = conv.tipo === 'grupo' ? 'Grupo · Solo implicados' : '1×1 Privado · Solo implicados';
            sidebar.querySelector('#kixuzSpeakingAs').textContent = `Como: ${pj.nombre}`;
            const total = Array.isArray(conv.participantes) ? conv.participantes.filter(p => p && p !== 'todos').length : 0;
            sidebar.querySelector('#kixuzMembersCount').textContent = conv.tipo === 'grupo' ? `${total} participantes` : '1×1 Privado';
            construirMenuOpciones(conv);
        }

        function abrirConversacion(conv) {
            if (!conv || !esImplicado(conv)) return;
            chatActivoId = String(conv.id);
            conv.mensajes = normalizarYOrdenarMensajes(conv.mensajes);
            marcarChatComoLeido(conv);
            actualizarBadge();
            actualizarCabeceraConversacion(conv);
            renderMensajes();
            listView.style.display = 'none';
            convView.style.display = 'flex';
            sidebar.classList.add('active');
            setTimeout(() => { try { msgInput.focus(); } catch {} }, 40);
        }

        function renderMensajes() {
            messagesBox.innerHTML = '';
            const conv = obtenerChatActivo();
            if (!conv || !esImplicado(conv)) {
                messagesBox.innerHTML = `<div class="kixuz-chat-empty">Solo los personajes implicados pueden leer esta conversación.</div>`;
                return;
            }
            const msgs = normalizarYOrdenarMensajes(conv.mensajes);
            conv.mensajes = msgs;

            if (!msgs.length) {
                messagesBox.innerHTML = `<div class="kixuz-chat-empty">Envía el primer mensaje.</div>`;
                return;
            }

            msgs.forEach(m => {
                const esMio = esMensajeMio(m);
                const horaLector = formatearHoraParaLector(m);
                const div = document.createElement('div');
                div.className = `kixuz-msg ${esMio ? 'me' : 'other'}`;
                div.innerHTML = `
                    <span class="kixuz-msg-text"><strong style="color:${esMio ? 'var(--acento, #2DD4C4)' : 'var(--bg-secundario, #6C3CE0)'};">${esc(m.autor)}:</strong> ${esc(m.texto)}${horaLector ? `<span class="kixuz-msg-time">${esc(horaLector)}</span>` : ''}</span>
                    ${esMio ? `<button type="button" class="kixuz-msg-del" title="Borrar">✕</button>` : ''}
                `;
                div.querySelector('.kixuz-msg-del')?.addEventListener('click', async () => {
                    conv.mensajes = conv.mensajes.filter(x => x.id !== m.id);
                    guardarLocal(conversaciones, idsEliminadosRecientemente);
                    renderMensajes();
                    if (window.KIXUZ_DB?.guardarMensajesChat) {
                        try { await window.KIXUZ_DB.guardarMensajesChat(conv.id, conv.mensajes); } catch {}
                    }
                });
                messagesBox.appendChild(div);
            });
            messagesBox.scrollTop = messagesBox.scrollHeight;
        }

        let creandoChat = false;
        async function crearNuevaConversacion() {
            if (creandoChat) return;
            if ((newChatInput.value || '').trim()) {
                sumarTextoComoMiembro(newChatInput.value);
                newChatInput.value = '';
            }
            if (!miembrosPendientes.length) {
                newChatInput.focus();
                return;
            }
            creandoChat = true;
            try {
                const tipo = chatTipoSelect.value || 'privado';
                const primer = miembrosPendientes[0];
                const usuario = normHandle(primer) || primer;
                const nombreFinal = tipo === 'grupo' ? miembrosPendientes.join(', ') : primer;
                const misPjClaves = Array.from(obtenerClavesPersonajeActivo());
                const participantes = Array.from(new Set([...misPjClaves, ...miembrosPendientes].filter(Boolean)));
                const ahoraTs = Date.now();
                const nueva = {
                    id: 'chat_' + ahoraTs,
                    ts: ahoraTs,
                    nombre: nombreFinal,
                    usuario,
                    tipo,
                    participantes,
                    miembros: participantes,
                    mensajes: []
                };
                conversaciones.unshift(nueva);
                guardarLocal(conversaciones, idsEliminadosRecientemente);
                actualizarBadge();
                miembrosPendientes = [];
                renderMiembrosPendientes();
                modalBackdrop.classList.remove('open');
                abrirConversacion(nueva);

                if (window.KIXUZ_DB?.crearConversacionChat) {
                    try {
                        const creada = await window.KIXUZ_DB.crearConversacionChat({
                            nombre: nueva.nombre,
                            usuario: nueva.usuario,
                            tipo,
                            participantesExtra: participantes
                        });
                        if (creada && creada.id) {
                            const idx = conversaciones.findIndex(x => String(x.id) === String(nueva.id));
                            if (idx >= 0) {
                                conversaciones[idx] = {
                                    ...conversaciones[idx],
                                    ...creada,
                                    mensajes: normalizarYOrdenarMensajes(conversaciones[idx].mensajes, creada.mensajes)
                                };
                            }
                            if (String(chatActivoId) === String(nueva.id)) chatActivoId = String(creada.id);
                            guardarLocal(conversaciones, idsEliminadosRecientemente);
                        }
                    } catch {}
                }
            } finally {
                creandoChat = false;
            }
        }

        async function enviarMensaje() {
            const conv = obtenerChatActivo();
            if (!conv || !esImplicado(conv)) return;
            const texto = (msgInput.value || '').trim();
            if (!texto) return;

            const pj = window.KIXUZ_ACTIVE_CHAR && !window.KIXUZ_ACTIVE_CHAR.esPlaceholder
                ? window.KIXUZ_ACTIVE_CHAR
                : { nombre: 'Personaje', handle: '@personaje' };

            const ahora = new Date();
            const ts = ahora.getTime();
            const nuevoMsg = {
                id: `msg_${ts}_${Math.random().toString(36).slice(2, 7)}`,
                ts,
                fechaISO: ahora.toISOString(),
                de: 'me',
                autor: pj.nombre,
                autorHandle: normHandle(pj.handle),
                hora: ahora.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                texto
            };

            conv.mensajes = normalizarYOrdenarMensajes(conv.mensajes, [nuevoMsg]);
            marcarChatComoLeido(conv);
            guardarLocal(conversaciones, idsEliminadosRecientemente);
            msgInput.value = '';
            renderMensajes();
            renderLista(searchInput.value);
            actualizarBadge();

            if (window.KIXUZ_DB?.guardarMensajesChat) {
                try { await window.KIXUZ_DB.guardarMensajesChat(conv.id, conv.mensajes); } catch {}
            }
        }

        trigger.addEventListener('click', () => { sidebar.classList.add('active'); volverLista(); });
        sidebar.querySelector('#kixuzClose1').addEventListener('click', () => sidebar.classList.remove('active'));
        sidebar.querySelector('#kixuzClose2').addEventListener('click', () => sidebar.classList.remove('active'));
        sidebar.querySelector('#kixuzBackBtn').addEventListener('click', volverLista);

        moreBtn.addEventListener('click', e => {
            e.stopPropagation();
            moreWrap.classList.toggle('open');
        });
        document.addEventListener('click', e => {
            if (!moreWrap.contains(e.target)) moreWrap.classList.remove('open');
        });

        sidebar.querySelector('#kixuzOpenCreateModalBtn').addEventListener('click', () => {
            miembrosPendientes = [];
            renderMiembrosPendientes();
            newChatInput.value = '';
            renderSugerenciasRapidas();
            modalBackdrop.classList.add('open');
            setTimeout(() => { try { newChatInput.focus(); } catch {} }, 40);
        });
        modalBackdrop.querySelector('#kixuzCancelModalBtn').addEventListener('click', () => modalBackdrop.classList.remove('open'));
        confirmCreateBtn.addEventListener('click', crearNuevaConversacion);
        modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) modalBackdrop.classList.remove('open'); });

        newChatInput.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if ((newChatInput.value || '').trim()) {
                    sumarTextoComoMiembro(newChatInput.value);
                    newChatInput.value = '';
                } else if (miembrosPendientes.length > 0) {
                    crearNuevaConversacion();
                }
            }
        });

        searchInput.addEventListener('input', e => renderLista(e.target.value));
        sidebar.querySelector('#kixuzSendBtn').addEventListener('click', enviarMensaje);
        msgInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); enviarMensaje(); } });

        const refrescarPorCambioDePersonaje = () => {
            idsEliminadosRecientemente = leerBorradosPersistentes();
            conversaciones = cargarLocal(idsEliminadosRecientemente);
            if (chatActivoId) {
                const act = obtenerChatActivo();
                if (act && esImplicado(act)) {
                    marcarChatComoLeido(act);
                    actualizarCabeceraConversacion(act);
                    renderMensajes();
                } else {
                    volverLista();
                }
            } else {
                renderLista(searchInput.value);
            }
            actualizarBadge();
        };

        window.addEventListener('kixuz:personajes-actualizados', refrescarPorCambioDePersonaje);
        window.addEventListener('kixuz:sesion-actualizada', refrescarPorCambioDePersonaje);
        document.getElementById('activeCharSelect')?.addEventListener('change', () => setTimeout(refrescarPorCambioDePersonaje, 30));

        if (window.KIXUZ_DB?.activo && window.KIXUZ_DB?.escucharChats) {
            window.KIXUZ_DB.escucharChats(nubeChats => {
                if (!Array.isArray(nubeChats)) return;
                const mapa = new Map();
                conversaciones.forEach(c => {
                    if (!idsEliminadosRecientemente.has(String(c.id))) {
                        mapa.set(String(c.id), c);
                    }
                });
                nubeChats.forEach(nc => {
                    const strId = String(nc.id);
                    if (idsEliminadosRecientemente.has(strId)) return;
                    const prev = mapa.get(strId);
                    mapa.set(strId, {
                        ...prev,
                        ...nc,
                        id: strId,
                        mensajes: normalizarYOrdenarMensajes(prev?.mensajes, nc.mensajes)
                    });
                });
                conversaciones = Array.from(mapa.values());
                guardarLocal(conversaciones, idsEliminadosRecientemente);
                if (chatActivoId) {
                    const act = obtenerChatActivo();
                    if (act && esImplicado(act)) {
                        marcarChatComoLeido(act);
                        renderMensajes();
                    }
                } else {
                    renderLista(searchInput.value);
                }
                actualizarBadge();
            });
        }

        actualizarBadge();
        renderLista();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montarChatUI);
    } else {
        montarChatUI();
    }
    window.addEventListener('load', () => {
        if (!document.querySelector('.kixuz-chat-trigger')) montarChatUI();
    });
})();

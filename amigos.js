(() => {
    const AMIGOS_KEY = 'kixuz_amigos_v1';
    const SOLICITUDES_KEY = 'kixuz_solicitudes_amistad_v1';

    const normHandle = h => {
        const limp = String(h || '').trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, '_');
        return limp ? '@' + limp : '';
    };

    function leerStorage(key) {
        try {
            const raw = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch {
            return [];
        }
    }

    function guardarStorage(key, lista, limite = 200) {
        try {
            localStorage.setItem(key, JSON.stringify(lista.slice(0, limite)));
        } catch {}
    }

    function leerAmigos() {
        return leerStorage(AMIGOS_KEY);
    }

    function guardarAmigos(lista) {
        guardarStorage(AMIGOS_KEY, lista, 200);
        window.dispatchEvent(new CustomEvent('kixuz:amigos-actualizados', { detail: lista }));
    }

    function leerSolicitudesAmistad() {
        return leerStorage(SOLICITUDES_KEY);
    }

    function guardarSolicitudesAmistad(lista) {
        guardarStorage(SOLICITUDES_KEY, lista, 200);
        window.dispatchEvent(new CustomEvent('kixuz:solicitudes-amistad-actualizadas', { detail: lista }));
    }

    function esAmigo(handle) {
        const h = normHandle(handle);
        if (!h) return false;
        return leerAmigos().some(a => normHandle(a.handle) === h);
    }

    function tieneSolicitudPendiente(handle) {
        const h = normHandle(handle);
        if (!h) return false;
        return leerSolicitudesAmistad().some(s =>
            s.estado === 'pendiente' &&
            (normHandle(s.paraHandle) === h || normHandle(s.deHandle) === h)
        );
    }

    async function agregarAmigo({ nombre = '', handle = '' }) {
        const h = normHandle(handle || nombre);
        if (!h) return leerAmigos();

        const nombreFinal = String(nombre || h.replace(/^@/, '')).trim();
        const actual = leerAmigos().filter(a => normHandle(a.handle) !== h);
        actual.unshift({ nombre: nombreFinal, handle: h, agregadoEn: Date.now() });
        guardarAmigos(actual);

        if (window.KIXUZ_DB?.enviarSolicitudAmistad) {
            try {
                await window.KIXUZ_DB.enviarSolicitudAmistad({ nombre: nombreFinal, handle: h });
            } catch {}
        }
        return actual;
    }

    async function enviarSolicitudAmistad({ nombre = '', handle = '', deHandle = '' }) {
        const paraH = normHandle(handle || nombre);
        if (!paraH) return leerSolicitudesAmistad();

        const sols = leerSolicitudesAmistad();
        const existe = sols.some(s =>
            s.estado === 'pendiente' &&
            normHandle(s.paraHandle) === paraH &&
            (!deHandle || normHandle(s.deHandle) === normHandle(deHandle))
        );
        if (!existe) {
            sols.unshift({
                id: 'sol_ami_' + Date.now(),
                deHandle: normHandle(deHandle) || normHandle(window.KIXUZ_ACTIVE_CHAR?.handle) || '@yo',
                paraHandle: paraH,
                paraNombre: String(nombre || paraH.replace(/^@/, '')).trim(),
                estado: 'pendiente',
                creadoEn: Date.now()
            });
            guardarSolicitudesAmistad(sols);
        }

        if (window.KIXUZ_DB?.enviarSolicitudAmistad) {
            try {
                await window.KIXUZ_DB.enviarSolicitudAmistad({ nombre, handle: paraH });
            } catch {}
        }
        return sols;
    }

    async function aceptarSolicitudAmistad(solicitudIdOrHandle) {
        const sols = leerSolicitudesAmistad();
        const target = sols.find(s =>
            s.id === solicitudIdOrHandle ||
            normHandle(s.deHandle) === normHandle(solicitudIdIdOrHandle) ||
            normHandle(s.paraHandle) === normHandle(solicitudIdOrHandle)
        );

        if (target) {
            target.estado = 'aceptada';
            guardarSolicitudesAmistad(sols);
            const hAmigo = normHandle(target.deHandle || target.paraHandle);
            if (hAmigo) {
                const actual = leerAmigos().filter(a => normHandle(a.handle) !== hAmigo);
                actual.unshift({
                    nombre: target.paraNombre || hAmigo.replace(/^@/, ''),
                    handle: hAmigo,
                    agregadoEn: Date.now()
                });
                guardarAmigos(actual);
            }
            if (window.KIXUZ_DB?.aceptarSolicitudAmistad) {
                try { await window.KIXUZ_DB.aceptarSolicitudAmistad(target); } catch {}
            }
        }
        return leerAmigos();
    }

    async function eliminarAmigo(handle) {
        const h = normHandle(handle);
        const filtrada = leerAmigos().filter(a => normHandle(a.handle) !== h);
        guardarAmigos(filtrada);

        if (window.KIXUZ_DB?.eliminarSolicitudAmistad) {
            try { await window.KIXUZ_DB.eliminarSolicitudAmistad(h); } catch {}
        }
        return filtrada;
    }

    window.KIXUZ_AMIGOS = {
        leerAmigos,
        leerSolicitudesAmistad,
        esAmigo,
        tieneSolicitudPendiente,
        agregarAmigo,
        enviarSolicitudAmistad,
        aceptarSolicitudAmistad,
        eliminarAmigo
    };
})();
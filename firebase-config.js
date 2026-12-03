import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    getDoc,
    doc,
    setDoc,
    deleteDoc,
    updateDoc,
    increment,
    arrayUnion,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBpCcFOBm8smfGe8bR8eAk04h9_b3g1ScU",
    authDomain: "kixuz-rol.firebaseapp.com",
    projectId: "kixuz-rol",
    storageBucket: "kixuz-rol.firebasestorage.app",
    messagingSenderId: "430394972675",
    appId: "1:430394972675:web:6811861650fde334c00c36"
};

const configurado = Boolean(
    firebaseConfig &&
    firebaseConfig.apiKey &&
    !String(firebaseConfig.apiKey).includes("DummyKey") &&
    !String(firebaseConfig.apiKey).includes("TU_API_KEY")
);

let app = null;
let auth = null;
let db = null;

if (configurado) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
}

function normalizarId(val) {
    return String(val || "").trim().toLowerCase();
}

function normalizarHandle(val) {
    const limp = normalizarId(val).replace(/^@+/, "").replace(/\s+/g, "_");
    return limp ? "@" + limp : "";
}

function normalizarFichaPersonaje(raw = {}) {
    const handle = normalizarHandle(raw.handle || raw.usuario || raw.nombre || "");
    const nombre = String(raw.nombre || handle.replace(/^@/, "") || "Personaje").trim();
    return {
        ...raw,
        id: raw.id || (raw.uidMaestro ? `${raw.uidMaestro}_${handle.replace(/^@/, "")}` : handle),
        nombre,
        handle,
        avatar: raw.avatar || raw.avatarData || raw.fotoPerfil || "",
        banner: raw.banner || raw.bannerData || raw.portada || "",
        fondo: raw.fondo || raw.fondoData || raw.background || "",
        bio: raw.bio || raw.biografia || "",
        edad: raw.edad || "",
        especie: raw.especie || raw.raza || "",
        genero: raw.genero || "",
        ocupacion: raw.ocupacion || "",
        universo: raw.universo || (Array.isArray(raw.universos) ? raw.universos[0] : "") || "",
        pareja: raw.pareja || raw.estadoSentimentalHandle || "",
        habilidades: Array.isArray(raw.habilidades) ? raw.habilidades : [],
        debilidades: Array.isArray(raw.debilidades) ? raw.debilidades : []
    };
}

function esCuentaKixuz(perfilCuenta, user) {
    const nombre = normalizarId(perfilCuenta?.nombreMaestro || user?.displayName || "");
    const email = normalizarId(perfilCuenta?.email || user?.email || "");
    return perfilCuenta?.rolSistema === "admin" || nombre === "kixuz" || email.startsWith("kixuz@");
}

function guardarLocalListaYActivo(personaje) {
    try {
        const ficha = normalizarFichaPersonaje(personaje);
        const existentes = JSON.parse(localStorage.getItem("kixuz_subpersonajes") || "[]");
        const filtrados = existentes.filter(
            p => normalizarId(p.handle) !== normalizarId(ficha.handle)
        );
        filtrados.push(ficha);
        localStorage.setItem("kixuz_subpersonajes", JSON.stringify(filtrados));
        localStorage.setItem("kixuz_personaje_activo", JSON.stringify(ficha));
    } catch {}
}

window.KIXUZ_DB = {
    activo: configurado,
    configurado,
    auth,
    db,
    usuarioActual: null,
    perfilCuenta: null,
    esAdmin: false,
    normalizarFichaPersonaje,

    obtenerIdentificadoresPersonajeActivo() {
        const ids = new Set();
        const activeHandle = normalizarHandle(window.KIXUZ_ACTIVE_CHAR?.handle || "");
        if (activeHandle && activeHandle !== "@nuevo_personaje") {
            ids.add(activeHandle);
            ids.add(activeHandle.replace(/^@/, ""));
        }
        try {
            const activoLocal = JSON.parse(localStorage.getItem("kixuz_personaje_activo") || "null");
            if (activoLocal?.handle) {
                const h = normalizarHandle(activoLocal.handle);
                ids.add(h);
                ids.add(h.replace(/^@/, ""));
            }
        } catch {}
        return ids;
    },

    obtenerIdentificadoresCuenta() {
        const ids = new Set();
        const miUid = normalizarId(auth?.currentUser?.uid || this.usuarioActual?.uid || this.perfilCuenta?.uid || "");
        if (miUid) ids.add(miUid);

        const miEmail = normalizarId(auth?.currentUser?.email || this.perfilCuenta?.email || "");
        if (miEmail) ids.add(miEmail);

        const apodo = normalizarId(this.perfilCuenta?.nombreMaestro || "");
        if (apodo) {
            ids.add(apodo);
            const apodoHandle = normalizarHandle(apodo);
            if (apodoHandle) {
                ids.add(apodoHandle);
                ids.add(apodoHandle.replace(/^@/, ""));
            }
        }

        try {
            const subs = JSON.parse(localStorage.getItem("kixuz_subpersonajes") || "[]");
            if (Array.isArray(subs)) {
                subs.forEach(p => {
                    const h = normalizarHandle(p?.handle || "");
                    if (h) {
                        ids.add(h);
                        ids.add(h.replace(/^@/, ""));
                    }
                });
            }
        } catch {}

        return ids;
    },

    obtenerMisIdentificadores() {
        const ids = this.obtenerIdentificadoresPersonajeActivo();
        this.obtenerIdentificadoresCuenta().forEach(x => ids.add(x));
        return ids;
    },

    esDuenioDePersonaje(personaje = null) {
        if (!personaje || personaje.esCuentaMaestra) return false;
        if (this.esAdmin) return true;

        const miUid = normalizarId(auth?.currentUser?.uid || this.usuarioActual?.uid || this.perfilCuenta?.uid || "");
        const duenioUid = normalizarId(personaje.uidMaestro || "");

        if (duenioUid && miUid) return duenioUid === miUid;
        if (duenioUid && !miUid) return false;

        try {
            const locales = JSON.parse(localStorage.getItem("kixuz_subpersonajes") || "[]");
            return locales.some(p => normalizarId(p.handle) === normalizarId(personaje.handle));
        } catch {
            return false;
        }
    },

    async cargarPerfilCuenta(userOrUid) {
        const user = typeof userOrUid === "string"
            ? (auth?.currentUser || { uid: userOrUid })
            : userOrUid;
        if (!configurado || !user?.uid) {
            this.perfilCuenta = null;
            this.esAdmin = false;
            return null;
        }
        try {
            const snap = await getDoc(doc(db, "cuentas", user.uid));
            const data = snap.exists() ? snap.data() : {};
            const admin = esCuentaKixuz(data, user);
            if (admin && data.rolSistema !== "admin") {
                await setDoc(doc(db, "cuentas", user.uid), { rolSistema: "admin" }, { merge: true });
                data.rolSistema = "admin";
            }
            this.perfilCuenta = { uid: user.uid, email: user.email || data.email || "", ...data };
            this.esAdmin = admin;
            window.dispatchEvent(new Event("kixuz:sesion-actualizada"));
            return this.perfilCuenta;
        } catch {
            this.esAdmin = esCuentaKixuz(null, user);
            return null;
        }
    },

    puedeEliminar(autorUid = "", autorHandle = "") {
        if (this.esAdmin) return true;
        const ids = this.obtenerMisIdentificadores();
        if (autorUid && ids.has(normalizarId(autorUid))) return true;
        if (autorHandle && ids.has(normalizarId(autorHandle))) return true;
        return false;
    },

    async registrarCuenta(emailOrObj, passwordArg, nombreMaestroArg) {
        const email = typeof emailOrObj === "object" ? emailOrObj.email : emailOrObj;
        const password = typeof emailOrObj === "object" ? emailOrObj.password : passwordArg;
        const nombreMaestro = typeof emailOrObj === "object" ? emailOrObj.nombreMaestro : nombreMaestroArg;
        const esKixuz = normalizarId(nombreMaestro) === "kixuz";

        if (!configurado) throw new Error("Firebase no configurado.");

        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (nombreMaestro) {
            try { await updateProfile(cred.user, { displayName: nombreMaestro }); } catch {}
        }
        this.usuarioActual = cred.user;
        localStorage.removeItem("kixuz_subpersonajes");
        localStorage.removeItem("kixuz_personaje_activo");

        const cuentaDoc = {
            nombreMaestro: nombreMaestro || email.split("@")[0],
            email,
            privacidad: "privada",
            rolSistema: esKixuz ? "admin" : "user",
            creadoEn: serverTimestamp()
        };
        await setDoc(doc(db, "cuentas", cred.user.uid), cuentaDoc, { merge: true });
        this.perfilCuenta = { uid: cred.user.uid, ...cuentaDoc };
        this.esAdmin = esKixuz;
        window.dispatchEvent(new Event("kixuz:sesion-actualizada"));
        return cred.user;
    },

    async iniciarSesion(emailOrObj, passwordArg) {
        const email = typeof emailOrObj === "object" ? emailOrObj.email : emailOrObj;
        const password = typeof emailOrObj === "object" ? emailOrObj.password : passwordArg;

        if (!configurado) throw new Error("Firebase no configurado.");

        const cred = await signInWithEmailAndPassword(auth, email, password);
        this.usuarioActual = cred.user;
        await this.cargarPerfilCuenta(cred.user);
        await this.cargarSubpersonajes();
        return cred.user;
    },

    async cerrarSesion() {
        localStorage.removeItem("kixuz_subpersonajes");
        localStorage.removeItem("kixuz_personaje_activo");
        if (configurado && auth) await signOut(auth);
        this.usuarioActual = null;
        this.perfilCuenta = null;
        this.esAdmin = false;
        window.dispatchEvent(new Event("kixuz:sesion-actualizada"));
    },

    async guardarSubpersonaje(personaje) {
        if (!personaje) return { modo: "bloqueado" };
        const ficha = normalizarFichaPersonaje(personaje);
        const miUidReal = auth?.currentUser?.uid || this.usuarioActual?.uid || this.perfilCuenta?.uid || "";

        if (ficha.uidMaestro && miUidReal && normalizarId(ficha.uidMaestro) !== normalizarId(miUidReal) && !this.esAdmin) {
            return { modo: "denegado" };
        }

        const handleLimpio = (ficha.handle || "char").toLowerCase().replace(/[^a-z0-9_]/g, "");
        const docId = ficha.id && String(ficha.id).includes("_")
            ? ficha.id
            : (miUidReal ? `${miUidReal}_${handleLimpio}` : "");

        const duenioFinal = ficha.uidMaestro || miUidReal || "invitado";
        const personajeConDuenio = { ...ficha, uidMaestro: duenioFinal };
        guardarLocalListaYActivo(personajeConDuenio);

        if (!configurado || !auth.currentUser) return { modo: "local" };

        const idFinal = docId || `${auth.currentUser.uid}_${handleLimpio}`;
        const payload = {
            ...personajeConDuenio,
            id: idFinal,
            uidMaestro: duenioFinal,
            actualizadoEn: serverTimestamp()
        };

        await setDoc(doc(db, "personajes", idFinal), payload, { merge: true });
        guardarLocalListaYActivo(payload);
        window.dispatchEvent(new Event("kixuz:personajes-actualizados"));
        return idFinal;
    },

    async eliminarSubpersonaje(handle, docId = "") {
        const miUidReal = auth?.currentUser?.uid || this.usuarioActual?.uid || this.perfilCuenta?.uid || "";
        const handleLimpio = (handle || "char").toLowerCase().replace(/[^a-z0-9_]/g, "");
        const idFinal = docId || (miUidReal ? `${miUidReal}_${handleLimpio}` : "");

        try {
            const existentes = JSON.parse(localStorage.getItem("kixuz_subpersonajes") || "[]");
            const filtrados = existentes.filter(p => normalizarId(p.handle) !== normalizarId(handle));
            localStorage.setItem("kixuz_subpersonajes", JSON.stringify(filtrados));

            const activoRaw = localStorage.getItem("kixuz_personaje_activo");
            if (activoRaw) {
                const activo = JSON.parse(activoRaw);
                if (normalizarId(activo.handle) === normalizarId(handle)) {
                    if (filtrados.length > 0) {
                        localStorage.setItem("kixuz_personaje_activo", JSON.stringify(filtrados[0]));
                    } else {
                        localStorage.removeItem("kixuz_personaje_activo");
                    }
                }
            }
        } catch {}

        if (configurado && auth.currentUser && idFinal) {
            try { await deleteDoc(doc(db, "personajes", idFinal)); } catch {}
        }

        window.dispatchEvent(new Event("kixuz:personajes-actualizados"));
        return true;
    },

    async cargarSubpersonajes() {
        if (!configurado || !auth.currentUser) {
            return JSON.parse(localStorage.getItem("kixuz_subpersonajes") || "[]").map(normalizarFichaPersonaje);
        }
        const q = query(collection(db, "personajes"), where("uidMaestro", "==", auth.currentUser.uid));
        const snap = await getDocs(q);
        const lista = snap.docs.map(d => normalizarFichaPersonaje({ id: d.id, ...d.data() }));
        localStorage.setItem("kixuz_subpersonajes", JSON.stringify(lista));

        if (lista.length > 0) {
            const activoRaw = localStorage.getItem("kixuz_personaje_activo");
            let activo = null;
            if (activoRaw) {
                try {
                    const parsed = JSON.parse(activoRaw);
                    activo = lista.find(p => normalizarId(p.handle) === normalizarId(parsed.handle));
                } catch {}
            }
            localStorage.setItem("kixuz_personaje_activo", JSON.stringify(activo || lista[0]));
        } else {
            localStorage.removeItem("kixuz_personaje_activo");
        }

        window.dispatchEvent(new Event("kixuz:personajes-actualizados"));
        return lista;
    },

    async listarPersonajesPublicos() {
        let locales = [];
        try {
            locales = JSON.parse(localStorage.getItem("kixuz_subpersonajes") || "[]").map(normalizarFichaPersonaje);
        } catch {
            locales = [];
        }
        if (!configurado) return locales;

        const mapa = new Map();
        locales.forEach(p => {
            if (p && p.handle && normalizarId(p.handle) !== "@cypher_hacker") {
                mapa.set(normalizarId(p.handle), p);
            }
        });

        try {
            const snap = await getDocs(collection(db, "personajes"));
            snap.docs.forEach(d => {
                const p = normalizarFichaPersonaje({ id: d.id, ...d.data() });
                if (p && p.handle && normalizarId(p.handle) !== "@cypher_hacker") {
                    const clave = normalizarId(p.handle);
                    const prev = mapa.get(clave) || {};
                    mapa.set(clave, {
                        ...prev,
                        ...p,
                        avatar: p.avatar || prev.avatar || "",
                        banner: p.banner || prev.banner || "",
                        fondo: p.fondo || prev.fondo || ""
                    });
                }
            });
        } catch {}

        try {
            const snapCuentas = await getDocs(collection(db, "cuentas"));
            snapCuentas.docs.forEach(d => {
                const c = d.data();
                const nombreC = String(c.nombreMaestro || "").trim();
                if (!nombreC) return;
                const handleC = normalizarHandle(nombreC);
                const clave = normalizarId(handleC);
                if (!mapa.has(clave)) {
                    mapa.set(clave, {
                        id: "cuenta_" + d.id,
                        uidMaestro: d.id,
                        nombre: nombreC.replace(/^@/, ""),
                        handle: handleC,
                        bio: "Cuenta Maestra registrada en KIXUZ.",
                        universos: ["#KIXUZ"],
                        esCuentaMaestra: true
                    });
                }
            });
        } catch {}

        return Array.from(mapa.values());
    },

    async buscarPersonajePublico(handle) {
        if (!handle) return null;
        const limpio = normalizarId(handle);
        const conArroba = normalizarHandle(limpio);
        const lista = await this.listarPersonajesPublicos();
        return lista.find(p => {
            const h = normalizarId(p.handle);
            return h === limpio || h === conArroba;
        }) || null;
    },

    async buscarDestinatario(identificador) {
        if (!configurado || !identificador) return null;
        const limpio = normalizarId(identificador);
        const sinArroba = limpio.replace(/^@/, "");
        const conArroba = normalizarHandle(sinArroba);

        try {
            const snapChars = await getDocs(collection(db, "personajes"));
            for (const d of snapChars.docs) {
                const c = d.data();
                const h = normalizarId(c.handle);
                const hSinArroba = h.replace(/^@/, "");
                const n = normalizarId(c.nombre);
                if (
                    (h && (h === limpio || h === conArroba || hSinArroba === sinArroba)) ||
                    (n && (n === limpio || n === sinArroba))
                ) {
                    return {
                        uid: c.uidMaestro || "",
                        nombre: c.nombre || identificador,
                        handle: normalizarHandle(c.handle || conArroba),
                        avatar: c.avatar || c.avatarData || ""
                    };
                }
            }
        } catch {}

        try {
            const snapCuentas = await getDocs(collection(db, "cuentas"));
            for (const d of snapCuentas.docs) {
                const u = d.data();
                const em = normalizarId(u.email);
                const nm = normalizarId(u.nombreMaestro);
                const nmHandle = normalizarHandle(nm);
                if (
                    (em && em === limpio) ||
                    (nm && (nm === limpio || nm === sinArroba)) ||
                    (nmHandle && (nmHandle === limpio || nmHandle === conArroba))
                ) {
                    return {
                        uid: d.id,
                        nombre: u.nombreMaestro || identificador,
                        handle: nmHandle || conArroba,
                        avatar: ""
                    };
                }
            }
        } catch {}

        return null;
    },

    async publicarPost({ contenido, universo = "", imagen = "", muroHandle = "", muroNombre = "" }) {
        let personaje = window.KIXUZ_ACTIVE_CHAR;
        if (!personaje || personaje.esPlaceholder) {
            try {
                personaje = JSON.parse(localStorage.getItem("kixuz_personaje_activo") || "null");
            } catch {}
        }
        if (!personaje) {
            personaje = {
                nombre: this.perfilCuenta?.nombreMaestro || "Personaje",
                handle: normalizarHandle(this.perfilCuenta?.nombreMaestro || "@rol")
            };
        }

        const autorHandleNorm = normalizarHandle(personaje.handle || personaje.nombre || "@rol");
        const muroHandleNorm = normalizarHandle(muroHandle || autorHandleNorm);
        const uid = auth?.currentUser?.uid || this.perfilCuenta?.uid || "invitado";

        if (!configurado) {
            return { modo: "local", autorUid: uid, autorHandle: autorHandleNorm, muroHandle: muroHandleNorm };
        }

        const docRef = await addDoc(collection(db, "publicaciones"), {
            autorNombre: personaje.nombre || autorHandleNorm.replace(/^@/, ""),
            autorHandle: autorHandleNorm,
            autorAvatar: personaje.avatar || personaje.avatarData || "",
            autorUid: uid,
            uidMaestro: uid,
            muroHandle: muroHandleNorm,
            muroNombre: muroNombre || (muroHandleNorm ? muroHandleNorm.replace(/^@/, "") : ""),
            contenido,
            universo: String(universo || "").trim(),
            imagen: imagen || "",
            kixiz: 0,
            respuestas: [],
            creadoAtMs: Date.now(),
            creadoEn: serverTimestamp()
        });
        return docRef.id;
    },

    async agregarRespuestaPost(postId, respuestaObj) {
        if (!configurado || !postId || postId.startsWith("local_")) return;
        await updateDoc(doc(db, "publicaciones", postId), {
            respuestas: arrayUnion(respuestaObj)
        });
    },

    async actualizarRespuestasPost(postId, respuestasArray) {
        if (!configurado || !postId || postId.startsWith("local_")) return;
        await updateDoc(doc(db, "publicaciones", postId), {
            respuestas: respuestasArray
        });
    },

    async eliminarPost(postId) {
        if (!configurado || !postId || postId.startsWith("local_")) return;
        await deleteDoc(doc(db, "publicaciones", postId));
    },

    async darKix(postId, delta = 1) {
        if (!configurado || !postId || postId.startsWith("local_")) return;
        await updateDoc(doc(db, "publicaciones", postId), {
            kixiz: increment(delta)
        });
    },

    escucharPosts(callback) {
        if (!configurado) return;
        const q = query(collection(db, "publicaciones"), orderBy("creadoEn", "desc"));
        return onSnapshot(q, snap => {
            const posts = snap.docs.map(d => {
                const data = d.data() || {};
                const autorHandle = normalizarHandle(data.autorHandle || data.autorNombre || "");
                const muroHandle = normalizarHandle(data.muroHandle || autorHandle);
                return {
                    id: d.id,
                    ...data,
                    autorHandle,
                    muroHandle
                };
            });
            callback(posts);
        }, () => {
            return onSnapshot(collection(db, "publicaciones"), snap => {
                const posts = snap.docs
                    .map(d => {
                        const data = d.data() || {};
                        const autorHandle = normalizarHandle(data.autorHandle || data.autorNombre || "");
                        const muroHandle = normalizarHandle(data.muroHandle || autorHandle);
                        return { id: d.id, ...data, autorHandle, muroHandle };
                    })
                    .sort((a, b) => {
                        const ta = a.creadoEn?.toMillis ? a.creadoEn.toMillis() : Number(a.creadoAtMs || 0);
                        const tb = b.creadoEn?.toMillis ? b.creadoEn.toMillis() : Number(b.creadoAtMs || 0);
                        return tb - ta;
                    });
                callback(posts);
            });
        });
    },

    // Privacidad estricta de chats:
    // - Grupal general ("grupo_general" / "todos"): todos lo ven.
    // - 1x1 ("privado") y Grupos reducidos ("grupo" / "grupo_especifico"):
    //   SOLO los personajes/usuarios explícitamente implicados.
    esImplicadoEnChat(chat) {
        if (!chat) return false;

        const parts = Array.isArray(chat.participantes) ? chat.participantes.map(normalizarId).filter(Boolean) : [];
        const miembros = Array.isArray(chat.miembros) ? chat.miembros.map(normalizarId).filter(Boolean) : [];
        const todosParticipantes = [...parts, ...miembros];

        // 1. Solo los grupos generales explícitos son públicos para todos
        if (chat.tipo === "grupo_general" || parts.includes("todos") || miembros.includes("todos")) {
            return true;
        }

        // Identificadores del personaje activo actual (estricto para 1x1 y grupos reducidos)
        const pjIds = this.obtenerIdentificadoresPersonajeActivo
            ? this.obtenerIdentificadoresPersonajeActivo()
            : new Set();

        const miUid = normalizarId(auth?.currentUser?.uid || this.usuarioActual?.uid || this.perfilCuenta?.uid || "");
        const apodoCuenta = normalizarId(this.perfilCuenta?.nombreMaestro || "");
        const apodoCuentaHandle = apodoCuenta ? normalizarHandle(apodoCuenta) : "";

        // Tokens que representan únicamente al personaje activo (o cuenta maestra si no hay sub-personaje activo)
        const misTokensActivos = new Set([...pjIds]);
        if (pjIds.size === 0) {
            if (miUid) misTokensActivos.add(miUid);
            if (apodoCuenta) misTokensActivos.add(apodoCuenta);
            if (apodoCuentaHandle) {
                misTokensActivos.add(apodoCuentaHandle);
                misTokensActivos.add(apodoCuentaHandle.replace(/^@/, ""));
            }
        }

        // Separar handles (@usuario) vs UIDs en la lista de participantes del chat
        const handlesEnChat = todosParticipantes
            .filter(p => p.startsWith("@"))
            .map(normalizarHandle)
            .filter(Boolean);

        // Si el chat tiene @handles definidos (lo estándar en KIXUZ), comprobar contra el personaje activo
        if (handlesEnChat.length > 0 && pjIds.size > 0) {
            return handlesEnChat.some(h => pjIds.has(h) || pjIds.has(h.replace(/^@/, "")));
        }

        // Si el chat fue dirigido a una Cuenta Maestra (por UID o apodo sin @handle de subpersonaje)
        if (misTokensActivos.size > 0 && todosParticipantes.some(p => {
            const pNorm = normalizarId(p);
            const pHandle = normalizarHandle(p);
            return (
                misTokensActivos.has(pNorm) ||
                misTokensActivos.has(pNorm.replace(/^@/, "")) ||
                (pHandle && misTokensActivos.has(pHandle))
            );
        })) {
            return true;
        }

        // Respaldo: si el creador del chat coincide con creadorHandle del personaje activo o creadorUid sin sub-personaje
        if (chat.creadorHandle && pjIds.size > 0) {
            const ch = normalizarHandle(chat.creadorHandle);
            if (pjIds.has(ch) || pjIds.has(ch.replace(/^@/, ""))) return true;
        }
        if (pjIds.size === 0 && miUid && normalizarId(chat.creadorUid) === miUid) {
            return true;
        }

        return false;
    },

    async crearConversacionChat({ nombre, usuario, tipo = "privado", destinatarioUid = "", participantesExtra = [] }) {
        const miUid = auth?.currentUser?.uid || this.perfilCuenta?.uid || "invitado";
        const miHandle = normalizarHandle(
            window.KIXUZ_ACTIVE_CHAR?.handle ||
            (() => { try { return JSON.parse(localStorage.getItem("kixuz_personaje_activo") || "null")?.handle || ""; } catch { return ""; } })()
        );
        const esGrupalGeneral = tipo === "grupo_general";
        const esGrupalEspecifico = tipo === "grupo" || tipo === "grupo_especifico";

        let destUidResuelto = normalizarId(destinatarioUid);
        let destHandleResuelto = normalizarHandle(usuario);

        if (configurado && usuario && !esGrupalGeneral && this.buscarDestinatario) {
            try {
                const encontrado = await this.buscarDestinatario(usuario);
                if (encontrado) {
                    if (!destUidResuelto && encontrado.uid) destUidResuelto = normalizarId(encontrado.uid);
                    if (encontrado.handle) destHandleResuelto = normalizarHandle(encontrado.handle);
                }
            } catch {}
        }

        // Guardar solo los @handles de los personajes implicados (y UIDs solo si no hay @handle)
        const handlesImplicados = Array.from(new Set([
            miHandle,
            destHandleResuelto,
            ...participantesExtra.map(p => normalizarHandle(p)).filter(Boolean)
        ].filter(Boolean)));

        const uidsFallback = [
            !miHandle ? miUid : "",
            !destHandleResuelto ? destUidResuelto : ""
        ].filter(Boolean);

        const baseParts = [...handlesImplicados, ...uidsFallback].filter(p => p !== "todos");

        const participantes = esGrupalGeneral
            ? Array.from(new Set([...baseParts, "todos"]))
            : Array.from(new Set(baseParts));

        const docData = {
            nombre: nombre || destHandleResuelto || usuario || "Chat",
            usuario: destHandleResuelto || usuario || "",
            destinatarioUid: destUidResuelto || "",
            creadorUid: miUid,
            creadorHandle: miHandle,
            tipo: esGrupalGeneral ? "grupo_general" : (esGrupalEspecifico ? "grupo" : "privado"),
            participantes,
            miembros: esGrupalGeneral ? ["todos"] : participantes,
            mensajes: [],
            actualizadoEn: serverTimestamp()
        };

        if (!configurado || !auth?.currentUser) {
            return { id: "chat_" + Date.now(), ...docData };
        }
        const ref = await addDoc(collection(db, "chats"), docData);
        return { id: ref.id, ...docData };
    },

    async agregarParticipanteChat(chatId, nuevoParticipante) {
        if (!configurado || !chatId || chatId.startsWith("chat_")) return;
        const limpio = normalizarHandle(nuevoParticipante) || normalizarId(nuevoParticipante);
        if (!limpio) return;
        await updateDoc(doc(db, "chats", chatId), {
            miembros: arrayUnion(limpio),
            participantes: arrayUnion(limpio)
        });
    },

    async guardarMensajesChat(chatId, mensajes) {
        if (!configurado || !chatId || chatId.startsWith("chat_")) return;
        const refDoc = doc(db, "chats", chatId);
        let finales = Array.isArray(mensajes) ? mensajes : [];
        try {
            const snap = await getDoc(refDoc);
            if (snap.exists()) {
                const remotos = Array.isArray(snap.data()?.mensajes) ? snap.data().mensajes : [];
                const mapa = new Map();
                [...remotos, ...finales].forEach((m, idx) => {
                    if (!m || typeof m !== "object") return;
                    const key = String(m.id || `${m.autorHandle || m.autor || ""}_${m.ts || ""}_${m.texto || ""}_${idx}`);
                    if (!mapa.has(key)) mapa.set(key, m);
                });
                finales = Array.from(mapa.values()).sort((a, b) => Number(a?.ts || 0) - Number(b?.ts || 0));
            }
        } catch {}
        await updateDoc(refDoc, {
            mensajes: finales,
            actualizadoEn: serverTimestamp()
        });
    },

    async eliminarConversacionChat(chatId) {
        if (!configurado || !chatId || chatId.startsWith("chat_")) return;
        await deleteDoc(doc(db, "chats", chatId));
    },

    escucharChats(callback) {
        if (!configurado) return;
        return onSnapshot(collection(db, "chats"), snap => {
            const lista = snap.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(c => this.esImplicadoEnChat(c));
            callback(lista);
        });
    },

    async enviarSolicitudVinculo({ tipo, destinoNombre, destinoHandle, destinoUid, relacion, relacionInversa = "", generacion = "actual", generacionInversa = "actual", rango = "miembro", clanNombre = "", clanes = [] }) {
        const miUid = auth?.currentUser?.uid || this.perfilCuenta?.uid || "invitado";
        const miChar = window.KIXUZ_ACTIVE_CHAR && !window.KIXUZ_ACTIVE_CHAR.esPlaceholder
            ? window.KIXUZ_ACTIVE_CHAR
            : { nombre: this.perfilCuenta?.nombreMaestro || "Personaje", handle: "@rol" };

        const paraHandleNorm = normalizarHandle(destinoHandle || destinoNombre);

        const solicitud = {
            tipo,
            estado: "pendiente",
            deUid: miUid,
            deNombre: miChar.nombre,
            deHandle: normalizarHandle(miChar.handle || miChar.nombre),
            paraUid: destinoUid || "",
            paraNombre: destinoNombre,
            paraHandle: paraHandleNorm,
            relacion,
            relacionInversa,
            generacion,
            generacionInversa,
            rango,
            clanNombre,
            clanes,
            creadoEn: serverTimestamp()
        };

        if (!configurado || !auth?.currentUser) return { modo: "local", solicitud };
        const ref = await addDoc(collection(db, "solicitudes_vinculo"), solicitud);
        return { id: ref.id, ...solicitud };
    },

    escucharSolicitudesVinculo(callback) {
        if (!configurado) return;
        return onSnapshot(collection(db, "solicitudes_vinculo"), snap => {
            const pjIds = this.obtenerIdentificadoresPersonajeActivo();
            const miUid = normalizarId(auth?.currentUser?.uid || this.usuarioActual?.uid || this.perfilCuenta?.uid || "");

            const pendientes = snap.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(s => {
                    if (s.estado !== "pendiente") return false;
                    const paraHandle = normalizarHandle(s.paraHandle || "");
                    const paraUid = normalizarId(s.paraUid || "");

                    if (paraHandle && pjIds.size > 0) {
                        return pjIds.has(paraHandle) || pjIds.has(paraHandle.replace(/^@/, ""));
                    }
                    if (paraUid && miUid) {
                        return paraUid === miUid;
                    }
                    return false;
                });
            callback(pendientes);
        });
    },

    async aceptarSolicitudVinculo(solicitud) {
        if (!configurado || !solicitud?.id) return;
        await updateDoc(doc(db, "solicitudes_vinculo", solicitud.id), {
            estado: "aceptada",
            aceptadaEn: serverTimestamp()
        });
        await addDoc(collection(db, "vinculos_aceptados"), {
            ...solicitud,
            estado: "aceptada",
            aceptadaEn: serverTimestamp()
        });
    },

    async rechazarSolicitudVinculo(solicitudId) {
        if (!configurado || !solicitudId) return;
        await deleteDoc(doc(db, "solicitudes_vinculo", solicitudId));
    },

    escucharVinculosAceptados(callback) {
        if (!configurado) return;
        return onSnapshot(collection(db, "vinculos_aceptados"), snap => {
            const lista = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            callback(lista);
        });
    }
};

if (configurado) {
    onAuthStateChanged(auth, async user => {
        window.KIXUZ_DB.usuarioActual = user;
        if (user) {
            await window.KIXUZ_DB.cargarPerfilCuenta(user);
            await window.KIXUZ_DB.cargarSubpersonajes();
        } else {
            window.KIXUZ_DB.perfilCuenta = null;
            window.KIXUZ_DB.esAdmin = false;
            window.dispatchEvent(new Event("kixuz:sesion-actualizada"));
            window.dispatchEvent(new Event("kixuz:personajes-actualizados"));
        }
    });
}

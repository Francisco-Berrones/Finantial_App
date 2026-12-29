// Mis Tarjetas: widget para la app Scriptable. Lee el resumen de tus tarjetas (solo lectura).
// La primera vez, ejecútalo dentro de Scriptable y pega tu llave: se guarda en el llavero del iPhone.
const BASE = "__URL__", CLAVE_PUBLICA = "__APIKEY__", APP = "__APP__";
const LLAVE = "mis-tarjetas-llave";

const C = (claro, oscuro) => Color.dynamic(new Color(claro), new Color(oscuro));
const FONDO = C("#FFFFFF", "#1C1C1E"), CUADRO = C("#F0F2F2", "#2C2C2E"), TINTA = C("#1A1A1A", "#F2F2F2"), GRIS = C("#565B5B", "#B4B8B8"), PISTA = C("#D5DADA", "#48484A");
const VERDE = C("#0F5F59", "#5CC4B8"), VERDE_CLARO = C("#87AFAC", "#3D7772"), ROJO = C("#8A3324", "#F59A85"), ROJO_CLARO = C("#C49991", "#906358");
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const pesos = (n) => (n < 0 ? "-$" : "$") + String(Math.abs(Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+$)/g, ",");
const dia = (iso) => (iso ? Number(iso.slice(8, 10)) + " " + MES[Number(iso.slice(5, 7)) - 1] : "");
const hoyISO = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
const momento = (iso) => { const d = new Date(iso); return d.getDate() + " " + MES[d.getMonth()] + ", " + d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); };

const archivos = FileManager.local();
const copia = archivos.joinPath(archivos.documentsDirectory(), "mis-tarjetas.json");

async function pedirLlave() {
  const a = new Alert();
  a.title = "Mis Tarjetas";
  a.message = "Pega la llave que creaste en Ajustes de tu app.";
  a.addSecureTextField("Llave");
  a.addAction("Guardar");
  a.addCancelAction("Cancelar");
  if ((await a.presentAlert()) === -1) return false;
  const v = a.textFieldValue(0).trim();
  if (!v) return false;
  Keychain.set(LLAVE, v);
  return true;
}

async function pedirDatos() {
  const r = new Request(BASE + "/rest/v1/rpc/resumen_tarjetas");
  r.method = "POST";
  r.timeoutInterval = 15;
  r.headers = { apikey: CLAVE_PUBLICA, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_llave: Keychain.get(LLAVE) });
  return r.loadJSON();
}

// Devuelve { datos, viejo } o { aviso }. Sin conexión usa la última copia guardada.
async function leer() {
  if (!Keychain.contains(LLAVE)) return { aviso: "Abre Scriptable y ejecuta este script" };
  try {
    const d = await pedirDatos();
    if (d && d.error === "llave_invalida") {
      if (archivos.fileExists(copia)) archivos.remove(copia);
      return { aviso: "Llave no válida. Crea otra en Ajustes", invalida: true };
    }
    if (!d || !Array.isArray(d.tarjetas)) throw new Error("Respuesta inesperada");
    archivos.writeString(copia, JSON.stringify(d));
    return { datos: d, viejo: false };
  } catch (e) {
    if (archivos.fileExists(copia)) return { datos: JSON.parse(archivos.readString(copia)), viejo: true };
    return { aviso: "Sin conexión" };
  }
}

function preparar(d) {
  const cards = d.tarjetas.map((t) => ({ nombre: t.nombre === "NU" ? "Nu" : t.nombre, limite: Number(t.limite) || 0, usado: Number(t.usado) || 0, pagar: Number(t.pagar) || 0, vence: t.vence }));
  const suma = (k) => cards.reduce((s, c) => s + c[k], 0);
  const todas = { nombre: "En total", limite: suma("limite"), usado: suma("usado"), pagar: suma("pagar"), total: true };
  return { cards, todas, semana: Number(d.semana) || 0, at: d.at };
}
const llena = (c) => !c.total && c.limite > 0 && c.usado / c.limite >= 0.9;

function texto(en, s, tam, color = TINTA, peso = "regular") {
  const t = en.addText(String(s));
  t.font = { regular: Font.systemFont, semi: Font.semiboldSystemFont, bold: Font.boldSystemFont }[peso](tam);
  t.textColor = color;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.7;
  return t;
}
function fila(en) { const s = en.addStack(); s.layoutHorizontally(); s.centerAlignContent(); return s; }
function parejas(en, izq, der) { const f = fila(en); izq(f); f.addSpacer(); der(f); return f; }

// Fuerte: lo de este periodo. Claro: lo que queda a meses.
function barra(en, c, ancho, alto = 6) {
  const pista = en.addStack();
  pista.layoutHorizontally();
  pista.size = new Size(ancho, alto);
  pista.cornerRadius = alto / 2;
  pista.backgroundColor = PISTA;
  const parte = (n) => (c.limite > 0 ? Math.min(1, Math.max(0, n / c.limite)) * ancho : 0);
  const fuerte = parte(c.pagar), claro = Math.max(0, parte(c.usado) - fuerte);
  const tramo = (w, color) => { if (w < 0.5) return; const s = pista.addStack(); s.size = new Size(w, alto); s.backgroundColor = color; };
  tramo(fuerte, llena(c) ? ROJO : VERDE);
  tramo(claro, llena(c) ? ROJO_CLARO : VERDE_CLARO);
  pista.addSpacer();
}
const vence = (c) => (c.pagar <= 0 || !c.vence ? "Sin pago" : c.vence < hoyISO() ? "¿Pagada?" : "Vence " + dia(c.vence));

function chico(w, x, viejo) {
  const quiere = (args.widgetParameter || "").trim().toLowerCase();
  const c = x.cards.find((t) => t.nombre.toLowerCase() === quiere) || x.todas;
  texto(w, c.nombre, 15, TINTA, "semi");
  w.addSpacer();
  texto(w, "Llevas", 13, GRIS);
  texto(w, pesos(c.pagar), 28, TINTA, "bold");
  w.addSpacer();
  barra(w, c, 122, 8);
  w.addSpacer(6);
  texto(w, "Quedan " + pesos(c.limite - c.usado), 13, llena(c) ? ROJO : GRIS);
  if (viejo) texto(w, "Al " + momento(x.at), 11, GRIS);
}

function mediano(w, x, viejo) {
  const celda = (f, s, color, peso) => { const k = f.addStack(); k.size = new Size(62, 0); k.addSpacer(); texto(k, s, 13, color, peso); };
  const cab = fila(w);
  texto(cab, (viejo ? "Sin conexión · " : "") + momento(x.at), 13, GRIS);
  cab.addSpacer();
  if (!viejo) { celda(cab, "Llevas", GRIS); cab.addSpacer(8); celda(cab, "Quedan", GRIS); }
  x.cards.slice(0, 4).forEach((c) => {
    w.addSpacer();
    const f = fila(w), n = f.addStack();
    n.size = new Size(62, 0);
    texto(n, c.nombre, 13, TINTA, "semi");
    n.addSpacer();
    f.addSpacer(8);
    barra(f, c, 84);
    f.addSpacer();
    celda(f, pesos(c.pagar), TINTA, "semi");
    f.addSpacer(8);
    celda(f, pesos(c.limite - c.usado), llena(c) ? ROJO : GRIS);
  });
}

function grande(w, x, viejo) {
  parejas(w, (f) => texto(f, "Llevas en total", 15, GRIS), (f) => texto(f, (viejo ? "Sin conexión · " : "") + momento(x.at), 13, GRIS));
  parejas(w, (f) => texto(f, pesos(x.todas.pagar), 28, TINTA, "bold"), (f) => texto(f, "Esta semana " + pesos(x.semana), 13, GRIS));
  x.cards.slice(0, 4).forEach((c) => {
    w.addSpacer(8);
    const k = w.addStack();
    k.layoutVertically();
    k.backgroundColor = CUADRO;
    k.cornerRadius = 12;
    k.setPadding(7, 12, 7, 12);
    parejas(k, (f) => { texto(f, c.nombre, 15, TINTA, "semi"); f.addSpacer(8); texto(f, vence(c), 13, GRIS); }, (f) => texto(f, pesos(c.pagar), 15, TINTA, "semi"));
    k.addSpacer(4);
    barra(k, c, 278);
    k.addSpacer(4);
    const meses = c.usado - c.pagar;
    parejas(k, (f) => texto(f, "Quedan " + pesos(c.limite - c.usado), 13, llena(c) ? ROJO : GRIS), (f) => texto(f, meses >= 1 ? "A meses " + pesos(meses) : "Sin meses", 13, GRIS));
  });
}

function bloqueo(w, x) {
  const t = (s, f) => { const k = w.addText(s); k.font = f; k.lineLimit = 1; k.minimumScaleFactor = 0.7; };
  t("Mis tarjetas", Font.semiboldSystemFont(14));
  t("Llevas " + pesos(x.todas.pagar), Font.systemFont(14));
  t("Quedan " + pesos(x.todas.limite - x.todas.usado), Font.systemFont(14));
}

async function crear(familia) {
  const r = await leer(), w = new ListWidget();
  const enBloqueo = familia.startsWith("accessory");
  if (!enBloqueo) { w.backgroundColor = FONDO; w.setPadding(16, 20, 16, 20); }
  if (APP) w.url = APP;
  // Es lo más pronto que se le pide a iOS; el momento exacto lo decide el iPhone.
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  if (!r.datos) { texto(w, "Mis tarjetas", 15, enBloqueo ? Color.white() : TINTA, "semi"); w.addSpacer(4); const t = texto(w, r.aviso, 13, enBloqueo ? Color.white() : GRIS); t.lineLimit = 3; return { w, r }; }
  const x = preparar(r.datos);
  if (enBloqueo) bloqueo(w, x);
  else if (familia === "small") chico(w, x, r.viejo);
  else if (familia === "medium") mediano(w, x, r.viejo);
  else grande(w, x, r.viejo);
  return { w, r };
}

if (config.runsInWidget) {
  Script.setWidget((await crear(config.widgetFamily || "medium")).w);
} else {
  let listo = Keychain.contains(LLAVE) || (await pedirLlave());
  let { w, r } = await crear("large");
  if (listo && r.invalida && (await pedirLlave())) ({ w, r } = await crear("large"));
  await w.presentLarge();
}
Script.complete();

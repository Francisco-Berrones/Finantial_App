// Parte común de los widgets para la app Scriptable. Leen tu app con una llave de solo lectura.
// La primera vez, ejecuta el script dentro de Scriptable y pega tu llave: se guarda en el llavero del iPhone.
const BASE = "__URL__", CLAVE_PUBLICA = "__APIKEY__", APP = "__APP__";
const LLAVE = "mis-tarjetas-llave"; // la misma para todos los widgets
const W = {}; // cada widget pone: titulo, rpc, lista, copia y dibujar

const C = (claro, oscuro) => Color.dynamic(new Color(claro), new Color(oscuro));
const FONDO = C("#FFFFFF", "#1C1C1E"), CUADRO = C("#F0F2F2", "#2C2C2E"), TINTA = C("#1A1A1A", "#F2F2F2"), GRIS = C("#565B5B", "#B4B8B8"), PISTA = C("#D5DADA", "#48484A");
const VERDE = C("#0F5F59", "#5CC4B8"), VERDE_CLARO = C("#87AFAC", "#3D7772"), ROJO = C("#8A3324", "#F59A85"), ROJO_CLARO = C("#C49991", "#906358");
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const pesos = (n) => (n < 0 ? "-$" : "$") + String(Math.abs(Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+$)/g, ",");
const centavos = (n) => { const v = Math.abs(Number(n) || 0), c = Math.round((v % 1) * 100); return c && c < 100 ? pesos(Math.floor(v)) + "." + String(c).padStart(2, "0") : pesos(v); };
const DIA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const dia = (iso) => (iso ? Number(iso.slice(8, 10)) + " " + MES[Number(iso.slice(5, 7)) - 1] : "");
const hoyISO = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
const momento = (iso) => { const d = new Date(iso); return d.getDate() + " " + MES[d.getMonth()] + ", " + d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); };

const archivos = FileManager.local();
const rutaCopia = () => archivos.joinPath(archivos.documentsDirectory(), W.copia);

async function pedirLlave() {
  const a = new Alert();
  a.title = W.titulo;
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
  const r = new Request(BASE + "/rest/v1/rpc/" + W.rpc);
  r.method = "POST";
  r.timeoutInterval = 15;
  r.headers = { apikey: CLAVE_PUBLICA, "Content-Type": "application/json" };
  r.body = JSON.stringify({ p_llave: Keychain.get(LLAVE) });
  return r.loadJSON();
}

// Devuelve { datos, viejo } o { aviso }. Sin conexión usa la última copia guardada.
async function leer() {
  if (!Keychain.contains(LLAVE)) return { aviso: "Abre Scriptable y ejecuta este script" };
  const copia = rutaCopia();
  try {
    const d = await pedirDatos();
    if (d && d.error === "llave_invalida") {
      if (archivos.fileExists(copia)) archivos.remove(copia);
      return { aviso: "Llave no válida. Crea otra en Ajustes", invalida: true };
    }
    if (!d || !Array.isArray(d[W.lista])) throw new Error("Respuesta inesperada");
    archivos.writeString(copia, JSON.stringify(d));
    return { datos: d, viejo: false };
  } catch (e) {
    if (archivos.fileExists(copia)) return { datos: JSON.parse(archivos.readString(copia)), viejo: true };
    return { aviso: "Sin conexión" };
  }
}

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

function icono(en, nombre, color, ancho = 20) {
  const i = en.addImage(SFSymbol.named(nombre).image);
  i.imageSize = new Size(ancho, 16);
  i.applyFittingContentMode();
  i.tintColor = color;
}
// Recuadro con un dato grande a la izquierda y texto a la derecha.
function cuadro(w, rotulo, valor, color, derecha) {
  const k = fila(w);
  k.backgroundColor = CUADRO;
  k.cornerRadius = 12;
  k.setPadding(8, 12, 8, 12);
  const a = k.addStack();
  a.layoutVertically();
  texto(a, rotulo, 15, GRIS);
  texto(a, valor, 28, color, "bold");
  k.addSpacer();
  const b = k.addStack();
  b.layoutVertically();
  derecha.forEach((s, i) => { if (i) b.addSpacer(3); const f = fila(b); f.addSpacer(); texto(f, s, 13, GRIS); });
}

async function crear(familia) {
  const r = await leer(), w = new ListWidget();
  const enBloqueo = familia.startsWith("accessory");
  if (!enBloqueo) { w.backgroundColor = FONDO; w.setPadding(16, 20, 16, 20); }
  if (APP) w.url = APP;
  // Es lo más pronto que se le pide a iOS; el momento exacto lo decide el iPhone.
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  if (r.datos) W.dibujar(w, r.datos, enBloqueo ? "bloqueo" : familia, r.viejo);
  else {
    texto(w, W.titulo, 15, enBloqueo ? Color.white() : TINTA, "semi");
    w.addSpacer(4);
    texto(w, r.aviso, 13, enBloqueo ? Color.white() : GRIS).lineLimit = 3;
  }
  return { w, r };
}

async function arrancar() {
  if (config.runsInWidget) {
    Script.setWidget((await crear(config.widgetFamily || "medium")).w);
  } else {
    const listo = Keychain.contains(LLAVE) || (await pedirLlave());
    const alto = "extraLargePortrait";
    let { w, r } = await crear(alto);
    if (listo && r.invalida && (await pedirLlave())) ({ w, r } = await crear(alto));
    try {
      await w.presentExtraLargePortrait();
    } catch (e) { // iPhone sin ese tamaño: se muestra el grande
      await (await crear("large")).w.presentLarge();
    }
  }
  Script.complete();
}

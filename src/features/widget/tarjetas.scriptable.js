// Mis Tarjetas: cuánto llevas y cuánto te queda en cada tarjeta.
function preparar(d) {
  const cards = d.tarjetas.map((t) => ({ nombre: t.nombre === "NU" ? "Nu" : t.nombre, limite: Number(t.limite) || 0, usado: Number(t.usado) || 0, pagar: Number(t.pagar) || 0, vence: t.vence }));
  const suma = (k) => cards.reduce((s, c) => s + c[k], 0);
  const todas = { nombre: "En total", limite: suma("limite"), usado: suma("usado"), pagar: suma("pagar"), total: true };
  return { cards, todas, semana: Number(d.semana) || 0, at: d.at };
}
const llena = (c) => !c.total && c.limite > 0 && c.usado / c.limite >= 0.9;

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

function extra(w, x, viejo) {
  parejas(w, (f) => texto(f, "Mis tarjetas", 17, TINTA, "semi"), (f) => texto(f, (viejo ? "Sin conexión · " : "") + momento(x.at), 13, GRIS));
  w.addSpacer(8);
  cuadro(w, "Llevas en total", pesos(x.todas.pagar), TINTA, ["Quedan " + pesos(x.todas.limite - x.todas.usado), "Esta semana " + pesos(x.semana)]);
  x.cards.slice(0, 4).forEach((c) => {
    const meses = c.usado - c.pagar;
    w.addSpacer();
    parejas(w, (f) => texto(f, c.nombre, 17, TINTA, "semi"), (f) => texto(f, pesos(c.pagar), 20, TINTA, "bold"));
    w.addSpacer(2);
    parejas(w, (f) => texto(f, vence(c), 13, GRIS), (f) => texto(f, meses >= 1 ? "A meses " + pesos(meses) : "Sin meses", 13, GRIS));
    w.addSpacer(6);
    barra(w, c, 302, 8);
    w.addSpacer(5);
    parejas(w, (f) => texto(f, "Quedan " + pesos(c.limite - c.usado), 13, llena(c) ? ROJO : GRIS), (f) => texto(f, "de " + pesos(c.limite), 13, GRIS));
  });
}

function bloqueo(w, x) {
  const t = (s, f) => { const k = w.addText(s); k.font = f; k.lineLimit = 1; k.minimumScaleFactor = 0.7; };
  t("Mis tarjetas", Font.semiboldSystemFont(14));
  t("Llevas " + pesos(x.todas.pagar), Font.systemFont(14));
  t("Quedan " + pesos(x.todas.limite - x.todas.usado), Font.systemFont(14));
}

Object.assign(W, {
  titulo: "Mis Tarjetas", rpc: "resumen_tarjetas", lista: "tarjetas", copia: "mis-tarjetas.json",
  dibujar(w, d, familia, viejo) {
    const x = preparar(d);
    ({ bloqueo, small: chico, medium: mediano, extraLargePortrait: extra }[familia] || grande)(w, x, viejo);
  },
});
await arrancar();

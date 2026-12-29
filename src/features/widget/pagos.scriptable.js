// Mis Pagos: lo que toca pagar esta semana (lunes a domingo) y lo que sigue.
const aFecha = (iso) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const banco = (s) => (s === "NU" ? "Nu" : s);

function prepararPagos(d) {
  const hoy = aFecha(hoyISO());
  const domingo = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + ((7 - hoy.getDay()) % 7));
  const pagos = d.pagos.filter((p) => p.fecha).map((p) => {
    const f = aFecha(p.fecha);
    return { nombre: banco(p.nombre).replace(/\s*\(.*\)$/, ""), monto: Number(p.monto) || 0, con: p.con && banco(p.con), est: p.est, f, dias: Math.round((f - hoy) / 86400000), toca: f <= domingo };
  }).sort((a, b) => a.f - b.f);
  const semana = pagos.filter((p) => p.toca);
  return { pagos, semana, total: semana.reduce((s, p) => s + p.monto, 0), at: d.at };
}
const cuando = (p) => (p.dias < 0 ? "Atrasado" : p.dias === 0 ? "Hoy" : p.dias === 1 ? "Mañana" : DIA[p.f.getDay()].toLowerCase() + " " + p.f.getDate() + " " + MES[p.f.getMonth()]);
const tono = (p) => (p.dias <= 0 ? ROJO : p.toca ? VERDE : GRIS);
const cuanto = (p) => (p.est ? "~" : "") + pesos(p.monto);

function chicoPagos(w, x, viejo) {
  const p = x.pagos[0];
  texto(w, "Esta semana", 15, TINTA, "semi");
  w.addSpacer();
  texto(w, pesos(x.total), 28, TINTA, "bold");
  texto(w, x.semana.length === 0 ? "Nada por pagar" : x.semana.length === 1 ? "1 pago" : x.semana.length + " pagos", 13, GRIS);
  w.addSpacer();
  if (p) {
    texto(w, p.nombre + (p.toca ? "" : " " + cuanto(p)), 13, TINTA, "semi");
    texto(w, (p.toca ? "" : "Sigue: ") + cuando(p), 13, tono(p));
  }
  if (viejo) texto(w, "Al " + momento(x.at), 11, GRIS);
}

function cabecera(w, x, viejo) {
  parejas(w, (f) => texto(f, "Esta semana", 15, TINTA, "semi"), (f) => texto(f, (viejo ? "Sin conexión · " : "") + momento(x.at), 13, GRIS));
}

function medianoPagos(w, x, viejo) {
  cabecera(w, x, viejo);
  parejas(w, (f) => texto(f, pesos(x.total), 20, TINTA, "bold"), (f) => { if (!x.semana.length) texto(f, "Nada por pagar", 13, GRIS); });
  x.pagos.slice(0, 3).forEach((p) => {
    w.addSpacer();
    const f = fila(w), c = f.addStack();
    c.size = new Size(80, 0);
    texto(c, cuando(p), 13, tono(p), p.toca ? "semi" : "regular");
    c.addSpacer();
    texto(f, p.nombre, 13, TINTA, p.toca ? "semi" : "regular");
    f.addSpacer();
    texto(f, cuanto(p), 13, TINTA, p.toca ? "semi" : "regular");
  });
}

function grandePagos(w, x, viejo, caben = 5) {
  if (caben > 5) {
    parejas(w, (f) => texto(f, "Mis pagos", 17, TINTA, "semi"), (f) => texto(f, (viejo ? "Sin conexión · " : "") + momento(x.at), 13, GRIS));
    w.addSpacer(8);
    cuadro(w, "Por pagar esta semana", pesos(x.total), TINTA, [x.semana.length === 1 ? "1 pago" : x.semana.length + " pagos"]);
    w.addSpacer(4);
  } else {
    cabecera(w, x, viejo);
    texto(w, pesos(x.total), 28, TINTA, "bold");
  }
  const filas = (lista) => lista.forEach((p) => {
    w.addSpacer(7);
    parejas(w, (f) => texto(f, p.nombre, 15, TINTA, "semi"), (f) => texto(f, cuanto(p), 15, TINTA, "semi"));
    parejas(w, (f) => texto(f, cuando(p), 13, tono(p)), (f) => texto(f, p.con ? "Se carga a " + p.con : p.est ? "Aún no corta" : p.dias > 1 ? "En " + p.dias + " días" : "", 13, GRIS));
  });
  const deSemana = x.semana.slice(0, caben), sobran = x.semana.length - deSemana.length;
  if (!deSemana.length) texto(w, "Nada por pagar", 13, GRIS);
  filas(deSemana);
  const luego = x.pagos.filter((p) => !p.toca).slice(0, caben - deSemana.length);
  if (luego.length) { w.addSpacer(9); texto(w, "Después", 13, GRIS, "semi"); filas(luego); }
  w.addSpacer();
  if (sobran > 0) texto(w, "Y " + sobran + " más esta semana", 13, GRIS);
}

function bloqueoPagos(w, x) {
  const p = x.pagos[0];
  const t = (s, f) => { const k = w.addText(s); k.font = f; k.lineLimit = 1; k.minimumScaleFactor = 0.7; };
  t("Semana " + pesos(x.total), Font.semiboldSystemFont(14));
  if (p) { t(p.nombre + " " + cuanto(p), Font.systemFont(14)); t(cuando(p), Font.systemFont(14)); }
}

Object.assign(W, {
  titulo: "Mis Pagos", rpc: "proximos_pagos", lista: "pagos", copia: "mis-pagos.json",
  dibujar(w, d, familia, viejo) {
    const x = prepararPagos(d);
    ({ bloqueo: bloqueoPagos, small: chicoPagos, medium: medianoPagos, extraLargePortrait: (a, b, c) => grandePagos(a, b, c, 9) }[familia] || grandePagos)(w, x, viejo);
  },
});
await arrancar();

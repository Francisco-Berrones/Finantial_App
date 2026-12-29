// Pulso Semanal: lo que entra, apartas, pagas y te queda cada semana. El plan se cruza con los montos y pagos reales de la app.
const aDia = (iso) => Math.round(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86400000);
const corta = (n) => dia(new Date(n * 86400000).toISOString());

// Monto y estado reales de un pago del plan. Una tarjeta sin cortar aún puede subir, por eso no baja del monto planeado.
function real(p, d) {
  const es = (s) => s.toLowerCase().startsWith(p.que.toLowerCase());
  const lim = aDia(p.limite || p.dia), v = d.vivos.find((x) => x.fecha && !x.con && es(x.nombre));
  const abonos = d.pagado.filter((x) => es(x.que) && aDia(x.fecha) <= lim + 5 && aDia(x.fecha) > lim - 25).reduce((s, x) => s + Number(x.monto), 0);
  const falta = v ? aDia(v.fecha) - lim : null, hecho = falta !== null && falta > 12;
  let monto = Number(p.monto);
  if (hecho) monto = abonos || monto;
  else if (falta !== null && falta >= -12) monto = v.est ? Math.max(monto, abonos + Number(v.monto)) : abonos + Number(v.monto);
  return { que: p.que, dia: aDia(p.dia), monto, hecho, est: !hecho && (falta !== null && falta >= -12 ? v.est : p.est), apartado: p.apartado };
}

function prepararPulso(d) {
  const hoy = aDia(hoyISO()), pagos = d.pagos.map((p) => real(p, d));
  let antes = 0;
  const semanas = d.semanas.map((s) => {
    const lunes = aDia(s.lunes), suyos = pagos.filter((p) => p.dia >= lunes && p.dia <= lunes + 6);
    const x = { lunes, antes, sueldo: s.sueldo, fondo: s.fondo, apartas: s.apartas.reduce((t, a) => t + a.monto, 0), conceptos: s.apartas.map((a) => a.que).join(" · "), pagos: suyos.filter((p) => !p.apartado) };
    x.total = suyos.reduce((t, p) => t + p.monto, 0); // con lo ya apartado, como la renta
    x.pagas = x.pagos.reduce((t, p) => t + p.monto, 0);
    x.queda = antes = Math.floor(antes + x.sueldo + x.fondo - x.apartas - x.pagas + 0.001);
    return x;
  });
  const i = semanas.findIndex((s) => hoy >= s.lunes && hoy <= s.lunes + 6);
  const lunes = i < 0 ? hoy : semanas[i].lunes, dom = lunes + 6;
  const cortes = (d.cortes || []).map((c) => ({ que: c.que, dia: aDia(c.dia), corte: true })).filter((c) => c.dia >= hoy && c.dia <= dom);
  const lista = [...pagos.filter((p) => p.dia >= lunes && p.dia <= dom), ...cortes].sort((a, b) => a.dia - b.dia).concat(pagos.filter((p) => p.dia > dom && !p.hecho));
  return { hoy, lista, s: semanas[i], luego: i < 0 ? [] : semanas.slice(i + 1), at: d.at };
}
const rotulo = (s) => (s.queda < 0 ? "Te faltan" : "Te quedan");
const rango = (s) => corta(s.lunes) + " a " + corta(s.lunes + 6);

function chicoPulso(w, { s, at }, viejo) {
  texto(w, rotulo(s), 15, TINTA, "semi");
  w.addSpacer();
  texto(w, pesos(Math.abs(s.queda)), 28, s.queda < 0 ? ROJO : TINTA, "bold");
  texto(w, "esta semana", 13, GRIS);
  w.addSpacer();
  texto(w, "Apartas " + pesos(s.apartas), 13, GRIS);
  texto(w, viejo ? "Al " + momento(at) : "Pagas " + pesos(s.pagas), 13, GRIS);
}

function medianoPulso(w, { s, at }, viejo) {
  parejas(w, (f) => texto(f, rotulo(s) + " esta semana", 15, TINTA, "semi"), (f) => texto(f, viejo ? "Al " + momento(at) : rango(s), 13, GRIS));
  texto(w, pesos(Math.abs(s.queda)), 28, s.queda < 0 ? ROJO : TINTA, "bold");
  w.addSpacer();
  const f = fila(w);
  [["Tienes", s.antes + s.sueldo + s.fondo], ["Apartas", s.apartas], ["Pagas", s.pagas]].forEach(([k, v], i) => {
    if (i) f.addSpacer(8);
    const c = f.addStack();
    c.layoutVertically();
    c.size = new Size(95, 0);
    c.backgroundColor = CUADRO;
    c.cornerRadius = 10;
    c.setPadding(6, 10, 6, 10);
    const a = fila(c); texto(a, k, 13, GRIS); a.addSpacer();
    const b = fila(c); texto(b, pesos(v), 15, TINTA, "semi"); b.addSpacer();
  });
}

const fechaLarga = (n) => { const h = aDia(hoyISO()); return n === h ? "Hoy" : n === h + 1 ? "Mañana" : DIA[new Date(n * 86400000).getUTCDay()] + " " + corta(n); };

// Pagos por semana. Fuerte: la semana actual.
function grafica(w, semanas) {
  const tope = Math.max(1, ...semanas.map((s) => s.total)), g = w.addStack();
  g.layoutHorizontally();
  g.bottomAlignContent();
  semanas.forEach((s, i) => {
    if (i) g.addSpacer();
    const c = g.addStack();
    c.layoutVertically();
    c.centerAlignContent();
    c.size = new Size(46, 0);
    const centro = (pinta) => { const f = fila(c); f.addSpacer(); pinta(f); f.addSpacer(); };
    centro((f) => texto(f, s.total >= 1000 ? "$" + (s.total / 1000).toFixed(1) + "k" : pesos(s.total), 11, i ? GRIS : TINTA, i ? "regular" : "semi"));
    c.addSpacer(3);
    centro((f) => { const b = f.addStack(); b.size = new Size(26, Math.max(3, Math.round((s.total / tope) * 64))); b.cornerRadius = 3; b.backgroundColor = i ? VERDE_CLARO : VERDE; });
    c.addSpacer(4);
    centro((f) => texto(f, corta(s.lunes), 11, GRIS));
  });
}

function grandePulso(w, x, viejo, extra = false) {
  const { s, luego, at } = x;
  parejas(w, (f) => texto(f, "Pulso semanal", 17, TINTA, "semi"), (f) => texto(f, viejo ? "Al " + momento(at) : rango(s), 13, GRIS));
  w.addSpacer(8);
  cuadro(w, rotulo(s) + " esta semana", pesos(Math.abs(s.queda)), s.queda < 0 ? ROJO : TINTA, ["Tienes " + pesos(s.antes + s.sueldo + s.fondo), "Apartas " + pesos(s.apartas), "Pagas " + pesos(s.pagas)]);
  w.addSpacer(10);
  texto(w, "Pagos y cortes", 15, TINTA, "semi");
  if (s.fondo) renglonPulso(w, extra, "arrow.down.circle", "Saca del fondo", pesos(s.fondo), VERDE);
  x.lista.slice(0, (extra ? 7 : 6) - (s.fondo ? 1 : 0)).forEach((p) => {
    const tarde = !p.corte && !p.hecho && p.dia < x.hoy, urge = !p.corte && !p.hecho && !tarde && p.dia <= x.hoy + 1;
    renglonPulso(w, extra, p.hecho ? "checkmark.circle.fill" : p.corte ? "scissors" : "banknote", fechaLarga(p.dia) + " · " + (p.corte ? "Corta " : "") + p.que + (p.est ? " (est.)" : ""),
      p.corte ? "Corte" : p.hecho ? "Pagado" : tarde ? "¿Pagado?" : centavos(p.monto), p.hecho ? VERDE : tarde || urge ? ROJO : p.corte ? GRIS : null);
  });
  w.addSpacer();
  if (!extra) return;
  texto(w, "Pagos por semana", 15, TINTA, "semi");
  w.addSpacer(4);
  grafica(w, [s, ...luego].slice(0, 6));
  const mal = luego.find((l) => l.queda < 0);
  if (mal) { w.addSpacer(8); const f = fila(w); icono(f, "exclamationmark.triangle", ROJO); f.addSpacer(8); texto(f, "Semana del " + corta(mal.lunes) + ": faltan " + pesos(-mal.queda), 13, ROJO); }
}

function renglonPulso(w, extra, simbolo, que, valor, color) {
  w.addSpacer(extra ? 13 : 9);
  const f = fila(w);
  icono(f, simbolo, color || GRIS);
  f.addSpacer(8);
  texto(f, que, 13, color === ROJO ? ROJO : TINTA);
  f.addSpacer();
  texto(f, valor, 13, color || TINTA, color === GRIS ? "regular" : "semi");
}

function bloqueoPulso(w, { s }) {
  const t = (v, f) => { const k = w.addText(v); k.font = f; k.lineLimit = 1; k.minimumScaleFactor = 0.7; };
  t(rotulo(s) + " " + pesos(Math.abs(s.queda)), Font.semiboldSystemFont(14));
  t("Apartas " + pesos(s.apartas), Font.systemFont(14));
  t("Pagas " + pesos(s.pagas), Font.systemFont(14));
}

Object.assign(W, {
  titulo: "Pulso Semanal", rpc: "pulso_semanal", lista: "semanas", copia: "pulso-semanal.json",
  dibujar(w, d, familia, viejo) {
    const x = prepararPulso(d);
    if (!x.s) { texto(w, "Pulso Semanal", 15, familia === "bloqueo" ? Color.white() : TINTA, "semi"); texto(w, "Falta el plan de esta semana", 13, familia === "bloqueo" ? Color.white() : GRIS).lineLimit = 2; return; }
    ({ bloqueo: bloqueoPulso, small: chicoPulso, medium: medianoPulso, extraLargePortrait: (a, b, c) => grandePulso(a, b, c, true) }[familia] || grandePulso)(w, x, viejo);
  },
});
await arrancar();

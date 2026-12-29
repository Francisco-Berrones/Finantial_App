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
    x.pagas = x.pagos.reduce((t, p) => t + p.monto, 0);
    x.queda = antes = Math.floor(antes + x.sueldo + x.fondo - x.apartas - x.pagas + 0.001);
    return x;
  });
  const i = semanas.findIndex((s) => hoy >= s.lunes && hoy <= s.lunes + 6);
  return { s: semanas[i], luego: i < 0 ? [] : semanas.slice(i + 1), at: d.at };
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

function grandePulso(w, { s, luego, at }, viejo) {
  parejas(w, (f) => texto(f, rotulo(s) + " esta semana", 15, TINTA, "semi"), (f) => texto(f, viejo ? "Al " + momento(at) : rango(s), 13, GRIS));
  texto(w, pesos(Math.abs(s.queda)), 28, s.queda < 0 ? ROJO : TINTA, "bold");
  let filas = 0;
  const renglon = (a, b, color = TINTA) => { filas++; w.addSpacer(6); parejas(w, (f) => texto(f, a, 15, color), (f) => texto(f, b, 15, color, "semi")); };
  if (s.antes) renglon("Quedó de antes", pesos(s.antes), s.antes < 0 ? ROJO : TINTA);
  renglon("Sueldo", pesos(s.sueldo));
  if (s.fondo) renglon("Saca del fondo", pesos(s.fondo), VERDE);
  renglon("Aparta: " + s.conceptos, "-" + pesos(s.apartas));
  s.pagos.slice(0, 3).forEach((p) => renglon((p.hecho ? "Pagado: " : "Paga: ") + p.que + ", " + corta(p.dia), (p.est ? "~" : "") + "-" + pesos(p.monto), p.hecho ? GRIS : TINTA));
  if (!s.pagos.length) renglon("Otros pagos", "Ninguno", GRIS);
  w.addSpacer();
  if (luego.length) parejas(w, (f) => texto(f, "Próximas semanas", 13, GRIS, "semi"), (f) => texto(f, "Quedan", 13, GRIS));
  luego.slice(0, filas > 5 ? 3 : 4).forEach((x) => renglon(corta(x.lunes) + (x.pagos.length ? ": " + x.pagos.map((p) => p.que).join(", ") : ""), pesos(x.queda), x.queda < 0 ? ROJO : TINTA));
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
    ({ bloqueo: bloqueoPulso, small: chicoPulso, medium: medianoPulso }[familia] || grandePulso)(w, x, viejo);
  },
});
await arrancar();

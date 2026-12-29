import { useState } from "react";
import { ChevronDown } from "lucide-react";
import Sheet from "../../shared/Sheet";
import { etiquetaMes, etiquetaTarjeta } from "../estados/estadosDeCuenta";

const DIAS = Array.from({ length: 31 }, (_, i) => String(i + 1));
const MESES = Array.from({ length: 12 }, (_, i) => ({ valor: String(i + 1), nombre: etiquetaMes(`2026-${i + 1}`) }));

function Selector({ id, label, value, onChange, children }) {
  return (
    <div>
      <label className="sheet-label" htmlFor={id}>{label}</label>
      <div className="sheet-campo">
        <select id={id} data-testid={id} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
        <ChevronDown size={18} />
      </div>
    </div>
  );
}

export default function NuevaSuscripcionSheet({ cuentas, tarjetas, categorias, session, addSuscripcion, onChange, onClose }) {
  const [nombre, setNombre] = useState("");
  const [monto, setMonto] = useState("");
  const [frecuencia, setFrecuencia] = useState("mensual");
  const [diaCobro, setDiaCobro] = useState("");
  const [mesCobro, setMesCobro] = useState("");
  const [destino, setDestino] = useState(""); // "tarjeta:<id>" o "cuenta:<id>"
  const [categoriaId, setCategoriaId] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const validar = () => {
    if (!nombre.trim()) return "Escribe el nombre de la suscripción.";
    if (!(parseFloat(monto) > 0)) return "Escribe cuánto te cobran.";
    if (!diaCobro) return "Elige el día de cobro.";
    if (frecuencia === "anual" && !mesCobro) return "Elige el mes de cobro.";
    if (!destino) return "Elige con qué se paga.";
    return "";
  };

  const guardar = async () => {
    if (guardando) return;
    const problema = validar();
    setError(problema);
    if (problema) return;
    setGuardando(true);
    const corte = destino.indexOf(":");
    const ok = await addSuscripcion({
      nombre, monto, frecuencia, diaCobro, mesCobro, categoriaId,
      targetTipo: destino.slice(0, corte),
      targetId: destino.slice(corte + 1),
      userId: session.user.id,
    });
    if (ok) {
      await onChange();
      onClose();
      return;
    }
    setGuardando(false);
  };

  return (
    <Sheet titulo="Nueva suscripción" sub="Renta, streaming, gimnasio…" testid="nueva-suscripcion" onClose={onClose}>
      <label className="sheet-label" htmlFor="suscripciones-nombre-input">Nombre</label>
      <div className="sheet-campo"><input id="suscripciones-nombre-input" placeholder="Ej. Netflix" data-testid="suscripciones-nombre-input" value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
      <label className="sheet-label" htmlFor="suscripciones-monto-input">Monto</label>
      <div className="sheet-campo monto">
        <span className="signo">$</span>
        <input id="suscripciones-monto-input" className="mono" inputMode="decimal" placeholder="0.00" data-testid="suscripciones-monto-input" value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^0-9.]/g, ""))} />
      </div>
      <div className="sheet-dos">
        <Selector id="suscripciones-frecuencia-select" label="Se cobra" value={frecuencia} onChange={setFrecuencia}>
          <option value="mensual">Cada mes</option>
          <option value="anual">Cada año</option>
        </Selector>
        <Selector id="suscripciones-dia-cobro-select" label="Día" value={diaCobro} onChange={setDiaCobro}>
          <option value="" disabled>Elige</option>
          {DIAS.map((d) => <option key={d} value={d}>{d}</option>)}
        </Selector>
      </div>
      {frecuencia === "anual" && (
        <Selector id="suscripciones-mes-cobro-select" label="Mes" value={mesCobro} onChange={setMesCobro}>
          <option value="" disabled>Elige</option>
          {MESES.map((m) => <option key={m.valor} value={m.valor}>{m.nombre}</option>)}
        </Selector>
      )}
      <Selector id="suscripciones-target-select" label="Se paga con" value={destino} onChange={setDestino}>
        <option value="" disabled>Elige una tarjeta o cuenta</option>
        {tarjetas.length > 0 && <optgroup label="Tarjetas">{tarjetas.map((t) => <option key={t.id} value={`tarjeta:${t.id}`}>{etiquetaTarjeta(t, tarjetas)}</option>)}</optgroup>}
        {cuentas.length > 0 && <optgroup label="Cuentas">{cuentas.map((c) => <option key={c.id} value={`cuenta:${c.id}`}>{c.nombre}</option>)}</optgroup>}
      </Selector>
      <Selector id="suscripciones-categoria-select" label="Categoría (opcional)" value={categoriaId} onChange={setCategoriaId}>
        <option value="">Sin categoría</option>
        {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
      </Selector>
      {error && <p className="sheet-error" role="alert">{error}</p>}
      <button type="button" className="sheet-btn" data-testid="suscripciones-save-button" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar suscripción"}</button>
    </Sheet>
  );
}

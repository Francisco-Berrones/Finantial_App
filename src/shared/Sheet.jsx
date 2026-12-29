import { createPortal } from "react-dom";
import { X } from "lucide-react";

// Hoja que sube desde abajo. Se monta en la raíz de la app porque dentro de una
// pantalla animada (transform) `position: fixed` deja de cubrir toda la vista.
export default function Sheet({ titulo, sub, alerta = false, testid, onClose, children }) {
  return createPortal(
    <div className="sheet-backdrop" data-testid={`${testid}-backdrop`} onClick={onClose}>
      <style>{`
        .sheet-backdrop {
          --bg: #F7F9FB; --surface: #FFFFFF; --surface-low: #F2F4F6; --surface-hi: #E6E8EA; --on-surface: #1A1C1E; --on-surface-variant: #44474E;
          --outline-variant: #C6C6CD; --primary: #000000; --on-primary: #FFFFFF; --expense: #BA1A1A; --income: #1B5E20;
          --secondary-container: #D5E3FD; --on-secondary-container: #57657B;
          position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(2px); z-index: 60; display: flex; align-items: flex-end; justify-content: center;
        }
        .app-root[data-theme="dark"] .sheet-backdrop {
          --bg: #1B1F23; --surface: #262B30; --surface-low: #33393F; --surface-hi: #33393F; --on-surface: #E2E2E6; --on-surface-variant: #C4C6D0;
          --outline-variant: #43474E; --primary: #DAE2FD; --on-primary: #131B2E; --expense: #FFB4AB; --income: #6DDD8C;
          --secondary-container: #3A4A63; --on-secondary-container: #B8C6E0;
        }
        .sheet { box-sizing: border-box; width: 100%; max-width: 480px; max-height: 92vh; overflow-y: auto; background: var(--bg); color: var(--on-surface); border-radius: 28px 28px 0 0; padding: 12px 20px calc(20px + env(safe-area-inset-bottom)); font-family: Inter, sans-serif; box-shadow: 0 -8px 30px rgba(0,0,0,0.2); }
        .sheet * { box-sizing: border-box; }
        .sheet-handle { width: 40px; height: 6px; margin: 0 auto 12px; border-radius: 9999px; background: var(--surface-hi); }
        .sheet-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
        .sheet-titulo { margin: 0; font-size: 20px; font-weight: 700; overflow-wrap: anywhere; }
        .sheet-sub { margin: 4px 0 0; font-size: 14px; color: var(--on-surface-variant); }
        .sheet-sub.alerta { color: var(--expense); font-weight: 600; }
        .sheet-cerrar { width: 44px; height: 44px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border: none; border-radius: 9999px; background: var(--surface-hi); color: var(--on-surface-variant); cursor: pointer; }
        .sheet-label { display: block; margin: 0 0 6px 4px; font-size: 13px; font-weight: 500; color: var(--on-surface-variant); }
        .sheet-campo { position: relative; margin-bottom: 16px; }
        .sheet-campo input, .sheet-campo select { width: 100%; height: 52px; padding: 0 16px; border: 1px solid var(--outline-variant); border-radius: 14px; background: var(--surface); color: var(--on-surface); font-family: Inter, sans-serif; font-size: 16px; appearance: none; }
        .sheet-campo select { padding-right: 44px; }
        .sheet-campo.monto input { padding-left: 34px; font-size: 20px; font-weight: 700; }
        .sheet-campo input:read-only { background: transparent; }
        .sheet-campo .signo { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); font-size: 20px; font-weight: 700; color: var(--on-surface-variant); pointer-events: none; }
        .sheet-campo svg { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); color: var(--on-surface-variant); pointer-events: none; }
        .sheet-dos { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .sheet-dos > div { min-width: 0; }
        .sheet-error { margin: 0 4px 16px; font-size: 14px; font-weight: 500; color: var(--expense); }
        .sheet-btn { width: 100%; min-height: 52px; border: none; border-radius: 14px; background: var(--primary); color: var(--on-primary); font-family: Inter, sans-serif; font-size: 16px; font-weight: 600; cursor: pointer; }
        .sheet-btn:disabled { opacity: 0.6; cursor: default; }
        .sheet-btn.suave { background: var(--surface-hi); color: var(--on-surface); }
        .sheet-btn.texto { min-height: 48px; background: none; color: var(--on-surface-variant); font-size: 15px; }
        .sheet-btn + .sheet-btn { margin-top: 12px; }
        .sheet-dato { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-top: 1px solid var(--surface-hi); font-size: 15px; }
        .sheet-dato span:first-child { color: var(--on-surface-variant); }
        .sheet-dato span:last-child { font-weight: 600; text-align: right; }
      `}</style>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={titulo} data-testid={testid} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <div>
            <h2 className="sheet-titulo">{titulo}</h2>
            {sub && <p className={`sheet-sub ${alerta ? "alerta" : ""}`}>{sub}</p>}
          </div>
          <button type="button" className="sheet-cerrar" aria-label="Cerrar" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.querySelector(".app-root") || document.body
  );
}

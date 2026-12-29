// La página pinta lo que queda por fuera de la app: los lados en pantallas
// anchas, el rebote del scroll y la barra de estado. Debe ser el mismo --bg de
// .app-root. fondo.css e index.html los repiten para que no haya un destello al abrir.
export function pintarFondo(oscuro) {
  document.documentElement.dataset.theme = oscuro ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", oscuro ? "#101317" : "#F7F9FB");
}

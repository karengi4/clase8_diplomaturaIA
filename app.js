const EJEMPLO_ORIGINAL =
  "CLÁUSULA QUINTA (PLAZO Y ALQUILER): El plazo de locación de la vivienda ubicada en calle San Martín 450 será de 24 meses, a partir del 01/03/2026. El canon locativo mensual se fija en $ 450.000,00 pagaderos del 1 al 10 de cada mes.";

const EJEMPLO_NUEVO =
  "CLÁUSULA QUINTA (PLAZO Y ALQUILER): El plazo de locación de la vivienda ubicada en calle San Martín 450 será de 36 meses, a partir del 01/04/2026. El canon locativo mensual se fija en $ 520.000,00 pagaderos del 1 al 5 de cada mes, con actualización trimestral según índice pactado.";

const elOrig = document.getElementById("textoOriginal");
const elNuevo = document.getElementById("textoNuevo");
const errOrig = document.getElementById("errorOriginal");
const errNuevo = document.getElementById("errorNuevo");
const cntOrig = document.getElementById("contadorOriginal");
const cntNuevo = document.getElementById("contadorNuevo");
const nivelSel = document.getElementById("nivelComparacion");
const chkMayus = document.getElementById("ignorarMayusculas");
const chkEspacios = document.getElementById("ignorarEspacios");
const chkPuntuacion = document.getElementById("ignorarPuntuacion");
const toast = document.getElementById("mensajeEstado");

const vistaUnificada = document.getElementById("vistaUnificada");
const vistaLado = document.getElementById("vistaLadoALado");
const contenidoOriginal = document.getElementById("contenidoOriginal");
const contenidoNuevo = document.getElementById("contenidoNuevo");
const colOriginal = document.getElementById("colOriginal");
const colNueva = document.getElementById("colNueva");
const contadorCambios = document.getElementById("contadorCambios");

let indiceCambioActual = -1;
let vistaActual = "unificada";

function contarPalabras(texto) {
  const limpio = texto.trim();
  if (!limpio) return 0;
  return limpio.split(/\s+/).length;
}

function actualizarContadores() {
  const wOrig = contarPalabras(elOrig.value);
  const wNuevo = contarPalabras(elNuevo.value);
  cntOrig.textContent = `${wOrig.toLocaleString("es-AR")} ${wOrig === 1 ? "palabra" : "palabras"}`;
  cntNuevo.textContent = `${wNuevo.toLocaleString("es-AR")} ${wNuevo === 1 ? "palabra" : "palabras"}`;
}

function escaparHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function prepararTexto(texto) {
  let res = texto;
  if (chkEspacios.checked) {
    res = res.replace(/\s+/g, " ").trim();
  }
  if (chkPuntuacion.checked) {
    res = res.replace(/[.,;:!?¿¡"()[\]{}«»—–-]/g, "");
  }
  if (chkMayus.checked) {
    res = res.toLowerCase();
  }
  return res;
}

function limpiarErrores() {
  errOrig.textContent = "";
  errNuevo.textContent = "";
  toast.textContent = "";
}

function validarEntradas() {
  limpiarErrores();
  let valido = true;

  if (!elOrig.value.trim()) {
    errOrig.textContent = "Ingresá o cargá la versión original antes de comparar.";
    valido = false;
  }
  if (!elNuevo.value.trim()) {
    errNuevo.textContent = "Ingresá o cargá la versión nueva antes de comparar.";
    valido = false;
  }
  if (!valido) return false;

  if (prepararTexto(elOrig.value) === prepararTexto(elNuevo.value)) {
    errNuevo.textContent = "Ambas versiones son idénticas con los criterios elegidos.";
    return false;
  }
  return true;
}

function calcularCambios(a, b, nivel) {
  if (nivel === "lines") {
    return Diff.diffLines(a, b);
  }
  if (nivel === "sentences") {
    return Diff.diffSentences(a, b);
  }
  return Diff.diffWordsWithSpace(a, b);
}

function calcularEstadisticas(partes) {
  let agregadas = 0;
  let eliminadas = 0;
  let sinCambios = 0;

  partes.forEach((parte) => {
    const cant = contarPalabras(parte.value);
    if (parte.added) {
      agregadas += cant;
    } else if (parte.removed) {
      eliminadas += cant;
    } else {
      sinCambios += cant;
    }
  });

  const totalBase = sinCambios + eliminadas;
  const similitud = totalBase > 0 ? (sinCambios / totalBase) * 100 : 100;
  const similitudFormateada = `${similitud.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}%`;

  document.getElementById("statAgregadas").textContent = agregadas.toLocaleString("es-AR");
  document.getElementById("statEliminadas").textContent = eliminadas.toLocaleString("es-AR");
  document.getElementById("statSinCambios").textContent = sinCambios.toLocaleString("es-AR");
  document.getElementById("statSimilitud").textContent = similitudFormateada;
}

function renderizarDiff() {
  if (!validarEntradas()) return;

  const a = prepararTexto(elOrig.value);
  const b = prepararTexto(elNuevo.value);
  const nivel = nivelSel.value;
  const partes = calcularCambios(a, b, nivel);

  calcularEstadisticas(partes);

  let htmlUnificado = "";
  let htmlOrig = "";
  let htmlNuevo = "";
  let idxCambio = 0;

  for (let i = 0; i < partes.length; i++) {
    const actual = partes[i];
    const siguiente = partes[i + 1];

    // Reemplazo: eliminado seguido inmediatamente de agregado
    if (actual.removed && siguiente && siguiente.added) {
      const idAttr = `data-change-idx="${idxCambio}"`;
      htmlUnificado +=
        `<span class="diff-removed change-marker" ${idAttr}>${escaparHtml(actual.value)}</span> ` +
        `<span class="diff-added change-marker" ${idAttr}>${escaparHtml(siguiente.value)}</span>`;
      htmlOrig += `<span class="diff-removed change-marker" ${idAttr}>${escaparHtml(actual.value)}</span>`;
      htmlNuevo += `<span class="diff-added change-marker" ${idAttr}>${escaparHtml(siguiente.value)}</span>`;
      idxCambio++;
      i++;
    } else if (actual.removed) {
      const idAttr = `data-change-idx="${idxCambio}"`;
      htmlUnificado += `<span class="diff-removed change-marker" ${idAttr}>${escaparHtml(actual.value)}</span>`;
      htmlOrig += `<span class="diff-removed change-marker" ${idAttr}>${escaparHtml(actual.value)}</span>`;
      idxCambio++;
    } else if (actual.added) {
      const idAttr = `data-change-idx="${idxCambio}"`;
      htmlUnificado += `<span class="diff-added change-marker" ${idAttr}>${escaparHtml(actual.value)}</span>`;
      htmlNuevo += `<span class="diff-added change-marker" ${idAttr}>${escaparHtml(actual.value)}</span>`;
      idxCambio++;
    } else {
      const safe = escaparHtml(actual.value);
      htmlUnificado += safe;
      htmlOrig += safe;
      htmlNuevo += safe;
    }
  }

  vistaUnificada.innerHTML = htmlUnificado;
  contenidoOriginal.innerHTML = htmlOrig;
  contenidoNuevo.innerHTML = htmlNuevo;

  indiceCambioActual = idxCambio > 0 ? 0 : -1;
  actualizarResaltadoCambio();
}

function actualizarResaltadoCambio() {
  const todos = document.querySelectorAll(".change-marker");
  todos.forEach((el) => el.classList.remove("diff-active"));

  const totalCambios = vistaUnificada.querySelectorAll(".change-marker").length;
  if (totalCambios === 0 || indiceCambioActual < 0) {
    contadorCambios.textContent = "0 cambios";
    return;
  }

  const activos = document.querySelectorAll(`[data-change-idx="${indiceCambioActual}"]`);
  activos.forEach((el) => el.classList.add("diff-active"));
  if (activos[0]) {
    activos[0].scrollIntoView({ behavior: "smooth", block: "center" });
  }
  contadorCambios.textContent = `Cambio ${indiceCambioActual + 1} de ${totalCambios}`;
}

function navegarCambio(direccion) {
  const totalCambios = vistaUnificada.querySelectorAll(".change-marker").length;
  if (totalCambios === 0) return;
  if (indiceCambioActual < 0) {
    indiceCambioActual = 0;
  } else {
    indiceCambioActual = (indiceCambioActual + direccion + totalCambios) % totalCambios;
  }
  actualizarResaltadoCambio();
}

function setVista(modo) {
  vistaActual = modo;
  if (modo === "unificada") {
    vistaUnificada.style.display = "block";
    vistaLado.style.display = "none";
  } else {
    vistaUnificada.style.display = "none";
    vistaLado.style.display = "grid";
  }
  actualizarResaltadoCambio();
}

// Desplazamiento sincronizado en vista lado a lado
let sincronizandoScroll = false;
colOriginal.addEventListener("scroll", () => {
  if (sincronizandoScroll) return;
  sincronizandoScroll = true;
  colNueva.scrollTop = colOriginal.scrollTop;
  sincronizandoScroll = false;
});
colNueva.addEventListener("scroll", () => {
  if (sincronizandoScroll) return;
  sincronizandoScroll = true;
  colOriginal.scrollTop = colNueva.scrollTop;
  sincronizandoScroll = false;
});

async function leerArchivo(file, destinoTextarea, errorEl) {
  errorEl.textContent = "";
  if (!file) return;

  const nombre = file.name.toLowerCase();
  try {
    if (nombre.endsWith(".txt")) {
      destinoTextarea.value = await file.text();
    } else if (nombre.endsWith(".docx")) {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      destinoTextarea.value = result.value;
    } else {
      errorEl.textContent = "Seleccioná un archivo .txt o .docx.";
      return;
    }
    actualizarContadores();
    renderizarDiff();
  } catch (e) {
    errorEl.textContent = "No se pudo leer el archivo seleccionado.";
  }
}

document.getElementById("archivoOriginal").addEventListener("change", (e) => {
  leerArchivo(e.target.files[0], elOrig, errOrig);
  e.target.value = "";
});

document.getElementById("archivoNuevo").addEventListener("change", (e) => {
  leerArchivo(e.target.files[0], elNuevo, errNuevo);
  e.target.value = "";
});

elOrig.addEventListener("input", actualizarContadores);
elNuevo.addEventListener("input", actualizarContadores);

document.getElementById("btnComparar").addEventListener("click", renderizarDiff);

document.getElementById("btnIntercambiar").addEventListener("click", () => {
  const temp = elOrig.value;
  elOrig.value = elNuevo.value;
  elNuevo.value = temp;
  actualizarContadores();
  renderizarDiff();
});

document.getElementById("btnCargarEjemplo").addEventListener("click", () => {
  elOrig.value = EJEMPLO_ORIGINAL;
  elNuevo.value = EJEMPLO_NUEVO;
  actualizarContadores();
  renderizarDiff();
  toast.textContent = "Ejemplo cargado.";
});

document.getElementById("btnVistaUnificada").addEventListener("click", () => setVista("unificada"));
document.getElementById("btnVistaLado").addEventListener("click", () => setVista("lado"));
document.getElementById("btnAnterior").addEventListener("click", () => navegarCambio(-1));
document.getElementById("btnSiguiente").addEventListener("click", () => navegarCambio(1));

document.getElementById("btnCopiarLimpia").addEventListener("click", async () => {
  if (!elNuevo.value.trim()) {
    errNuevo.textContent = "No hay versión nueva para copiar.";
    return;
  }
  try {
    await navigator.clipboard.writeText(elNuevo.value);
    toast.textContent = "Versión nueva limpia copiada al portapapeles.";
  } catch {
    toast.textContent = "Seleccioná y copiá el texto desde el cuadro de Versión nueva.";
  }
});

document.getElementById("btnImprimir").addEventListener("click", () => {
  window.print();
});

document.getElementById("btnDescargarHtml").addEventListener("click", () => {
  const contenido = `<!DOCTYPE html><html lang="es-AR"><head><meta charset="UTF-8"><title>Comparación de textos</title><style>body{font-family:system-ui,sans-serif;padding:2rem;line-height:1.6;color:#172a2c}.diff-added{background:#dcfce7;color:#14532d;padding:2px 4px;border-radius:4px}.diff-removed{background:#fee2e2;color:#7f1d1d;text-decoration:line-through;padding:2px 4px;border-radius:4px}.box{white-space:pre-wrap;border:1px solid #cbd5e1;padding:1rem;border-radius:8px}</style></head><body><h1>Comparación de textos</h1><div class="box">${vistaUnificada.innerHTML}</div></body></html>`;
  const blob = new Blob([contenido], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "comparacion-textos.html";
  a.click();
  URL.revokeObjectURL(url);
  toast.textContent = "Comparación descargada como comparacion-textos.html.";
});

// Precarga inicial con ejemplo
elOrig.value = EJEMPLO_ORIGINAL;
elNuevo.value = EJEMPLO_NUEVO;
actualizarContadores();
renderizarDiff();

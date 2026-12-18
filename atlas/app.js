import { paint } from "./art.js";
const $ = (id) => document.getElementById(id),
  main = $("main");
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const icon = (n) =>
  `<svg aria-hidden="true" class="icon"><use href="icons.svg#${n}"/></svg>`;
const el = (tag, value) => {
  let n = document.createElement(tag);
  n.textContent = value;
  return n;
};
async function get(path) {
  let r = await fetch(path);
  if (!r.ok) throw Error(path);
  return r.json();
}
function read(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
}
function save(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    $("warning")?.remove();
    const n = el(
      "p",
      "No se ha podido guardar el progreso. Exporta una copia desde Mi espacio.",
    );
    n.id = "warning";
    main.prepend(n);
  }
}
let [catalog, quizzes] = await Promise.all([
  get("catalog.json"),
  get("questions.json"),
]).catch(() => {
  main.innerHTML =
    "<p>No se pudo abrir la biblioteca. Recarga la página para volver a intentarlo.</p>";
  return [[], {}];
});
const byId = new Map(catalog.map((x) => [x.id, x])),
  valid = (id) => byId.has(id);
let done = new Set(read("atlasDone", []).filter(valid));
let state = read("atlasCampus", {
  saved: [],
  history: [],
  notes: {},
  scores: {},
});
function persist() {
  save("atlasDone", [...done]);
  save("atlasCampus", state);
}
const routes = [
  [
    "java",
    "Java 21",
    "Del primer programa al diseño de un campus con pruebas y persistencia.",
    "#b7abff",
    ["universal-modulos"],
  ],
  [
    "ia",
    "Inteligencia artificial",
    "Aprende a pedir, contrastar y aplicar respuestas de IA a problemas cotidianos.",
    "#c2ee87",
    ["alfabetizacion-ia"],
  ],
  [
    "idiomas",
    "Portugués y español",
    "Reconoce falsos amigos y practica la traducción en situaciones reales.",
    "#ffb18d",
    ["falsos-amigos-pt-es"],
  ],
  [
    "office",
    "Ofimática y empleo",
    "Construye un CV, prepara entrevistas y organiza tus finanzas.",
    "#a8d7fc",
    ["office-sin-miedo"],
  ],
  [
    "android",
    "Desarrollo Android",
    "Desde el ciclo de vida de una actividad hasta Kotlin, Compose y publicación.",
    "#f8cb66",
    ["rutas", "modulos", "lecciones"],
  ],
  [
    "manos",
    "Manos Abiertas",
    "Ocho módulos de IA y competencias digitales en cuatro idiomas.",
    "#e0b0eb",
    Array.from({ length: 8 }, (_, i) => "m0" + (i + 1)),
  ],
  [
    "sistemas",
    "Sistemas y dispositivos",
    "Comprueba el estado de Windows, Linux y Android con guías de uso responsable.",
    "#8ee5cf",
    ["windows", "linux", "android"],
  ],
  [
    "instituto",
    "Instituto digital",
    "Sesiones breves sobre empleo, derechos digitales y tecnología.",
    "#f2a9bf",
    ["instituto"],
  ],
  [
    "web",
    "Diseño web",
    "Construye interfaces accesibles con HTML, CSS y JavaScript.",
    "#8ed8eb",
    ["web"],
  ],
  [
    "proyecto",
    "Guía de especialización",
    "Consulta el itinerario de backend y el programa de Java antes de empezar.",
    "#cccafa",
    ["universal-rutas"],
  ],
].map(([key, title, desc, color, groups], i) => ({
  key,
  title,
  desc,
  color,
  groups,
  i,
}));
const groupTitles = [
  "Introducción a la IA",
  "Herramientas sin código",
  "IA y datos",
  "Creación de contenido",
  "Automatización",
  "Educación e IA",
  "Proyectos comunitarios",
  "Ética y futuro",
];
const labels = {
  rutas: "Itinerarios Android",
  modulos: "Módulos Android",
  lecciones: "Lecciones Android",
  windows: "Windows",
  linux: "Linux",
  android: "Android",
};
for (let x of catalog) {
  x.route = routes.find((r) =>
    r.groups.some((g) => x.group === g || x.group.startsWith(g + "-")),
  );
  if (!x.route) throw Error(x.group);
  x.module =
    labels[x.group] ||
    (/^m0/.test(x.group) ? groupTitles[+x.group[2] - 1] : x.route.title);
  x.find = norm(
    [x.title, x.module, x.objective, x.path, x.route.title].join(" "),
  );
}
const androidOrder = [];
function order(x) {
  if (androidOrder.includes(x.id)) return;
  androidOrder.push(x.id);
  for (const id of x.children || []) order(byId.get(id));
}
catalog
  .filter((x) => x.group === "rutas")
  .sort(
    (a, b) =>
      Number(b.title.startsWith("Fundamentos")) -
      Number(a.title.startsWith("Fundamentos")),
  )
  .forEach(order);
const sequence = (r, a, b) =>
  r.key === "android"
    ? androidOrder.indexOf(a.id) - androidOrder.indexOf(b.id)
    : r.groups.indexOf(a.group) - r.groups.indexOf(b.group);
const forRoute = (r, l = "ES") =>
  catalog
    .filter((x) => x.route === r && x.lang === l)
    .sort((a, b) => sequence(r, a, b));
const back = (where, title) =>
  `<a class="back" href="#${where}">${icon("arrow-left")} ${esc(title)}</a>`;
const link = (x, from = "") =>
  `#leer/${x.id}${from ? "?de=" + encodeURIComponent(from) : ""}`;
function item(x, i = 0, from = "") {
  return `<a class="material" href="${esc(link(x, from))}"><span class="tile ${done.has(x.id) ? "done" : ""}">${done.has(x.id) ? icon("check") : i || icon("book-open")}</span><span class="body"><small>${esc(x.module)} · ${x.lang}${quizzes[x.id] ? " · Evaluación" : ""}</small><strong>${esc(x.title)}</strong>${x.objective ? `<span class="desc">${esc(x.objective)}</span>` : ""}</span>${icon("chevron-right")}</a>`;
}
function cards() {
  return `<div class="cards">${routes
    .map((r) => {
      let list = forRoute(r),
        count = list.filter((x) => done.has(x.id)).length;
      return `<a class="card" href="#ruta/${r.key}"><div class="cover" style="background:${r.color}"><canvas aria-hidden="true" data-art="${r.i + 1}"></canvas><small>Ruta ${String(r.i + 1).padStart(2, "0")}</small><span class="round">${icon("arrow-up-right")}</span></div><div class="copy"><h3>${r.title}</h3><p>${r.desc}</p><div class="row">${icon("layers")}${list.length} ${list.length === 1 ? "sesión" : "sesiones"}${count ? " · " + count + " completadas" : ""}</div>${count ? `<progress aria-label="Progreso" max="${list.length}" value="${count}"></progress>` : ""}</div></a>`;
    })
    .join("")}</div>`;
}
const historyItems = () =>
  state.history.map((id) => byId.get(id)).filter(Boolean);
function home() {
  let last = historyItems()[0];
  main.innerHTML = `<section class="hero"><small>Campus abierto &nbsp; / &nbsp; 2027</small><h1>Aprende a<br>tu ritmo.</h1><p>Explora tecnología, programación e idiomas con clases abiertas, ejercicios y tutores de estudio.</p><div class="row"><a class="btn primary" href="${last ? link(last) : "#rutas"}">${last ? "Retomar sesión" : "Explorar rutas"} ${icon("arrow-right")}</a><a href="#tutor">Consultar al tutor ${icon("arrow-up-right")}</a></div><canvas aria-hidden="true" data-art="0"></canvas></section>
 <section id="rutas"><div class="between"><h2>Rutas de aprendizaje</h2><a href="#campus">Ver biblioteca ${icon("arrow-right")}</a></div>${cards()}</section>
 <section><div class="between"><h2>Aprender haciendo</h2></div><div class="grid"><a class="box" href="#lab"><h3>Laboratorio de código ↗</h3><p>Prueba HTML y CSS, y revisa fragmentos de Python.</p></a><a class="box" href="#visual"><h3>Sesiones WebGL ↗</h3><p>Tres experimentos de arte generativo en el navegador.</p></a><a class="box" href="#glosario"><h3>Glosario técnico ↗</h3><p>Consulta los términos de Manos Abiertas.</p></a></div></section>`;
  main
    .querySelectorAll("canvas")
    .forEach((c) => paint(c, +c.dataset.art, c.dataset.art === "0"));
}
const title = (name, desc = "") =>
  `<div class="top">${back("inicio", "Inicio")}<h1>${esc(name)}</h1><p>${esc(desc)}</p></div>`;
function library(r, params) {
  const all = catalog.filter((x) => !r || x.route === r);
  const options = (arr) =>
    [...new Set(arr)].map((s) => `<option>${esc(s)}</option>`).join("");
  main.innerHTML =
    title(
      r?.title || "Biblioteca",
      r?.desc ||
        `${catalog.length.toLocaleString("es-ES")} materiales, incluidas las versiones en cuatro idiomas. Busca un tema o elige una colección.`,
    ) +
    `<div class="filters"><input type="search" id="q" aria-label="Buscar materiales" placeholder="Buscar por tema o palabra…"><select aria-label="Idioma" id="lang">${options(["ES", ...all.map((x) => x.lang)])}<option value="">Todos los idiomas</option></select><select id="area" aria-label="Colección"><option value="">Todas las colecciones</option>${options(all.map((x) => x.module))}</select></div><div id="routeStart"></div><p id="count" aria-live="polite"></p><div id="results"></div><div class="between pager"><button id="prev">← Anterior</button><button id="next">Siguiente →</button></div>`;
  for (let k of ["q", "lang", "area"])
    if (params.has(k)) $(k).value = params.get(k);
  let page = Math.max(0, Number.parseInt(params.get("p")) || 0);
  function render() {
    let list = all.filter(
      (x) =>
        (!$("lang").value || x.lang === $("lang").value) &&
        (!$("area").value || x.module === $("area").value) &&
        norm($("q").value.trim())
          .split(/\s+/)
          .every((w) => x.find.includes(w)),
    );
    if (r) list.sort((a, b) => sequence(r, a, b));
    let pages = Math.ceil(list.length / 12);
    page = Math.min(page, Math.max(0, pages - 1));
    let h =
      (r ? "ruta/" + r.key : "campus") +
      "?" +
      new URLSearchParams({
        q: $("q").value,
        lang: $("lang").value,
        area: $("area").value,
        p: page,
      });
    history.replaceState(null, "", "#" + h);
    let start = list.find((x) => !done.has(x.id));
    $("routeStart").innerHTML =
      r && list.length
        ? `<div class="between box"><strong>${list.filter((x) => done.has(x.id)).length} de ${list.length} completadas</strong><a class="btn primary" href="${esc(link(start || list[0], h))}">${start ? "Continuar la ruta" : "Repasar"} ${icon("arrow-right")}</a></div>`
        : "";
    $("count").textContent = list.length
      ? `${list.length} resultados · Página ${page + 1} de ${pages}`
      : "Sin resultados. Prueba otra palabra o cambia el idioma.";
    $("results").innerHTML = list
      .slice(page * 12, page * 12 + 12)
      .map((x, i) => item(x, i + 1 + page * 12, h))
      .join("");
    $("prev").disabled = !page;
    $("next").disabled = page + 1 >= pages;
  }
  for (let k of ["q", "lang", "area"])
    $(k).oninput = () => {
      page = 0;
      render();
    };
  for (let k of ["prev", "next"])
    $(k).onclick = () => {
      page += k === "next" ? 1 : -1;
      render();
      $("count").scrollIntoView();
    };
  render();
}

let version = 0;
async function lesson(x, from, token) {
  const blocks = await get("data/" + x.id + ".json");
  if (version !== token) return;
  state.history = [x.id, ...state.history.filter((i) => i !== x.id)].slice(
    0,
    40,
  );
  persist();
  const list = forRoute(x.route, x.lang),
    i = list.indexOf(x),
    q = quizzes[x.id];
  const path = /^(campus|ruta\/[a-z]+|sesiones|tutor)(\?|$)/.test(from)
    ? from
    : "ruta/" + x.route.key;
  const actions = () =>
    `<div class="row"><button id="complete" class="primary">${done.has(x.id) ? "✓ Completada" : "Marcar como completada"}</button>${list[i + 1] ? `<a class="btn" href="${esc(link(list[i + 1], from))}">Siguiente sesión →</a>` : `<a class="btn" href="#ruta/${x.route.key}">Ver ruta</a>`}</div>`;
  main.innerHTML = `<div class="between">${back(esc(path), "Volver")}<a class="text" href="#ruta/${x.route.key}">${x.route.title} · ${i + 1} / ${list.length}</a></div>
 <div class="layout"><article class="box"><small>${esc(x.module)} · ${x.lang}</small><h1 lang="${x.lang}">${esc(x.title)}</h1>
 <div class="row"><button id="star"></button><a class="btn" href="#apoyo">Consultar tutor ↓</a>${q ? '<a class="btn" href="#prueba">Ir a la prueba ↓</a>' : ""}</div>
 <div id="body" lang="${x.lang}"></div><div id="prueba"></div>${actions()}
 <p><a target="_blank" rel="noopener" href="${x.sha ? "https://github.com/belentani7/" + x.source + "/blob/" + x.sha + "/" + esc(x.path) : esc(x.path)}">${x.sha ? "Original en " + x.source : "Material original de Atlas"} ↗</a></p></article>
 <aside><div class="box" id="apoyo"><h3>${icon("sparkles")} Tutor de sesión</h3><p>Elige una pregunta para trabajar con la lectura.</p><button id="key">¿Qué debo aprender?</button><button id="challenge">Dame un reto</button><div id="hint" aria-live="polite"></div><a class="text" href="#tutor?tema=${encodeURIComponent(x.title.split(" · ").at(-1))}">Preguntar a la biblioteca →</a></div>
 <div class="box"><h3>Cuaderno</h3><textarea aria-label="Notas de sesión" rows="6" maxlength="12000" id="notes" placeholder="Anota una duda o resuelve el ejercicio…"></textarea><small id="saved">Solo en este navegador</small></div></aside></div>`;
  for (let a of main.querySelectorAll('a[href="#apoyo"],a[href="#prueba"]'))
    a.onclick = (e) => {
      e.preventDefault();
      const node = $(a.hash.slice(1));
      node.tabIndex = -1;
      node.focus();
      node.scrollIntoView();
    };
  const body = $("body");
  if (x.children)
    body.insertAdjacentHTML(
      "beforeend",
      "<h2>Sesiones de esta unidad</h2>" +
        x.children.map((id, i) => item(byId.get(id), i + 1, from)).join(""),
    );
  if (x.group === "web")
    body.insertAdjacentHTML(
      "beforeend",
      '<p><a class="btn" target="_blank" rel="noopener" href="#lab">Abrir el laboratorio ↗</a></p>',
    );
  if (x.group === "lecciones" && x.sha)
    body.insertAdjacentHTML(
      "beforeend",
      '<p class="notice">Ficha de referencia. Los fragmentos Android son ilustrativos y necesitan un proyecto configurado. <a href="https://developer.android.com/guide" rel="noopener" target="_blank">Documentación de Android ↗</a></p>',
    );
  let ul;
  for (let j = 0; j < blocks.length; j++) {
    const [tag, t] = blocks[j];
    if (
      x.group === "lecciones" &&
      x.sha &&
      (/Ejemplo original y ejecutable|Volver al módulo|Ver track|Definición oficial/.test(
        t,
      ) ||
        tag === "summary" ||
        blocks[j - 1]?.[0] === "summary" ||
        t.includes("mini-quiz"))
    )
      continue;
    if (
      x.children &&
      (/HTML5|lecciones HTML|• 15 lecciones/.test(t) ||
        tag === "h4" ||
        blocks[j - 1]?.[0] === "h4")
    )
      continue;
    if (
      !t ||
      tag === "h1" ||
      (j === 0 && blocks[1]?.[0] === "h1" && t === blocks[1][1]) ||
      ((x.group === "modulos" || x.group === "lecciones") && j === 0) ||
      t === "Autoevaluación"
    )
      continue;
    if (tag === "li") {
      if (!ul) {
        ul = document.createElement("ul");
        body.append(ul);
      }
      ul.append(el("li", t));
      continue;
    }
    ul = null;
    if (tag === "summary" && blocks[j + 1]?.[0] === "p") {
      let d = document.createElement("details");
      d.append(el("summary", t), el("p", blocks[++j][1]));
      body.append(d);
      continue;
    }
    body.append(el(["h2", "h3", "pre", "h4"].includes(tag) ? tag : "p", t));
  }
  if (x.group === "universal-modulos") {
    const pre = body.querySelector("pre");
    if (pre) {
      const num = Number(x.title.split(" · ")[1]);
      const filename =
        num === 13
          ? "Dockerfile"
          : ((pre.textContent.match(
              /(?:public )?(?:class|record|interface) (\w+)/,
            ) || [])[1] || "Example") + ".java";
      const file = el("a", "Descargar " + filename);
      file.className = "btn";
      file.download = filename;
      file.href =
        "data:text/plain;charset=utf-8," + encodeURIComponent(pre.textContent);
      pre.after(file);
      const result = {
        1: "597",
        3: "{java=2, sql=1}",
        4: "6.0",
        5: "16 (con el archivo Main.java de referencia como entrada)",
        6: "{Java=75, SQL=20}",
        8: "lesson ready",
      }[num];
      file.after(
        el(
          "p",
          result
            ? "Java 21 · Salida verificada → " + result
            : [2, 7, 11, 14].includes(num)
              ? "Compilación comprobada para Java 21."
              : "Ejemplo de integración. Requiere el entorno y las dependencias del módulo.",
        ),
      );
    }
  }
  if (x.group === "universal-rutas")
    body.insertAdjacentHTML(
      "beforeend",
      '<a class="btn" href="#ruta/java">Abrir los 14 módulos Java →</a>',
    );
  if (q) {
    $("prueba").innerHTML =
      `<h2>Comprueba lo aprendido</h2><form id="exam">${q.map((v, j) => `<fieldset><legend>${j + 1}. ${esc(v.pregunta)}</legend>${v.opciones.map((o, k) => `<label><input required type="radio" name="p${j}" value="${k}">${esc(o)}</label>`).join("")}<div id="feedback${j}"></div></fieldset>`).join("")}<button class="primary">Corregir respuestas</button><p role="status" id="grade"></p></form>`;
    $("exam").onsubmit = (e) => {
      e.preventDefault();
      let score = 0,
        answers = new FormData(e.target);
      q.forEach((v, j) => {
        let ok = Number(answers.get("p" + j)) === v.correcta;
        score += Number(ok);
        let feedback = $("feedback" + j);
        feedback.className = ok ? "correct" : "wrong";
        feedback.textContent =
          (ok
            ? "Correcto. "
            : "Repasa esta respuesta. " + v.opciones[v.correcta] + ". ") +
          v.explicacion;
      });
      state.scores[x.id] = score;
      persist();
      $("grade").textContent =
        `${score} de ${q.length} aciertos. ${score < q.length ? "Revisa las explicaciones y vuelve a intentarlo." : "Has resuelto la prueba."}`;
    };
    $("exam").onchange = () => {
      $("grade").textContent = "";
      q.forEach((_, j) => $("feedback" + j).replaceChildren());
    };
  }
  function star() {
    $("star").textContent = state.saved.includes(x.id)
      ? "Quitar de guardados"
      : "Guardar sesión";
  }
  star();
  $("star").onclick = () => {
    state.saved = state.saved.includes(x.id)
      ? state.saved.filter((i) => i !== x.id)
      : [x.id, ...state.saved];
    persist();
    star();
  };
  $("complete").onclick = () => {
    if (done.has(x.id)) done.delete(x.id);
    else done.add(x.id);
    persist();
    $("complete").textContent = done.has(x.id)
      ? "✓ Completada"
      : "Marcar como completada";
  };
  $("notes").value = state.notes[x.id] || "";
  $("notes").oninput = (e) => {
    state.notes[x.id] = e.target.value;
    persist();
    $("saved").textContent = "Notas en este navegador";
  };
  const excerpt =
    blocks.find(([k, t]) => k === "p" && t.length > 85)?.[1] ||
    blocks.find(([k]) => k === "li")?.[1] ||
    x.title;
  $("key").onclick = () => {
    $("hint").replaceChildren(
      el("p", x.objective || excerpt),
      el("small", "Fuente · Esta sesión"),
    );
  };
  $("challenge").onclick = () => {
    let pos = blocks.findIndex(
      ([k, t]) =>
        k === "h2" &&
        /caso práctico|laboratorio práctico|ejercicio|práctica guiada|actividad/i.test(
          t,
        ),
    );
    $("hint").replaceChildren(
      el(
        "p",
        blocks[pos + 1] && pos >= 0
          ? blocks[pos + 1][1]
          : "Explica con tus palabras esta idea y escribe un ejemplo distinto en el cuaderno. «" +
              excerpt +
              "»",
      ),
    );
  };
}
function account() {
  main.innerHTML =
    title(
      "Mi espacio",
      "Tus sesiones en este navegador. Exporta una copia para llevar las notas y el progreso a otro dispositivo.",
    ) +
    `<div class="box between"><h3>${done.size} completadas · ${Object.keys(state.scores).length} pruebas</h3><div class="row"><button id="export">${icon("download")} Exportar</button><button id="import">Importar</button><input id="file" type="file" accept=".json" style="display:none"></div></div><p role="status" id="status"></p><div class="tabs" id="tabs"></div><div id="shelf"></div>`;
  const groups = {
    Recientes: state.history,
    Guardadas: state.saved,
    "Con notas": Object.keys(state.notes).filter((k) => state.notes[k]),
    Completadas: [...done],
    Pruebas: Object.keys(state.scores),
  };
  for (let [label, ids] of Object.entries(groups)) {
    let b = el("button", label + " · " + ids.length);
    $("tabs").append(b);
    b.onclick = () => {
      for (let z of $("tabs").children) z.classList.toggle("primary", z === b);
      $("shelf").innerHTML =
        ids
          .map(
            (id) =>
              item(byId.get(id), 0, "sesiones") +
              (label === "Pruebas"
                ? `<p>${state.scores[id]} de ${quizzes[id].length} aciertos</p>`
                : ""),
          )
          .join("") ||
        '<p>Aún no hay sesiones aquí. <a class="text" href="#rutas">Explorar rutas →</a></p>';
    };
  }
  $("tabs").firstChild.click();
  $("export").onclick = () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ atlas: 1, ...state, done: [...done] })], {
        type: "application/json",
      }),
    );
    a.download = "atlas-progreso.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  $("import").onclick = () => $("file").click();
  $("file").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (!f || f.size > 65000000) throw Error();
      const d = JSON.parse(await f.text());
      if (
        d.atlas !== 1 ||
        ![d.saved, d.history, d.done].every(
          (a) => Array.isArray(a) && a.every(valid),
        ) ||
        !d.notes ||
        !d.scores
      )
        throw Error();
      const notes = { ...state.notes },
        scores = { ...state.scores };
      for (let [k, v] of Object.entries(d.notes))
        if (valid(k) && typeof v === "string" && v.length <= 12000) {
          if (!notes[k]) notes[k] = v;
        } else throw Error();
      for (let [k, v] of Object.entries(d.scores))
        if (
          valid(k) &&
          quizzes[k] &&
          Number.isInteger(v) &&
          v >= 0 &&
          v <= quizzes[k].length
        )
          scores[k] = Math.max(v, scores[k] || 0);
        else throw Error();
      done = new Set([...done, ...d.done]);
      state = {
        saved: [...new Set([...state.saved, ...d.saved])],
        history: [...new Set([...state.history, ...d.history])].slice(0, 40),
        scores,
        notes,
      };
      persist();
      account();
      $("status").textContent =
        "Progreso combinado. Se han conservado las notas anteriores.";
    } catch {
      $("status").textContent =
        "Archivo no válido. Selecciona una exportación de Atlas.";
    }
  };
}

let corpus;
function tutor(params) {
  main.innerHTML =
    title(
      "Tutores de estudio",
      "Consulta las lecturas en español, practica preguntas o retoma una ruta. Se usan fragmentos de la biblioteca y reglas de estudio. Las consultas no salen del navegador.",
    ) +
    `<div class="tabs" id="modes"></div><div class="box" id="dialogue"></div><div id="advice" aria-live="polite"></div>`;
  function consult() {
    $("dialogue").innerHTML =
      `<h3>¿Qué quieres entender?</h3><p>Busca un concepto. Cada respuesta incluye un enlace a la lectura completa.</p><form id="ask" class="row"><input aria-label="Pregunta" required id="question" maxlength="160" placeholder="¿Cómo funcionan los records de Java?"><button class="primary">Consultar ${icon("arrow-right")}</button></form><br><div class="row" id="examples"></div>`;
    for (let s of ["JVM", "Falsos amigos", "Presupuesto familiar"]) {
      let b = el("button", s);
      $("examples").append(b);
      b.onclick = () => {
        $("question").value = s;
        $("ask").requestSubmit();
      };
    }
    $("ask").onsubmit = async (e) => {
      e.preventDefault();
      const panel = $("advice"),
        q = $("question").value,
        words = [...new Set(norm(q).match(/[a-z0-9]+/g) || [])]
          .filter(
            (w) =>
              w.length > 1 &&
              !"como que las los en con sin para cuando del donde de un la el una se por me son es lo sobre puedo aprender que hacer usar explicar explica dame cual"
                .split(" ")
                .includes(w),
          )
          .slice(0, 12);
      panel.innerHTML = "<p>Consultando las lecturas…</p>";
      try {
        corpus ??= await get("lecturas.json");
      } catch {
        panel.textContent =
          "No se pudieron cargar las lecturas. Reintenta la consulta.";
        return;
      }
      const results = [];
      for (const [id, lines] of Object.entries(corpus)) {
        const x = byId.get(id);
        if (x.children) continue;
        let best = 0,
          quote = "";
        for (let s of lines) {
          const line = norm(s),
            matches = words.filter((w) =>
              new RegExp("(^|[^a-z0-9])" + w + "([^a-z0-9]|$)").test(line),
            );
          if (!matches.length || matches.length < Math.ceil(words.length * 0.5))
            continue;
          const score =
            matches.length * 5 +
            words.filter((w) => norm(x.title).includes(w)).length * 2 +
            (line.includes(words.join(" ")) ? 2 : 0) +
            (x.group === "universal-modulos" ? 1 : 0) +
            (s.length > 70 ? 1 : 0) +
            (s.includes(" es ") ? 0.2 : 0);
          if (score > best) {
            best = score;
            quote = s;
          }
        }
        if (best) results.push({ x, quote, best });
      }
      results.sort((a, b) => b.best - a.best);
      panel.innerHTML =
        results
          .slice(0, 3)
          .map(
            ({ x, quote }, i) =>
              `<section class="section"><h3>${i + 1} · ${esc(x.title)}</h3><p class="quote">${esc(quote)}</p><a class="text" href="${esc(link(x, "tutor"))}">Abrir fuente · ${esc(x.module)} →</a></section>`,
          )
          .join("") ||
        "<p>No encuentro una fuente suficiente. Prueba con un concepto concreto o abre la biblioteca.</p>";
    };
    if (params.has("tema")) {
      $("question").value = params.get("tema");
      $("ask").requestSubmit();
    }
  }
  function practice() {
    const ids = Object.keys(quizzes);
    $("dialogue").innerHTML =
      `<h3>Práctica guiada</h3><p>Elige una materia. Recibirás una pregunta con explicación y su fuente.</p><select aria-label="Materia" id="subject">${[...new Set(ids.map((id) => byId.get(id).route.title))].map((t) => `<option>${t}</option>`).join("")}</select>`;
    function draw() {
      const pool = ids
        .filter((id) => byId.get(id).route.title === $("subject").value)
        .flatMap((id) => quizzes[id].map((v) => ({ id, v })));
      const { id, v } = pool[Math.floor(Math.random() * pool.length)];
      $("advice").innerHTML =
        `<fieldset class="box"><legend>${esc(v.pregunta)}</legend><div class="row" id="answers"></div><p id="why"></p><div class="between"><a class="text" href="${link(byId.get(id), "tutor")}">Abrir sesión →</a><button id="again">Otra pregunta</button></div></fieldset>`;
      v.opciones.forEach((s, i) => {
        let b = el("button", s);
        $("answers").append(b);
        b.onclick = () => {
          $("why").textContent =
            (i === v.correcta
              ? "Correcto. "
              : "Respuesta correcta · " + v.opciones[v.correcta] + ". ") +
            v.explicacion;
          for (let a of $("answers").children) a.disabled = true;
        };
      });
      $("again").onclick = draw;
    }
    $("subject").onchange = draw;
    draw();
  }
  function guide() {
    $("dialogue").innerHTML =
      `<h3>Elige un objetivo</h3><p>Te propongo las tres próximas sesiones según las que ya has completado.</p><select aria-label="Ruta" id="goal">${routes.map((r) => `<option value="${r.key}">${r.title}</option>`).join("")}</select>`;
    const plan = () => {
      $("advice").innerHTML =
        forRoute(routes.find((r) => r.key === $("goal").value))
          .filter((x) => !done.has(x.id))
          .slice(0, 3)
          .map((x, i) => item(x, i + 1, "tutor"))
          .join("") ||
        "<p>Ya completaste esta ruta. Elige otra para continuar.</p>";
    };
    $("goal").onchange = plan;
    plan();
  }
  for (let [name, fn] of Object.entries({
    "Tutor de consulta": consult,
    Entrenador: practice,
    Orientador: guide,
  })) {
    const b = el("button", name);
    $("modes").append(b);
    b.onclick = () => {
      for (let m of $("modes").children) m.classList.toggle("primary", b === m);
      $("advice").replaceChildren();
      fn();
    };
  }
  $("modes").firstChild.click();
}
async function labs(page, token) {
  const html = await fetch("labs.html").then((r) => r.text());
  if (token !== version) return;
  main.innerHTML =
    title(
      "Laboratorio",
      "Practica en el navegador y explora los proyectos del campus.",
    ) +
    `<section class="box" id="playground"><h2>HTML y CSS</h2><p>Modifica el título y el color del enlace. La vista previa aísla el contenido y bloquea scripts y recursos externos.</p><div class="grid"><label>HTML<textarea id="html" rows="6" maxlength="12000"><h1>Mi primera página</h1>
<a href="#curso">Explorar el curso</a></textarea></label><label>CSS<textarea id="css" rows="6" maxlength="12000">body {font: 16px system-ui; padding: 1rem}
a {color: #5131c4}
h1 {font-size: 24px}</textarea></label><iframe sandbox="" title="Resultado del ejercicio" style="border:1px solid #ccc;border-radius:12px;width:100%;height:220px"></iframe></div><div class="row"><button id="run" class="primary">Actualizar vista</button><button id="reset">Restaurar</button></div></section>` +
    html;
  $("run").onclick = () => {
    let safe = document.createElement("template");
    safe.innerHTML = $("html").value;
    const allowed = new Set(
      "A ABBR ARTICLE ASIDE B BLOCKQUOTE BR BUTTON DIV EM FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HR I INPUT LABEL LI MAIN NAV OL P PRE SECTION SMALL SPAN STRONG TABLE TBODY TD TH THEAD TR UL".split(
        " ",
      ),
    );
    for (let n of safe.content.querySelectorAll("*")) {
      if (!allowed.has(n.tagName)) {
        n.remove();
        continue;
      }
      for (const a of Array.from(n.attributes))
        if (
          ![
            "class",
            "id",
            "lang",
            "role",
            "type",
            "aria-label",
            "tabindex",
            "title",
            "for",
            "placeholder",
          ].includes(a.name) &&
          !(a.name === "href" && /^#[a-z0-9_-]+$/i.test(a.value))
        )
          n.removeAttribute(a.name);
    }
    main.querySelector("iframe").srcdoc =
      `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none';form-action 'none'"><style>${$("css").value.replaceAll("<", "")}</style>${safe.innerHTML}`;
  };
  $("reset").onclick = () => {
    for (let id of ["css", "html"]) $(id).value = $(id).defaultValue;
    $("run").click();
  };
  $("run").click();
  if (page !== "lab") $(page).scrollIntoView();

  $("check").onclick = () => {
    let notes = [];
    $("code")
      .value.split("\n")
      .forEach((line, i) => {
        if (line.trim().startsWith("#")) return;
        for (let [re, msg] of [
          [/\b(eval|exec)\s*\(/, "Evita ejecutar texto como código."],
          [/^\s*except\s*:/, "Captura excepciones específicas."],
          [
            /def .*=\s*(\[\]|\{\})/,
            "Usa None y crea el valor mutable dentro de la función.",
          ],
          [/^\s*from .* import \*/, "Importa nombres explícitos."],
        ])
          if (re.test(line)) notes.push("Línea " + (i + 1) + " · " + msg);
      });
    $("report").textContent =
      notes.join("\n") ||
      "Sin coincidencias en las cuatro reglas locales. Comprueba también la sintaxis con la API.";
  };
  let s = await fetch("stats.json").then((r) => r.json());
  $("summary").textContent =
    s.repos +
    " repositorios · " +
    s.branches +
    " ramas · " +
    s.trees +
    " árboles de archivos distintos";
  for (let [k, n] of Object.entries(s.tech)) {
    let d = el("div", k + " · " + n),
      bar = el("progress", "");
    bar.max = s.branches;
    bar.value = n;
    d.append(bar);
    $("charts").append(d);
  }
}
async function render() {
  const token = ++version;
  const [path, qs] = location.hash.slice(1).split("?"),
    [page, key] = path.split("/"),
    params = new URLSearchParams(qs);
  main.innerHTML = "";
  window.scrollTo(0, 0);
  document.querySelectorAll("nav a").forEach((a) => {
    a.removeAttribute("aria-current");
    if (a.hash === "#" + (page || "inicio"))
      a.setAttribute("aria-current", "page");
  });
  try {
    if (!catalog.length) throw Error();
    if (page === "campus" || page === "ruta")
      library(
        routes.find((r) => r.key === key),
        params,
      );
    else if (page === "leer" && valid(key))
      await lesson(byId.get(key), params.get("de") || "", token);
    else if (page === "sesiones") account();
    else if (page === "tutor") tutor(params);
    else if (["visual", "lab", "datos"].includes(page)) await labs(page, token);
    else if (page === "glosario") {
      let terms = await get("glossary.json");
      if (token !== version) return;
      main.innerHTML =
        title("Glosario técnico") +
        '<div class="grid">' +
        terms
          .map(
            (x) =>
              `<div class="box"><small>${esc(x.abrev)}</small><h3>${esc(x.nombre)}</h3><p>${esc(x.significado)}</p></div>`,
          )
          .join("") +
        "</div>";
    } else if (page === "fuentes")
      main.innerHTML =
        title(
          "Fuentes y licencias",
          "Atlas reúne versiones de lectura de Open School y ManosAbiertas. Cada ficha enlaza la revisión original. Los talleres amplían los objetivos del material de partida con casos y soluciones propias.",
        ) +
        `<div class="box"><p>Las traducciones se cuentan por separado. El progreso es una ayuda personal, sin acreditación oficial. Las consultas buscan pasajes del catálogo en español y no usan modelos generativos.</p><div class="row">${["ManosAbiertas", "open-school", "omega", "three", "font", "lucide"].map((n) => `<a class="source" href="${n}-LICENSE.txt">${n} ↗</a>`).join("")}</div></div>`;
    else {
      home();
      if (page === "rutas") $("rutas").scrollIntoView();
    }
    if (token !== version) return;
    document.title =
      (main.querySelector("h1")?.innerText.replaceAll("\n", " ") || "Campus") +
      " · Atlas Belentani";
    main.focus({ preventScroll: true });
  } catch (e) {
    if (token === version)
      main.innerHTML =
        '<p role="alert">No se pudo abrir la sección. Comprueba la conexión y recarga la página.</p>';
    console.error(e);
  }
}
window.addEventListener("hashchange", render);
render();

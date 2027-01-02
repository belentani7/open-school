# Open School

Campus estático abierto. La edición pública recuperada contiene **428 materiales
indexados y navegables**. `cursos.html` es la biblioteca accesible sin
JavaScript; con JavaScript permite buscar sin distinguir acentos, filtrar por
categoría, guardar favoritos y marcar materiales completados. El progreso se
conserva en el navegador, sin cuenta. `catalog.json` es el índice de referencia.

## Uso

```bash
python -m http.server 8080
# abre http://localhost:8080/cursos.html
```

En cualquier página del campus:

- **Ctrl/Cmd + K** (o el botón «Buscar») abre la paleta de búsqueda sobre
  `search-index.json`.
- El botón ◐ alterna el tema claro/oscuro (persistido en `localStorage`).
- Una barra superior muestra el progreso de lectura.

## Arquitectura

| Ruta | Qué es |
| --- | --- |
| `index.html` | Portada con catálogo filtrable (JS inline, sin dependencias). |
| `cursos.html` | Biblioteca accesible de los 428 materiales (funciona sin JS). |
| `catalog.json` | Índice canónico `[{id,title,type,url}]`. |
| `search-index.json` | Índice de la paleta `[{title,description,section,href}]` (generado). |
| `assets/css/campus.css` | Design system compartido (cabecera, artículos, paleta, tema claro). |
| `assets/js/shell.js` | Cáscara sin dependencias: paleta, tema, progreso (~11 KB). |
| `lecciones/ modulos/ rutas/ universal-*` | Páginas de contenido (HTML autocontenido + CSS en línea). |
| `tools/` | Herramientas de reparación, generación y auditoría. |
| `tests/` | Suite: unit (Python), unit+DOM (Node/jsdom), E2E HTTP. |

## Herramientas internas

Todas aceptan `--help`:

```bash
python tools/audit_site.py            # auditoría integral (estructura, enlaces,
                                      # mojibake, chattera, contraste, índice)
python tools/repair_pages.py --check  # idempotente: repara estructura HTML
python tools/repair_index.py --check  # idempotente: repara index.html
python tools/gen_search_index.py      # regenera search-index.json (--check en CI)
```

`--check` nunca escribe: sirve como verificación en CI. `--apply` (en los
repair) solo escribe si la verificación del resultado pasa.

## Tests

```bash
python -m unittest discover -s tests -v   # herramientas, contraste, índices
node --test tests/*.test.mjs              # núcleo de shell.js + DOM (jsdom)
python tests/e2e_smoke.py                 # camino feliz sobre HTTP real
python scripts/verify_catalog.py          # verificación histórica del catálogo
# o todo junto:
npm run verify && npm test && python tests/e2e_smoke.py
```

## Alcance

La carpeta legacy de origen, incluida `open-school-private`, queda preservada
localmente y no se publica en esta edición. No se afirma que sus archivos sean
cursos únicos ni públicos. El número de materiales indexados no equivale a una
certificación ni a una cifra de cursos completos.

## Ruta Java 21

[Programa profesional](universal-rutas/java-21-profesional.html): 14 módulos, 42 bloques teóricos, 14 prácticas y 28 preguntas. Ejemplos didácticos, no todos compilados en CI.

## Ediciones recuperadas

- [Campus Atlas](atlas/index.html): biblioteca multilingüe con 1.238 fichas en la revisión recuperada (no equivalen a cursos únicos); tutores locales, laboratorio y visualizaciones. Conserva licencias, referencias de procedencia y sus archivos originales. 
- [Instituto Universal](instituto/index.html): edición web-first histórica del campus; tutor de demostración, no un modelo conectado. Se conserva la interfaz original; solo se adapta el enlace relativo a Atlas.

La integración conserva la portada y catálogo de main. Atlas y el Instituto utilizan validadores propios para no imponerles la plantilla del campus principal. La publicación está condicionada a la verificación de las tres experiencias. Las fichas procedentes de ManosAbiertas siguen atribuidas a su fuente; no se suman los catálogos como si fueran materiales únicos. Origen Git de la recuperación: `626d04626beb7828079480b12cadc64fccce0df7`. El material privado queda fuera.

## Backend histórico y cierre canónico

Se recupera el núcleo WSGI opcional desde el commit público
[cb34839](https://github.com/belentani7/open-school/commit/cb348398eb3d74ac6aee787eb718adda0d67fb1e),
sin reemplazar la portada actual ni alterar Atlas. El backend se conserva como
prototipo local: no hay API remota desplegada, ni usuarios, ni persistencia, y
su catálogo de cursos está vacío. El catálogo estático de materiales continúa
siendo la fuente de contenido real. La documentación histórica de backend
menciona React/Vite y Drizzle de otra revisión; no describe el frontend actual.
GitHub Pages no ejecuta Python.

El harness de reconciliación usa Git y la biblioteca estándar de Python:

- `python tools/canonical_reconcile.py --self-test --backend-check`
- `python tools/canonical_reconcile.py` (inventario local de refs y comparación)
- `python tools/canonical_reconcile.py --bank /ruta/externa/canonical-bank.sqlite --source /ruta/drive/open-school`

La última orden registra hashes SHA-256 sin extraer ZIP ni eliminar archivos.
Mantener la base de evidencias fuera del repositorio. La cobertura de fuentes
privadas, las pruebas visuales interactivas y la infraestructura de API real
son tareas separadas; no se consideran completadas por el CI estático.

## Mi ruta

`mi-ruta.html` usa las 428 entradas de `catalog.json` para guardar materiales, marcarlos como terminados y retomar el estudio. El estado permanece en `localStorage` del navegador y se puede exportar o importar en JSON. La importación solo acepta identificadores que existan en el catálogo actual. El enlace se encuentra en la navegación de la portada.

Verificación de esta función en Windows: `python scripts/verify_catalog.py`, `npm test` y `python tests/test_mi_ruta.py` con Chrome headless y el servidor local `python -m http.server 8775`.

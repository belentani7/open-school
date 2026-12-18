# Atlas · Campus de Belentani

[Campus público](https://www.belentani.es/open-school/atlas/) · [Biblioteca](https://www.belentani.es/open-school/atlas/#campus) · [Tutores](https://www.belentani.es/open-school/atlas/#tutor)

## Alcance de la edición

Las 1.238 fichas incluyen traducciones, índices de módulos y prácticas. Se cuentan por idioma y revisión. No equivalen a 1.238 cursos. La interfaz está en español y la biblioteca permite elegir español, catalán, portugués e inglés.

| Procedencia | Fichas | Tratamiento |
|---|---:|---|
| ManosAbiertas, ocho módulos de IA | 832 | 26 niveles por módulo en cuatro idiomas |
| Open School, Android | 208 | 10 itinerarios, 50 módulos y 148 fichas originales |
| Open School, Java y backend | 16 | 14 módulos y dos guías |
| ManosAbiertas, cursos semanales | 60 | 10 semanas recuperadas y 50 talleres que sustituyen apartados de plantilla con casos nuevos |
| Instituto digital | 66 | 22 sesiones en tres idiomas |
| Herramientas de ManosAbiertas | 50 | Síntesis por sistema y herramienta de 5.000 variantes de inspección |
| Material propio de Atlas | 6 | Dos lecciones de Android para completar el árbol y cuatro de diseño web |

La edición mantiene los identificadores anteriores de progreso. Cada ficha recuperada apunta a la revisión fuente. En Android los ejemplos son ilustrativos. No se validaron como aplicaciones completas. El catálogo no publica archivos de los repositorios privados. Los bloques de lectura se renderizan como texto y pueden simplificar tablas, formato y enlaces originales.

## Controles de desarrollo y verificación

| Área | Comprobación |
|---|---|
| Instrucciones del proyecto | Se revisaron las convenciones del repositorio y las pruebas de la rama publicada. Se conserva la portada del Instituto con acceso a Atlas. |
| Integridad | npm test comprueba el sitio base, sintaxis, identificadores, fuentes, enlaces Android y opciones de las 81 preguntas. |
| Tutores | La consulta recupera fragmentos en español, el entrenador corrige un banco de preguntas y el orientador recomienda sesiones pendientes. No hay inferencia generativa, herramientas autónomas ni claves de API. El buscador puede encontrar coincidencias parciales. |
| Privacidad | No hay registro ni sincronización en servidor. El progreso está vinculado al navegador y dominio. Mi espacio permite exportar e importar JSON. El archivo incluye notas personales. No lo compartas sin revisarlo. |
| Importación | Solo se aceptan identificadores conocidos y puntuaciones dentro de rango. Las notas existentes tienen prioridad. |
| Laboratorio | HTML y CSS se muestran en un iframe con sandbox. No se ejecutan scripts del alumnado. El análisis Python web revisa cuatro patrones. El ejemplo api.py es opcional, independiente del alojamiento estático. |
| Java | Diez muestras compiladas con Eclipse ECJ para Java 21. Seis ejecutadas con OpenJDK 21. Los módulos 9, 10, 12 y 13 requieren dependencias o un entorno adicional. |
| Accesibilidad | Navegación con teclado, estados de foco, controles etiquetados, mensajes de estado, adaptación móvil y movimiento reducido. Las pruebas automáticas no certifican accesibilidad universal. |
| Infraestructura | Recursos estáticos y tipografía incluidos. No se requiere un servicio de pago para estudiar. Datos de ramas agregados, sin rutas privadas. |

## Publicar y mantener

En la rama gh-pages, ejecutar npm run build desde la raíz con Node 22 o superior. El directorio dist contiene la portada y atlas/. GitHub Pages publica directamente la rama. Para Vercel se incluye vercel.json con el comando de compilación y el directorio de salida. No hay claves ni variables obligatorias. Para servir solo el campus, publicar el contenido estático de atlas/ manteniendo la estructura de subdirectorios.

Los enlaces usan fragmentos de URL para admitir ambos alojamientos sin reescrituras. El buscador usa catalog.json y el tutor carga lecturas.json bajo demanda. Actualizar también biblioteca.parquet al modificar el catálogo. Las respuestas son públicas por diseño. Las pruebas son formativas y no acreditan identidad ni otorgan certificados.

Omega adapta public/omega-living.html de belentani7/belentani.es en f7e5fcb4a3344844d91fd74910963f2016b39baf con Three.js 0.185.1. Marea y Órbita utilizan WebGL nativo. Licencias locales de ManosAbiertas, Open School, Omega, Three.js, Manrope y Lucide accesibles en Fuentes.

# Atlas 2027

Abrir la carpeta mediante HTTP. La interfaz utiliza exclusivamente recursos locales y guarda el progreso en localStorage. La distribución estática incluye tres sesiones WebGL y el catálogo con el identificador de cada revisión fuente.

Los 832 materiales multilingües proceden de ManosAbiertas. Los 224 restantes se seleccionaron de Open School. Se omitieron fichas de las series universal-* de menos de 800 bytes tras extraer el texto. Las versiones de lectura conservan párrafos, listas y ejemplos de código. Para consultar la maquetación y recursos completos, cada ficha enlaza el archivo original.

Omega adapta public/omega-living.html de belentani7/belentani.es en f7e5fcb4a3344844d91fd74910963f2016b39baf con Three.js 0.185.1 empaquetado. Marea y Órbita usan WebGL nativo.

## Integración Python

Ejecutar python3 api.py con catalog.json en la misma carpeta. El servicio se limita a 127.0.0.1 y acepta cuerpos JSON de hasta 32768 bytes. No ejecutar como servicio público. GitHub Pages solo sirve la interfaz estática, que revisa cuatro patrones mediante expresiones regulares. El servicio Python analiza el AST sin ejecutar las entradas.

    curl 'http://127.0.0.1:8787/api/materiales?q=Java'
    curl -H 'Content-Type: application/json' -d '{"code":"def media(datos=[]): pass"}' http://127.0.0.1:8787/api/review

El catálogo Parquet se puede consultar con DuckDB. stats.json contiene solo agregados de la comparación de Git, sin rutas ni nombres de proyectos privados. Las categorías cuentan indicadores de tecnología en el primer nivel del árbol.

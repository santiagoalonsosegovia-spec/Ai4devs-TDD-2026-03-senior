# Prompts SIAS — Suite de tests inserción de candidatos

```mermaid
flowchart TD
    P0["Paso 0 — Ingeniería inversa<br/>Leer código · Inferir contrato · Documentar edge cases"]
    P1["Paso 1 — Tests unitarios Jest<br/>Formulario · BD con Prisma mock"]
    P2["Paso 2 — Tests pairwise<br/>Tabla variables · it.each()"]
    P3["Paso 3 — Tests inferidos<br/>Comportamientos no cubiertos · INFERRED · EXPLICIT"]
    P4["Paso 4 — Tests E2E Playwright<br/>Flujo feliz · Errores UI · page.route() mock"]
    P5["Paso 5 — Entrega PR<br/>tests-SIAS.test.ts · prompts-SIAS.md · rama tests-iniciales"]
    P6["Paso 6 — Stryker mutation testing<br/>Mutantes · Supervivientes · Calidad de tests"]

    P0 --> P1
    P0 --> P2
    P1 -->|"8 tests"| P3
    P2 -->|"+23 tests"| P3
    P3 -->|"31 total"| P4
    P4 -->|"7 E2E"| P5
    P5 --> P6

    style P0 fill:#FAEEDA,stroke:#854F0B,color:#633806
    style P1 fill:#EEEDFE,stroke:#534AB7,color:#3C3489
    style P2 fill:#E1F5EE,stroke:#0F6E56,color:#085041
    style P3 fill:#FAECE7,stroke:#993C1D,color:#712B13
    style P4 fill:#FBEAF0,stroke:#993556,color:#72243E
    style P5 fill:#EAF3DE,stroke:#3B6D11,color:#27500A
    style P6 fill:#F1EFE8,stroke:#5F5E5A,color:#444441
```

## 0. Ingeniería inversa

### Prompt 0.1 — Análisis del código fuente
```
#file:backend/src/routes/candidatesRoutes.ts
#file:backend/src/presentation/controllers/candidateController.ts
#file:backend/prisma/schema.prisma

Actúa como technical writer. Sin modificar ningún archivo, analiza estos
archivos y dime:
1. Nombre exacto de la función que inserta un candidato y en qué archivo vive.
2. Campos del modelo Candidate en Prisma: nombre, tipo, si es obligatorio.
3. Validaciones que ya existen en backend o frontend.
4. Qué devuelve la función en éxito (código HTTP + body).
5. Qué devuelve en cada caso de error.
6. Edge cases que el código actual no cubre.

No escribas tests todavía. Solo documenta.
```

### Prompt 0.2 — Contrato de la API
```
Con el análisis anterior, genera en formato Markdown:

1. Una tabla con el contrato de la API:
| Método | Ruta | Body esperado | Respuesta éxito | Respuestas de error |

2. Un bloque JSDoc para la función principal de inserción.

3. Una lista de edge cases que el código no cubre todavía.

No modifiques ningún archivo del proyecto.
```

### Qué generó Copilot
- Tabla con el contrato de la API incluyendo método, ruta, body y respuestas
- Bloque JSDoc para la función principal de inserción
- Lista de edge cases no cubiertos por el código

### Qué modifiqué manualmente y por qué
- Se copió manualmente la respuesta a este archivo ya que en modo Ask
  Copilot no escribe archivos directamente
- Se usó como fuente de verdad para todos los pasos siguientes

### Nota sobre el orden
La ingeniería inversa se hace SIEMPRE en primer lugar porque sin leer
el código real los prompts de tests serían genéricos y no compilarían
al no coincidir con los nombres reales de funciones, campos y rutas.

---

## 1. Tests unitarios Jest

### Prompt 1.1 — Familia 1: validación del formulario
```
#file:backend/src/presentation/controllers/candidateController.ts
#file:backend/prisma/schema.prisma

Usando el análisis que hicimos en el paso anterior y estos archivos como
contexto, genera tests unitarios en Jest + TypeScript para la validación
de los datos de entrada del formulario de inserción de candidatos.

Requisitos:
- No modifiques ningún archivo existente del proyecto.
- El resultado debe ir íntegro en backend/src/tests/tests-SIAS.test.ts
- Usa describe/it con nombres descriptivos.
- Bloque describe: "Recepción de datos del formulario"
- Cubre: campo obligatorio vacío, tipo incorrecto, email inválido,
  longitud fuera de límites. Al menos 1 happy path y 2 casos de error.
- Sigue la convención AAA (Arrange / Act / Assert) con comentarios.
- No hagas llamadas reales a base de datos.
```

### Prompt 1.2 — Familia 2: guardado en base de datos con Prisma mock
```
#file:backend/src/presentation/controllers/candidateController.ts
#file:backend/prisma/schema.prisma

Añade al archivo backend/src/tests/tests-SIAS.test.ts (sin borrar lo anterior)
los tests unitarios para la función que persiste el candidato en base de datos.

Requisitos:
- No modifiques ningún archivo existente del proyecto.
- Usa el patrón de mock de Prisma Client de:
  https://www.prisma.io/blog/testing-series-1-8eRB5p0Y8o#mock-prisma-client
- Mockea prisma.candidate.create (o el método real que encontraste en el Paso 0).
- Bloque describe: "Guardado en base de datos"
- Cubre: inserción exitosa, fallo de BD (promesa rechazada),
  candidato duplicado si existe constraint unique.
- Mock en beforeEach, limpieza en afterEach.
- Nunca uses la base de datos real ni leas .env.
```

### Prompt 1.3 — Revisión y limpieza
```
Revisa el contenido actual de backend/src/tests/tests-SIAS.test.ts y:
1. Elimina tests redundantes que repitan exactamente el mismo escenario.
2. Verifica que cada test fallaría si se borrara la implementación que prueba.
3. Comprueba que los imports usan los nombres de función exactos
   del código fuente (los que documentamos en el Paso 0).
4. No modifiques ningún archivo fuera de tests-SIAS.test.ts.
5. Muéstrame el archivo final completo para que yo lo revise antes de guardarlo.
```

### Errores encontrados y cómo se resolvieron

**Error 1 — assert de inserción exitosa:**
El test esperaba los campos directamente pero el código los envuelve en `{ data: { ... } }`.
Solución: cambiar el assert a `expect.objectContaining` con la estructura `{ data: { campos } }`.

**Error 2 — Cannot find name 'Prisma':**
El namespace `Prisma` no estaba importado correctamente.
Solución: añadir `import { PrismaClient, Prisma } from '@prisma/client'` al inicio del archivo.

**Error 3 — Mensaje de error no coincide:**
El test esperaba `"DB connection failed"` pero el código transforma el error
en `"No se pudo conectar con la base de datos..."`.
Solución: actualizar el mensaje esperado en el test para que coincida
con el mensaje real que lanza `Candidate.ts`.

### Resultado final
8 de 8 tests pasando en la familia de tests unitarios.

---

## 2. Tests pairwise

### Prompt 2.1 — Tabla de variables
```
#file:prisma/schema.prisma

Sin modificar ningún archivo del proyecto, lista en una tabla Markdown
todas las variables de entrada del formulario de candidatos con sus
valores posibles relevantes para tests pairwise:

| Variable | Valores posibles |
|----------|-----------------|

Al menos 5 variables con 2-4 valores cada una.
Basa los valores en los tipos y constraints reales del schema de Prisma.
```

### Prompt 2.2 — Tabla pairwise reducida
```
Aplica la técnica pairwise (all-pairs testing) a la tabla anterior para
reducir el espacio de combinaciones. Muéstrame:
1. Cuántas combinaciones totales habría sin pairwise.
2. La tabla reducida de casos de prueba que cubre todos los pares.
3. Cuántos casos quedan tras aplicar pairwise.

No escribas código todavía.
```

### Prompt 2.3 — Convertir pairwise a tests Jest
```
Convierte cada fila de la tabla pairwise en un test Jest usando it.each().
- No modifiques ningún archivo existente del proyecto.
- Añade estos tests al final de backend/src/tests/tests-SIAS.test.ts
  dentro de un bloque describe: "Pairwise - combinaciones de entrada"
- Reutiliza los mocks de Prisma ya definidos en el archivo.
- El nombre de cada test debe reflejar la combinación de valores.
```

### Qué generó Copilot
- Tabla de variables con sus valores posibles basada en el schema de Prisma
- Cálculo de combinaciones totales vs combinaciones reducidas con pairwise
- Tests usando it.each() con nombres descriptivos por combinación

### Qué modifiqué manualmente y por qué
- Se revisó que las combinaciones inválidas esperaran error
  y las válidas esperaran éxito antes de aceptar

### Resultado final
Todos los tests pairwise pasando. Total acumulado tras este paso: más de 20 tests.

---

## 3. Tests desde documentación inferida

### Prompt 3.1 — Identificar comportamientos no cubiertos
```
#file:backend/src/presentation/controllers/candidateController.ts
#file:backend/src/domain/models/Candidate.ts
#file:backend/prisma/schema.prisma

Usando el contrato de API que documentamos al inicio, identifica
todos los comportamientos del código que NO están cubiertos todavía
por los tests existentes en backend/src/tests/tests-SIAS.test.ts

Para cada comportamiento no cubierto dime:
1. Qué hace el código exactamente.
2. Qué tipo de test lo cubriría.
3. Si ese comportamiento está explícito en el código o es una
   suposición de la IA sobre cómo debería funcionar.
   Marca cada uno como [EXPLÍCITO] o [INFERIDO].

No escribas tests todavía. Solo el análisis.
```

### Prompt 3.2 — Generar tests desde el análisis
```
Añade al archivo backend/src/tests/tests-SIAS.test.ts, sin borrar
lo que ya existe, los tests para los comportamientos no cubiertos
que identificamos en el análisis anterior.

Requisitos:
- No modifiques ningún otro archivo del proyecto.
- Nuevo bloque describe: "Contrato de API - comportamientos inferidos"
- Para cada test que cubra un comportamiento [INFERIDO] añade
  el comentario // INFERRED justo encima del it().
- Para cada test que cubra un comportamiento [EXPLÍCITO] añade
  el comentario // EXPLICIT justo encima del it().
- Reutiliza los mocks de Prisma ya definidos en el archivo.
- No uses base de datos real.

Muéstrame los cambios antes de aplicarlos.
```

### Qué significa // INFERRED
Marca tests donde la IA asumió un comportamiento que no está explícito
en el código fuente — por ejemplo, que el servidor devuelve un 409 ante
un duplicado cuando quizá el código no lo implementa todavía.
Estos tests deben revisarse manualmente: o se borran si no aplican,
o se conservan como recordatorio de comportamiento a implementar.

### Resultado final
31 de 31 tests pasando. 3 bloques describe en el archivo:
- "Recepción de datos del formulario"
- "Guardado en base de datos"
- "Contrato de API - comportamientos inferidos"

---

## 4. Tests E2E Playwright

### Prompt 4.1 — Configuración
```
@workspace

El proyecto usa React (Create React App) + TypeScript en el frontend
y Node/Express en el backend. Sin modificar ningún archivo:

1. Dime el comando exacto para instalar Playwright como devDependency.
2. Genera el contenido del archivo playwright.config.ts apuntando
   al frontend y al backend — revisa package.json del frontend para
   confirmar el puerto correcto.
3. Muéstrame el script a añadir en package.json para correr los tests E2E.
4. Explica si necesito levantar los servidores antes de correr los tests
   y cómo configurar webServer en playwright.config.ts para que lo haga
   automáticamente.

Solo muéstrame los contenidos, no apliques nada todavía.
```

### Prompt 4.2 — Test E2E flujo feliz
```
Crea el archivo e2e/candidate-insert.spec.ts con un test Playwright
en TypeScript que simule el flujo completo de inserción de un candidato:

1. Navegar al formulario de candidatos.
2. Rellenar todos los campos obligatorios con datos válidos
   usando los nombres de campo reales que encontramos en el análisis.
3. Hacer click en el botón de enviar.
4. Verificar que aparece un mensaje de éxito o que el candidato
   aparece en la lista.

Requisitos:
- No modifiques ningún otro archivo del proyecto.
- Usa Page Object Model si el formulario tiene más de 5 campos.
- Usa los selectores reales del HTML — revisa los componentes
  React del frontend para encontrarlos.
- Muéstrame el contenido antes de aplicarlo.
```

### Prompt 4.3 — Tests E2E errores y validaciones
```
Añade al archivo e2e/candidate-insert.spec.ts, sin borrar lo que
ya existe, tests Playwright para los siguientes escenarios de error:

1. Envío con campos obligatorios vacíos — verificar mensajes de validación.
2. Email con formato incorrecto — verificar feedback visual en ese campo.
3. Fallo simulado del backend: usar page.route() para interceptar el POST
   y devolver un 500 — verificar que la UI muestra un error amigable.

Requisitos:
- No modifiques ningún otro archivo del proyecto.
- Cada test debe ser independiente con beforeEach y page.goto().
- Usa los selectores reales del formulario React.
- Muéstrame los cambios antes de aplicarlos.
```

### Errores encontrados y cómo se resolvieron

**Error 1 — Cannot find module '@playwright/test':**
Playwright se instaló como comando global pero no como dependencia local.
Solución: `npm install --save-dev @playwright/test` en la raíz del proyecto
seguido de `npx playwright install chromium`.

**Error 2 — getSuccessMessage() y getErrorMessage() devuelven false:**
Los selectores del Page Object Model no coincidían con el HTML real de React.
Solución: dar a Copilot el archivo del componente React con `#file:` para que
identificara los selectores reales y actualizara el Page Object.

**Error 3 — route.respond is not a function:**
La versión instalada de Playwright usa `route.fulfill()` no `route.respond()`.
Solución: reemplazar todas las llamadas a `route.respond()` por `route.fulfill()`
manteniendo los mismos parámetros (status, contentType, body).

**Error 4 — Límite de sesión de Claude Haiku:**
Copilot agotó la cuota del modelo Claude Haiku durante la sesión.
Solución: cambiar el modelo a GPT-4o en el selector del panel de Copilot Chat
y proporcionar contexto manual con los archivos relevantes usando `#file:`.

### Resultado final
7 de 7 tests E2E pasando en Playwright.

---

## Modos de Copilot Chat usados en cada paso

| Paso | Modo | Motivo |
|------|------|--------|
| 0.1, 0.2 | Ask | Solo análisis, sin crear archivos |
| 1.1, 1.2, 1.3 | Agent | Crear y editar tests-SIAS.test.ts |
| 2.1, 2.2 | Ask | Generar tablas pairwise en el chat |
| 2.3 | Agent | Añadir tests pairwise al archivo |
| 3.1 | Ask | Identificar comportamientos no cubiertos |
| 3.2 | Agent | Añadir tests inferidos al archivo |
| 4.1 | Ask | Obtener instrucciones de configuración |
| 4.2, 4.3 | Agent | Crear archivo E2E y añadir tests |
| 5.1 | Agent | Crear este archivo |
| 6 | Agent | Stryker (opcional) |

---

---

## 5. Stryker — Mutation testing

### ¿Qué es Stryker y para qué sirve?
Stryker introduce cambios automáticos en el código fuente (mutantes) y
comprueba si los tests los detectan. Un mutante **killed** significa que
el test lo detectó — bien. Un mutante **survived** significa que el test
no detectó el cambio — el test es débil. Un mutante **NoCoverage** significa
que ningún test ejecuta siquiera esa línea.

### Prompt 6.1 — Configuración inicial (modo Ask)
```
Estoy trabajando en una suite de tests para un proyecto con este stack:
- Backend: Node.js + Express + Prisma + TypeScript
- Tests unitarios: Jest + ts-jest en backend/src/tests/tests-SIAS.test.ts
  (31 tests pasando organizados en 4 bloques describe)

Quiero añadir Stryker para mutation testing sobre los tests unitarios Jest.

Sin modificar ningún archivo todavía, dime:
1. Comando exacto para instalar Stryker y sus plugins necesarios
   para Jest + TypeScript como devDependency dentro de la carpeta backend.
2. Contenido del archivo backend/stryker.config.json configurado para:
   - Mutar solo archivos dentro de backend/src excluyendo
     la carpeta tests, node_modules y archivos .test.ts
   - Correr solo los tests de src/tests/tests-SIAS.test.ts
   - Usar los reporters: html y clear-text
   - Usar el test runner de Jest con ts-jest
3. Script a añadir en backend/package.json para correr Stryker.

Solo muéstrame los contenidos, no apliques nada todavía.
```

### Prompt 6.2 — Instalación y configuración (modo Agent)
```
Ejecuta el comando de instalación de Stryker y sus plugins que
identificamos en el paso anterior como devDependency en el backend.
Crea el archivo backend/stryker.config.json con el contenido acordado.
Añade el script "stryker": "stryker run" en backend/package.json.
No modifiques ningún otro archivo del proyecto.
```

### Prompt 6.3 — Primera ejecución y análisis (modo Ask)
```
Antes de ejecutar Stryker, dime:
1. ¿Qué significa exactamente un mutante "killed" vs "survived"?
2. ¿Qué mutation score mínimo se considera aceptable en proyectos
   profesionales?
3. ¿Qué tipos de mutaciones va a aplicar Stryker sobre nuestro
   código TypeScript?

No ejecutes nada todavía.
```

### Prompt 6.4 — Atacar mutantes survived (modo Agent)
```
#file:backend/src/application/validator.ts
#file:backend/src/tests/tests-SIAS.test.ts

Stryker detecta mutantes survived en validator.ts.
Sin modificar ningún otro archivo del proyecto, añade tests
al describe "Recepción de datos del formulario" para cubrirlos:

1. Regex sin ancla final:
   - nombre con números al final "Ana123" → debe lanzar error
   - email con texto extra "user@test.com extratext" → debe lanzar error
   - teléfono con dígito extra "61234567890" → debe lanzar error
   - fecha con texto extra "2024-01-01abc" → debe lanzar error

2. Límites exactos de longitud en educations y workExperiences:
   - education.title de 101 chars → debe lanzar error
   - education.title de 100 chars → debe ser válido
   - experience.company de 101 chars → debe lanzar error
   - experience.position de 101 chars → debe lanzar error
   - experience.description de 201 chars → debe lanzar error

3. Validación de CV:
   - cv = null → debe lanzar error
   - cv = {} sin filePath → debe lanzar error
   - cv con filePath vacío "" → debe lanzar error

Muéstrame los cambios antes de aplicarlos.
```

### Errores encontrados y cómo se resolvieron

**Error 1 — Jest usaba Babel en lugar de ts-jest:**
Stryker dejó carpetas `.stryker-tmp` sucias que Jest recogía por error
y faltaba configuración de ts-jest.
Solución: eliminar `.stryker-tmp` manualmente, crear `backend/jest.config.js`
con `preset: 'ts-jest'` y `testPathIgnorePatterns` incluyendo `/.stryker-tmp/`,
y eliminar la sección `"jest"` del `package.json` para evitar conflicto.

**Error 2 — Stryker no encontraba los tests ("No tests were executed"):**
Con `projectType: "custom"` y `configFile: "package.json"` Stryker no leía
correctamente la configuración de Jest.
Solución: separar la config de Jest en `jest.config.js` dedicado y apuntar
`stryker.config.json` a ese archivo.

**Error 3 — 92 timeouts bajaban el score artificialmente:**
Algunos mutantes hacían que los tests se quedaran colgados indefinidamente.
Solución: añadir `"timeoutMS": 10000` y `"timeoutFactor": 1.5` en
`stryker.config.json`.

**Error 4 — Comandos de terminal incompatibles en PowerShell:**
`rmdir /s /q` es sintaxis CMD, no funciona en PowerShell ni terminal VSCode.
Solución: usar `Remove-Item -Recurse -Force .stryker-tmp` en PowerShell
o eliminar la carpeta visualmente desde el explorador de VSCode.

### Resultados obtenidos por iteración

| Run | Score | Killed | Survived | Timeout | Acción realizada |
|-----|-------|--------|----------|---------|------------------|
| 1   | 36.98% | 152   | 67       | 33      | Configuración inicial |
| 2   | 43.55% | 179   | 62       | 15      | Tests para regex y límites de longitud |
| 3   | 31.63% | 130   | 40       | 92      | Config rota — timeouts disparados |
| 4   | 46.47% | 191   | 44       | 27      | Añadido timeoutMS y timeoutFactor |

### Mutantes survived más relevantes identificados

**`src/application/validator.ts`:**
- Regex sin ancla `$` en nombre, email, teléfono y fecha
- Límites de longitud `>=100` vs `>100` en education y workExperience
- Validación de CV: condiciones que pueden ponerse a `false` sin fallo

**`src/domain/models/Candidate.ts`:**
- Arrays vacíos de education, workExperience y resumes no testeados
- Condiciones `undefined` de phone y address en el modelo
- Límites de longitud de arrays no testeados

### Nota sobre NoCoverage
Los 149 mutantes con estado `NoCoverage` son código que ningún test
ejercita en absoluto. Para eliminarlos habría que escribir tests que
ejecuten esas ramas del código fuente — va más allá del alcance de
esta sesión pero es el siguiente paso natural.

### Modos usados en Stryker
| Paso | Modo |
|------|------|
| 6.1 Análisis y configuración | Ask |
| 6.2 Instalación y archivos | Agent |
| Corrección de errores | Agent |
| 6.3 Análisis de resultados | Ask |
| 6.4 Atacar survived | Agent |

---

## Lecciones aprendidas

- **La ingeniería inversa primero es imprescindible.** Empezar analizando
  el código real antes de escribir ningún test evita que Copilot genere
  tests con nombres de función o campos que no existen en el proyecto.

- **El modo Ask y Agent tienen propósitos distintos.** Ask es para pensar
  y explorar — Agent es para actuar y crear archivos. Mezclarlos mal
  hace que Copilot no pueda guardar los resultados o que toque archivos
  que no debería.

- **Siempre pedir "muéstrame los cambios antes de aplicarlos".** Copilot
  en modo Agent puede sobreescribir contenido existente si no se le indica
  explícitamente que preserve lo anterior. Revisar antes de aceptar
  evita perder trabajo hecho.

- **Los selectores de Playwright son el punto más frágil de los tests E2E.**
  Copilot adivina los selectores si no le das el componente React — siempre
  hay que adjuntar el archivo con `#file:` para que use los selectores reales.

- **Las APIs de Playwright cambian entre versiones.** `route.respond()`
  fue reemplazado por `route.fulfill()`. Cuando Copilot genera código para
  librerías en evolución hay que verificar que la API generada corresponde
  a la versión instalada en el proyecto.

- **El marcador // INFERRED es útil para separar certezas de suposiciones.**
  Distinguir entre tests que verifican comportamiento explícito del código
  y tests que asumen comportamiento no implementado ayuda a decidir qué
  corregir, qué conservar y qué eliminar en la revisión final.
- **Stryker requiere que todos los tests pasen antes de arrancar.**
  Si hay un test en rojo Stryker falla en el dry run inicial sin ejecutar
  ningún mutante. Siempre verificar con `npx jest` antes de `npm run stryker`.

- **El mutation score no es el único indicador — los timeouts distorsionan.**
  Un score bajo por timeouts es diferente a uno bajo por survived. Los timeouts
  se corrigen con `timeoutMS` y `timeoutFactor` en la config. Los survived
  requieren nuevos tests.

- **NoCoverage y Survived son problemas distintos.**
  NoCoverage significa que el código no se ejecuta en ningún test.
  Survived significa que el código se ejecuta pero el test no detecta el cambio.
  Hay que atacarlos con estrategias diferentes.

- **La configuración de Stryker con ts-jest requiere un jest.config.js separado.**
  Tener la config de Jest en `package.json` causa conflictos cuando Stryker
  intenta inyectar su propia configuración. Un archivo `jest.config.js`
  dedicado es más estable y predecible.

- **Stryker es la prueba de fuego de la calidad de los tests.**
  Un test que pasa no significa que sea útil. Stryker revela tests que pasan
  siempre independientemente de lo que haga el código — los peores tests
  posibles. El mutation testing es imprescindible para validar que los tests
  realmente protegen el código.

# Cinépolis UX Reengineering

Rediseño completo de la experiencia de compra de cinepolis.com/mx. Toma como base el **Análisis de sistema** y la **Auditoría heurística** del equipo UVP (Ingeniería de Usabilidad).

> **Demostración.** Cartelera, cines, horarios, precios, asientos y pagos son datos simulados. Los títulos de las películas son ficticios para no presentar horarios ni precios inventados como si fueran reales. La pasarela de pago es un entorno de prueba: sólo acepta tarjetas de prueba y nunca realiza cobros. El proyecto no tiene afiliación oficial con la marca.

## En línea

**https://dandelva.github.io/ProyectoCinepolis-/** (GitHub Pages, rama `gh-pages`). Para regenerarla: `npm run build:pages` y publicar el contenido de `dist-pages/`.

## Aplicación instalable (PWA)

La versión publicada desde `npm run build` es una **PWA**:

- **Instalable** en Android, iPhone (Safari → Compartir → Agregar a inicio), Windows, macOS y ChromeOS. Tiene ícono propio, pantalla completa (`standalone`) y atajos a Cartelera, Horarios y Mis boletos.
- **Funciona sin conexión.** El service worker guarda la app completa en caché y los datos de demostración viven en el dispositivo.
- **Botón «Instalar app»** en el pie de página y en el menú móvil.
- **Avisos** de «sin conexión», «lista para usarse sin conexión» y «nueva versión disponible · Actualizar».

Para instalarla, el sitio debe servirse por **https** (o desde `localhost`, por ejemplo con `npm run preview`). El servidor debe redirigir las rutas a `index.html`. El archivo `Cinepolis-UX-Demo.html` no es instalable: abierto como archivo local, el navegador no permite service workers.

## Ejecutar

**Sin instalar nada:** abre `Cinepolis-UX-Demo.html` con doble clic. Es la aplicación completa en un solo archivo y funciona sin conexión. Se regenera con `npm run build:single`.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build && npm run preview   # versión de producción en http://localhost:4173
npm test             # 33 pruebas unitarias (Vitest)
npm run test:e2e     # 33 pruebas E2E (Playwright, escritorio + iPhone 13)
```

Tarjetas de prueba: `4242 4242 4242 4242` (aprobada), `5555 5555 5555 4444` (Mastercard, aprobada) y `4000 0000 0000 0002` (rechazada). Códigos: `CINEPASS-1001` y `FOLIO-2026-A`. Todo esto aparece también en **Herramientas de prueba**, el enlace de la franja superior.

## Flujo de compra

`Película → Cine y horario → Boletos → Asientos → Alimentos → Revisión → Pago → Confirmación`

- Si la compra empieza desde una película o un horario, el flujo conserva esa elección y no la vuelve a pedir.
- Las guardas de ruta impiden saltar a un paso que todavía no se puede completar. En ese caso devuelven al primer paso pendiente y explican qué falta.
- El carrito persiste en `localStorage`. En escritorio es un panel lateral fijo; en móvil, una barra inferior con el total y una hoja expandible. El botón principal de cada paso aparece en ambos y siempre dice qué falta.

## Hallazgos del análisis → solución

| Hallazgo | Solución | Dónde |
|---|---|---|
| **Obs. 1** Funciones ya iniciadas se pueden elegir; el aviso llega tarde | Una sola regla de disponibilidad (`showtimeAvailability`). Las funciones iniciadas se ocultan y se pueden mostrar deshabilitadas; las agotadas o canceladas explican el motivo. La disponibilidad se revalida cada 5 s durante la compra. Si la función inicia a mitad del flujo, aparece un diálogo con alternativas (mismo día y cine primero) que conserva boletos y alimentos. | `domain/availability.ts`, `ShowtimeList`, `ShowtimeUnavailable` |
| **Obs. 2 / H‑02** Boletos debajo de login y promociones; «Admision General»; «Falta(n) 1 boletos» | Tipos de boleto y precios hasta arriba, con botones + / −, subtotal en vivo y botón siempre visible. Promociones y Club quedan como panel opcional plegable. Textos corregidos con plurales reales. | `StepBoletos`, `PromotionsPanel`, `lib/format.ts` |
| **Obs. 3** Cartelera extensa, «TBC», «HCF», fechas mezcladas | Pestañas En cartelera / Próximamente / Eventos especiales, búsqueda sin acentos y filtros por género, clasificación, idioma y formato con explicación de cada abreviatura. Con cine elegido, sólo aparece lo que se puede comprar en la fecha. Todas las fechas usan «Hoy · 1 dic». | `Catalog`, `data/glossary.ts`, `lib/dates.ts` |
| **H‑01** Cargo por servicio oculto ($79 → $86) | El cargo ($7 por boleto) se ve desde el paso Boletos, con ayuda contextual. `computeTotals` es la única fuente del total, así que la cifra coincide en todo el flujo. | `domain/order.ts`, `CartSummary` |
| **H‑03** Elegir otro cine borra la orden y acumula cines | Sólo hay un cine activo. Cambiar de cine nunca borra la compra en curso; un aviso lo confirma y el botón «Retomar» permanece. Empezar otra compra pide confirmación y explica qué se libera. | `CinemaPicker`, `CheckoutLayout` |
| **H‑04** «ORIGINAL», «Aplicar seleccion», «12:00 AM» | Los textos siguen un mismo estilo y la hora usa el formato RAE «8:50 p. m.». Hay un componente `Button` por función. | `components/ui/*` |
| **H‑05** Banner publicitario fijo tapa contenido | Sin publicidad superpuesta. El aviso de demostración es una franja discreta que no flota sobre el contenido. | `Chrome.tsx` |

## Comprar con cuenta o sin cuenta

- **Invitado por defecto:** el pago muestra «Como invitado» ya elegido (sólo nombre y correo) y, al lado, «Con mi cuenta Club», que dice cuántos puntos sumaría la compra. Iniciar sesión nunca es obligatorio.
- **Con cuenta:** al iniciar sesión, incluso a mitad del pago, los datos se llenan solos y se muestran en una tarjeta («Compras como Ana López · Sumarás 19 puntos») con «Cambiar datos» y «Comprar como invitado».
- **Recordar mis datos:** el invitado puede guardar nombre y correo en su dispositivo para la siguiente compra (nunca la tarjeta) y borrarlos con un toque. El titular de la tarjeta se propone con el nombre del comprador.
- **Crear cuenta después de comprar:** en la confirmación, un invitado crea su cuenta con sólo una contraseña y su mes de cumpleaños, y **suma los puntos de esa misma compra** (en el sitio oficial se pierden).
- **Encontrar una compra sin cuenta:** «Mis boletos» busca una compra con el número de orden y el correo.

## Heurísticas de Nielsen (checklist)

1. **Visibilidad del estado.** Indicador de progreso, esqueletos de carga, total en vivo, temporizador de apartado y estado de procesamiento del pago.
2. **Mundo real.** Español de México natural; clasificaciones, formatos e idiomas explicados.
3. **Control y libertad.** Regresar, editar cada sección desde la revisión, quitar asientos o alimentos desde el carrito, «Guardar y salir» o «Cancelar compra».
4. **Consistencia.** Tokens de diseño, iconografía única, un formato de fecha y hora.
5. **Prevención de errores.** Validación de horarios, sin boletos de Niños en películas B15, C o D, límite de boletos según los asientos disponibles, asientos ≤ boletos, validación de tarjeta (Luhn y vencimiento), sugerencia de corrección del dominio del correo, bloqueo del doble cobro (botón bloqueado + llave de idempotencia).
6. **Reconocimiento.** Carrito persistente, cines recientes y favoritos, «Comprar de nuevo».
7. **Flexibilidad.** «Mejores asientos juntos», búsqueda global (`/` o `Ctrl + K`), ubicación cercana con permiso, compra como invitado.
8. **Minimalismo.** Cada paso muestra sólo lo necesario; las promociones son opcionales.
9. **Recuperación de errores.** Cada mensaje dice qué pasó, por qué y ofrece la siguiente acción: reintentar, alternativas o elegir otro asiento.
10. **Ayuda.** Ayudas contextuales en el cargo por servicio, el apartado, las promociones, el CVV y las clasificaciones, y una página de Ayuda con preguntas frecuentes y glosario.

## Innovaciones de interfaz

- **Ahora en tu cine:** en Inicio aparecen las próximas funciones del cine elegido, con cuenta regresiva. Un toque lleva directo a Boletos con la función ya elegida.
- **Vista desde tu asiento:** una vista previa en perspectiva de la pantalla según la fila y la columna elegidas, con una recomendación en texto (zona ideal, muy cerca, lateral).
- **Respuesta háptica:** vibración breve en el celular al elegir asientos, cambiar cantidades y confirmar. Respeta «reducir movimiento».
- **Gestos:** deslizar con el dedo en el carrusel principal.
- **Boleto vivo:** cuenta regresiva hasta la función, aviso para llegar con tiempo y botón «Cómo llegar» que abre el mapa.
- **Pago con tarjeta en vista previa:** una tarjeta animada se llena mientras escribes y gira para mostrar el reverso al capturar el código de seguridad. El campo sólo admite los dígitos de cada marca (16 en Visa y Mastercard, 15 en American Express), con contador y mensajes como «Faltan 4 dígitos: llevas 12 de 16».
- **Correo validado:** el mensaje dice exactamente qué corregir (falta la @, falta el dominio, terminación inválida, espacios o puntos de más), sugiere correcciones como gmial.com → gmail.com y marca el correo válido con una palomita.
- **Animación de pago aprobado:** el procesamiento muestra sus pasos (verificar tarjeta, autorizar, apartar asientos) y al aprobarse aparece una palomita animada con el monto, la tarjeta y el folio de autorización antes de pasar a la confirmación. Con «reducir movimiento» las animaciones se vuelven instantáneas.
- **Mapa de asientos adaptable:** en el celular muestra la sala completa ajustada al ancho; el zoom acerca para tocar con precisión.

## Diseño móvil sin desbordamiento

Una auditoría automática recorre todas las pantallas, diálogos y pasos de compra en 320, 360, 390 y 414 px. La prueba E2E «tableta» revisa además 768, 810 y 1024 px. En tableta, el indicador de pasos usa la versión compacta y el menú principal pasa «Películas» y «Promociones» a «Más» hasta que hay espacio. Detecta scroll horizontal y cualquier elemento que salga del viewport fuera de un contenedor con scroll propio. El resultado actual es cero desbordamientos.

## Arquitectura

```
src/
  domain/     Reglas puras y tipadas: disponibilidad, precios, promociones, totales, catálogo
  data/       Datos de demostración: películas, cines, alimentos, promociones, glosario
  services/   Capa de API simulada (latencia, errores, apartado de asientos, pagos sandbox)
  store/      Estado con Zustand (+ persistencia): checkout, preferencias, cuenta, órdenes, UI
  components/ ui/ (sistema de diseño), layout/, movies/, cinema/, checkout/, club/, ticket/
  pages/      Rutas; checkout/ contiene el layout con guardas y un componente por paso
```

- **Stack:** React 19, TypeScript estricto, Vite, Tailwind CSS v4, React Router 7 con carga diferida por ruta, Zustand.
- **Integración real:** `services/api.ts` define las firmas (`listShowtimes`, `getSeatMap`, `holdSeats`…). Para conectar la API oficial basta con reimplementar esas funciones; la interfaz no cambia. Lo mismo aplica a `services/payments.ts` con la pasarela real.
- **Reloj único** (`lib/clock.ts`): toda la disponibilidad depende de él, lo que permite pruebas deterministas.
- **Accesibilidad:** `<dialog>` nativo (trampa de foco y Esc), mapa de asientos con navegación por flechas y estados con forma, icono y texto (no sólo color), `aria-live` en totales, enlace «Saltar al contenido», `scroll-padding` para barras fijas y `prefers-reduced-motion`.

## Pruebas

- **Unitarias** (`tests/unit`): formatos de fecha y plurales, disponibilidad y alternativas, precios y restricciones, promociones (Martes 2x1, Mastercard inválida, Cinepass), consistencia del mapa de asientos, guardas del flujo e invariantes del carrito.
- **E2E** (`tests/e2e`), en escritorio y móvil:
  - Los 5 perfiles: individual, pareja, familia, socio Club y usuario sin experiencia.
  - Casos límite: función que inicia durante la compra, asiento tomado por otra persona, promoción inválida, pago rechazado y doble clic, error de conexión, cambio de cine con carrito activo, regreso entre pasos y recarga de página, textos sin formatos en inglés y ausencia de scroll horizontal.

**Herramientas de prueba** permite reproducir manualmente red lenta, error de conexión, asiento tomado y pago rechazado.

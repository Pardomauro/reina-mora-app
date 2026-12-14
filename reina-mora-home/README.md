# Reina Mora — Frontend

Tienda online y panel de administración de **Reina Mora** (Home & Deco).

- **Tienda (público, sin login):** catálogo, carrito y pedido. El pedido se registra en la API y redirige al WhatsApp de la tienda para coordinar el pago.
- **Panel (`/admin`):** login, pedidos y ventas, venta manual, productos, categorías, pérdidas y resumen con gráficos.

Consume la API de `backend-reina-mora`. Ver su README para endpoints, reglas de negocio y modelo de datos.

---

## Stack

| Pieza | Tecnología |
|---|---|
| Build | Vite 8 |
| UI | React 19 (JavaScript, sin TypeScript) |
| Estilos | Tailwind CSS v4 (tokens en `src/styles/index.css`) |
| Rutas | React Router 7 (`BrowserRouter`, páginas con `lazy`) |
| Gráficos | Recharts 3 (solo en el resumen del panel) |
| HTTP | `fetch` nativo (`src/services/apiClient.js`) |
| Tipografía | Inter 400 (`@fontsource/inter`, sin depender de Google Fonts) |

---

## Levantar en local

```bash
npm install
cp .env.example .env      # completar valores
npm run dev               # http://localhost:5173
```

Requisitos del backend:
- Corriendo en `http://localhost:3000/api`, con el admin creado (`npm run db:seed`).
- Su `FRONTEND_URL` debe incluir `http://localhost:5173` (CORS).
- Para subir imágenes necesita las variables de Cloudinary. Sin ellas responde 503 y el panel muestra el error.

| Script | Para qué |
|---|---|
| `npm run dev` | desarrollo con recarga |
| `npm run build` | build de producción en `dist/` |
| `npm run preview` | servir el build localmente |
| `npm run lint` | ESLint |

### Variables de entorno

| Variable | Ejemplo | Uso |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000/api` | URL base de la API, con `/api` y sin barra final |
| `VITE_SITE_URL` | `https://reinamora.com.ar` | URL pública del sitio. Se usa en las etiquetas `og:` de `index.html` para la vista previa al compartir el link |

Las variables `VITE_*` se incrustan en el build: cambiarlas requiere volver a compilar.

---

## Rutas

| Ruta | Página |
|---|---|
| `/` | Inicio: portada, categorías, destacados (o novedades), "Cómo comprar" |
| `/tienda?categoria=&buscar=&orden=&page=` | Catálogo con filtros en la URL |
| `/producto/:slug` | Detalle con galería y relacionados |
| `/pedido` | Datos del cliente → `POST /pedidos` → redirige a `whatsappUrl` |
| `/admin/login` | Login |
| `/admin` | Resumen (KPIs y gráficos) |
| `/admin/pedidos` · `/admin/pedidos/:id` | Pedidos y detalle (registrar pago, entregar, cancelar) |
| `/admin/ventas/nueva` | Venta manual |
| `/admin/productos` · `/admin/productos/nuevo` · `/admin/productos/:id` | Productos, imágenes e historial de precios |
| `/admin/categorias` | Categorías |
| `/admin/descuentos` | Descuentos: aplicar un % a productos elegidos o a todos, y quitar los cargados |
| `/admin/perdidas` | Pérdidas |

Todo `/admin/*` salvo el login pasa por `ProtectedRoute`.

**Hosting:** es una SPA. El servidor debe responder `index.html` para cualquier ruta (rewrite `/* → /index.html`). Si no, recargar `/tienda` o `/admin` da 404.

---

## Estructura

```
src/
  assets/            logo recortado (logo-reina-mora.webp)
  components/
    layout/          StoreLayout, AdminLayout, Header, Footer, AnnouncementBar, Logo, ScrollToTop
    ui/              piezas genéricas: TextButton, TextLink, Input, Select, Textarea, Checkbox,
                     Modal, Pagination, Loader, ErrorMessage, ErrorBoundary, SkipLink
    store/           tienda: ProductCard/Grid, Price, CartDrawer, CartItem, CheckoutForm, ImageGallery…
    admin/           panel: DataTable, ConfirmDialog, formularios, OrderStatusActions, ProductPicker,
                     ImageManager, PeriodFilter, StatCard, ChartCard, charts/
  context/           CartContext + CartProvider, AuthContext + AuthProvider
  hooks/             useCart, useAuth, useFetch, useDebounce, useDocumentTitle, useAdminOutlet
  pages/
    store/           HomePage, CatalogPage, ProductDetailPage, CheckoutPage, NotFoundPage
    admin/           LoginPage, DashboardPage, OrdersPage, OrderDetailPage, ManualSalePage,
                     ProductsPage, ProductEditPage, CategoriesPage, DiscountsPage, LossesPage
  routes/            AppRouter, ProtectedRoute
  services/          un archivo por recurso de la API sobre apiClient.js
  styles/index.css   tokens de diseño (@theme) y clases base (.link, .label, .field)
  utils/             formato, validaciones, constantes, helpers de formularios y gráficos
public/              favicon.png, og-image.png, logo original
```

---

## Convenciones

### API (`services/`)
- `apiClient.request()` arma la query sin vacíos, agrega el `Bearer` en las llamadas `adminApi` y acepta `FormData`.
- Todo error se convierte en `ApiError { status, message, messages }`. Los mensajes de la API están en español y se muestran tal cual.
- Un **401** en una ruta admin cierra la sesión (`AuthProvider` registra el handler) y `ProtectedRoute` manda al login con el aviso "Tu sesión venció".
- **Ediciones (PATCH):** se envían solo los campos que cambiaron (`pickChanged` en `utils/forms.js`), porque la API rechaza campos desconocidos. Para vaciar un campo opcional (costo, descripción, teléfono…) se envía `null`.
- **Montos:** `number` con hasta 2 decimales. Los inputs aceptan `15000,50`, `15.000,50` o `15000.5` (`parseMoney`). Para mostrarlos se usa `formatCurrency` → `$15.000,50`.

### Fechas
- La API interpreta los campos `fecha` con `new Date(fecha)`. Un `"2026-12-10"` suelto es medianoche UTC, que en Argentina cae **el día anterior**.
- Por eso los formularios envían `dateInputToApi(fecha)` (`utils/format.js`): si la fecha es hoy, manda la hora actual; si es otro día, `YYYY-MM-DDT12:00:00-03:00`.
- Los filtros `desde` / `hasta` sí van como `YYYY-MM-DD`, que es lo que espera la API.
- Para mostrar fechas se usa `formatDate`, con zona `America/Argentina/Buenos_Aires`.
- Los días sin hora que manda la API (`descuentoHasta: "2026-12-31"`) se muestran con `formatDay`, que no pasa por `new Date` (si no, también caerían el día anterior).

### Descuentos
- Son un % entero (1 a 90) por producto, con fecha de fin opcional e inclusiva. Se cargan en lote desde `/admin/descuentos` (`adminDiscountsService`).
- **Tienda y carrito:** `precio` ya viene con el descuento aplicado. Si hay promo vigente llegan `precioLista` y `descuento`; el componente `Price` (`components/store/Price.jsx`) muestra el precio final, el de lista tachado y la etiqueta "−20 %".
- **Panel:** `precio` es el de **lista** (el que se edita). La promo llega aparte: `descuento`, `descuentoHasta`, `descuentoVigente` y `precioFinal`. El margen del listado de productos y la venta manual usan `precioFinal`.
- La vista previa del precio con descuento usa `applyDiscount` (`utils/product.js`), que redondea a centavos igual que el backend.
- Los ítems de un pedido guardan `precioLista` y `descuento` del momento en que se encargó.

### Carrito
- `CartProvider` crea el carrito recién al primer "agregar" y guarda el token en `localStorage` (`rm_cart_token`).
- Ante un 404 crea uno nuevo. Acumula los `avisos` de la API, y `hasStockIssues` bloquea "Encargar" mientras haya productos sin stock suficiente.

### Pedidos
- **"Pago recibido" = `PENDIENTE → CONFIRMADO`.** Es la venta: descuenta stock y cuenta en las estadísticas. No hay un campo "pagado" separado.
- Las transiciones y sus textos están en `ORDER_TRANSITIONS` / `ORDER_ACTIONS` (`utils/constants.js`).

### Carga de datos
- `useFetch(fetcher, deps)` cancela la petición anterior (`AbortController`) y conserva los datos mientras recarga, para que la paginación y los filtros no salten.
- Los filtros de los listados viven en la URL (`useSearchParams`).

---

## Diseño

Basado en `DESIGN.MD`: tinta `#1c1717` sobre papel blanco, una sola franja salvia (`#a9aea9`) arriba, Inter en peso 400 (nunca negrita), sin bordes redondeados ni sombras. Las acciones son texto subrayado y los inputs son una línea inferior.

Tokens en `src/styles/index.css`:
- **Colores:** `ink`, `paper`, `bone`, `mist`, `muted`.
- **Escala tipográfica:** `text-caption` … `text-display`.
- **Espaciado:** base de 6 px (`s6` … `s120`, por ejemplo `gap-s24`, `py-s90`).

El logo conserva su terracota de marca.

**Gráficos del panel** (`utils/charts.js`):
- Ventas `#2f6fae`, Ganancia `#2a9d8f`, Pérdidas `#c0651f`.
- La paleta está validada contra daltonismo y contraste sobre fondo blanco (todos los pares). Si se cambia, hay que volver a validarla.
- Cada gráfico tiene "Ver tabla" con los mismos datos.

## Accesibilidad
- Link "Saltar al contenido" en ambos layouts.
- Foco visible en todos los controles.
- Los diálogos atrapan el foco y se cierran con Esc.
- Se respeta `prefers-reduced-motion`.
- Las páginas fallidas muestran "Algo salió mal" (`ErrorBoundary`) en lugar de una pantalla en blanco. Si el error es porque se publicó una versión nueva, sugiere recargar.

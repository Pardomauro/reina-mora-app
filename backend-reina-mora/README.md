# Reina Mora — API (backend)

API REST de la tienda de decoración **Reina Mora**: catálogo público, carrito sin login, pedidos que se envían por WhatsApp y panel de administración (productos, descuentos, pedidos/ventas, pérdidas y estadísticas).

Este documento explica **cómo funciona el backend para poder consumirlo desde el frontend**.

---

## Índice

1. [Stack](#1-stack)
2. [Levantar el proyecto en local](#2-levantar-el-proyecto-en-local)
3. [Convenciones de la API](#3-convenciones-de-la-api)
4. [Flujos principales](#4-flujos-principales)
5. [Endpoints públicos (tienda)](#5-endpoints-públicos-tienda)
6. [Autenticación del admin](#6-autenticación-del-admin)
7. [Endpoints del panel admin](#7-endpoints-del-panel-admin)
8. [Estadísticas (gráficos del panel)](#8-estadísticas-gráficos-del-panel)
9. [Modelo de datos](#9-modelo-de-datos)
10. [Seguridad y límites](#10-seguridad-y-límites)
11. [Variables de entorno](#11-variables-de-entorno)

---

## 1. Stack

| Pieza | Tecnología |
|---|---|
| Runtime | Node.js 24 (ESM) |
| Framework | NestJS 12 |
| ORM | Prisma 7 (adapter `@prisma/adapter-mariadb`, compatible con MySQL) |
| Base de datos | MySQL |
| Auth | JWT (Bearer) + bcrypt |
| Imágenes | Cloudinary (el servidor no guarda archivos en disco) |
| Tests | Vitest + Supertest |

No hay pasarela de pagos ni envío de emails: el pago se coordina por WhatsApp.

---

## 2. Levantar el proyecto en local

```bash
npm install                 # también genera el cliente de Prisma
cp .env.example .env        # completar los valores (ver sección 11)
npm run db:deploy           # aplica las migraciones a MySQL
npm run db:seed             # crea el admin inicial (ADMIN_EMAIL / ADMIN_PASSWORD)
npm run start:dev           # API en http://localhost:3000/api
```

| Script | Para qué |
|---|---|
| `npm run start:dev` | desarrollo con recarga |
| `npm run build` + `npm run start:prod` | producción |
| `npm test` | tests unitarios |
| `npm run test:e2e` | tests e2e (necesita `.env` y MySQL; solo lee datos) |
| `npm run db:migrate` | crear una migración nueva (desarrollo) |
| `npm run db:studio` | ver/editar la base en el navegador |

---

## 3. Convenciones de la API

- **URL base:** `http://localhost:3000/api` (todas las rutas llevan el prefijo `/api`).
- **Formato:** JSON en request y response, salvo la subida de imágenes (`multipart/form-data`).
- **Rutas admin:** todo lo que empieza con `/api/admin/...` (y `/api/auth/me`) requiere el header
  `Authorization: Bearer <accessToken>`.
- **Montos:** se envían y reciben como `number` con hasta 2 decimales (`15000.5`). Nunca como string.
  El formato visual (`$15.000,50`) es responsabilidad del frontend.
- **Fechas:**
  - En las respuestas vienen en ISO 8601 UTC (`"2026-12-11T19:30:00.000Z"`).
  - Los filtros `desde` / `hasta` se envían como `YYYY-MM-DD`. Son inclusivos y se interpretan en la hora local del negocio (Argentina).
  - Los campos `fecha` de los body aceptan ISO (`"2026-11-10"` o `"2026-11-10T22:30:00"`).
- **IDs:** números enteros, salvo el token del carrito (UUID).
- **Campos desconocidos:** si el body trae un campo que no existe en el endpoint, la API responde **400**. Mandá solo los campos documentados.

### Paginación

Los listados paginados aceptan `?page=1&limit=12` (`limit` máx. 50) y responden:

```json
{
  "data": [ ... ],
  "meta": { "total": 37, "page": 1, "limit": 12, "totalPages": 4 }
}
```

### Errores

Todos los errores tienen esta forma:

```json
{ "statusCode": 400, "message": "Solo hay 3 unidades disponibles de \"Almohadón\"", "error": "Bad Request" }
```

`message` puede ser un **string** o un **array de strings** (errores de validación de varios campos):

```json
{ "statusCode": 400, "message": ["Teléfono inválido", "Ingresá una dirección válida"], "error": "Bad Request" }
```

Los mensajes de negocio están en español y se pueden mostrar al usuario tal cual.

| Código | Cuándo |
|---|---|
| 400 | datos inválidos o regla de negocio (sin stock, transición de estado no permitida, etc.) |
| 401 | falta el token, es inválido o venció → redirigir al login del admin |
| 404 | no existe (o no está activo, en rutas públicas) |
| 409 | conflicto: duplicado (nombre de producto/categoría) o stock insuficiente al confirmar |
| 429 | demasiadas solicitudes (ver [límites](#10-seguridad-y-límites)) |
| 503 | Cloudinary no configurado (subida de imágenes) |

---

## 4. Flujos principales

### 4.1 Carrito (visitante sin login)

1. La primera vez que el visitante agrega algo, el frontend llama `POST /api/carrito` y guarda el `token` (UUID) en `localStorage`.
2. El resto de las operaciones usan ese token: `/api/carrito/:token/...`.
3. Cada respuesta del carrito trae el **carrito completo con precios actuales**: no hace falta calcular totales en el front.
4. Si un producto fue desactivado por el admin, al consultar el carrito se quita solo y llega un texto en `avisos` (mostrarlo al usuario).
5. Si `GET /api/carrito/:token` responde **404** (por ejemplo, porque se borró tras 30 días sin uso), crear uno nuevo y reemplazar el token guardado.

### 4.2 Encargar pedido → WhatsApp

1. El visitante completa el formulario: nombre y apellido, teléfono, forma de entrega y dirección (no hace falta si retira personalmente). No se pide email.
2. El frontend envía `POST /api/pedidos` con esos datos y el `cartToken`.
3. La API:
   - valida stock y disponibilidad;
   - crea el pedido en estado **PENDIENTE** con número automático (`RM-000001`, `RM-000002`, ...);
   - congela los precios y el costo del envío en el pedido (el total incluye el envío) y vacía el carrito.
4. La respuesta incluye `whatsappUrl`. El frontend redirige ahí (`window.location.href = whatsappUrl`) y se abre el WhatsApp de la tienda con el mensaje ya escrito:

```
¡Hola Reina Mora! Quiero encargar este pedido:

*Pedido:* RM-000001
*Nombre:* Juana Pérez
*Teléfono:* +54 9 11 5555-1234
*Entrega:* Envío dentro de circunvalación
*Dirección:* Bv. Oroño 1000

*Productos:*
• 3 x Almohadón — $45.001,50
• 1 x Vela — $2.000 (20 % off)
• 2 x Repasador (Rojo) — $40.000

*Subtotal:* $87.001,50
*Envío:* $6.000
*Total:* $93.001,50
```

Si elige retiro personal no se muestra la dirección: la línea es `*Entrega:* Retiro personal (necesito la ubicación exacta para retirar)` y el envío figura "sin costo".

#### Formas de entrega

| `metodoEnvio` | Opción | Costo |
|---|---|---|
| `ZONA_NORTE` | Envío a zona norte | $3.000 |
| `DENTRO_CIRCUNVALACION` | Envío dentro del anillo de circunvalación | $6.000 |
| `FUERA_CIRCUNVALACION` | Envío fuera del anillo de circunvalación | $9.000 |
| `RETIRO` | Retiro personal (la ubicación se manda por WhatsApp) | sin costo |

Los precios están en `src/pedidos/envios.ts` (única fuente; la tienda los lee de `GET /api/envios`). Cada pedido guarda el costo que tenía al encargarse, así que cambiar un precio no altera pedidos anteriores. Las ventas manuales no tienen envío.

**Estadísticas:** el envío está en el `total` del pedido pero **no cuenta como venta**: se excluye de ventas, ticket promedio y ganancia.

(El "(20 % off)" aparece solo en los productos que se encargaron con descuento, y el color entre paréntesis solo en los que se venden [por color](#45-colores-stock-por-color).)

5. El pago se coordina por WhatsApp. El stock **no** se descuenta al encargar.

> El token del carrito sigue sirviendo después del pedido (queda vacío), no hace falta crear otro.

### 4.3 Gestión del pedido (admin)

```
PENDIENTE ──► CONFIRMADO ──► ENTREGADO
    │              │
    └──► CANCELADO ◄┘
```

| Transición | Efecto |
|---|---|
| PENDIENTE → CONFIRMADO | **Es una venta.** Descuenta stock y guarda `fechaConfirmacion` (fecha de la venta para los gráficos). Si no alcanza el stock → 409 y el pedido sigue PENDIENTE. |
| PENDIENTE → CANCELADO | No toca stock. |
| CONFIRMADO → ENTREGADO | Solo cambia el estado (sigue contando como venta). |
| CONFIRMADO → CANCELADO | Devuelve el stock. Deja de contar como venta. |
| ENTREGADO / CANCELADO | Estados finales, no admiten cambios. |

**Venta manual:** el admin puede registrar una venta hecha fuera de la web (presencial, Instagram, etc.):
- nace **CONFIRMADA** con origen `MANUAL` y descuenta stock en el acto;
- admite fecha pasada y precio especial por item.
- sin precio especial, cobra el precio con el descuento vigente.

### 4.4 Descuentos

- Son un **porcentaje entero (1 a 90) por producto**, con una **fecha de fin opcional**. Se cargan en lote desde [`/api/admin/descuentos`](#75-descuentos--apiadmindescuentos).
- El `precio` del producto **sigue siendo el de lista**: el descuento se calcula encima (`precio × (1 − % / 100)`, redondeado a 2 decimales). Aplicar o quitar un descuento no toca el historial de precios.
- La fecha de fin es **inclusiva**: "hasta 2026-12-31" vale todo el 31 hasta las 23:59 (hora del servidor). Después deja de aplicarse sola, sin que haga falta quitarla.
- Se aplica en la tienda, el carrito, el pedido web y la venta manual. El pedido guarda el precio cobrado y, aparte, el precio de lista y el %, así que el detalle no cambia si después cambia la promo.
- Las estadísticas usan el precio cobrado, así que ventas y ganancias ya reflejan el descuento.
- **Limitación:** el orden `precio_asc` / `precio_desc` del catálogo usa el precio de lista.

### 4.5 Colores (stock por color)

- Un producto puede venderse **por color** (ej. repasadores: Rojo 10, Azul 5). Todos los colores tienen **el mismo precio** que el producto; solo cambia el stock.
- Los colores son **opcionales**. Un producto sin colores (`colores: []`) funciona igual que siempre.
- En un producto con colores, `stock` es la **suma** de los colores y se mantiene sola: el `stock` que se envíe al crear o editar se ignora.
- **El color es obligatorio** al agregar al carrito, en la venta manual y en las pérdidas que mueven stock. Si el producto no tiene colores, mandar `colorId` da 400.
- El mismo producto en dos colores ocupa **dos renglones** del carrito; para editarlos o quitarlos se agrega `?colorId=` a la ruta.
- El pedido guarda el color elegido (`colorId` y `nombreColor`, una copia del nombre). El mensaje de WhatsApp lo muestra: `• 2 x Repasador (Rojo) — $40.000`.
- Stock: confirmar una venta descuenta **del color y del total**; cancelarla lo devuelve al mismo color.
- **Quitar un color:** si nunca se usó, se borra. Si ya figura en pedidos o pérdidas, se **desactiva** (deja de mostrarse y su stock pasa a 0) para conservar el historial. Volver a agregar un color con el mismo nombre lo reactiva.
- **Casos borde:**
  - Cancelar una venta de un color ya quitado devuelve las unidades a ese color, pero no al total, porque ese color ya no se vende.
  - Un pedido encargado **antes** de que el producto tuviera colores no indica color. Confirmarlo da 409: hay que cancelarlo y cargar la venta manual eligiendo el color. Si ya estaba confirmado y se cancela, su stock no se puede asignar a ningún color y se ajusta a mano en el producto.
  - Si un producto pasa a venderse por color, los carritos que lo tenían sin color lo pierden con un aviso ("ahora se vende por color: elegí uno").

### 4.6 Pérdidas

| Tipo | Producto | Monto | Stock |
|---|---|---|---|
| `ROTURA` / `ROBO` | **obligatorio** (`productoId` + `cantidad`) | opcional: si no se envía = cantidad × costo (o × precio si el producto no tiene costo) | se **descuenta** |
| `DEVOLUCION` | opcional | **obligatorio** (dinero devuelto al cliente) | con `reponerStock: true` la mercadería **vuelve** al stock |
| `GASTO` / `OTRO` | no lleva | **obligatorio** + **descripción obligatoria** | no toca |

- **Editar una pérdida:** solo se pueden cambiar `monto`, `descripcion` y `fecha`. Para corregir el tipo, el producto o la cantidad, hay que borrarla y cargarla de nuevo.
- **Borrar una pérdida:** revierte su efecto en el stock.
- **Producto con colores:** si la pérdida mueve stock (rotura, robo o devolución con `reponerStock`), `colorId` es obligatorio y el stock se mueve en ese color. En una devolución sin reponer, el color es opcional (solo informativo).

### 4.7 Imágenes

- El admin sube el archivo a la API y la API lo sube a Cloudinary y guarda la URL. El frontend **no** habla directo con Cloudinary.
- Formatos: JPG, PNG o WEBP, de hasta 5 MB cada uno. Se valida el contenido real del archivo, no la extensión.
- Una categoría tiene 1 imagen. Un producto tiene hasta 10, con orden (la de `orden` 0 es la principal y la que se muestra en el carrito).
- Las URLs devueltas son públicas (`https://res.cloudinary.com/...`) y se usan directo en `<img>`.

---

## 5. Endpoints públicos (tienda)

No requieren token.

### Estado

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/api` | `{ "servicio": "reina-mora-api", "estado": "ok", "fecha": "..." }` |

### Categorías

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/categorias` | categorías activas, ordenadas por nombre |
| GET | `/api/categorias/:slug` | una categoría activa (404 si no existe o está inactiva) |

```json
{ "id": 1, "nombre": "Almohadones", "slug": "almohadones", "descripcion": "...", "imagenUrl": "https://res.cloudinary.com/..." }
```

### Productos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/productos` | listado paginado de productos activos (de categorías activas) |
| GET | `/api/productos/:slug` | detalle de un producto |

Filtros de `GET /api/productos`:

| Query | Ejemplo | Descripción |
|---|---|---|
| `categoria` | `almohadones` | slug de la categoría |
| `buscar` | `lino` | busca en el nombre |
| `destacado` | `true` | solo destacados (para la home) |
| `orden` | `recientes` (def.) · `precio_asc` · `precio_desc` · `nombre` | orden |
| `page`, `limit` | `1`, `12` | paginación |

Producto (vista pública, **sin costo**):

```json
{
  "id": 3,
  "nombre": "Almohadón de lino",
  "slug": "almohadon-de-lino",
  "descripcion": "...",
  "precio": 15000.5,
  "precioLista": null,
  "descuento": null,
  "descuentoHasta": null,
  "stock": 4,
  "destacado": true,
  "categoria": { "id": 1, "nombre": "Almohadones", "slug": "almohadones" },
  "imagenes": [ { "id": 10, "url": "https://res.cloudinary.com/...", "orden": 0 } ],
  "colores": []
}
```

Producto que se vende [por color](#45-colores-stock-por-color) (`stock` es la suma):

```json
{
  "id": 5,
  "nombre": "Repasadores",
  "stock": 15,
  "colores": [
    { "id": 1, "nombre": "Rojo", "hex": "#C0392B", "stock": 10 },
    { "id": 2, "nombre": "Azul", "hex": null, "stock": 5 },
    { "id": 3, "nombre": "Verde", "hex": "#27AE60", "stock": 0 }
  ]
}
```

> Si `colores` no está vacío, el visitante **tiene que elegir un color** antes de agregar al carrito. Los colores con `stock: 0` se muestran como "sin stock" y no se pueden elegir. `hex` es opcional (sirve para dibujar la muestra).

> `precio` es **lo que paga el cliente**. Si hay un [descuento](#44-descuentos) vigente, ya viene aplicado y se completan `precioLista` (para mostrar tachado), `descuento` (%) y `descuentoHasta` (`"YYYY-MM-DD"`, último día, o `null` si no vence). Sin promo vigente, los tres llegan en `null`.

> Los productos con `stock: 0` **sí aparecen** en el catálogo, para que el front los muestre como "Sin stock". Agregarlos al carrito da 400.

### Carrito

| Método | Ruta | Body | Descripción |
|---|---|---|---|
| POST | `/api/carrito` | — | crea un carrito vacío (201) |
| GET | `/api/carrito/:token` | — | ver el carrito |
| POST | `/api/carrito/:token/items` | `{ "productoId": 3, "cantidad": 2 }` (+ `"colorId": 1` si se vende por color) | agrega; si ya estaba (mismo color), **suma** la cantidad |
| PATCH | `/api/carrito/:token/items/:productoId[?colorId=1]` | `{ "cantidad": 5 }` | fija la cantidad |
| DELETE | `/api/carrito/:token/items/:productoId[?colorId=1]` | — | quita un producto |
| DELETE | `/api/carrito/:token` | — | vacía el carrito |

Todas responden el carrito completo:

```json
{
  "token": "6f1c2a1e-....",
  "items": [
    {
      "productoId": 3,
      "colorId": null,
      "color": null,
      "nombre": "Almohadón de lino",
      "slug": "almohadon-de-lino",
      "imagen": "https://res.cloudinary.com/...",
      "precio": 15000.5,
      "precioLista": null,
      "descuento": null,
      "cantidad": 2,
      "subtotal": 30001,
      "stockDisponible": 4,
      "stockSuficiente": true
    }
  ],
  "cantidadTotal": 2,
  "total": 30001,
  "avisos": []
}
```

**Reglas:**
- `cantidad` debe estar entre 1 y 99 y no puede superar el stock (400 con mensaje).
- El carrito admite hasta 50 productos distintos.
- Si el stock bajó después de agregar un producto, `stockSuficiente` llega en `false`: conviene avisar al usuario antes de encargar.
- `precio` y `subtotal` ya tienen el descuento vigente aplicado; `precioLista` y `descuento` funcionan igual que en el producto.
- En un producto con colores, `color` llega como `{ "id": 1, "nombre": "Rojo", "hex": "#C0392B" }` y `stockDisponible` es el stock **de ese color**. Sin `colorId` da 400 "Elegí un color de ...". Si el color se quita o se queda sin stock, funciona igual que con un producto: aviso o `stockSuficiente: false`.
- Un token mal formado da 400; uno inexistente, 404.

### Pedidos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/envios` | formas de entrega con su precio: `[{ "metodo", "nombre", "detalle", "costo" }]` |
| POST | `/api/pedidos` | encargar pedido desde el carrito (201) |

Body:

```json
{
  "cartToken": "6f1c2a1e-....",
  "nombreApellido": "Juana Pérez",
  "telefono": "+54 9 11 5555-1234",
  "metodoEnvio": "DENTRO_CIRCUNVALACION",
  "direccion": "Bv. Oroño 1000"
}
```

| Campo | Regla |
|---|---|
| `nombreApellido` | 3–150 caracteres |
| `telefono` | 6–30 caracteres: dígitos, espacios, `+`, `-`, `()` |
| `metodoEnvio` | obligatorio: `ZONA_NORTE`, `DENTRO_CIRCUNVALACION`, `FUERA_CIRCUNVALACION` o `RETIRO` |
| `direccion` | 5–255 caracteres; obligatoria salvo con `RETIRO` |

Respuesta:

```json
{
  "codigo": "RM-000001",
  "estado": "PENDIENTE",
  "clienteNombre": "Juana Pérez",
  "metodoEnvio": "DENTRO_CIRCUNVALACION",
  "costoEnvio": 6000,
  "total": 53001.5,
  "items": [ { "nombreProducto": "Almohadón", "nombreColor": null, "precioUnitario": 15000.5, "precioLista": null, "descuento": null, "cantidad": 3, "subtotal": 45001.5 } ],
  "createdAt": "2026-12-11T19:30:00.000Z",
  "whatsappUrl": "https://wa.me/549...?text=..."
}
```

Errores típicos:
- 400 "El carrito está vacío".
- 400 por un producto sin stock o desactivado (el mensaje lo nombra).
- 404 si el carrito no existe.

---

## 6. Autenticación del admin

| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| POST | `/api/auth/login` | `{ "email": "...", "password": "..." }` | `{ "accessToken": "eyJ...", "admin": { "id": 1, "email": "...", "nombre": "..." } }` |
| GET | `/api/auth/me` | — (con token) | `{ "id": 1, "email": "...", "nombre": "..." }` |

- La contraseña debe tener entre 8 y 72 caracteres.
- Credenciales incorrectas → 401 `"Email o contraseña incorrectos"`. El mensaje es el mismo para un email inexistente y para una contraseña mal escrita.
- El token dura **8 horas** (`JWT_EXPIRES_IN`). No hay refresh token: ante cualquier 401 en el panel, volver al login.
- Login limitado a **5 intentos por minuto** por IP (429).
- `GET /api/auth/me` sirve para validar el token guardado al recargar el panel.

---

## 7. Endpoints del panel admin

Todos requieren `Authorization: Bearer <token>`.

### 7.1 Categorías — `/api/admin/categorias`

| Método | Ruta | Body | Descripción |
|---|---|---|---|
| GET | `/` | — | todas (activas e inactivas) con `_count.productos` |
| GET | `/:id` | — | una categoría |
| POST | `/` | `{ "nombre": "Velas", "descripcion": "..." }` | crear (el `slug` se genera solo) |
| PATCH | `/:id` | `{ "nombre"?, "descripcion"?, "activa"? }` | editar / reactivar |
| DELETE | `/:id` | — | **desactivar** (borrado lógico; se oculta de la tienda) |
| PUT | `/:id/imagen` | `multipart/form-data`, campo **`imagen`** (1 archivo) | subir o **reemplazar** la imagen (la anterior se borra de Cloudinary) |
| DELETE | `/:id/imagen` | — | quitar la imagen |

- `nombre`: 2–100 caracteres, único (409 si se repite).
- `descripcion`: hasta 1000 caracteres.

Respuesta:

```json
{ "id": 1, "nombre": "Velas", "slug": "velas", "descripcion": null, "imagenUrl": null, "imagenPublicId": null, "activa": true, "createdAt": "...", "updatedAt": "...", "_count": { "productos": 4 } }
```

### 7.2 Productos — `/api/admin/productos`

| Método | Ruta | Body | Descripción |
|---|---|---|---|
| GET | `/` | — | listado paginado (activos e inactivos) |
| GET | `/:id` | — | detalle |
| POST | `/` | ver abajo | crear |
| PATCH | `/:id` | mismos campos, todos opcionales, + `activo` | editar / reactivar |
| DELETE | `/:id` | — | **desactivar** (borrado lógico; conserva ventas e historial) |
| GET | `/:id/historial-precios` | — | cambios de precio |
| POST | `/:id/imagenes` | `multipart/form-data`, campo **`imagenes`** (1 a 5 archivos) | agregar imágenes (máx. 10 por producto) |
| PATCH | `/:id/imagenes/orden` | `{ "imagenIds": [12, 10, 11] }` | reordenar (**todos** los ids del producto, en el orden deseado) |
| DELETE | `/:id/imagenes/:imagenId` | — | borrar una imagen (también de Cloudinary) |

Filtros del listado admin:

| Query | Descripción |
|---|---|
| `categoriaId` | filtrar por categoría |
| `buscar` | busca en el nombre |
| `activo` | `true` / `false` |
| `destacado` | `true` / `false` |
| `sinStock` | `true` = solo productos con stock 0 |
| `conDescuento` | `true` = solo productos con descuento cargado (vigente o vencido) |
| `orden`, `page`, `limit` | igual que en la tienda |

Body de creación:

```json
{
  "categoriaId": 1,
  "nombre": "Almohadón de lino",
  "descripcion": "Funda de lino natural, 45x45",
  "precio": 15000.5,
  "costo": 8000,
  "stock": 10,
  "destacado": false,
  "colores": [
    { "nombre": "Rojo", "hex": "#C0392B", "stock": 10 },
    { "nombre": "Azul", "stock": 5 }
  ]
}
```

| Campo | Regla |
|---|---|
| `categoriaId` | obligatorio; la categoría debe existir y estar activa |
| `nombre` | obligatorio, 2–150 caracteres, único (genera el `slug`) |
| `precio` | obligatorio, ≥ 0, hasta 2 decimales |
| `costo` | opcional; **solo lo ve el admin**; sirve para calcular la ganancia |
| `stock` | opcional, entero de 0 a 999.999 (por defecto 0). **Se ignora si el producto tiene colores** |
| `descripcion` | opcional, hasta 5000 caracteres |
| `destacado` | opcional, booleano |
| `colores` | opcional, hasta 30. Cada uno: `nombre` (1–50, sin repetir; no distingue mayúsculas ni tildes), `hex` opcional (`#RRGGBB`), `stock` (entero ≥ 0) |

**Colores al editar** (`PATCH`): `colores` es la **lista completa**.
- Si no se envía, los colores no se tocan.
- Cada color con `id` se edita; uno sin `id` se crea, o reactiva uno anterior con el mismo nombre.
- Los que no vienen en la lista se quitan (ver [reglas](#45-colores-stock-por-color)).
- `"colores": []` hace que el producto deje de venderse por color; en ese caso se usa el `stock` enviado, o queda el actual.

```json
{ "colores": [ { "id": 1, "nombre": "Rojo", "hex": "#C0392B", "stock": 8 }, { "nombre": "Verde", "stock": 3 } ] }
```

Respuesta: parecida a la [vista pública](#productos), con estas diferencias:

- `precio` es el precio de **lista** (el que se edita), no el final.
- No trae `precioLista`. En su lugar trae `descuento` (% cargado, aunque esté vencido), `descuentoHasta` (`"YYYY-MM-DD"` o `null`), `descuentoVigente` (booleano) y `precioFinal` (lo que se cobra hoy).
- Suma `categoriaId`, `costo`, `activo`, `createdAt` y `updatedAt`.
- `colores` trae los colores **activos** con su stock, igual que en la tienda. El filtro `sinStock` usa el total.

Los endpoints de imágenes responden el producto actualizado.

Cada cambio de precio se registra solo en el historial:

```json
[ { "id": 1, "precioAnterior": 12000, "precioNuevo": 15000.5, "fecha": "...", "admin": { "id": 1, "nombre": "Administrador" } } ]
```

### 7.3 Pedidos y ventas — `/api/admin/pedidos`

| Método | Ruta | Body | Descripción |
|---|---|---|---|
| GET | `/` | — | listado paginado (más nuevos primero) |
| GET | `/:id` | — | detalle con items |
| POST | `/` | ver abajo | **venta manual** (queda CONFIRMADA) |
| PATCH | `/:id` | `{ "clienteNombre"?, "clienteTelefono"?, "clienteDireccion"?, "notas"? }` | corregir datos del cliente y notas internas |
| PATCH | `/:id/estado` | `{ "estado": "CONFIRMADO" }` | cambiar estado (ver [transiciones](#43-gestión-del-pedido-admin)) |

Filtros del listado: `estado` (`PENDIENTE`, `CONFIRMADO`, `ENTREGADO`, `CANCELADO`), `origen` (`WEB`, `MANUAL`), `desde` / `hasta` (por fecha de creación), `buscar` (código, nombre o teléfono), `page` y `limit`.

Fila del listado:

```json
{
  "id": 1, "codigo": "RM-000001", "estado": "PENDIENTE", "origen": "WEB",
  "clienteNombre": "Juana Pérez", "clienteTelefono": "...", "clienteDireccion": "...",
  "metodoEnvio": "ZONA_NORTE", "costoEnvio": 3000,
  "total": 47001.5, "fechaConfirmacion": null, "createdAt": "...", "updatedAt": "...",
  "cantidadItems": 2
}
```

Detalle: los mismos campos (sin `cantidadItems`) más `notas` e `items`:

```json
"items": [ { "id": 1, "productoId": 3, "colorId": null, "nombreProducto": "Almohadón", "nombreColor": null, "precioUnitario": 12000.4, "precioLista": 15000.5, "descuento": 20, "costoUnitario": 8000, "cantidad": 3, "subtotal": 36001.2 } ]
```

> `nombreProducto`, `nombreColor`, `precioUnitario`, `precioLista`, `descuento` y `costoUnitario` son una **foto al momento del pedido**: si después cambia el precio o la promo del producto, el pedido no cambia. `precioUnitario` es el precio cobrado; `precioLista` y `descuento` son `null` si el item no tuvo descuento.

Venta manual:

```json
{
  "clienteNombre": "Venta en feria",
  "clienteTelefono": "1155551234",
  "fecha": "2026-11-10",
  "notas": "Pagó en efectivo",
  "items": [
    { "productoId": 3, "cantidad": 2 },
    { "productoId": 5, "colorId": 1, "cantidad": 1, "precioUnitario": 1800 }
  ]
}
```

| Campo | Regla |
|---|---|
| `clienteNombre` | obligatorio |
| `clienteTelefono`, `clienteDireccion`, `notas` | opcionales |
| `fecha` | opcional (por defecto ahora); no puede ser futura |
| `items` | 1–50 items, sin repetir producto + color; `cantidad` entre 1 y 999 |
| `colorId` | obligatorio si el producto se vende por color; el stock se descuenta de ese color |
| `precioUnitario` | opcional; precio especial (si no se envía, usa el precio actual con el descuento vigente) |

Errores:
- 409 si no hay stock suficiente.
- 400 si hay productos repetidos o la fecha es futura.

### 7.4 Pérdidas — `/api/admin/perdidas`

| Método | Ruta | Body | Descripción |
|---|---|---|---|
| GET | `/` | — | listado paginado (más recientes primero) |
| GET | `/:id` | — | detalle |
| POST | `/` | ver abajo | registrar |
| PATCH | `/:id` | `{ "monto"?, "descripcion"?, "fecha"? }` | corregir |
| DELETE | `/:id` | — | borrar (revierte el stock) → `{ "mensaje": "Pérdida eliminada" }` |

Filtros del listado: `tipo`, `productoId`, `desde` / `hasta` (por fecha de la pérdida), `page` y `limit`.

Ejemplos de body (reglas por tipo en [4.6](#46-pérdidas)):

```jsonc
// Rotura: el monto se calcula solo
{ "tipo": "ROTURA", "productoId": 3, "cantidad": 1, "descripcion": "Se cayó del estante" }

// Rotura de un producto que se vende por color: colorId obligatorio
{ "tipo": "ROTURA", "productoId": 5, "colorId": 1, "cantidad": 1 }

// Gasto
{ "tipo": "GASTO", "monto": 4500, "descripcion": "Envío a Córdoba", "fecha": "2026-11-03" }

// Devolución con reposición de stock
{ "tipo": "DEVOLUCION", "monto": 15000, "productoId": 3, "cantidad": 1, "reponerStock": true }
```

- `tipo`: `ROTURA`, `ROBO`, `DEVOLUCION`, `GASTO` u `OTRO`.
- `monto`: entre 0.01 y 99.999.999,99.
- `descripcion`: hasta 1000 caracteres.
- `fecha`: no puede ser futura.

Respuesta:

```json
{
  "id": 1, "tipo": "ROTURA",
  "producto": { "id": 3, "nombre": "Almohadón", "slug": "almohadon" },
  "color": null,
  "cantidad": 1, "ajusteStock": -1, "monto": 8000,
  "descripcion": "Se cayó del estante", "fecha": "...",
  "registradaPor": { "id": 1, "nombre": "Administrador" },
  "createdAt": "..."
}
```

`ajusteStock` indica cuánto movió el stock: negativo si lo descontó, positivo si lo repuso, 0 si no lo tocó. `color` es `{ "id", "nombre" }` cuando la pérdida fue de un color.

### 7.5 Descuentos — `/api/admin/descuentos`

Ver cómo funcionan en [4.4 Descuentos](#44-descuentos).

| Método | Ruta | Body | Descripción |
|---|---|---|---|
| POST | `/aplicar` | `{ "porcentaje": 20, "hasta"?: "2026-12-31", "productoIds": [1, 2] }` o `{ "porcentaje": 20, "todos": true }` | aplica el descuento; **reemplaza** el que tuvieran |
| POST | `/quitar` | `{ "productoIds": [1, 2] }` o `{ "todos": true }` | quita el descuento (el producto vuelve a su precio de lista) |

Ambos responden `200` con `{ "actualizados": 12 }`.

| Campo | Regla |
|---|---|
| `porcentaje` | obligatorio en `/aplicar`; entero de 1 a 90 |
| `hasta` | opcional; `YYYY-MM-DD`, último día **inclusive**; no puede ser pasado (hoy sí). Sin enviar = sin vencimiento |
| `productoIds` | 1 a 500 ids distintos; todos tienen que existir (400 con los que faltan) |
| `todos` | `true`. En `/aplicar` abarca **todos los productos activos**; en `/quitar`, todos los que tengan descuento |

- Hay que mandar `productoIds` **o** `todos`, nunca los dos ni ninguno (400).
- Para listar los productos en promo: `GET /api/admin/productos?conDescuento=true`. Incluye los vencidos (`descuentoVigente: false`), para poder quitarlos.

---

## 8. Estadísticas (gráficos del panel)

Base: `/api/admin/estadisticas`. Requiere token.

**Qué cuenta como venta:** solo los pedidos `CONFIRMADO` o `ENTREGADO`, ubicados por su `fechaConfirmacion`. Los pendientes y cancelados no cuentan.

**Rango:** todas las rutas (salvo `stock-bajo`) aceptan `?desde=YYYY-MM-DD&hasta=YYYY-MM-DD`.
- Si no se envía, se usa el mes en curso (del día 1 hasta hoy).
- Todas las respuestas incluyen el `periodo` usado.

| Ruta | Gráfico sugerido |
|---|---|
| `GET /resumen` | tarjetas / KPIs |
| `GET /evolucion?agrupacion=dia\|semana\|mes` | líneas o barras |
| `GET /productos-mas-vendidos?limit=10` | ranking / barras horizontales |
| `GET /ventas-por-categoria` | torta / dona |
| `GET /perdidas-por-tipo` | torta / dona |
| `GET /stock-bajo?umbral=3` | tabla de alerta de reposición |

### `GET /resumen`

```json
{
  "periodo": { "desde": "2026-11-01", "hasta": "2026-11-30" },
  "periodoAnterior": { "desde": "2026-10-02", "hasta": "2026-10-31" },
  "ventas": 13000,
  "cantidadVentas": 3,
  "ticketPromedio": 4333.33,
  "costoVendido": 4600,
  "unidadesSinCosto": 2,
  "gananciaBruta": 8400,
  "perdidas": 4100,
  "resultadoNeto": 4300,
  "pedidosPendientes": 1,
  "variacion": { "ventas": 550, "cantidadVentas": 200, "gananciaBruta": 600, "perdidas": null, "resultadoNeto": 258.3 }
}
```

- `gananciaBruta` = ventas − costo de lo vendido.
- `resultadoNeto` = ganancia bruta − pérdidas.
- `variacion`: % contra el período anterior de igual duración. Es `null` si el período anterior fue 0 (mostrar "—").
- `unidadesSinCosto` > 0 significa que se vendieron productos sin `costo` cargado, así que **la ganancia está sobreestimada**. Conviene mostrar un aviso.
- `pedidosPendientes` es el total actual y no depende del rango.

### `GET /evolucion`

`agrupacion`:
- `dia` (por defecto, máx. 366 períodos);
- `semana` (cada semana empieza el lunes y se identifica por esa fecha; máx. 260);
- `mes` (`YYYY-MM`; máx. 120).

Incluye los períodos sin movimiento en 0, así que la serie no tiene huecos.

```json
{
  "periodo": { "desde": "2026-10-01", "hasta": "2026-11-30" },
  "agrupacion": "mes",
  "serie": [
    { "periodo": "2026-10", "ventas": 2000, "cantidadVentas": 1, "costo": 800, "ganancia": 1200, "perdidas": 0, "resultadoNeto": 1200 },
    { "periodo": "2026-11", "ventas": 13000, "cantidadVentas": 3, "costo": 4600, "ganancia": 8400, "perdidas": 4100, "resultadoNeto": 4300 }
  ]
}
```

### `GET /productos-mas-vendidos`

Ordenado por unidades vendidas. `limit` va de 1 a 50 (por defecto 10).

```json
{ "periodo": { ... }, "productos": [ { "posicion": 1, "productoId": 3, "nombre": "Cuadro", "slug": "cuadro", "activo": true, "unidades": 4, "facturacion": 3900 } ] }
```

### `GET /ventas-por-categoria`

```json
{ "periodo": { ... }, "total": 13000, "categorias": [ { "categoriaId": 2, "nombre": "Textil", "unidades": 5, "facturacion": 9100, "porcentaje": 70 } ] }
```

### `GET /perdidas-por-tipo`

Devuelve siempre los 5 tipos (en 0 los que no tuvieron pérdidas), ordenados por monto:

```json
{ "periodo": { ... }, "total": 4100, "tipos": [ { "tipo": "ROTURA", "cantidad": 2, "monto": 1600, "porcentaje": 39 }, ... ] }
```

### `GET /stock-bajo`

Productos **activos** con stock menor o igual a `umbral` (por defecto 3, de 0 a 1000). Devuelve hasta 100, del stock más bajo al más alto.

```json
{ "umbral": 3, "productos": [ { "id": 7, "nombre": "Funda", "slug": "funda", "stock": 2, "categoria": "Textil" } ] }
```

---

## 9. Modelo de datos

```
Admin ─┬─< HistorialPrecio >── Producto ──< ImagenProducto
       └─< Perdida >───────────┘   │
                                   ├──< ColorProducto
                                   ├──> Categoria
Carrito ──< ItemCarrito >──────────┤
Pedido ───< ItemPedido >───────────┘
```

(`ItemCarrito`, `ItemPedido` y `Perdida` apuntan además, de forma opcional, a un `ColorProducto`.)

| Tabla | Notas |
|---|---|
| `admins` | contraseña hasheada con bcrypt |
| `categorias` | `slug` único; `activa` = borrado lógico; imagen en Cloudinary |
| `productos` | `precio` (de lista) y `costo` en Decimal(10,2); `activo` = borrado lógico; `destacado` para la home; `descuento` (%) y `descuento_hasta` (fin **exclusivo**: 00:00 del día siguiente al último día) |
| `imagenes_producto` | url + `publicId` de Cloudinary + `orden` |
| `colores_producto` | `nombre` (único por producto), `hex` opcional, `stock`, `orden`; `activo = false` = color quitado que se conserva por historial. Si un producto tiene colores activos, su `stock` es la suma |
| `historial_precios` | cada cambio de precio, con el admin que lo hizo |
| `carritos` / `items_carrito` | carrito anónimo (id = token UUID); se borran tras 30 días sin uso; `color_id` opcional (un renglón por producto + color) |
| `pedidos` / `items_pedido` | `codigo` RM-xxxxxx; items con snapshot de nombre, color (`nombre_color`), precio cobrado, precio de lista y % de descuento, y costo |
| `perdidas` | tipo, monto, producto y color opcionales, y `ajusteStock` |

Las categorías y productos **no se borran físicamente**: se desactivan, para no romper pedidos, historial ni estadísticas.

---

## 10. Seguridad y límites

- **JWT** firmado con HS256. Cada request vuelve a verificar que el admin exista y esté activo.
- **Contraseñas** hasheadas con bcrypt (12 rondas). El login no revela si un email existe.
- **CORS:** solo acepta los orígenes de `FRONTEND_URL`.
- **Helmet:** encabezados HTTP de seguridad, sin `X-Powered-By`.
- **Validación estricta:** se rechazan campos desconocidos y tipos inválidos.
- **Datos internos ocultos:** la tienda nunca recibe `costo`, notas internas ni datos de otros clientes.
- **Imágenes:** se valida el contenido real del archivo. Se suben a Cloudinary desde memoria, sin pasar por el disco del servidor.

**Límites de requests por IP (devuelven 429 al superarse):**

| Ruta | Límite |
|---|---|
| General | 100 / minuto |
| `POST /api/auth/login` | 5 / minuto |
| `POST /api/pedidos` | 5 / minuto |
| `POST /api/carrito` | 10 / minuto |

**Tareas automáticas:** todos los días a las 3:00 se borran los carritos sin actividad hace más de 30 días.

---

## 11. Variables de entorno

Ver `.env.example`. La API **no arranca** si falta una variable obligatoria o tiene un formato inválido, y el error indica cuál.

| Variable | Obligatoria | Ejemplo / descripción |
|---|---|---|
| `DATABASE_URL` | sí | `mysql://usuario:clave@localhost:3306/reina_mora` |
| `JWT_SECRET` | sí | mínimo 32 caracteres aleatorios |
| `JWT_EXPIRES_IN` | no | `8h` (por defecto) |
| `WHATSAPP_NUMBER` | sí | número de la tienda con código de país; acepta `+54 9 11 ...` |
| `FRONTEND_URL` | sí | origen(es) del frontend para CORS, separados por coma |
| `PORT` | no | `3000` (por defecto) |
| `TRUST_PROXY` | no | `true` en hostings con proxy/balanceador, para que el rate limit use la IP real |
| `TZ` | recomendada en producción | `America/Argentina/Buenos_Aires`; define cómo se agrupan las ventas por día/semana/mes |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | para imágenes | sin ellas, subir imágenes responde 503 |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NOMBRE` | solo para el seed | admin inicial que crea `npm run db:seed` |

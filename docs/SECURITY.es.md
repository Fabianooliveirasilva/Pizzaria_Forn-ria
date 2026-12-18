# Seguridad

🌐 [Português](SECURITY.md) · [English](SECURITY.en.md) · **Español**

Auditoría de la etapa 10 (2026-12-17): checklist OWASP Top 10:2025 / ASVS 5.0 (skill `owasp-security`) y revisión por un agente independiente, que leyó el código sin haber participado en él. Cada control de abajo señala la prueba que lo demuestra. Proyecto de portafolio, tienda ficticia, pago simulado.

## Controles

| Riesgo | Control | Dónde | Prueba |
|---|---|---|---|
| Acceso indebido al panel | Toda ruta `/api/admin/**` exige administrador **antes** que cualquier otra cosa (incluso de saber si el recurso existe); toda página `/admin/**` verifica de nuevo, sin depender del layout; el rol viene de la base de datos | `lib/require-user.ts`, `server/session.ts` | e2e `admin`: 28 endpoints × visitante (401) y cliente (403); las pantallas del panel desaparecen para quien no es admin |
| Volverse administrador | `role` y `phone` con `input: false`; el seed nunca promueve una cuenta existente | `lib/auth.ts`, `server/admin.ts` | e2e `account` (registro con `role: admin`); integración `admin` |
| IDOR | Direcciones e historial filtrados por `userId` en toda consulta (404 para lo ajeno); el pedido solo se alcanza por un token aleatorio de 192 bits; la vista pública no tiene teléfono, calle ni IDs | `server/addresses.ts`, `server/orders.ts` | e2e `account` (dos cuentas); integración `account`, `orders` |
| Manipulación de precio | El cliente envía solo IDs; precio, tarifa, cupón y combo se recalculan desde la base de datos; el total esperado solo sirve de verificación | `server/quote.ts`, `pizza-pricing.ts`, `combo-pricing.ts` | unit `pizza-pricing`, `combo-pricing`; e2e `builder` (precio inyectado ignorado) |
| Cupón | Incremento atómico condicionado al límite; devuelto una sola vez al cancelar | `server/orders.ts` | integración `orders` (6 pedidos simultáneos, 2 usos) |
| Estado del pedido | Un paso a la vez, condicionado al estado que el operador veía; concurrencia optimista | `server/admin.ts`, `lib/order-status.ts` | integración `admin` (dos operadores), unit `account` |
| Pago (simulado) | Aviso firmado con HMAC-SHA256 y plazo de 5 min, comparación en tiempo constante, procesado una vez, monto verificado; un pedido en línea solo va a la cocina después de pagado | `server/payments.ts` | integración `payments` (firma, repetición, monto, **carrera cancelar × pagar**) |
| CSRF | Escritura solo desde el propio sitio (`Origin`/`Sec-Fetch-Site`); cookie `SameSite=Lax`, `HttpOnly` | `lib/http.ts`, `lib/auth.ts` | unit `http`; e2e `account` (cookie), `order` (origen ajeno) |
| Fuerza bruta y abuso | Límite de inicio de sesión (5/min) y de registro; límite por ruta; sin proxy de confianza, no se acepta ningún encabezado de IP | `lib/auth.ts`, `lib/rate-limit.ts` | e2e `account` (6.º inicio → 429); unit `rate-limit` |
| XSS e inyección de contenido | React escapa; el único `dangerouslySetInnerHTML` es el JSON-LD, con `<` escapado; el carrito del navegador se valida con Zod; imágenes solo de rutas locales | `components/home/restaurant-jsonld.tsx`, `lib/cart.ts` | unit `cart`; e2e `order` (carrito adulterado) |
| Inyección SQL | Prisma parametrizado; ningún SQL armado con entrada del usuario | `server/**` | — (sin SQL manual) |
| Subida de archivos | Solo administrador; JPG/PNG/WebP decodificado y **regrabado** como WebP con nombre aleatorio; SVG rechazado; cuerpo sin tamaño declarado rechazado; servido con `nosniff` y `default-src 'none'; sandbox` | `server/uploads.ts`, `app/media/[file]`, `next.config.ts` | e2e `admin` (SVG, falso PNG, 6 MB, salto de ruta), `security-headers` |
| Redirección abierta | `?next=` solo acepta una ruta interna | `lib/safe-next.ts` | unit `account` |
| Encabezados | CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP; HSTS en https | `next.config.ts` | e2e `security-headers` (también prueba que la CSP no bloquea el sitio y sí bloquea scripts/marcos externos) |
| Fuga de la dirección del pedido | `Referrer-Policy: no-referrer` y `noindex` en la página del pedido | `next.config.ts` | e2e `security-headers` |
| Secretos | `.env*` fuera de git; env validada con Zod; secreto de ejemplo rechazado en producción; el build no necesita secretos | `lib/env.ts`, `.gitignore` | unit `account`; `git ls-files` solo lista `.env.example` |
| Logs | Un error inesperado registra solo nombre y código, nunca el mensaje (los errores de la base traen datos del cliente) | `lib/http.ts` | unit `http` |
| Dependencias | `pnpm audit --prod` en el CI (falla en alta/crítica); versión corregida de `effect` fijada | `.github/workflows/ci.yml`, `pnpm-workspace.yaml` | CI |

## Hallazgos de la auditoría

Ninguno de gravedad alta.

| # | Gravedad | Hallazgo | Situación |
|---|---|---|---|
| 1 | Media | Una cancelación que llegaba en medio del procesamiento de un pago dejaba el pedido **cancelado y pagado**, sin reembolso | **Corregido** (condición en el propio `UPDATE`); una prueba reproduce la intercalación |
| 2 | Media | La política de contenido general sobrescribía la política restrictiva de las imágenes subidas | **Corregido**; prueba |
| 3 | Media | El endpoint de "simular pago" marca como pagado a quien tenga el enlace del pedido | **Aceptado y documentado** (ver abajo) |
| 4 | Baja | Con proxy de confianza, la IP salía del **primer** valor de `X-Forwarded-For` (falsificable) | **Corregido** (último valor); prueba |
| 5 | Baja | El limitador de solicitudes podía crecer sin límite con IPs falsificadas | **Corregido** (tope de claves); prueba |
| 6 | Baja | `console.error` imprimía el error completo, que puede contener datos de clientes | **Corregido**; prueba |
| 7 | Baja | El secreto de ejemplo solo se rechazaba en `https` | **Corregido**: se rechaza en producción; las pruebas y el CI usan otro secreto |
| 8 | Baja | La subida leía el cuerpo antes de verificar el tamaño cuando faltaba `Content-Length` | **Corregido** (411) |
| 9 | Baja | Con todos los clientes en el mismo "cubo" (sin proxy), 5 solicitudes por minuto bloquean el inicio de sesión de todos | **Aceptado y documentado** (ver abajo) |

## Riesgos residuales

- **Pago simulado (n.º 3).** `PAYMENT_SIMULATION=true` existe para la demostración: cualquier persona con el enlace de un pedido puede "aprobar" el pago. En una tienda real la variable debe ser `false` (solo pago presencial) o el pago debe cambiarse por un proveedor real, cuyo aviso entra por el mismo camino firmado de `/api/webhooks/payment`.
- **Detrás de un proxy (n.º 9).** Defina `TRUST_PROXY=true` **solo** con un proxy que añada la IP del cliente al final de `X-Forwarded-For`. Better Auth lee el encabezado por su cuenta (primer valor): el proxy debe **sobrescribir** el encabezado en lugar de añadir. Sin proxy, el límite es uno solo por ruta.
- **CSP con `'unsafe-inline'` en scripts.** Next inyecta scripts en línea para hidratar; un nonce obligaría a renderizar todo en cada solicitud. Compensado por el resto de la política (sin orígenes externos, sin `eval` en producción).
- **El registro revela un correo existente** en la respuesta de la API (la pantalla no lo revela). Sin verificación de correo y sin recuperación de contraseña.
- **No hay 2FA** para el administrador.
- **Las fotos subidas quedan en el disco del servidor**, sin antivirus; recodificar a WebP elimina contenido ejecutable.
- **GitHub Actions** referenciadas por tag (`@v5`), no por hash de commit.

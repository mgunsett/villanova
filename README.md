# Vilanova

Tienda online en React + Vite, con Firebase y Mercado Pago. Se publica en Netlify.

## Desarrollo

```bash
npm install
npm run dev            # solo la tienda
npx netlify dev        # tienda y backend, con las variables cargadas en Netlify
npm run test:backend   # pruebas del backend en el emulador de Firestore (requiere Java)
```

## Backend

Está en `netlify/functions` y la lógica de pedidos, en `netlify/lib/orders.mjs`.

| Ruta | Qué hace |
| --- | --- |
| `POST /api/orders` | Calcula precios, reserva el stock y crea la orden |
| `POST /api/orders/:id/checkout` | Crea la orden de cobro en Mercado Pago (API de Orders) |
| `POST /api/orders/:id/transfer` | Pasa la orden a transferencia, con el 10% de descuento |
| `POST /api/orders/:id/sync` | Consulta el pago al volver de Mercado Pago |
| `POST /api/mercadopago/webhook` | Recibe los avisos de pago |
| `POST /api/admin/orders/:id/status` | Cambia el estado desde el panel y ajusta el stock |
| `POST /api/admin/panel/:action` | Lo demás del panel: ventas del local y por mayor, stock, productos y clientes (`netlify/lib/admin.mjs`) |
| `GET /api/health` | Dice si las credenciales cargadas en Netlify funcionan, sin mostrar valores |
| `expire-reservations` | Cada 10 minutos libera las reservas vencidas. Solo corre en el sitio publicado |

El stock se reserva 1 hora al confirmar los datos, 48 horas con transferencia y 96 horas con un pago pendiente.

### Los dos stocks

El local y la web comparten el stock que está en `products`. El de venta por mayor, con su precio, está en `wholesale` porque los productos se pueden leer sin iniciar sesión. `wholesale` y `customers` no tienen regla en Firestore: solo los lee y escribe el servidor.

### Variables en Netlify

Se cargan en Project configuration > Environment variables. Las tres primeras son secretas: no van en `.env` ni con el prefijo `VITE_`.

| Variable | De dónde sale |
| --- | --- |
| `MP_ACCESS_TOKEN` | Mercado Pago > Tus integraciones > Credenciales |
| `MP_WEBHOOK_SECRET` | Mercado Pago > Tus integraciones > Webhooks. La clave se genera al guardar la configuración |
| `FIREBASE_SERVICE_ACCOUNT` | Firebase > Configuración del proyecto > Cuentas de servicio. El JSON completo o en base64 |
| `VITE_MERCADOPAGO_PUBLIC_KEY` | Mercado Pago > Tus integraciones > Credenciales |

Los cambios en estas variables se aplican recién en el siguiente deploy.

En Webhooks > Configurar notificaciones va la URL del sitio terminada en `/api/mercadopago/webhook`, con el evento **Order (Mercado Pago)**. El modo de pruebas usa la URL de la vista previa y el productivo la del sitio publicado.

Para comprobarlas, abrir `/api/health`. Si Mercado Pago responde `403: At least one policy returned UNAUTHORIZED`, bloqueó la cuenta de esas credenciales.

### Reglas de Firestore

`firestore.rules` no permite crear ni modificar órdenes desde el navegador. Hay que publicarlas junto con este backend: antes, la versión anterior de la tienda dejaría de registrar pedidos.

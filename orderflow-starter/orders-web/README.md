# orders-web — Frontend de OrderFlow

Panel operativo de pedidos para `orders-api` (React 19 + TypeScript + Vite, Tailwind CSS v4, TanStack Query, React Hook Form + Zod, Radix UI, Lucide).

## Ejecutar con el backend

```bash
# Terminal 1 — backend (desde orderflow-starter/)
mvn -q -DskipTests install
mvn -pl orders-api spring-boot:run        # o: docker compose up --build

# Terminal 2 — frontend
cd orders-web
npm install
npm run dev                               # http://localhost:5173
```

Vite redirige `/api` y `/actuator` a `http://localhost:8080` (no hace falta CORS). Para usar otra API: `ORDERFLOW_API_URL=http://host:puerto npm run dev`.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con proxy |
| `npm run typecheck` | `tsc -b` en modo estricto |
| `npm run lint` | ESLint, incluidas las reglas de fronteras entre capas |
| `npm test` | Pruebas unitarias de `src/domain` (Vitest) |
| `npm run build` | Build de producción en `dist/` |
| `npm run check` | Todo lo anterior en secuencia |

## Arquitectura

```
src/
├── domain/          TypeScript puro: Order, reglas de validación, precios (descuento/envío), filtros, puertos
├── application/     Casos de uso como hooks (TanStack Query), esquema Zod, inyección de repositorios
├── infrastructure/  HttpClient + HttpOrderRepository / HttpHealthRepository (DTO → dominio, HTTP → errores)
├── presentation/    Páginas, layout, componentes UI y estilos
└── main.tsx         Composition root: único punto que conecta infraestructura con la UI
```

ESLint (`eslint.config.js`) hace cumplir las dependencias: `domain` no importa nada externo; `application` no conoce `infrastructure`; `presentation` no puede importar `infrastructure` ni usar `fetch`.

Las reglas de precio replican `OrderService` en centavos enteros con redondeo `HALF_UP`: 10 % desde $1,000, 5 % desde $500 y envío gratis desde $300 netos (envío estándar de $50).

## Nota sobre `GET /api/orders/{id}`

Las versiones de `orders-api` compiladas sin el flag `-parameters` responden **500** en `GET /api/orders/{id}`. El `pom.xml` raíz ya lo activa (`<parameters>true</parameters>`), pero si el frontend se conecta a una imagen anterior, `HttpOrderRepository.findById` recurre a `GET /api/orders` cuando recibe un 5xx. Así el panel de detalle funciona con ambas versiones.

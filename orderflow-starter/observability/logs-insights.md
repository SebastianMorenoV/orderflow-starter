# CloudWatch Logs Insights — notifications-lambda

Consultas ejecutadas sobre el log group `/aws/lambda/orderflow-notifications-lambda` (us-east-1) para el Issue #56.

- **Ventana consultada:** últimos 7 días (2026-12-02 21:29 → 2026-12-09 21:29 UTC).
- **Volumen:** 47 registros escaneados (≈ 7 KB) en las 3 consultas.
- **Tiempos:** todos en UTC.

## Datos de prueba generados antes de consultar

Se invocó la Lambda con un payload inválido y otro válido (2026-12-09 21:28 UTC):

| Payload | Resultado |
|---|---|
| `{"orderId":"","customerId":"alarm-test"}` | `FunctionError: Unhandled`, `IllegalArgumentException: orderId required` (cuenta en la métrica `Errors`) |
| `{"orderId":"2001","customerId":"ok-test"}` | `200`, `{"orderId":"2001","customerId":"ok-test","message":"Order 2001 confirmed"}` |

Los logs usan formato `key=value` (`level=`, `event=`, `reason=`), que se filtra fácil con `like`.

---

## 1. Últimas invocaciones ordenadas por fecha

```
fields @timestamp, @message
| sort @timestamp desc
| limit 20
```

**Qué responde:** ¿qué hizo la Lambda recientemente? Muestra la secuencia completa de cada invocación (`START` → logs de la app → `END` → `REPORT`), útil como primer vistazo al diagnosticar.

**Resultado real:** 20 filas (de 47 registros). Las 11 más recientes corresponden a las dos invocaciones de prueba:

| @timestamp | @message (resumido) |
|---|---|
| 2026-12-09 21:28:50.235 | `REPORT RequestId: 8ae6c064… Duration: 20.21 ms … Max Memory Used: 103 MB` |
| 2026-12-09 21:28:50.235 | `END RequestId: 8ae6c064…` |
| 2026-12-09 21:28:50.215 | `level=INFO event=notification_sent orderId=2001 customerId=ok-test` |
| 2026-12-09 21:28:50.214 | `level=INFO event=notification_start orderId=2001 customerId=ok-test` |
| 2026-12-09 21:28:50.214 | `START RequestId: 8ae6c064… Version: $LATEST` |
| 2026-12-09 21:28:49.819 | `REPORT RequestId: eb9e44a1… Duration: 298.97 ms … Init Duration: 464.60 ms` |
| 2026-12-09 21:28:49.819 | `END RequestId: eb9e44a1…` |
| 2026-12-09 21:28:49.816 | `orderId required: java.lang.IllegalArgumentException` (+ stack trace) |
| 2026-12-09 21:28:49.594 | `level=ERROR event=notification_error reason=invalid_payload detail="orderId required"` |
| 2026-12-09 21:28:49.575 | `level=INFO event=notification_start orderId= customerId=alarm-test` |
| 2026-12-09 21:28:49.518 | `START RequestId: eb9e44a1… Version: $LATEST` |

Las 9 filas restantes son invocaciones de la mañana (08:38 UTC), entre ellas un error simulado (`reason=simulated_error orderId=1001`). La invocación con error fue un *cold start* (`INIT_START`, 464.60 ms de init), por eso tardó más que la válida (20.21 ms).

## 2. Filtrado y diagnóstico de errores

```
fields @timestamp, @message
| filter @message like /ERROR|Exception|required/
| sort @timestamp desc
```

**Qué responde:** ¿qué falló, cuándo y por qué? Deja solo las líneas de error y las excepciones, con su causa.

**Resultado real:** 8 filas de 47 registros, que son 4 invocaciones fallidas (2 líneas cada una: el log `level=ERROR` de la app y la excepción del runtime):

| @timestamp | @message (primera línea) |
|---|---|
| 2026-12-09 21:28:49.816 | `orderId required: java.lang.IllegalArgumentException` |
| 2026-12-09 21:28:49.594 | `level=ERROR event=notification_error reason=invalid_payload detail="orderId required"` |
| 2026-12-09 08:38:45.063 | `Simulated error requested by payload: java.lang.IllegalStateException` |
| 2026-12-09 08:38:45.052 | `level=ERROR event=notification_error reason=simulated_error orderId=1001` |
| 2026-12-09 08:34:25.824 | `orderId required: java.lang.IllegalArgumentException` |
| 2026-12-09 08:34:25.585 | `level=ERROR event=notification_error reason=invalid_payload detail="orderId required"` |
| 2026-12-09 08:28:03.502 | `Simulated error requested by payload: java.lang.IllegalStateException` |
| 2026-12-09 08:28:03.332 | `level=ERROR event=notification_error reason=simulated_error orderId=1001` |

**Diagnóstico:** hay dos causas. `invalid_payload` (falta `orderId`) es un error del cliente que llama a la Lambda. `simulated_error` es una prueba forzada con `simulateError: true`. No aparece ningún error de infraestructura (timeouts, falta de memoria ni permisos).

## 3. Estadísticas de ejecución y memoria

```
filter @type = "REPORT"
| stats count(*) as total, avg(@duration) as avg_ms, max(@maxMemoryUsed/1024/1024) as max_mem_mb
```

**Qué responde:** ¿cuántas veces se ejecutó la Lambda, cuánto tarda en promedio y si la memoria asignada está bien dimensionada?

**Resultado real:**

| total | avg_ms | max_mem_mb |
|---|---|---|
| 8 | 116.42 | 98.23 |

**Lectura:**
- **8 invocaciones** en la ventana, de las cuales 4 fallaron (consulta 2).
- **El promedio de 116 ms está inflado por los cold starts:** las invocaciones en caliente tardan entre 2 y 21 ms y la de cold start 299 ms.
- **Memoria:** el pico es de 98.23 MiB sobre 512 MB asignados (≈ 19 %). `@maxMemoryUsed` viene en bytes; el `REPORT` muestra "103 MB" porque usa MB decimales (10⁶ bytes). Se podría bajar `lambda_memory_size`, pero en Lambda la CPU escala con la memoria y bajarla alargaría los cold starts de Java, así que se deja en 512.

---

## Capturas

En `docs/avance-final/capturas/`:

- `insights-1-ultimas.png`
- `insights-2-errores.png`
- `insights-3-report.png`

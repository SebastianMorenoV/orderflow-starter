# Métricas DORA — OrderFlow

## 1. Contexto y metodología

Este documento calcula las **5 métricas DORA** (DevOps Research and Assessment) a partir del historial real de Git del repositorio [`SebastianMorenoV/orderflow-starter`](https://github.com/SebastianMorenoV/orderflow-starter) y propone mejoras concretas para el flujo de entrega del equipo.

| Parámetro | Valor |
|---|---|
| **Rama base analizada** | `main` (con referencia a `origin/PRODUCCIÓN` y ramas activas) |
| **Ventana de análisis** | `2026-08-24` (`a5b378e`) → `2026-10-15` (`da84f56`) |
| **Duración de la ventana** | **52.16 días** (**7.45 semanas**) |
| **Commits totales en `main`** | **27 commits** (`5` con prefijo `fix:`) |
| **Pull Requests integrados a `main`** | **4 PRs** (`#21`, `#22`, `#25`, `#48`) |
| **Promociones a `PRODUCCIÓN`** | **2 PRs** (`#24`, `#27`) |
| **Comando de verificación** | `git log --all --date=iso-strict --format="%h\|%ad\|%an\|%s"` |

> **Nota de alcance:** Debido a que el despliegue continuo a AWS Lambda (`infra.yml`) se habilita en este mismo avance (#51 y #52), las métricas de despliegue usan como proxy trazable las **integraciones vía Pull Request en `main`** y las **promociones a `PRODUCCIÓN`** registradas en el repositorio.

---

## 2. Datos base extraídos del repositorio

### 2.1 Integraciones (PRs) a `main`

| PR | Merge Commit | Rama origen | Primer commit del incremento | Fecha de merge a `main` | Lead Time |
|---|---|---|---|---|---|
| **#21** | `9111c5d` | `feature/evidencia-u1` | `e36a396` (`2026-09-14 00:39:55 -07:00`) | `2026-09-14 00:41:38 -07:00` | **0.03 h** (1 min 43 s) |
| **#22** | `3a6d001` | `feature/evidencia-u1` | `fad2c20` (`2026-09-16 04:28:22 -07:00`) | `2026-09-16 14:46:26 -07:00` | **10.30 h** (10 h 18 min) |
| **#25** | `ae3d48f` | `validate-code` | `9a906bf` (`2026-09-16 17:39:05 -07:00`) | `2026-09-16 18:14:36 -07:00` | **0.59 h** (35 min 31 s) |
| **#48** | `da84f56` | `avance-2-testing` | `9a30544` (`2026-10-12 17:40:16 -07:00`) | `2026-10-15 21:11:08 -07:00` | **75.51 h** (3 días 3 h 31 min) |

### 2.2 Incidentes y correcciones registrados

| Evento | Commit que introduce el problema | Commit de corrección | Tiempo de recuperación | Alcance |
|---|---|---|---|---|
| **Token expuesto en captura de evidencia** | `9111c5d` (PR #21, `2026-09-14 00:41:38`) | `7a4afc1` (`2026-09-14 00:52:01`) | **10.38 min** (10 min 23 s) | En `main` (hotfix directo) |
| **Workflow `.github` en ruta incorrecta** | `9111c5d` (PR #21, `2026-09-14 00:41:38`) | `ae3d48f` (PR #25 / `1692c6e`, `2026-09-16 18:14:36`) | **65.55 h** (2 días 17 h 33 min) | En `main` (corregido vía PR #25) |
| **Fallo intencional de tests en CI (#34/#35)** | `14a43a6` (`2026-10-15 20:50:10`) | `51a4d66` (`2026-10-15 20:52:01`) | **1.85 min** (1 min 51 s) | Pre-merge en rama `avance-2-testing` (no afectó `main`) |

---

## 3. Cálculo de las 5 métricas DORA

| # | Métrica DORA | Resultado en OrderFlow | Benchmark DORA | Nivel actual |
|---|---|---|---|---|
| 1 | **Deployment Frequency (DF)** | **0.54 PRs/semana** en `main` (`0.27/semana` en `PRODUCCIÓN`) | Medium: 1/semana – 1/mes | **Medium** |
| 2 | **Lead Time for Changes (LTFC)** | Mediana **5.45 horas** (promedio **21.61 horas**) | High: 1 hora – 1 día | **High** |
| 3 | **Change Failure Rate (CFR)** | **25.0%** (`1` de `4` PRs en `main` generó incidente) | Medium/Low: >15% | **Medium / Low** |
| 4 | **Failed Deployment Recovery Time (MTTR)** | **10.38 min** (hotfix crítico) / **65.55 h** (fallo de config) | High: <1 hora · Medium: <1 día/semana | **High / Medium** |
| 5 | **Deployment Rework Rate / Reliability** | **33.3%** entregas de retrabajo en `main` (`2/6`); **18.5%** commits `fix:` (`5/27`) | Objetivo: <10% retrabajo y observabilidad activa | **Medium (mejorable)** |

### Detalle por métrica

#### 1. Deployment Frequency (Frecuencia de despliegue)
* **Fórmula:** `Número de entregas / Semanas en la ventana`
* **Cálculo:**
  * En `main`: `4 PRs / 7.45 semanas = 0.54 integraciones/semana` (~2.3 al mes).
  * En `PRODUCCIÓN`: `2 promociones (#24, #27) / 7.45 semanas = 0.27 despliegues/semana` (~1.15 al mes).
* **Lectura:** El equipo entrega por bloques asociados a cada avance del curso (concentrando merges en fechas específicas como el 16 de septiembre y el 15 de octubre), en lugar de integrar pequeños cambios de forma continua. Además, la rama `avance-3-artefactos-docker` acumula 6 commits pendientes de integrarse a `main`.

#### 2. Lead Time for Changes (Tiempo de entrega de cambios)
* **Fórmula:** Tiempo transcurrido desde el primer commit de un cambio hasta su integración en `main`.
* **Cálculo:** Valores ordenados = `[0.03 h, 0.59 h, 10.30 h, 75.51 h]`.
  * **Mediana:** `(0.59 + 10.30) / 2 = 5.45 horas`.
  * **Promedio:** `(0.03 + 0.59 + 10.30 + 75.51) / 4 = 21.61 horas`.
* **Lectura:** La mediana es buena (**5.45 h**), pero el promedio se dispara por **PR #48 (75.51 h)** debido a que se agruparon CI, lógica de negocio y pruebas unitarias en una sola rama de larga vida (`avance-2-testing`).

#### 3. Change Failure Rate (Tasa de fallos en cambios)
* **Fórmula:** `Entregas que causaron fallo o corrección urgente en main / Total de entregas en main`
* **Cálculo:** `1 / 4 = 25.0%` (el **PR #21** integró una captura con token expuesto y el archivo `calidad.yml` en una carpeta donde GitHub Actions no lo ejecutaba).
* **Lectura:** Un 25% supera el umbral objetivo de equipos de alto rendimiento (≤15%). Como punto positivo, los fallos introducidos posteriormente en ramas (`9a906bf` y `14a43a6`) fueron detectados **antes** de llegar a `main` gracias a SonarQube y `ci.yml`.

#### 4. Failed Deployment Recovery Time / MTTR (Tiempo de recuperación ante fallos)
* **Fórmula:** Tiempo entre la introducción del fallo en `main` y el commit/PR que restaura el estado saludable.
* **Cálculo:**
  * Incidente crítico de seguridad (`9111c5d` → `7a4afc1`, ocultar token): **10.38 minutos**.
  * Defecto de configuración del workflow (`9111c5d` → `ae3d48f`, mover `.github` a raíz): **65.55 horas**.
* **Lectura:** El equipo reaccionó en minutos ante un problema evidente de seguridad, pero tardó más de dos días en detectar que el workflow no estaba en la ruta raíz porque faltaba validación automática en el PR.

#### 5. Deployment Rework Rate & Reliability (5.ª métrica DORA)
* **Deployment Rework Rate (DORA 2024):** De las **6 integraciones post-baseline** en la línea principal (`9111c5d`, `7a4afc1`, `3a6d001`, `ae3d48f`, `4ebe63e`, `da84f56`), **2 fueron entregas de retrabajo/corrección** (`7a4afc1` hotfix directo y PR `#25` para arreglar la ruta `.github` y código vulnerable) = **33.3%**. Mirando todos los commits de `main`, `5` de `27` son `fix:` (**18.5%**).
* **Reliability (Confiabilidad del servicio):** `orders-api` ya expone `/actuator/health`, pruebas unitarias automatizadas y análisis en SonarQube, pero todavía no cuenta en `main` con despliegue automatizado, réplicas con `readinessProbe` ni alarmas de errores en CloudWatch (capacidades que se completan en este sprint con `#51`, `#52`, `#55` y `#56`).

---

## 4. Propuesta de mejora priorizada

El principal cuello de botella detectado en los datos es la **integración en lotes grandes con validaciones incompletas antes del merge**, lo que explica el `CFR` de 25%, el retrabajo de 33.3% y el pico de Lead Time de 75.5 h en PR #48.

### Mejora propuesta (plan en 3 acciones concretas)

| Acción | Métrica(s) que mejora | Implementación concreta en OrderFlow | Meta esperada |
|---|---|---|---|
| **1. PRs pequeños e integración continua a `main`** | **DF** y **LTFC** | Limitar cada rama a 1 issue atómico (evitando ramas largas como `avance-2-testing` o cambios acumulados sin mergear como `avance-3-artefactos-docker`) e integrar al menos 2 veces por semana. | Subir DF a **≥2 PRs/semana** y bajar el Lead Time máximo de 75 h a **<24 h**. |
| **2. Quality gates obligatorios + pipeline `infra.yml` con OIDC** | **CFR** y **Rework Rate** | Activar Branch Protection en `main` bloqueando pushes directos (evitando hotfixes sin revisión como `7a4afc1`) y exigiendo que pasen `ci.yml`, `calidad.yml` y `terraform plan` (`.github/workflows/infra.yml`) antes del merge. | Reducir CFR de **25% a <15%** y Rework Rate por debajo de **15%**. |
| **3. Escaneo automático de secretos y alarmas en CloudWatch** | **MTTR** y **Reliability** | Incorporar revisión automática de secretos en CI (ej. Gitleaks/Secret Scanning) para impedir fugas como `7a4afc1` y activar la alarma de errores de Lambda + consultas en CloudWatch Logs Insights (#56). | Detectar errores en **<5 min** y mantener MTTR consistentemente **<30 min**. |

### Experimento sugerido para el siguiente ciclo
Aplicar durante el cierre del proyecto la regla **"1 issue = 1 PR pequeño con checks en verde"** (empezando por los issues `#50` a `#56`) y volver a correr el cálculo de `git log` al cerrar el tag `avance-final` para verificar si el Lead Time mediano y la tasa de retrabajo disminuyeron.

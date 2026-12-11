# Evidencia Consolidada — Avance Final (OrderFlow)

Documento de cierre del proyecto **OrderFlow** (Issue `#54`). Consolida las capacidades DevOps implementadas en la entrega final: despliegue serverless en AWS Lambda con Terraform y backend remoto en S3, pipeline CI/CD de infraestructura autenticado por AWS OIDC, contenerización y despliegue en Kubernetes (Minikube), observabilidad en CloudWatch (alarma como código + Logs Insights) y análisis de las 5 métricas DORA.

---

## 1. Identificación y trazabilidad del avance

| Campo | Valor |
|---|---|
| **Equipo** | OrderFlow — Equipo Tigre |
| **Repositorio** | [SebastianMorenoV/orderflow-starter](https://github.com/SebastianMorenoV/orderflow-starter) |
| **Región AWS** | `us-east-1` (Norte de Virginia) |
| **Función AWS Lambda** | `orderflow-notifications-lambda` (Java 21) |
| **Backend Terraform (S3)** | `s3://orderflow-starter-tfstate/orderflow/notifications-lambda/terraform.tfstate` |
| **Alarma CloudWatch** | `orderflow-notifications-lambda-errors` |
| **Servicio en Kubernetes** | `orders-api` (`orders-api:1.0.0`, 2 réplicas en Minikube, Service `NodePort`) |
| **Tag de cierre** | `avance-final` sobre `main`, creado al integrar el PR de cierre (`chore/cierre-proyecto-final`) |

### Integrantes y responsabilidades del cierre

| Integrante | GitHub | Rol en Avance Final | Issues |
|---|---|---|---|
| **Benjamin Soto** | `@Benjamiinsc` | Integrante 1 — AWS Lambda (`RequestHandler` + uber-JAR) y Terraform con backend S3 | `#50`, `#51` |
| **Luciano Barceló** | `@lucianobarceloo` | Integrante 2 — Pipeline CI/CD con AWS OIDC, Métricas DORA y cierre documental / auditoría | `#52`, `#53`, `#54` |
| **Sebastian Moreno** | `@SebastianMorenoV` | Integrante 3 — Observabilidad en CloudWatch (alarma + Logs Insights) y Docker + Kubernetes/Minikube | `#55`, `#56` |

### Trazabilidad de Pull Requests integrados a `main`

| Issue(s) | PR | Rama origen | Merge Commit en `main` | Entregables principales |
|---|---|---|---|---|
| `#52`, `#53` | **#57** | `feat/integrante-2-cicd-dora` | `ea63a30` | [`.github/workflows/infra.yml`](../../.github/workflows/infra.yml) (AWS OIDC `plan`/`apply`) y [`observability/dora.md`](../observability/dora.md) |
| `#50`, `#51` | **#58** | `feat/integrante-1-terraform-lambda` | `f76e0f3` | [`NotificationLambdaHandler.java`](../notifications-lambda/src/main/java/mx/edu/orderflow/notifications/NotificationLambdaHandler.java), uber-JAR y [`infra/`](../infra/README.md) con backend S3 |
| `#56` | **#59** | `feat/integrante-3-observabilidad-alarma` | `a9190b2` | [`infra/monitoring.tf`](../infra/monitoring.tf) (alarma CloudWatch) y [`observability/logs-insights.md`](../observability/logs-insights.md) |
| `#55` | **#60** | `feat/integrante-3-docker-k8s` | `3019aab` | [`Dockerfile`](../Dockerfile), [`docker-compose.yml`](../docker-compose.yml), [`k8s/`](../k8s/README.md) y fix `repackage` en `orders-api/pom.xml` |
| `#54` | **#61** | `docs/avance-final` | `3a3b1cf` | [`docs/avance-final.md`](./avance-final.md), 18 capturas de evidencia y auditoría final para tag `avance-final` |
| `#54` (cierre) | PR de cierre | `chore/cierre-proyecto-final` | *(merge previo al tag)* | Fix `-parameters` en [`pom.xml`](../pom.xml) para `GET /api/orders/{id}`, frontend opcional [`orders-web/`](../orders-web/README.md) y actualización de este checklist |

---

## 2. AWS Lambda e Infraestructura como Código con Terraform (`#50`, `#51` — PR `#58`)

### 2.1 Adaptación y empaquetado de `notifications-lambda` (`#50`)

El módulo `notifications-lambda` se adaptó para ejecutarse de forma nativa en AWS Lambda con runtime **Java 21**:

- **Handler:** [`NotificationLambdaHandler`](../notifications-lambda/src/main/java/mx/edu/orderflow/notifications/NotificationLambdaHandler.java) implementa `RequestHandler<Map<String, Object>, NotificationMessage>` (`mx.edu.orderflow.notifications.NotificationLambdaHandler::handleRequest`).
- **Logging estructurado:** Emite registros en formato `key=value` (`level=`, `event=`, `reason=`, `orderId=`, `customerId=`) optimizados para consultas en CloudWatch Logs Insights.
- **Validación y simulación de fallos:** Rechaza payloads sin `orderId` (`IllegalArgumentException`) y soporta `"simulateError": true` (`IllegalStateException`) para probar trazabilidad de errores y alarmas.
- **Empaquetado:** [`notifications-lambda/pom.xml`](../notifications-lambda/pom.xml) usa `maven-shade-plugin` `3.6.0` con `<finalName>notifications-lambda</finalName>`, generando el uber-JAR estable `target/notifications-lambda.jar` que consume Terraform directamente (AWS Lambda acepta `.jar` sin necesidad de envolverlo en `.zip`).
- **Pruebas unitarias:** 13 pruebas en verde (`7` en `NotificationLambdaHandlerTest` + `6` en `NotificationServiceTest`).

### 2.2 Aprovisionamiento con Terraform y backend remoto S3 (`#51`)

La infraestructura se declara en [`orderflow-starter/infra/`](../infra/README.md):

| Archivo | Función |
|---|---|
| [`infra/versions.tf`](../infra/versions.tf) | Terraform `>= 1.9.0`, provider `hashicorp/aws ~> 5.0`, `default_tags` (`Project`, `Environment`, `ManagedBy`) y backend remoto `s3` cifrado (`encrypt = true`). |
| [`infra/variables.tf`](../infra/variables.tf) | Variables tipadas sin secretos (`aws_region`, `project_name`, `environment`, `lambda_function_name`, `lambda_memory_size = 512`, `lambda_timeout = 15`, `log_retention_days = 14`). |
| [`infra/main.tf`](../infra/main.tf) | Rol IAM `orderflow-notifications-lambda-role`, adjunto `AWSLambdaBasicExecutionRole`, log group `/aws/lambda/orderflow-notifications-lambda` y recurso `aws_lambda_function.notifications` con `source_code_hash = filebase64sha256(...)`. |
| [`infra/monitoring.tf`](../infra/monitoring.tf) | Alarma de errores en CloudWatch (añadida en `#56`). |
| [`infra/outputs.tf`](../infra/outputs.tf) | Expone `lambda_function_name`, `lambda_function_arn`, `lambda_invoke_arn`, `cloudwatch_log_group_name`, `lambda_errors_alarm_name` y `lambda_errors_alarm_arn`. |

El bucket `orderflow-starter-tfstate` fue creado con **versionado habilitado**, **cifrado SSE-S3 (AES256)** y **bloqueo total de acceso público**. Los archivos locales de estado (`.terraform/`, `*.tfstate`, `*.tfvars`, `tfplan`) están excluidos en `.gitignore`, mientras `.terraform.lock.hcl` permanece versionado para fijar versiones de providers.

### 2.3 Evidencia visual — S3, Lambda y CloudWatch Logs

#### Estado remoto de Terraform en Amazon S3 (`orderflow/notifications-lambda/terraform.tfstate`, 9.4 KB)
![Terraform state en S3](./avance-final/capturas/s3-terraform-tfstate.png)

#### Invocación exitosa de `orderflow-notifications-lambda` (14.66 ms, 103 MB de 512 MB)
![Invocación exitosa de Lambda](./avance-final/capturas/lambda-invoke-exitoso.png)

#### Invocación con error controlado (`simulateError: true` → `IllegalStateException`)
![Invocación con error simulado en Lambda](./avance-final/capturas/lambda-invoke-error-simulado.png)

#### Registros estructurados en `/aws/lambda/orderflow-notifications-lambda`
![Logs de la Lambda en CloudWatch](./avance-final/capturas/cloudwatch-logs-notifications-lambda.png)

---

## 3. Pipeline CI/CD de Infraestructura con AWS OIDC (`#52` — PR `#57`)

### 3.1 Diseño seguro del workflow

El workflow [`.github/workflows/infra.yml`](../../.github/workflows/infra.yml) automatiza la validación y el despliegue continuo de la infraestructura AWS sin almacenar credenciales estáticas en GitHub:

- **Autenticación AWS OIDC:** Usa `aws-actions/configure-aws-credentials@v4` con permiso `id-token: write` para asumir temporalmente el rol IAM `github-actions-orderflow-infra` (referenciado únicamente por el secreto `AWS_ROLE_ARN`). El rol aplica principio de menor privilegio (S3, Lambda, IAM y CloudWatch) y restringe su política de confianza exclusivamente a este repositorio usando sus IDs inmutables de GitHub (`repo:SebastianMorenoV@199203617/orderflow-starter@1345523866:*`).
- **Control de concurrencia:** `concurrency: { group: terraform-infra, cancel-in-progress: false }` evita ejecuciones simultáneas que puedan corromper el estado remoto en S3.
- **Separación `plan` vs. `apply`:**
  1. Compila y empaqueta `notifications-lambda` (`mvn -B -pl notifications-lambda package -DskipTests`).
  2. Autentica por OIDC y verifica identidad con `aws sts get-caller-identity`.
  3. Ejecuta `terraform fmt -check -recursive`, `terraform init -input=false` y `terraform validate -no-color`.
  4. En **Pull Request** (`pull_request`) o disparo manual (`workflow_dispatch`): corre **`terraform plan -out=tfplan`** y publica el resumen en `$GITHUB_STEP_SUMMARY` sin modificar recursos en AWS.
  5. En **merge a `main`** (`push` en `refs/heads/main`): corre **`terraform apply -input=false -auto-approve`** para desplegar los cambios aprobados.

### 3.2 Depuración real durante la puesta en marcha

Durante la integración en vivo se resolvieron dos rechazos reales de autenticación en AWS STS:

1. Se agregó `role-skip-session-tagging: true` en `configure-aws-credentials@v4` (commit `becb1fd`) porque el rol de despliegue no requería permiso `sts:TagSession`.
2. Se actualizó la Trust Policy en AWS IAM para aceptar el formato de claim `sub` de GitHub con IDs inmutables de propietario y repositorio, logrando autenticación exitosa y verificada en los logs del runner.

### 3.3 Evidencia visual — Checks del PR, `terraform plan` y `terraform apply`

#### 5 checks en verde en PR #58 (CI, Calidad SonarQube, Infra OIDC y SonarCloud Quality Gate)
![Checks del Pull Request en verde](./avance-final/capturas/pipeline-checks-pr.png)

#### Job Summary con `terraform plan` automático en Pull Request (`0 to add, 1 to change, 0 to destroy`)
![Terraform plan en Pull Request](./avance-final/capturas/pipeline-plan-pr.png)

#### Despliegue automático con `terraform apply` tras merge a `main` y outputs de Terraform
![Terraform apply en main](./avance-final/capturas/pipeline-apply-main.png)

---

## 4. Contenerización Docker y Kubernetes en Minikube (`#55` — PR `#60`)

### 4.1 Imagen multi-stage y corrección del JAR ejecutable

- [`orderflow-starter/Dockerfile`](../Dockerfile) construye `orders-api:1.0.0` en dos etapas: compilación con `maven:3.9.9-eclipse-temurin-21-alpine` y ejecución en `eclipse-temurin:21-jre-alpine` bajo un usuario sin privilegios (`appuser`, principio de menor privilegio), exponiendo el puerto `8080` con `HEALTHCHECK` hacia `/actuator/health`.
- **Corrección detectada al probar el contenedor:** el proyecto no hereda de `spring-boot-starter-parent`, por lo que `mvn package` generaba un JAR sin manifiesto ejecutable (`no main manifest attribute, in app.jar`). Se añadió la ejecución `repackage` de `spring-boot-maven-plugin` en [`orders-api/pom.xml`](../orders-api/pom.xml).

### 4.2 De Docker Compose a Kubernetes con Kompose y correcciones manuales

A partir de [`orderflow-starter/docker-compose.yml`](../docker-compose.yml) se ejecutó `kompose convert -f docker-compose.yml -o k8s/` (Kompose `1.39.0`) y se corrigieron manualmente [`k8s/orders-api-deployment.yaml`](../k8s/orders-api-deployment.yaml) y [`k8s/orders-api-service.yaml`](../k8s/orders-api-service.yaml) (detalle completo en [`k8s/README.md`](../k8s/README.md)):

| Ajuste | Kompose original | Manifiesto corregido | Justificación |
|---|---|---|---|
| `spec.replicas` | `1` | `2` | Alta disponibilidad ante caída o reinicio de un pod. |
| `imagePullPolicy` | No definido | `IfNotPresent` | Usa la imagen local cargada en Minikube (`minikube image load orders-api:1.0.0`) sin intentar descargarla de Docker Hub. |
| `readinessProbe` | No existe | `GET /actuator/health:8080` (`initialDelaySeconds: 10`, `periodSeconds: 5`) | Evita enrutar tráfico antes de que Spring Boot esté listo (Kubernetes ignora `HEALTHCHECK` de Docker). |
| `livenessProbe` | No existe | `GET /actuator/health:8080` (`initialDelaySeconds: 30`, `periodSeconds: 10`) | Reinicia el contenedor si la aplicación se bloquea, con margen suficiente de arranque. |
| `resources` | No existe | Requests `250m` CPU / `256Mi` RAM / `256Mi` ephemeral-storage; Limits `500m` / `512Mi` / `512Mi` | Acota consumo en Minikube y corrige hallazgo de SonarCloud `kubernetes:S6897`. |
| `automountServiceAccountToken` | `true` (por defecto) | `false` | Reduce superficie de ataque; la API no consulta el API server de Kubernetes (corrige `kubernetes:S6865`, commit `4ecb832`). |
| Service `type` | `ClusterIP` | `NodePort` (`8080:30109/TCP`) | Permite acceso desde fuera del clúster local en Minikube. |

### 4.3 Evidencia visual — Docker Compose, Pods Ready y Endpoints en Minikube

#### `docker compose up -d` (`localhost:8080`) y validación HTTP en Minikube (`localhost:18080`: health `200 UP`, POST `201 Created`, GET `200 OK`)
![Validación de Docker Compose y endpoints en Kubernetes](./avance-final/capturas/docker-compose-up-y-k8s-endpoints-health-post201-get200.png)

#### 2 pods `1/1 Running` (0 reinicios) y Service `NodePort 8080:30109/TCP`
![Pods Running y Service NodePort en Minikube](./avance-final/capturas/k8s-2-pods-ready-y-service-nodeport.png)

#### Túnel `kubectl port-forward svc/orders-api 18080:8080` atendiendo peticiones
![Port-forward hacia el Service orders-api](./avance-final/capturas/k8s-port-forward-svc-orders-api.png)

---

## 5. Observabilidad en CloudWatch: Alarma y Logs Insights (`#56` — PR `#59`)

### 5.1 Alarma de errores declarada en Terraform

En [`orderflow-starter/infra/monitoring.tf`](../infra/monitoring.tf) se declaró el recurso `aws_cloudwatch_metric_alarm.lambda_errors`:

- **Nombre:** `orderflow-notifications-lambda-errors`
- **Métrica:** `AWS/Lambda` → `Errors`, dimensión `FunctionName = orderflow-notifications-lambda`
- **Condición:** `Sum >= 1` en `period = 60 s` (`evaluation_periods = 1`)
- **Datos faltantes:** `treat_missing_data = "notBreaching"` para que regrese automáticamente a `OK` cuando no hay invocaciones con error.

El recurso se validó en PR `#59` (`terraform plan`: `1 to add, 1 to change, 0 to destroy`) y se creó automáticamente al mergear a `main`. Posteriormente se probó el ciclo completo en vivo (2026-12-09 UTC):

1. `21:47:56` — Alarma creada por Terraform.
2. `21:48:43` — Transición de `Datos insuficientes` a **`CORRECTO` (`OK`)**.
3. `21:55:43` — Tras invocar con `orderId` vacío (`FunctionError: Unhandled`), transición de `CORRECTO` a **`En modo alarma` (`ALARM`)**.
4. `21:58:43` — Tras invocar con payload válido (`orderId: "2001"`), recuperación automática de `En modo alarma` a **`CORRECTO` (`OK`)**.

### 5.2 Evidencia visual — Ciclo de vida de la alarma

#### `terraform plan` de la alarma en PR #59 (`1 to add, 1 to change, 0 to destroy`)
![Terraform plan de la alarma](./avance-final/capturas/alarma-plan-pr.png)

#### `terraform apply` en `main` creando `orderflow-notifications-lambda-errors`
![Terraform apply de la alarma](./avance-final/capturas/alarma-apply-main.png)

#### Estado inicial `CORRECTO` (OK) en CloudWatch
![Alarma en estado inicial OK](./avance-final/capturas/alarma-ok-inicial.png)

#### Disparo a estado `En modo alarma` (ALARM) tras error en Lambda
![Alarma disparada en estado ALARM](./avance-final/capturas/alarma-alarm.png)

#### Historial completo demostrando el ciclo `Creada → OK → ALARM → OK`
![Historial de transiciones de la alarma](./avance-final/capturas/alarma-historial.png)

### 5.3 Consultas en CloudWatch Logs Insights

Documentadas en detalle en [`orderflow-starter/observability/logs-insights.md`](../observability/logs-insights.md) sobre `/aws/lambda/orderflow-notifications-lambda`:

| # | Consulta | Pregunta operativa | Hallazgo principal |
|---|---|---|---|
| **1** | `fields @timestamp, @message \| sort @timestamp desc \| limit 20` | ¿Qué ejecutó la Lambda recientemente? | Muestra trazas completas `INIT_START` → `START` → logs `key=value` → `END` → `REPORT`; diferencia claramente *cold starts* (~300 ms + init) de ejecuciones calientes (~15–33 ms). |
| **2** | `fields @timestamp, @message \| filter @message like /ERROR\|Exception\|required/ \| sort @timestamp desc` | ¿Qué falló, cuándo y por qué? | Aísla exactamente las invocaciones fallidas (`invalid_payload` y `simulated_error`) y descarta fallos de infraestructura (0 timeouts, 0 errores OOM/IAM). |
| **3** | `filter @type = "REPORT" \| stats count(*) as total, avg(@duration) as avg_ms, max(@maxMemoryUsed/1024/1024) as max_mem_mb` | ¿Cómo rinden duración y memoria? | En 7 días (47 registros): `8` invocaciones, promedio `116.42 ms`, memoria pico `98.23 MiB` / `512 MB` (≈19%). En ventana reciente de 1 h (24 registros): `4` invocaciones, promedio `165.3 ms`, pico `98.23 MiB`. |

#### Consulta 1 — Últimas 20 líneas de ejecución ordenadas por fecha
![Logs Insights consulta 1](./avance-final/capturas/insights-1-ultimas.png)

#### Consulta 2 — Filtrado y diagnóstico de errores
![Logs Insights consulta 2](./avance-final/capturas/insights-2-errores.png)

#### Consulta 3 — Estadísticas agregadas de `REPORT` (`total`, `avg_ms`, `max_mem_mb`)
![Logs Insights consulta 3](./avance-final/capturas/insights-3-report.png)

---

## 6. Métricas DORA y evaluación de mejora (`#53` — PR `#57`)

El estudio completo basado en el historial real de Git (`2026-08-24` → `2026-10-15`, 52.16 días, 27 commits, 4 PRs en `main`) está en [`orderflow-starter/observability/dora.md`](../observability/dora.md).

### 6.1 Línea base medida (las 5 métricas DORA)

| # | Métrica DORA | Resultado medido | Nivel DORA |
|---|---|---|---|
| 1 | **Deployment Frequency (DF)** | **0.54 PRs/semana** en `main` (`0.27/semana` en `PRODUCCIÓN`) | **Medium** |
| 2 | **Lead Time for Changes (LTFC)** | Mediana **5.45 h** (promedio `21.61 h`; pico `75.51 h` en PR `#48`) | **High** |
| 3 | **Change Failure Rate (CFR)** | **25.0%** (`1` de `4` PRs en `main`: PR `#21`) | **Medium / Low** |
| 4 | **Failed Deployment Recovery Time (MTTR)** | **10.38 min** (hotfix de token) / **65.55 h** (workflow mal ubicado) | **High / Medium** |
| 5 | **Deployment Rework Rate / Reliability** | **33.3%** entregas de retrabajo (`2/6`) y **18.5%** commits `fix:` (`5/27`) | **Medium (mejorable)** |

### 6.2 Propuesta de mejora y efecto observado en el sprint final

Se definieron 3 acciones concretas para atacar el cuello de botella (lotes grandes y validaciones incompletas pre-merge):

1. **PRs atómicos (1 issue = 1 PR) e integración continua** → mejorar DF y reducir picos de LTFC.
2. **Quality gates obligatorios + pipeline `infra.yml` con OIDC + Branch Protection en `main`** → bajar CFR por debajo de 15% y eliminar pushes directos sin revisión.
3. **Escaneo automático de secretos + alarmas en CloudWatch (`#56`)** → reducir MTTR consistentemente a `< 30 min`.

**Resultado del experimento aplicado en este cierre:** al trabajar el Avance Final bajo la regla de PRs pequeños y checks automatizados, el equipo integró **4 PRs independientes (`#57`, `#58`, `#59`, `#60`)** en menos de 24 horas con `ci.yml`, `calidad.yml`, SonarCloud y `infra.yml` en verde. Los hallazgos de seguridad en manifiestos K8s (`kubernetes:S6865` y `kubernetes:S6897`) se detectaron y corrigieron **antes del merge** en PR `#60`, manteniendo **0 incidentes en `main`** durante el cierre.

---

## 7. Decisiones técnicas, trade-offs y limitaciones declaradas

| Decisión / Limitación | Trade-off y justificación |
|---|---|
| **AWS OIDC en lugar de llaves estáticas IAM** | Requiere configurar el OIDC provider y la Trust Policy por IDs inmutables, pero elimina credenciales permanentes que puedan filtrarse y acota los permisos por ejecución y repositorio. |
| **`terraform plan` en PR y `apply` solo en `main`** | Agrega un paso de revisión antes de tocar AWS, pero previene cambios destructivos accidentales y asegura trazabilidad entre Git y el estado real en la nube. |
| **Uber-JAR directo en Terraform sin `.zip`** | Evita el provider `hashicorp/archive` y pasos extra de compresión porque Lambda Java 21 despliega `.jar` directamente; requiere únicamente mantener estable `<finalName>` en Maven. |
| **Memoria de Lambda en `512 MB`** | El pico medido es ~98 MiB (19%), pero en AWS Lambda el CPU asignado escala con la memoria; reducirla degradaría el tiempo de *cold start* de Java 21. |
| **Almacenamiento in-memory en `orders-api` con 2 réplicas en K8s** | **Limitación conocida de la app baseline:** cada pod mantiene su propia lista de pedidos en memoria, por lo que un `GET /api/orders` balanceado por el Service puede responder desde el pod que no procesó el `POST` previo. Resolverlo requiere una base de datos externa compartida (fuera del alcance del starter). |
| **Compilación con `-parameters` (`maven-compiler-plugin`)** | Sin el flag, Spring no podía resolver `@PathVariable long id` y `GET /api/orders/{id}` respondía `500` con cualquier ID. Se activó `<parameters>true</parameters>` en el `pom.xml` raíz (sin tocar código Java): ahora responde `200` o `404`. Aplica también a la imagen Docker, que compila con el mismo `pom.xml`. |
| **SonarQube Community Edition y Branch Protection** | Community Edition analiza únicamente la rama principal; se complementó con **SonarCloud** en los PRs (visible en `pipeline-checks-pr.png` y en las reglas K8s del PR `#60`). El bloqueo estricto de `main` mediante Branch Protection + escaneo dedicado de secretos (Gitleaks) queda como siguiente paso operativo. |

---

## 8. Auditoría del repositorio y checklist de entrega (`#54`)

Verificación realizada sobre el repositorio en la rama `chore/cierre-proyecto-final` (sincronizada con `main` en `3a3b1cf`):

- [x] **Pruebas unitarias en verde:** `mvn -B test` ejecutado localmente con **45/45 tests aprobados** (`32` en `orders-api`, `13` en `notifications-lambda`, 0 fallos, 0 errores).
- [x] **Limpieza de repositorio:** Sin archivos `.tfstate`, `.tfvars`, `.terraform/`, llaves de AWS ni secretos versionados (`git ls-files` auditado).
- [x] **Estructura Docker limpia:** Un único [`orderflow-starter/Dockerfile`](../Dockerfile) y [`.dockerignore`](../.dockerignore) en el contexto correcto de build.
- [x] **Workflows activos en `.github/workflows/`:** [`ci.yml`](../../.github/workflows/ci.yml), [`calidad.yml`](../../.github/workflows/calidad.yml) e [`infra.yml`](../../.github/workflows/infra.yml) verificados en verde en los PRs `#57`–`#60`.
- [x] **Evidencia visual completa:** Las **18 capturas** en [`docs/avance-final/capturas/`](./avance-final/capturas/) están verificadas y referenciadas en este documento.
- [x] **Documentación técnica por módulo actualizada:** [`infra/README.md`](../infra/README.md), [`k8s/README.md`](../k8s/README.md), [`observability/dora.md`](../observability/dora.md) y [`observability/logs-insights.md`](../observability/logs-insights.md).
- [x] **Endpoint de consulta por ID:** `GET /api/orders/{id}` verificado con el JAR empaquetado (`200` para un pedido existente, `404` para uno inexistente) tras activar `-parameters`.
- [x] **Evidencia consolidada integrada:** `docs/avance-final` → `main` mediante PR `#61` (`3a3b1cf`).
- [x] **Merge final y tag `avance-final`:** El PR de cierre `chore/cierre-proyecto-final` se integra a `main` con aprobación de otro integrante y, sobre ese merge, se crea y sube el tag (`git tag avance-final && git push origin avance-final`).

---

## 9. Contribuciones del equipo y uso transparente de IA

### Contribuciones individuales (Avance Final)

- **Benjamin Soto (`@Benjamiinsc` — Integrante 1):** Implementación de `NotificationLambdaHandler` con `RequestHandler` y logging estructurado, empaquetado uber-JAR con `maven-shade-plugin`, bootstrap del bucket S3 de estado remoto, módulos base de Terraform en `infra/`, pruebas de invocación de la Lambda, recopilación de capturas de evidencia y preparación de la rama `docs/avance-final`.
- **Luciano Barceló (`@lucianobarceloo` — Integrante 2):** Configuración del proveedor OIDC y rol IAM `github-actions-orderflow-infra` en AWS, creación y depuración del pipeline `.github/workflows/infra.yml` (`plan` en PR / `apply` en `main`), cálculo y análisis de las 5 métricas DORA con propuesta de mejora en `observability/dora.md`, redacción de esta evidencia consolidada (`docs/avance-final.md`), auditoría del repositorio, corrección de `-parameters` para `GET /api/orders/{id}`, frontend opcional `orders-web/` y cierre con tag `avance-final`.
- **Sebastian Moreno (`@SebastianMorenoV` — Integrante 3):** Declaración de la alarma de errores de Lambda en `infra/monitoring.tf` y validación del ciclo `OK → ALARM → OK`, ejecución y documentación de las 3 consultas de CloudWatch Logs Insights en `observability/logs-insights.md`, contenerización multi-stage de `orders-api`, corrección de `spring-boot-maven-plugin`, generación y ajuste manual de manifiestos Kubernetes (incluyendo correcciones de SonarCloud `kubernetes:S6865` y `kubernetes:S6897`) y validación en Minikube.

### Uso de IA

- **Herramientas utilizadas:** Asistente de IA para apoyo en redacción técnica, revisión de manifiestos Terraform/Kubernetes y diagnóstico de errores de OIDC/Maven. En el cierre se usó también para generar el frontend opcional `orders-web/` y detectar el `500` de `GET /api/orders/{id}`; ambos se validaron localmente contra `orders-api` (typecheck, lint, 64 pruebas de dominio, build y pruebas de navegador).
- **Verificación humana realizada por el equipo:** Cada pipeline, despliegue en AWS, disparo de alarma, consulta de Logs Insights, despliegue en Minikube y corrida de `mvn -B test` (45/45 pruebas) fue ejecutado y comprobado directamente por el equipo contra los entornos reales, documentando únicamente resultados observados y limitaciones reales.

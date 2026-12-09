# Kubernetes — orders-api en Minikube (issue #55)

Manifiestos generados con Kompose a partir de `../docker-compose.yml` y corregidos a mano para correr en Minikube.

## Cómo se generaron

```bash
# desde orderflow-starter/
docker build -t orders-api:1.0.0 .
docker compose up -d            # valida GET http://localhost:8080/actuator/health
kompose convert -f docker-compose.yml -o k8s/   # Kompose 1.39.0
```

El contexto de build es `orderflow-starter/` (Dockerfile y `.dockerignore` viven ahí). No hay Dockerfile en la raíz del repo.

## Kompose vs. corrección

| Campo | Qué generó Kompose | Qué se dejó | Por qué |
|---|---|---|---|
| `spec.replicas` | `1` | `2` | Alta disponibilidad: si un pod cae o se reinicia, el otro sigue atendiendo. |
| `imagePullPolicy` | no definido (con tag `1.0.0` Kubernetes asume `IfNotPresent`) | `IfNotPresent` explícito | La imagen solo existe local (`minikube image load`); dejarlo explícito evita que un cambio de tag a `latest` haga que intente bajarla de Docker Hub. |
| `readinessProbe` | no existe | `GET /actuator/health:8080`, `initialDelaySeconds: 10`, `periodSeconds: 5`, `timeoutSeconds: 2`, `failureThreshold: 3` | Sin ella el Service manda tráfico al pod en cuanto el contenedor arranca, antes de que Spring Boot escuche. |
| `livenessProbe` | no existe | `GET /actuator/health:8080`, `initialDelaySeconds: 30`, `periodSeconds: 10` | Reinicia el pod si la app se cuelga. Delay mayor que la readiness para no matar el pod durante el arranque. |
| `resources` | no existe | requests `250m`/`256Mi`, limits `500m`/`512Mi` | Evita que un pod consuma todo el nodo de Minikube y permite al scheduler ubicar las 2 réplicas. |
| `automountServiceAccountToken` | no definido (`true`) | `false` | La app no llama a la API de Kubernetes; montar el token solo amplía la superficie de ataque (SonarCloud `kubernetes:S6865`). |
| `ephemeral-storage` | no existe | request `256Mi`, limit `512Mi` | Evita que logs/archivos temporales llenen el disco del nodo (SonarCloud `kubernetes:S6897`). |
| Service `type` | no definido (`ClusterIP`) | `NodePort` | `ClusterIP` no es accesible desde fuera del clúster; `NodePort` funciona con `minikube service orders-api`. |
| Anotación `kompose.cmd` | ruta absoluta local del ejecutable de kompose | `kompose convert -f docker-compose.yml -o k8s/` | No versionar rutas de la máquina de un integrante. |
| HEALTHCHECK del Dockerfile | Kompose no lo traduce | reemplazado por las probes | Kubernetes ignora el `HEALTHCHECK` de Docker. |

## Corrección extra fuera de `k8s/`

El jar que producía el Dockerfile del avance 3 no arrancaba (`no main manifest attribute, in app.jar`): el proyecto no hereda de `spring-boot-starter-parent`, así que `spring-boot-maven-plugin` no ejecutaba `repackage`. Se agregó esa ejecución en `orders-api/pom.xml`.

## Despliegue y validación

```bash
minikube start --driver=docker
minikube image load orders-api:1.0.0
kubectl apply -f k8s/
kubectl rollout status deployment/orders-api
kubectl get pods,svc
kubectl port-forward svc/orders-api 18080:8080   # o: minikube service orders-api --url
curl http://localhost:18080/actuator/health        # {"status":"UP",...}
curl -X POST http://localhost:18080/api/orders -H "Content-Type: application/json" -d '{"customerId":"c-1","total":150.50}'   # 201
curl http://localhost:18080/api/orders             # 200
```

Resultado obtenido (2026-12-09): 2 pods `1/1 Running`, Service `NodePort 8080:30109/TCP`, health `UP`, POST `201`, GET `200`.
Durante el arranque cada pod registra 1–2 `Readiness probe failed ... connection refused`: es esperado, la probe mantiene el pod fuera del Service hasta que Spring Boot responde.

Capturas en `../docs/avance-final/capturas/`:

- `docker-compose-up-y-k8s-endpoints-health-post201-get200.png`: compose arriba con health `UP`; contra Minikube health `200`, POST `201`, GET `200`.
- `k8s-2-pods-ready-y-service-nodeport.png`: 2 pods `1/1 Running` y Service `NodePort 8080:30109/TCP`.
- `k8s-port-forward-svc-orders-api.png`: port-forward al Service atendiendo las peticiones.

## Pendientes / riesgos

- Las órdenes viven en memoria en cada pod: con 2 réplicas, un `GET /api/orders` puede caer en un pod que no tiene la orden creada por el otro. Es una limitación de la app, no de los manifiestos.

# Infraestructura — notifications-lambda (Terraform)

Aprovisiona la función AWS Lambda `notifications-lambda` (Java 21) con su rol IAM y su log group de CloudWatch. El estado de Terraform se guarda en S3.

| Archivo | Contenido |
|---|---|
| `versions.tf` | Versión de Terraform, provider `hashicorp/aws` y backend remoto `s3` |
| `variables.tf` | Variables tipadas con `description` y `default` (sin secretos) |
| `main.tf` | Rol IAM + `AWSLambdaBasicExecutionRole`, log group y `aws_lambda_function` |
| `monitoring.tf` | Alarma `aws_cloudwatch_metric_alarm` sobre `AWS/Lambda` `Errors` (Sum ≥ 1 en 60 s, datos faltantes = OK) |
| `outputs.tf` | `lambda_function_name`, `lambda_function_arn`, `lambda_invoke_arn`, `cloudwatch_log_group_name`, `lambda_errors_alarm_name`, `lambda_errors_alarm_arn` |

El JAR se despliega directamente, sin pasarlo a `.zip`: Lambda acepta un `.jar` como paquete. Por eso no se usa el provider `hashicorp/archive`.

## Requisitos

- Java 21 y Maven 3.9+
- Terraform >= 1.9
- AWS CLI v2 con credenciales de la cuenta del equipo (`aws sts get-caller-identity` debe responder)

## 1. Bootstrap del bucket de estado (una sola vez)

El backend no puede crear su propio bucket, así que se crea a mano antes del primer `terraform init`. El nombre y la región deben coincidir con el bloque `backend "s3"` de `versions.tf`.

```bash
BUCKET=orderflow-starter-tfstate
REGION=us-east-1

# Crear el bucket (en us-east-1 no se manda LocationConstraint)
aws s3api create-bucket --bucket "$BUCKET" --region "$REGION"

# Versionado: permite recuperar versiones anteriores del tfstate
aws s3api put-bucket-versioning --bucket "$BUCKET" \
  --versioning-configuration Status=Enabled

# Cifrado en reposo por defecto (SSE-S3)
aws s3api put-bucket-encryption --bucket "$BUCKET" \
  --server-side-encryption-configuration \
  '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

# Bloqueo total de acceso público
aws s3api put-public-access-block --bucket "$BUCKET" \
  --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

# Verificar
aws s3api get-bucket-versioning --bucket "$BUCKET"
aws s3api get-bucket-encryption --bucket "$BUCKET"
aws s3api get-public-access-block --bucket "$BUCKET"
```

## 2. Empaquetar la Lambda

```bash
cd orderflow-starter
mvn -B clean package
# Genera notifications-lambda/target/notifications-lambda.jar (uber-JAR)
```

## 3. Desplegar con Terraform

```bash
cd orderflow-starter/infra
terraform fmt -check -recursive
terraform init
terraform validate
terraform plan
terraform apply
```

En CI, `.github/workflows/infra.yml` hace `plan` en cada Pull Request y `apply` en cada push a `main` mediante AWS OIDC.

## 4. Probar la Lambda

```bash
FN=$(terraform output -raw lambda_function_name)

# Caso exitoso
aws lambda invoke --function-name "$FN" \
  --cli-binary-format raw-in-base64-out \
  --payload '{"orderId":"1001","customerId":"team-demo"}' \
  response.json && cat response.json

# Error controlado (genera logs event=notification_error)
aws lambda invoke --function-name "$FN" \
  --cli-binary-format raw-in-base64-out \
  --payload '{"orderId":"1001","customerId":"team-demo","simulateError":true}' \
  error.json && cat error.json

# Ver los logs recientes
aws logs tail "$(terraform output -raw cloudwatch_log_group_name)" --since 10m
```

Ejemplo de consulta en CloudWatch Logs Insights:

```
fields @timestamp, @message
| filter @message like /event=notification_error/
| sort @timestamp desc
```

## 5. Evidencia

Las capturas van en `orderflow-starter/docs/avance-final/capturas/`:

- Objeto `orderflow/notifications-lambda/terraform.tfstate` en el bucket S3
- Salida de `aws lambda invoke`
- Logs de la Lambda en CloudWatch

## Archivos que no se versionan

`.terraform/`, `*.tfstate`, `*.tfvars`, `*.zip` y `tfplan` están en `orderflow-starter/.gitignore`. El archivo `.terraform.lock.hcl` sí se versiona, para fijar la versión de los providers.

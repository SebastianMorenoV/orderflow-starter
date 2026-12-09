variable "aws_region" {
  description = "Región de AWS donde se despliega la Lambda."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Nombre del proyecto, usado en etiquetas y nombres de recursos."
  type        = string
  default     = "orderflow"
}

variable "environment" {
  description = "Ambiente de despliegue (dev, qa, prod)."
  type        = string
  default     = "dev"
}

variable "lambda_function_name" {
  description = "Nombre de la función Lambda de notificaciones."
  type        = string
  default     = "orderflow-notifications-lambda"
}

variable "lambda_memory_size" {
  description = "Memoria asignada a la Lambda en MB."
  type        = number
  default     = 512
}

variable "lambda_timeout" {
  description = "Tiempo máximo de ejecución de la Lambda en segundos."
  type        = number
  default     = 15
}

variable "log_retention_days" {
  description = "Días de retención de los logs en CloudWatch."
  type        = number
  default     = 14
}

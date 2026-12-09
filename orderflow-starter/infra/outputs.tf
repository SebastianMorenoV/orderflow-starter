output "lambda_function_name" {
  description = "Nombre de la función Lambda."
  value       = aws_lambda_function.notifications.function_name
}

output "lambda_function_arn" {
  description = "ARN de la función Lambda."
  value       = aws_lambda_function.notifications.arn
}

output "lambda_invoke_arn" {
  description = "ARN de invocación de la Lambda (para API Gateway u otros integradores)."
  value       = aws_lambda_function.notifications.invoke_arn
}

output "cloudwatch_log_group_name" {
  description = "Log group de CloudWatch donde escribe la Lambda."
  value       = aws_cloudwatch_log_group.lambda.name
}

output "lambda_errors_alarm_name" {
  description = "Nombre de la alarma de errores de la Lambda."
  value       = aws_cloudwatch_metric_alarm.lambda_errors.alarm_name
}

output "lambda_errors_alarm_arn" {
  description = "ARN de la alarma de errores de la Lambda."
  value       = aws_cloudwatch_metric_alarm.lambda_errors.arn
}

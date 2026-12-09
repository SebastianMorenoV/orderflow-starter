# Alarma de errores de notifications-lambda: pasa a ALARM con 1 o más errores en un minuto.
resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  alarm_name          = "${var.lambda_function_name}-errors"
  alarm_description   = "Errores de ${var.lambda_function_name} (>= 1 en 60 s)."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  statistic           = "Sum"
  period              = 60
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  # Sin invocaciones no hay datos: se trata como OK para que la alarma regrese sola.
  treat_missing_data = "notBreaching"

  dimensions = {
    FunctionName = aws_lambda_function.notifications.function_name
  }
}

package mx.edu.orderflow.notifications;

import java.util.Map;
import java.util.Objects;

import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.LambdaLogger;
import com.amazonaws.services.lambda.runtime.RequestHandler;

/**
 * Punto de entrada de AWS Lambda:
 * mx.edu.orderflow.notifications.NotificationLambdaHandler::handleRequest
 *
 * Los logs usan formato key=value para filtrarlos en CloudWatch Logs Insights
 * (ej. filter event = "notification_error").
 */
public class NotificationLambdaHandler implements RequestHandler<Map<String, Object>, NotificationMessage> {

    private final NotificationService service = new NotificationService();

    @Override
    public NotificationMessage handleRequest(Map<String, Object> input, Context context) {
        LambdaLogger logger = context.getLogger();
        Map<String, Object> payload = input == null ? Map.of() : input;
        String orderId = Objects.toString(payload.get("orderId"), null);
        String customerId = Objects.toString(payload.get("customerId"), null);

        logger.log("level=INFO event=notification_start orderId=" + orderId + " customerId=" + customerId);

        if (Boolean.TRUE.equals(payload.get("simulateError"))) {
            logger.log("level=ERROR event=notification_error reason=simulated_error orderId=" + orderId);
            throw new IllegalStateException("Simulated error requested by payload");
        }

        try {
            NotificationMessage message = service.confirmation(orderId, customerId);
            logger.log("level=INFO event=notification_sent orderId=" + message.orderId()
                    + " customerId=" + message.customerId());
            return message;
        } catch (IllegalArgumentException e) {
            logger.log("level=ERROR event=notification_error reason=invalid_payload detail=\"" + e.getMessage() + "\"");
            throw e;
        }
    }
}

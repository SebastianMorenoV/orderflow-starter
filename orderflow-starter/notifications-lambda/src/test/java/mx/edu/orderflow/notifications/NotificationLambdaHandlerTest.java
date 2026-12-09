package mx.edu.orderflow.notifications;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import com.amazonaws.services.lambda.runtime.ClientContext;
import com.amazonaws.services.lambda.runtime.CognitoIdentity;
import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.LambdaLogger;

class NotificationLambdaHandlerTest {

    private NotificationLambdaHandler handler;
    private FakeContext context;

    @BeforeEach
    void setUp() {
        // Arrange
        handler = new NotificationLambdaHandler();
        context = new FakeContext();
    }

    @Test
    void returnsConfirmationAndLogsStartAndSuccess() {
        // Arrange
        Map<String, Object> input = Map.of("orderId", "1001", "customerId", "team-demo");

        // Act
        NotificationMessage message = handler.handleRequest(input, context);

        // Assert
        assertAll(
                () -> assertEquals("1001", message.orderId()),
                () -> assertEquals("team-demo", message.customerId()),
                () -> assertEquals("Order 1001 confirmed", message.message()),
                () -> assertTrue(context.logs().contains("event=notification_start orderId=1001")),
                () -> assertTrue(context.logs().contains("event=notification_sent orderId=1001 customerId=team-demo")));
    }

    @Test
    void acceptsNumericOrderId() {
        // Arrange
        Map<String, Object> input = Map.of("orderId", 1001, "customerId", "team-demo");

        // Act
        NotificationMessage message = handler.handleRequest(input, context);

        // Assert
        assertEquals("1001", message.orderId());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = { "  " })
    void rejectsMissingOrderIdAndLogsError(String orderId) {
        // Arrange
        Map<String, Object> input = new HashMap<>();
        input.put("orderId", orderId);
        input.put("customerId", "team-demo");

        // Act
        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> handler.handleRequest(input, context));

        // Assert
        assertEquals("orderId required", error.getMessage());
        assertTrue(context.logs().contains("event=notification_error reason=invalid_payload"));
    }

    @Test
    void rejectsNullPayload() {
        // Act / Assert
        assertThrows(IllegalArgumentException.class, () -> handler.handleRequest(null, context));
    }

    @Test
    void throwsControlledErrorWhenSimulateErrorIsTrue() {
        // Arrange
        Map<String, Object> input = Map.of("orderId", "1001", "customerId", "team-demo", "simulateError", true);

        // Act
        RuntimeException error = assertThrows(IllegalStateException.class,
                () -> handler.handleRequest(input, context));

        // Assert
        assertEquals("Simulated error requested by payload", error.getMessage());
        assertTrue(context.logs().contains("event=notification_error reason=simulated_error orderId=1001"));
    }

    /** Context mínimo para pruebas: solo captura lo que escribe el LambdaLogger. */
    private static final class FakeContext implements Context, LambdaLogger {

        private final StringBuilder output = new StringBuilder();

        String logs() {
            return output.toString();
        }

        @Override
        public void log(String message) {
            output.append(message).append('\n');
        }

        @Override
        public void log(byte[] message) {
            log(new String(message, StandardCharsets.UTF_8));
        }

        @Override
        public LambdaLogger getLogger() {
            return this;
        }

        @Override
        public String getAwsRequestId() {
            return "test-request";
        }

        @Override
        public String getLogGroupName() {
            return "/aws/lambda/test";
        }

        @Override
        public String getLogStreamName() {
            return "test-stream";
        }

        @Override
        public String getFunctionName() {
            return "test";
        }

        @Override
        public String getFunctionVersion() {
            return "$LATEST";
        }

        @Override
        public String getInvokedFunctionArn() {
            return "arn:aws:lambda:us-east-1:000000000000:function:test";
        }

        @Override
        public CognitoIdentity getIdentity() {
            return null;
        }

        @Override
        public ClientContext getClientContext() {
            return null;
        }

        @Override
        public int getRemainingTimeInMillis() {
            return 30_000;
        }

        @Override
        public int getMemoryLimitInMB() {
            return 512;
        }
    }
}

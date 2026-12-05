package top.puresky.stellora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.buffer.DataBufferUtils;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;
import run.halo.app.extension.ReactiveExtensionClient;
import run.halo.app.extension.Secret;
import run.halo.app.plugin.ReactiveSettingFetcher;

class StelloraClientTest {

    private HttpServer server;
    private String baseUrl;
    private final AtomicReference<String> authorization = new AtomicReference<>();
    private final AtomicReference<String> pathWithQuery = new AtomicReference<>();
    private final AtomicReference<String> requestBody = new AtomicReference<>();
    private volatile int responseStatus = 200;
    private volatile String responseBody = "{\"ok\":true}";
    private volatile Map<String, String> responseHeaders = Map.of();

    private ReactiveSettingFetcher settingFetcher;
    private ReactiveExtensionClient extensionClient;
    private StelloraClient client;

    @BeforeEach
    void setUp() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", this::handle);
        server.start();
        baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/api/v1";
        settingFetcher = mock(ReactiveSettingFetcher.class);
        extensionClient = mock(ReactiveExtensionClient.class);
        client = new StelloraClient(settingFetcher, extensionClient, baseUrl);
    }

    @AfterEach
    void tearDown() {
        client.destroy();
        server.stop(0);
    }

    private void handle(HttpExchange exchange) throws java.io.IOException {
        authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
        pathWithQuery.set(exchange.getRequestURI().toString());
        requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        responseHeaders.forEach((name, value) -> exchange.getResponseHeaders().add(name, value));
        var bytes = responseBody.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders()
                .add("Content-Type", responseHeaders.getOrDefault("Content-Type", "application/json"));
        exchange.sendResponseHeaders(responseStatus, bytes.length == 0 ? -1 : bytes.length);
        if (bytes.length > 0) {
            exchange.getResponseBody().write(bytes);
        }
        exchange.close();
    }

    private void configure(String secretName, String secretKey, String secretValue) {
        when(settingFetcher.fetch(eq(StelloraSetting.GROUP), eq(StelloraSetting.class)))
                .thenReturn(Mono.just(new StelloraSetting(secretName)));
        var secret = new Secret();
        if (secretKey != null) {
            secret.setStringData(Map.of(secretKey, secretValue));
        }
        when(extensionClient.fetch(Secret.class, secretName)).thenReturn(Mono.just(secret));
    }

    private void assertBusinessError(Mono<?> publisher, int status, String messagePart) {
        StepVerifier.create(publisher)
                .expectErrorSatisfies(throwable -> {
                    assertThat(throwable).isInstanceOf(StelloraException.class);
                    var exception = (StelloraException) throwable;
                    assertThat(exception.getStatus().value()).isEqualTo(status);
                    assertThat(exception.getMessage()).contains(messagePart);
                    assertThat(exception.getMessage()).doesNotContain("secret-key");
                })
                .verify(Duration.ofSeconds(10));
    }

    @Test
    void shouldRejectWhenSettingIsMissing() {
        when(settingFetcher.fetch(any(), eq(StelloraSetting.class))).thenReturn(Mono.empty());

        assertBusinessError(client.get("/moments", null), 400, "尚未配置");
    }

    @Test
    void shouldRejectWhenSecretLacksApiKey() {
        configure("stellora-key", "other", "secret-key");

        assertBusinessError(client.get("/moments", null), 400, "apiKey");
    }

    @Test
    void shouldForwardBearerTokenAndQueryAndReturnBodyVerbatim() {
        configure("stellora-key", StelloraSetting.SECRET_DATA_KEY, "secret-key");
        responseBody = "{\"ok\":true,\"items\":[{\"id\":\"1\"}],\"total\":1}";

        var query = new org.springframework.util.LinkedMultiValueMap<String, String>();
        query.add("page", "2");
        query.add("status", "pending");

        StepVerifier.create(client.get("/todos", query))
                .expectNext(responseBody)
                .expectComplete()
                .verify(Duration.ofSeconds(10));

        assertThat(authorization.get()).isEqualTo("Bearer secret-key");
        assertThat(pathWithQuery.get()).isEqualTo("/api/v1/todos?page=2&status=pending");
    }

    @Test
    void shouldSerializeRequestWithSnakeCaseFieldsAndOmitNulls() {
        configure("stellora-key", StelloraSetting.SECRET_DATA_KEY, "secret-key");
        var body = new StelloraRequests.TodoCreate("交电费", null, "09:00", null, null, 1, null);

        StepVerifier.create(client.post("/todos", body))
                .expectNext("{\"ok\":true}")
                .expectComplete()
                .verify(Duration.ofSeconds(10));

        assertThat(requestBody.get()).isEqualTo("{\"title\":\"交电费\",\"time\":\"09:00\",\"priority\":1}");
    }

    @Test
    void shouldMapUnauthorizedToBadRequestWithoutLeakingUpstreamBody() {
        configure("stellora-key", StelloraSetting.SECRET_DATA_KEY, "secret-key");
        responseStatus = 401;
        responseBody = "{\"ok\":false,\"error\":\"Unauthorized\"}";

        assertBusinessError(client.get("/todos", null), 400, "密钥");
    }

    @Test
    void shouldMapForbiddenToProRequiredMessage() {
        configure("stellora-key", StelloraSetting.SECRET_DATA_KEY, "secret-key");
        responseStatus = 403;

        assertBusinessError(client.get("/todos", null), 400, "Pro 会员");
    }

    @Test
    void shouldMapNotFoundAndKeepRateLimitHeaders() {
        configure("stellora-key", StelloraSetting.SECRET_DATA_KEY, "secret-key");
        responseStatus = 404;
        assertBusinessError(client.get("/todos/1", null), 404, "不存在");

        responseStatus = 429;
        responseBody = "{\"ok\":false,\"error\":\"Too Many Requests\",\"code\":\"RATE_LIMITED\"}";
        responseHeaders = Map.of("Retry-After", "42");
        StepVerifier.create(client.get("/todos", null))
                .expectErrorSatisfies(throwable -> {
                    var exception = (StelloraException) throwable;
                    assertThat(exception.getStatus().value()).isEqualTo(429);
                    assertThat(exception.getRetryAfterSeconds()).isEqualTo("42");
                })
                .verify(Duration.ofSeconds(10));
    }

    @Test
    void shouldMapServerErrorsToBadGateway() {
        configure("stellora-key", StelloraSetting.SECRET_DATA_KEY, "secret-key");
        responseStatus = 500;

        assertBusinessError(client.get("/todos", null), 502, "无法连接");
    }

    @Test
    void shouldUploadMultipartAndDownloadVerbatim() {
        configure("stellora-key", StelloraSetting.SECRET_DATA_KEY, "secret-key");

        StepVerifier.create(
                        client.upload("photo.png", org.springframework.http.MediaType.IMAGE_PNG, new byte[] {1, 2, 3}))
                .expectNext("{\"ok\":true}")
                .expectComplete()
                .verify(Duration.ofSeconds(10));

        var multipart = requestBody.get();
        assertThat(pathWithQuery.get()).isEqualTo("/api/v1/files");
        assertThat(multipart).contains("name=\"file\"; filename=\"photo.png\"").contains("Content-Type: image/png");

        var fileId = "a".repeat(64);
        responseBody = "Demo";
        responseHeaders = Map.of("Content-Type", "image/png");
        StepVerifier.create(client.download(fileId)
                        .flatMap(file -> DataBufferUtils.join(file.content()).map(buffer -> {
                            var bytes = new byte[buffer.readableByteCount()];
                            buffer.read(bytes);
                            DataBufferUtils.release(buffer);
                            return Map.entry(file.contentType(), new String(bytes, StandardCharsets.UTF_8));
                        })))
                .expectNext(Map.entry(org.springframework.http.MediaType.IMAGE_PNG, "Demo"))
                .expectComplete()
                .verify(Duration.ofSeconds(10));
        assertThat(pathWithQuery.get()).isEqualTo("/api/v1/files/" + fileId);
    }
}

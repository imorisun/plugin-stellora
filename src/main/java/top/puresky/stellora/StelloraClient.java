package top.puresky.stellora;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.netty.channel.ChannelOption;
import java.time.Duration;
import java.util.Set;
import java.util.concurrent.TimeoutException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.http.client.reactive.ClientHttpRequest;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.BodyInserter;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.netty.http.client.HttpClient;
import reactor.netty.resources.ConnectionProvider;
import run.halo.app.extension.ReactiveExtensionClient;
import run.halo.app.extension.Secret;
import run.halo.app.plugin.ReactiveSettingFetcher;

/**
 * Stellora REST 接口的响应式客户端。
 *
 * <p>服务地址在代码中固定，不对外开放自定义地址；密钥保存在 Halo Secret 中，仅在发起出站请求时读取并附加到 Authorization 头，不会出现在日志、异常信息或返回给控制台的数据里。
 */
@Component
public class StelloraClient implements DisposableBean {

    private static final Logger log = LoggerFactory.getLogger(StelloraClient.class);

    /** Stellora REST 资源接口的固定地址。 */
    public static final String BASE_URL = "https://assist.onoe.cn/api/v1";

    private static final Duration RESPONSE_TIMEOUT = Duration.ofSeconds(20);
    private static final Duration TOTAL_TIMEOUT = Duration.ofSeconds(30);
    private static final int CONNECT_TIMEOUT_MILLIS = 5000;
    /** 列表接口单页最多 100 条，8 MiB 足以容纳，同时限制异常响应占用的内存。 */
    private static final int MAX_IN_MEMORY_BYTES = 8 * 1024 * 1024;

    private static final ObjectMapper ERROR_MAPPER = new ObjectMapper();

    private final ReactiveSettingFetcher settingFetcher;
    private final ReactiveExtensionClient extensionClient;
    private final ConnectionProvider connectionProvider;
    private final WebClient webClient;

    @Autowired
    public StelloraClient(ReactiveSettingFetcher settingFetcher, ReactiveExtensionClient extensionClient) {
        this(settingFetcher, extensionClient, BASE_URL);
    }

    StelloraClient(ReactiveSettingFetcher settingFetcher, ReactiveExtensionClient extensionClient, String baseUrl) {
        this.settingFetcher = settingFetcher;
        this.extensionClient = extensionClient;
        this.connectionProvider =
                ConnectionProvider.builder("stellora").maxConnections(50).build();
        var httpClient = HttpClient.create(connectionProvider)
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, CONNECT_TIMEOUT_MILLIS)
                .responseTimeout(RESPONSE_TIMEOUT);
        this.webClient = WebClient.builder()
                .baseUrl(baseUrl)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .codecs(codecs -> codecs.defaultCodecs().maxInMemorySize(MAX_IN_MEMORY_BYTES))
                .build();
    }

    @Override
    public void destroy() {
        connectionProvider.disposeLater().subscribe();
    }

    /** 返回已配置的 Secret 名称；未配置时为空。 */
    public Mono<String> configuredSecretName() {
        return settingFetcher
                .fetch(StelloraSetting.GROUP, StelloraSetting.class)
                .mapNotNull(StelloraSetting::apiKeySecretName)
                .filter(StringUtils::hasText)
                .map(String::trim);
    }

    public Mono<String> get(String path, @Nullable MultiValueMap<String, String> query) {
        return exchange(HttpMethod.GET, path, query, null);
    }

    public Mono<String> post(String path, @Nullable Object body) {
        return exchange(HttpMethod.POST, path, null, body);
    }

    public Mono<String> patch(String path, @Nullable Object body) {
        return exchange(HttpMethod.PATCH, path, null, body);
    }

    public Mono<String> delete(String path) {
        return exchange(HttpMethod.DELETE, path, null, null);
    }

    /** 把控制台上传的文件以 multipart 形式转发到 Stellora 的 {@code POST /files}。 */
    public Mono<String> upload(String filename, @Nullable MediaType contentType, byte[] content) {
        var resource = new ByteArrayResource(content) {
            @Override
            public String getFilename() {
                return filename;
            }
        };
        var builder = new MultipartBodyBuilder();
        var part = builder.part("file", resource);
        if (contentType != null) {
            part.contentType(contentType);
        }
        return exchange(HttpMethod.POST, "/files", null, BodyInserters.fromMultipartData(builder.build()));
    }

    /** 以流的方式下载账号内的文件，避免把整个文件读入内存。 */
    public Mono<StoredFile> download(String fileId) {
        return configuredApiKey()
                .flatMap(key -> webClient
                        .get()
                        .uri("/files/{id}", fileId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(key))
                        .retrieve()
                        .toEntityFlux(DataBuffer.class))
                .map(entity -> {
                    var contentType = entity.getHeaders().getContentType();
                    return new StoredFile(safeContentType(contentType), entity.getBody());
                })
                .timeout(TOTAL_TIMEOUT)
                .onErrorMap(this::translate);
    }

    private Mono<String> exchange(
            HttpMethod method, String path, @Nullable MultiValueMap<String, String> query, @Nullable Object body) {
        return configuredApiKey()
                .flatMap(key -> {
                    var request = webClient
                            .method(method)
                            .uri(builder -> {
                                var uri = builder.path(path);
                                if (query != null) {
                                    query.forEach(
                                            (name, values) -> values.forEach(value -> uri.queryParam(name, value)));
                                }
                                return uri.build();
                            })
                            .header(HttpHeaders.AUTHORIZATION, bearer(key))
                            .header(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);
                    if (body instanceof BodyInserter<?, ?> inserter) {
                        // multipart 的 Content-Type 与 boundary 由 inserter 自己写入
                        request.body((BodyInserter<?, ? super ClientHttpRequest>) inserter);
                    } else if (body != null) {
                        request.contentType(MediaType.APPLICATION_JSON).bodyValue(body);
                    }
                    return request.retrieve().bodyToMono(String.class).defaultIfEmpty("{}");
                })
                .timeout(TOTAL_TIMEOUT)
                .onErrorMap(this::translate);
    }

    private static String bearer(String key) {
        return "Bearer " + key;
    }

    private Mono<String> configuredApiKey() {
        return configuredSecretName()
                .switchIfEmpty(Mono.error(StelloraException.badRequest(NOT_CONFIGURED_MESSAGE)))
                .flatMap(secretName -> extensionClient
                        .fetch(Secret.class, secretName)
                        .switchIfEmpty(Mono.error(StelloraException.badRequest(
                                "找不到名称为「" + secretName + "」的密钥，请在插件设置中重新选择 Stellora API 密钥")))
                        .mapNotNull(secret -> secret.getStringData().get(StelloraSetting.SECRET_DATA_KEY))
                        .filter(StringUtils::hasText)
                        .switchIfEmpty(Mono.error(
                                StelloraException.badRequest("所选密钥缺少「apiKey」字段，请在插件设置中重新选择或新建 Stellora API 密钥"))));
    }

    private Throwable translate(Throwable raw) {
        if (raw instanceof StelloraException exception) {
            return exception;
        }
        if (raw instanceof WebClientResponseException responseException) {
            return translateUpstream(responseException);
        }
        if (raw instanceof TimeoutException) {
            return new StelloraException(HttpStatus.GATEWAY_TIMEOUT, TIMEOUT_MESSAGE);
        }
        // 仅记录异常类型与消息，不记录请求头，避免密钥进入日志。
        log.warn("Stellora request failed: {}", raw.toString());
        return new StelloraException(HttpStatus.BAD_GATEWAY, UNAVAILABLE_MESSAGE);
    }

    private Throwable translateUpstream(WebClientResponseException exception) {
        int status = exception.getStatusCode().value();
        JsonNode errorBody = readErrorBody(exception);
        String code = text(errorBody, "code");
        String error = text(errorBody, "error");
        // 错误响应体里只有错误码与说明，不含业务数据；这里仅记录错误码用于排查。
        log.warn("Stellora API responded with status={}, code={}", status, code);
        String retryAfter = exception.getHeaders().getFirst(HttpHeaders.RETRY_AFTER);
        return switch (status) {
            case 400 -> StelloraException.badRequest(badRequestMessage(code, error));
            case 401 -> StelloraException.badRequest(UNAUTHORIZED_MESSAGE);
            case 403 -> StelloraException.badRequest(FORBIDDEN_MESSAGE);
            case 404 -> new StelloraException(HttpStatus.NOT_FOUND, NOT_FOUND_MESSAGE);
            case 409 -> new StelloraException(HttpStatus.CONFLICT, CONFLICT_MESSAGE);
            case 413 ->
                new StelloraException(
                        HttpStatus.PAYLOAD_TOO_LARGE,
                        "STORAGE_QUOTA_EXCEEDED".equals(code) ? QUOTA_MESSAGE : TOO_LARGE_MESSAGE);
            case 429 -> new StelloraException(HttpStatus.TOO_MANY_REQUESTS, RATE_LIMIT_MESSAGE, retryAfter);
            default ->
                status >= 500
                        ? new StelloraException(HttpStatus.BAD_GATEWAY, UNAVAILABLE_MESSAGE)
                        : new StelloraException(HttpStatus.BAD_GATEWAY, UNEXPECTED_MESSAGE);
        };
    }

    private static String badRequestMessage(@Nullable String code, @Nullable String error) {
        String reason =
                switch (code == null ? "" : code) {
                    case "UNSUPPORTED_FIELD" -> "包含 Stellora 不支持的字段";
                    case "INVALID_IMAGE" -> "图片无效、数量超过 9 张，或文件不属于当前 Stellora 账号";
                    default -> StringUtils.hasText(error) ? truncate(error) : "参数不符合接口要求";
                };
        return "Stellora 拒绝了本次请求：" + reason;
    }

    private static String truncate(String text) {
        return text.length() > 200 ? text.substring(0, 200) + "…" : text;
    }

    private static JsonNode readErrorBody(WebClientResponseException exception) {
        try {
            var body = exception.getResponseBodyAsString();
            return StringUtils.hasText(body) ? ERROR_MAPPER.readTree(body) : null;
        } catch (Exception ignored) {
            return null;
        }
    }

    @Nullable
    private static String text(@Nullable JsonNode node, String field) {
        if (node == null) {
            return null;
        }
        var value = node.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }

    private static MediaType safeContentType(@Nullable MediaType contentType) {
        if (contentType == null) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
        boolean allowed = ALLOWED_CONTENT_TYPES.contains(contentType.getType() + "/" + contentType.getSubtype());
        return allowed ? contentType : MediaType.APPLICATION_OCTET_STREAM;
    }

    /** Stellora 文件接口可能返回的媒体类型，其余一律按二进制流处理。 */
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/png",
            "image/jpeg",
            "image/gif",
            "image/webp",
            "image/bmp",
            "application/pdf",
            "application/zip",
            "video/mp4",
            "application/octet-stream");

    /** 下载得到的文件及其媒体类型。 */
    public record StoredFile(MediaType contentType, Flux<DataBuffer> content) {}

    public static final String NOT_CONFIGURED_MESSAGE = "尚未配置 Stellora API 密钥，请前往「插件 → Stellora → 设置」完成配置";
    private static final String UNAUTHORIZED_MESSAGE = "Stellora 密钥缺失、无效或已被重置，请在插件设置中更新密钥";
    private static final String FORBIDDEN_MESSAGE = "当前 Stellora 账号不是 Pro 会员或会员已到期，接口暂不可用";
    private static final String NOT_FOUND_MESSAGE = "记录在 Stellora 云端快照中不存在，可能已被删除，或 App 尚未完成同步";
    private static final String CONFLICT_MESSAGE = "Stellora 云端快照中的记录缺少有效的本地 ID，暂时无法修改";
    private static final String TOO_LARGE_MESSAGE = "文件超过 Stellora 接口的大小限制（原始文件最大 20 MiB）";
    private static final String QUOTA_MESSAGE = "Stellora 账号的云存储空间已满";
    private static final String RATE_LIMIT_MESSAGE = "请求过于频繁，请稍后再试";
    private static final String TIMEOUT_MESSAGE = "连接 Stellora 服务超时，请稍后重试";
    private static final String UNAVAILABLE_MESSAGE = "无法连接 Stellora 服务，请稍后重试";
    private static final String UNEXPECTED_MESSAGE = "Stellora 接口返回了意外的响应";
}

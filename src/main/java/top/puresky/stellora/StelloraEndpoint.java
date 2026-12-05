package top.puresky.stellora;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.http.MediaType.APPLICATION_PROBLEM_JSON;
import static top.puresky.stellora.StelloraParams.Query;
import static top.puresky.stellora.StelloraParams.date;
import static top.puresky.stellora.StelloraParams.days;
import static top.puresky.stellora.StelloraParams.enumValue;
import static top.puresky.stellora.StelloraParams.fileId;
import static top.puresky.stellora.StelloraParams.id;
import static top.puresky.stellora.StelloraParams.integer;
import static top.puresky.stellora.StelloraParams.month;
import static top.puresky.stellora.StelloraParams.text;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Supplier;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferLimitException;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.http.codec.multipart.Part;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.server.RouterFunction;
import org.springframework.web.reactive.function.server.RouterFunctions;
import org.springframework.web.reactive.function.server.ServerRequest;
import org.springframework.web.reactive.function.server.ServerResponse;
import reactor.core.publisher.Mono;
import run.halo.app.core.extension.endpoint.CustomEndpoint;
import run.halo.app.extension.GroupVersion;
import top.puresky.stellora.StelloraRequests.AnniversaryCreate;
import top.puresky.stellora.StelloraRequests.AnniversaryUpdate;
import top.puresky.stellora.StelloraRequests.Append;
import top.puresky.stellora.StelloraRequests.CourseCreate;
import top.puresky.stellora.StelloraRequests.CourseUpdate;
import top.puresky.stellora.StelloraRequests.DailyAnswer;
import top.puresky.stellora.StelloraRequests.ExpenseCreate;
import top.puresky.stellora.StelloraRequests.ExpenseUpdate;
import top.puresky.stellora.StelloraRequests.HabitCreate;
import top.puresky.stellora.StelloraRequests.HabitLog;
import top.puresky.stellora.StelloraRequests.HabitUpdate;
import top.puresky.stellora.StelloraRequests.MomentCreate;
import top.puresky.stellora.StelloraRequests.MomentUpdate;
import top.puresky.stellora.StelloraRequests.SubscriptionCreate;
import top.puresky.stellora.StelloraRequests.SubscriptionUpdate;
import top.puresky.stellora.StelloraRequests.TimeCapsule;
import top.puresky.stellora.StelloraRequests.TodoCreate;
import top.puresky.stellora.StelloraRequests.TodoUpdate;
import top.puresky.stellora.StelloraRequests.Validatable;

/**
 * 面向控制台的 Stellora 代理接口，路径与 Stellora REST 接口一一对应。
 *
 * <p>密钥只在服务端使用。接口位于 {@code console.api.stellora.puresky.top} 分组，默认仅超级管理员可以访问， 与 Stellora 密钥「一把密钥拥有全部接口权限」的权限范围保持一致。
 */
@Component
public class StelloraEndpoint implements CustomEndpoint {

    private static final Set<String> TODO_STATUS = Set.of("pending", "done");
    private static final Set<String> INVENTORY_STATUS = Set.of("consuming", "consumed");
    private static final int MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
    private static final Map<HttpStatus, String> PROBLEM_TITLES = Map.of(
            HttpStatus.BAD_REQUEST, "请求未能完成",
            HttpStatus.NOT_FOUND, "记录不存在",
            HttpStatus.CONFLICT, "暂时无法修改",
            HttpStatus.PAYLOAD_TOO_LARGE, "文件过大",
            HttpStatus.TOO_MANY_REQUESTS, "请求过于频繁",
            HttpStatus.BAD_GATEWAY, "Stellora 服务不可用",
            HttpStatus.GATEWAY_TIMEOUT, "连接 Stellora 超时");

    private final StelloraClient client;

    public StelloraEndpoint(StelloraClient client) {
        this.client = client;
    }

    @Override
    public GroupVersion groupVersion() {
        return new GroupVersion("console.api.stellora.puresky.top", "v1alpha1");
    }

    @Override
    public RouterFunction<ServerResponse> endpoint() {
        return RouterFunctions.route()
                // 连接状态
                .GET("/status", this::status)
                .POST("/status/verify", this::verify)
                // 瞬间
                .GET("/moments", this::listMoments)
                .POST(
                        "/moments",
                        request -> withBody(request, MomentCreate.class, body -> client.post("/moments", body)))
                .GET("/moments/{id}", request -> call(() -> client.get("/moments/" + id(request), null)))
                .PATCH(
                        "/moments/{id}",
                        request -> withBody(
                                request, MomentUpdate.class, body -> client.patch("/moments/" + id(request), body)))
                .DELETE("/moments/{id}", request -> call(() -> client.delete("/moments/" + id(request))))
                .POST(
                        "/moments/{id}/appends",
                        request -> withBody(
                                request,
                                Append.class,
                                body -> client.post("/moments/" + id(request) + "/appends", body)))
                // 待办
                .GET("/todos", this::listTodos)
                .POST("/todos", request -> withBody(request, TodoCreate.class, body -> client.post("/todos", body)))
                .PATCH(
                        "/todos/{id}",
                        request -> withBody(
                                request, TodoUpdate.class, body -> client.patch("/todos/" + id(request), body)))
                .POST(
                        "/todos/{id}/complete",
                        request -> call(() -> client.post("/todos/" + id(request) + "/complete", null)))
                .DELETE("/todos/{id}", request -> call(() -> client.delete("/todos/" + id(request))))
                // 习惯
                .GET("/habits", this::listHabits)
                .POST("/habits", request -> withBody(request, HabitCreate.class, body -> client.post("/habits", body)))
                .PATCH(
                        "/habits/{id}",
                        request -> withBody(
                                request, HabitUpdate.class, body -> client.patch("/habits/" + id(request), body)))
                .DELETE("/habits/{id}", request -> call(() -> client.delete("/habits/" + id(request))))
                .GET("/habits/{id}/logs", this::listHabitLogs)
                .POST(
                        "/habits/{id}/logs",
                        request -> withBody(
                                request, HabitLog.class, body -> client.post("/habits/" + id(request) + "/logs", body)))
                .DELETE(
                        "/habits/{id}/logs/{date}",
                        request -> call(() ->
                                client.delete("/habits/" + id(request) + "/logs/" + StelloraParams.pathDate(request))))
                // 订阅
                .GET("/subscriptions", this::listSubscriptions)
                .GET("/subscriptions/upcoming", this::listUpcomingSubscriptions)
                .POST(
                        "/subscriptions",
                        request -> withBody(
                                request, SubscriptionCreate.class, body -> client.post("/subscriptions", body)))
                .PATCH(
                        "/subscriptions/{id}",
                        request -> withBody(
                                request,
                                SubscriptionUpdate.class,
                                body -> client.patch("/subscriptions/" + id(request), body)))
                .DELETE("/subscriptions/{id}", request -> call(() -> client.delete("/subscriptions/" + id(request))))
                // 支出
                .GET("/expenses", this::listExpenses)
                .GET("/expenses/summary", this::expenseSummary)
                .POST(
                        "/expenses",
                        request -> withBody(request, ExpenseCreate.class, body -> client.post("/expenses", body)))
                .PATCH(
                        "/expenses/{id}",
                        request -> withBody(
                                request, ExpenseUpdate.class, body -> client.patch("/expenses/" + id(request), body)))
                .DELETE("/expenses/{id}", request -> call(() -> client.delete("/expenses/" + id(request))))
                // 纪念日
                .GET("/anniversaries", this::listAnniversaries)
                .POST(
                        "/anniversaries",
                        request ->
                                withBody(request, AnniversaryCreate.class, body -> client.post("/anniversaries", body)))
                .PATCH(
                        "/anniversaries/{id}",
                        request -> withBody(
                                request,
                                AnniversaryUpdate.class,
                                body -> client.patch("/anniversaries/" + id(request), body)))
                .DELETE("/anniversaries/{id}", request -> call(() -> client.delete("/anniversaries/" + id(request))))
                // 每日一问
                .GET("/daily-answers", this::listDailyAnswers)
                .POST(
                        "/daily-answers",
                        request -> withBody(request, DailyAnswer.class, body -> client.post("/daily-answers", body)))
                // 时光胶囊
                .GET("/time-capsules", this::listTimeCapsules)
                .POST(
                        "/time-capsules",
                        request -> withBody(request, TimeCapsule.class, body -> client.post("/time-capsules", body)))
                // 课表与作息
                .GET("/courses", this::listCourses)
                .POST(
                        "/courses",
                        request -> withBody(request, CourseCreate.class, body -> client.post("/courses", body)))
                .PATCH(
                        "/courses/{id}",
                        request -> withBody(
                                request, CourseUpdate.class, body -> client.patch("/courses/" + id(request), body)))
                .DELETE("/courses/{id}", request -> call(() -> client.delete("/courses/" + id(request))))
                .GET("/schedules", request -> call(() -> client.get("/schedules", null)))
                // 物品库存（Stellora 暂未开放写接口，这里只提供读取）
                .GET("/inventory/categories", request -> call(() -> client.get("/inventory/categories", null)))
                .GET("/inventory/items", this::listInventoryItems)
                .GET("/inventory/expiring", this::listExpiringItems)
                // 文件
                .POST("/files", this::upload)
                .GET("/files/{id}", this::download)
                // 统计
                .GET("/stats/monthly-receipt", this::monthlyReceipt)
                .GET("/stats/mood-year", this::moodYear)
                .build();
    }

    // ---------------------------------------------------------------- 连接状态

    private Mono<ServerResponse> status(ServerRequest request) {
        return client.configuredSecretName()
                .map(name -> Map.<String, Object>of("configured", true, "secretName", name))
                .defaultIfEmpty(Map.of("configured", false))
                .flatMap(this::json);
    }

    private Mono<ServerResponse> verify(ServerRequest request) {
        var configured = client.configuredSecretName()
                .flatMap(name -> client.get(
                                "/todos", new Query().add("page_size", 1).build())
                        .map(ignored -> verifyResult(true, true, null))
                        .onErrorResume(
                                StelloraException.class,
                                error -> Mono.just(verifyResult(true, false, error.getMessage()))));
        return configured
                .defaultIfEmpty(verifyResult(false, false, StelloraClient.NOT_CONFIGURED_MESSAGE))
                .flatMap(this::json);
    }

    private static Map<String, Object> verifyResult(boolean configured, boolean valid, @Nullable String message) {
        var result = new LinkedHashMap<String, Object>();
        result.put("configured", configured);
        result.put("valid", valid);
        result.put("message", message);
        return result;
    }

    // ---------------------------------------------------------------- 瞬间

    private Mono<ServerResponse> listMoments(ServerRequest request) {
        return call(() -> {
            var query = new Query()
                    .paging(request)
                    .add("month", month(request, "month"))
                    .add("tag", text(request, "tag", 50))
                    .add("keyword", text(request, "keyword", 100));
            return client.get("/moments", query.build());
        });
    }

    // ---------------------------------------------------------------- 待办

    private Mono<ServerResponse> listTodos(ServerRequest request) {
        return call(() -> {
            var query = new Query()
                    .paging(request)
                    .add("date", date(request, "date"))
                    .add("status", enumValue(request, "status", TODO_STATUS));
            query.range("from", "to", date(request, "from"), date(request, "to"));
            return client.get("/todos", query.build());
        });
    }

    // ---------------------------------------------------------------- 习惯

    private Mono<ServerResponse> listHabits(ServerRequest request) {
        return call(() -> client.get("/habits", new Query().paging(request).build()));
    }

    private Mono<ServerResponse> listHabitLogs(ServerRequest request) {
        return call(() -> {
            var query = new Query().paging(request);
            query.range("from", "to", date(request, "from"), date(request, "to"));
            return client.get("/habits/" + id(request) + "/logs", query.build());
        });
    }

    // ---------------------------------------------------------------- 订阅

    private Mono<ServerResponse> listSubscriptions(ServerRequest request) {
        return call(
                () -> client.get("/subscriptions", new Query().paging(request).build()));
    }

    private Mono<ServerResponse> listUpcomingSubscriptions(ServerRequest request) {
        return call(() -> client.get(
                "/subscriptions/upcoming",
                new Query()
                        .paging(request)
                        .add("within_days", days(request, "within_days", 30, 365))
                        .build()));
    }

    // ---------------------------------------------------------------- 支出

    private Mono<ServerResponse> listExpenses(ServerRequest request) {
        return call(() -> {
            var query = new Query().paging(request).add("month", month(request, "month"));
            query.range("from", "to", date(request, "from"), date(request, "to"));
            return client.get("/expenses", query.build());
        });
    }

    private Mono<ServerResponse> expenseSummary(ServerRequest request) {
        return call(() -> client.get(
                "/expenses/summary",
                new Query().add("month", month(request, "month")).build()));
    }

    // ---------------------------------------------------------------- 纪念日 / 每日一问 / 时光胶囊

    private Mono<ServerResponse> listAnniversaries(ServerRequest request) {
        return call(
                () -> client.get("/anniversaries", new Query().paging(request).build()));
    }

    private Mono<ServerResponse> listDailyAnswers(ServerRequest request) {
        return call(() -> client.get(
                "/daily-answers",
                new Query()
                        .paging(request)
                        .add("month", month(request, "month"))
                        .build()));
    }

    private Mono<ServerResponse> listTimeCapsules(ServerRequest request) {
        return call(
                () -> client.get("/time-capsules", new Query().paging(request).build()));
    }

    // ---------------------------------------------------------------- 课表与作息

    private Mono<ServerResponse> listCourses(ServerRequest request) {
        return call(() -> {
            var query = new Query()
                    .paging(request)
                    .add("date", date(request, "date"))
                    .add("week", integer(request, "week", 1, 60));
            return client.get("/courses", query.build());
        });
    }

    // ---------------------------------------------------------------- 物品库存

    private Mono<ServerResponse> listInventoryItems(ServerRequest request) {
        return call(() -> {
            var query = new Query()
                    .paging(request)
                    .add("category_id", text(request, "category_id", 128))
                    .add("category", text(request, "category", 100))
                    .add("status", enumValue(request, "status", INVENTORY_STATUS));
            return client.get("/inventory/items", query.build());
        });
    }

    private Mono<ServerResponse> listExpiringItems(ServerRequest request) {
        return call(() -> client.get(
                "/inventory/expiring",
                new Query()
                        .paging(request)
                        .add("within_days", days(request, "within_days", 7, 365))
                        .build()));
    }

    // ---------------------------------------------------------------- 文件

    private Mono<ServerResponse> upload(ServerRequest request) {
        return Mono.defer(() -> resolveFilePart(request)
                        .flatMap(part -> DataBufferUtils.join(part.content(), MAX_UPLOAD_BYTES)
                                .flatMap(buffer -> client.upload(
                                        filename(part), part.headers().getContentType(), toBytes(buffer))))
                        .onErrorResume(
                                DataBufferLimitException.class,
                                error -> Mono.error(
                                        new StelloraException(HttpStatus.PAYLOAD_TOO_LARGE, "文件不能超过 20 MiB"))))
                .flatMap(this::json)
                .onErrorResume(StelloraException.class, this::problem);
    }

    private Mono<ServerResponse> download(ServerRequest request) {
        return Mono.defer(() -> client.download(fileId(request)))
                .flatMap(file -> {
                    var builder = ServerResponse.ok()
                            .contentType(file.contentType())
                            .cacheControl(CacheControl.noStore())
                            .header("X-Content-Type-Options", "nosniff");
                    var disposition =
                            switch (file.contentType().getType()) {
                                case "image", "video" ->
                                    ContentDisposition.inline().build();
                                default ->
                                    ContentDisposition.attachment()
                                            .filename("file")
                                            .build();
                            };
                    return builder.header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                            .body(file.content(), DataBuffer.class);
                })
                .onErrorResume(StelloraException.class, this::problem);
    }

    private static Mono<FilePart> resolveFilePart(ServerRequest request) {
        return request.multipartData().flatMap(parts -> {
            Part part = parts.getFirst("file");
            if (part == null) {
                part = parts.values().stream()
                        .flatMap(List::stream)
                        .filter(FilePart.class::isInstance)
                        .findFirst()
                        .orElse(null);
            }
            if (part instanceof FilePart filePart) {
                return Mono.just(filePart);
            }
            return Mono.error(StelloraException.badRequest("请选择要上传的文件"));
        });
    }

    private static String filename(FilePart part) {
        var name = StringUtils.cleanPath(part.filename());
        if (!StringUtils.hasText(name) || name.contains("/")) {
            return "file";
        }
        return name.length() > 200 ? name.substring(name.length() - 200) : name;
    }

    private static byte[] toBytes(DataBuffer buffer) {
        try {
            var bytes = new byte[buffer.readableByteCount()];
            buffer.read(bytes);
            return bytes;
        } finally {
            DataBufferUtils.release(buffer);
        }
    }

    // ---------------------------------------------------------------- 统计

    private Mono<ServerResponse> monthlyReceipt(ServerRequest request) {
        return call(() -> client.get(
                "/stats/monthly-receipt",
                new Query().add("month", month(request, "month")).build()));
    }

    private Mono<ServerResponse> moodYear(ServerRequest request) {
        return call(() -> client.get(
                "/stats/mood-year",
                new Query().add("year", integer(request, "year", 2000, 2100)).build()));
    }

    // ---------------------------------------------------------------- 通用处理

    /** 把 Stellora 返回的 JSON 原样转发给控制台，并将业务异常转换为 ProblemDetail。 */
    private Mono<ServerResponse> call(Supplier<Mono<String>> action) {
        return Mono.defer(() -> json(action.get())).onErrorResume(StelloraException.class, this::problem);
    }

    private <T extends Validatable> Mono<ServerResponse> withBody(
            ServerRequest request, Class<T> type, Function<T, Mono<String>> action) {
        return request.bodyToMono(type)
                .switchIfEmpty(Mono.error(StelloraException.badRequest("请求体不能为空")))
                .doOnNext(Validatable::validate)
                .flatMap(action)
                .flatMap(this::json)
                .onErrorResume(StelloraException.class, this::problem);
    }

    private Mono<ServerResponse> json(String body) {
        return ServerResponse.ok().contentType(APPLICATION_JSON).bodyValue(body);
    }

    private Mono<ServerResponse> json(Mono<String> body) {
        return ServerResponse.ok().contentType(APPLICATION_JSON).body(body, String.class);
    }

    private Mono<ServerResponse> json(Map<String, Object> body) {
        return ServerResponse.ok().contentType(APPLICATION_JSON).bodyValue(body);
    }

    private Mono<ServerResponse> problem(StelloraException exception) {
        var status = exception.getStatus();
        var detail = ProblemDetail.forStatusAndDetail(status, exception.getMessage());
        detail.setTitle(PROBLEM_TITLES.getOrDefault(status, "请求未能完成"));
        var response = ServerResponse.status(status).contentType(APPLICATION_PROBLEM_JSON);
        if (exception.getRetryAfterSeconds() != null) {
            response.header(HttpHeaders.RETRY_AFTER, exception.getRetryAfterSeconds());
        }
        return response.bodyValue(detail);
    }
}

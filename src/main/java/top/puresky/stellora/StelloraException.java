package top.puresky.stellora;

import org.springframework.http.HttpStatus;
import org.springframework.lang.Nullable;
import org.springframework.util.StringUtils;

/**
 * 插件自定义接口统一使用的业务异常，最终会转换为 application/problem+json 返回给控制台。
 *
 * <p>控制台只会提示 {@code detail}，因此这里的文案需要是可直接展示给用户的说明，且不得包含密钥等敏感信息。
 */
public class StelloraException extends RuntimeException {

    private final HttpStatus status;

    @Nullable
    private final String retryAfterSeconds;

    public StelloraException(HttpStatus status, String detail) {
        this(status, detail, null);
    }

    public StelloraException(HttpStatus status, String detail, @Nullable String retryAfterSeconds) {
        super(detail);
        this.status = status;
        this.retryAfterSeconds = StringUtils.hasText(retryAfterSeconds) ? retryAfterSeconds : null;
    }

    public static StelloraException badRequest(String detail) {
        return new StelloraException(HttpStatus.BAD_REQUEST, detail);
    }

    public HttpStatus getStatus() {
        return status;
    }

    @Nullable
    public String getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}

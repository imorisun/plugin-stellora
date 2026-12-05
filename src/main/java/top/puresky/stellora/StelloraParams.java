package top.puresky.stellora;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.lang.Nullable;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.server.ServerRequest;

/**
 * 控制台请求参数的读取与白名单校验。
 *
 * <p>所有会拼入 Stellora 请求地址或查询串的值都必须经过这里的校验，避免路径穿越与参数注入。
 */
final class StelloraParams {

    private static final Pattern ID_PATTERN = Pattern.compile("^[A-Za-z0-9_-]{1,128}$");
    private static final Pattern FILE_ID_PATTERN = Pattern.compile("^[0-9a-f]{64}$");
    private static final Pattern MONTH_PATTERN = Pattern.compile("^\\d{4}-(0[1-9]|1[0-2])$");

    /** Stellora 单页条数上限。 */
    static final int MAX_PAGE_SIZE = 100;

    private static final int DEFAULT_PAGE_SIZE = 20;

    private StelloraParams() {}

    static String id(ServerRequest request) {
        var id = request.pathVariable("id");
        if (!ID_PATTERN.matcher(id).matches()) {
            throw StelloraException.badRequest("无效的记录 ID");
        }
        return id;
    }

    static String fileId(ServerRequest request) {
        var id = request.pathVariable("id");
        if (!FILE_ID_PATTERN.matcher(id).matches()) {
            throw StelloraException.badRequest("无效的文件 ID");
        }
        return id;
    }

    /** 读取路径中的日期参数。 */
    static String pathDate(ServerRequest request) {
        return validDate(request.pathVariable("date"), "日期");
    }

    @Nullable
    static String date(ServerRequest request, String name) {
        var value = text(request, name, 10);
        return value == null ? null : validDate(value, "日期");
    }

    @Nullable
    static String month(ServerRequest request, String name) {
        var value = text(request, name, 7);
        if (value == null) {
            return null;
        }
        if (!MONTH_PATTERN.matcher(value).matches()) {
            throw StelloraException.badRequest("月份格式应为 YYYY-MM");
        }
        return value;
    }

    @Nullable
    static String text(ServerRequest request, String name, int maxLength) {
        var values = request.queryParams().get(name);
        if (values == null || values.isEmpty()) {
            return null;
        }
        var value = values.get(0);
        if (value == null) {
            return null;
        }
        var trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > maxLength) {
            throw StelloraException.badRequest("参数 " + name + " 长度不能超过 " + maxLength);
        }
        return trimmed;
    }

    /** 读取一个整数查询参数，缺省或为空时返回 null。 */
    @Nullable
    static Integer integer(ServerRequest request, String name, int min, int max) {
        var value = text(request, name, 9);
        if (value == null) {
            return null;
        }
        int parsed;
        try {
            parsed = Integer.parseInt(value);
        } catch (NumberFormatException e) {
            throw StelloraException.badRequest("参数 " + name + " 必须是整数");
        }
        if (parsed < min || parsed > max) {
            throw StelloraException.badRequest("参数 " + name + " 必须在 " + min + " 到 " + max + " 之间");
        }
        return parsed;
    }

    /** 读取枚举取值的查询参数，不在允许范围内时返回 400。 */
    @Nullable
    static String enumValue(ServerRequest request, String name, Set<String> allowed) {
        var value = text(request, name, 32);
        if (value != null && !allowed.contains(value)) {
            throw StelloraException.badRequest("参数 " + name + " 取值无效");
        }
        return value;
    }

    /** 读取 {@code within_days} 形式的非负天数参数。 */
    static int days(ServerRequest request, String name, int defaultValue, int max) {
        var value = integer(request, name, 0, max);
        return value == null ? defaultValue : value;
    }

    /** 解析分页参数：page 从 1 开始，page_size 默认 20、最大 {@link #MAX_PAGE_SIZE}。 */
    static int page(ServerRequest request) {
        var page = integer(request, "page", 1, 1000000);
        return page == null ? 1 : page;
    }

    static int pageSize(ServerRequest request) {
        var size = integer(request, "page_size", 1, MAX_PAGE_SIZE);
        return size == null ? DEFAULT_PAGE_SIZE : size;
    }

    /** 查询串构造器，只有显式添加的参数会被转发给 Stellora。 */
    static final class Query {

        private final MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        Query paging(ServerRequest request) {
            return add("page", page(request)).add("page_size", pageSize(request));
        }

        Query add(String name, @Nullable Object value) {
            if (value != null) {
                params.add(name, String.valueOf(value));
            }
            return this;
        }

        /** 添加日期范围参数，并保证起始日不晚于结束日。 */
        Query range(String fromName, String toName, @Nullable String from, @Nullable String to) {
            if (from != null && to != null && LocalDate.parse(from).isAfter(LocalDate.parse(to))) {
                throw StelloraException.badRequest("起始日期不能晚于结束日期");
            }
            return add(fromName, from).add(toName, to);
        }

        MultiValueMap<String, String> build() {
            return params;
        }
    }

    private static String validDate(String value, String label) {
        if (!value.matches("^\\d{4}-\\d{2}-\\d{2}$")) {
            throw StelloraException.badRequest(label + "格式应为 YYYY-MM-DD");
        }
        try {
            LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            throw StelloraException.badRequest(label + "不是有效的日期");
        }
        return value;
    }
}

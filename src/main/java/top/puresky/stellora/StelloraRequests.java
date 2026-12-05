package top.puresky.stellora;

import static org.springframework.util.StringUtils.hasText;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Set;
import org.springframework.lang.Nullable;

/**
 * 控制台提交给 Stellora 的请求体。
 *
 * <p>字段名与 Stellora REST 接口保持一致（下划线风格）。Stellora 会拒绝未定义的字段，因此这里只声明接口文档中列出的字段， 并且值为 null 的字段不会参与序列化；所有入参在转发前都会由
 * {@link Validatable#validate()} 校验。
 */
public final class StelloraRequests {

    private StelloraRequests() {}

    /** 请求体自校验，失败时抛出 {@link StelloraException}（400）。 */
    public interface Validatable {

        void validate();
    }

    static void requireNonBlank(@Nullable String value, String label, int maxLength) {
        if (!hasText(value)) {
            throw StelloraException.badRequest(label + "不能为空");
        }
        if (value.trim().length() > maxLength) {
            throw StelloraException.badRequest(label + "长度不能超过 " + maxLength + " 个字符");
        }
    }

    static void requireDate(@Nullable String value, String label) {
        if (value == null) {
            return;
        }
        try {
            LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            throw StelloraException.badRequest(label + "格式应为 YYYY-MM-DD");
        }
    }

    static void requireTime(@Nullable String value, String label) {
        if (value == null) {
            return;
        }
        if (!value.matches("^([01]\\d|2[0-3]):[0-5]\\d$")) {
            throw StelloraException.badRequest(label + "格式应为 HH:mm");
        }
    }

    static void requireDateTime(@Nullable String value, String label) {
        if (value == null) {
            return;
        }
        try {
            OffsetDateTime.parse(value);
        } catch (DateTimeParseException ignored) {
            try {
                LocalDateTime.parse(value);
            } catch (DateTimeParseException e) {
                throw StelloraException.badRequest(label + "格式应为 ISO-8601 时间");
            }
        }
    }

    static void requireRange(@Nullable Integer value, String label, int min, int max) {
        if (value != null && (value < min || value > max)) {
            throw StelloraException.badRequest(label + "必须在 " + min + " 到 " + max + "之间");
        }
    }

    static void requireEnum(@Nullable String value, String label, Set<String> allowed) {
        if (value != null && !allowed.contains(value)) {
            throw StelloraException.badRequest(label + "只能是：" + String.join("、", allowed));
        }
    }

    static void requireTags(@Nullable List<String> tags, int maxItems) {
        if (tags == null) {
            return;
        }
        if (tags.size() > maxItems) {
            throw StelloraException.badRequest("最多只能填写 " + maxItems + " 个标签");
        }
        tags.forEach(tag -> {
            if (!hasText(tag) || tag.trim().length() > 50) {
                throw StelloraException.badRequest("单个标签长度应在 1 到 50 个字符之间");
            }
        });
    }

    static void requireFileIds(@Nullable List<String> fileIds) {
        if (fileIds == null) {
            return;
        }
        if (fileIds.size() > 9) {
            throw StelloraException.badRequest("瞬间最多包含 9 张图片");
        }
        for (String fileId : fileIds) {
            if (fileId == null || !fileId.matches("^[0-9a-f]{64}$")) {
                throw StelloraException.badRequest("图片文件 ID 无效");
            }
        }
    }

    static void requireAnyChange(Object... fields) {
        for (Object field : fields) {
            if (field != null) {
                return;
            }
        }
        throw StelloraException.badRequest("请至少修改一个字段");
    }

    /** 新建时可选项的空白值按未填写处理。 */
    @Nullable
    static String trim(@Nullable String value) {
        return value == null ? null : value.trim();
    }

    @Nullable
    static String blankToNull(@Nullable String value) {
        return hasText(value) ? value.trim() : null;
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record MomentCreate(
            String body,
            @Nullable List<String> tags,
            @JsonProperty("happened_at") @Nullable String happenedAt,
            @JsonProperty("image_file_ids") @Nullable List<String> imageFileIds)
            implements Validatable {

        public MomentCreate {
            tags = tags == null || tags.isEmpty() ? null : tags;
            body = trim(body);
            happenedAt = blankToNull(happenedAt);
            imageFileIds = imageFileIds == null || imageFileIds.isEmpty() ? null : imageFileIds;
        }

        @Override
        public void validate() {
            requireNonBlank(body, "瞬间正文", 20000);
            requireTags(tags, 50);
            requireDateTime(happenedAt, "发生时间");
            requireFileIds(imageFileIds);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record MomentUpdate(
            @Nullable String body,
            @Nullable List<String> tags,
            @Nullable String mood,
            @JsonProperty("happened_at") @Nullable String happenedAt,
            @JsonProperty("image_file_ids") @Nullable List<String> imageFileIds)
            implements Validatable {

        public MomentUpdate {
            mood = blankToNull(mood);
        }

        @Override
        public void validate() {
            requireAnyChange(body, tags, mood, happenedAt, imageFileIds);
            if (body != null && !hasText(body) && (imageFileIds == null || imageFileIds.isEmpty())) {
                throw StelloraException.badRequest("瞬间正文不能为空，除非保留至少一张照片");
            }
            if (body != null && body.trim().length() > 20000) {
                throw StelloraException.badRequest("瞬间正文长度不能超过 20000 个字符");
            }
            requireTags(tags, 50);
            if (mood != null && mood.length() > 50) {
                throw StelloraException.badRequest("心情长度不能超过 50 个字符");
            }
            requireDateTime(happenedAt, "发生时间");
            requireFileIds(imageFileIds);
        }
    }

    public record Append(String body) implements Validatable {

        public Append {
            body = trim(body);
        }

        @Override
        public void validate() {
            requireNonBlank(body, "追记内容", 20000);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record TodoCreate(
            String title,
            @Nullable String date,
            @Nullable String time,
            @Nullable String note,
            @Nullable String tag,
            @Nullable Integer priority,
            @JsonProperty("repeat_rule") @Nullable String repeatRule)
            implements Validatable {

        public TodoCreate {
            title = trim(title);
            date = blankToNull(date);
            time = blankToNull(time);
            repeatRule = blankToNull(repeatRule);
        }

        @Override
        public void validate() {
            requireNonBlank(title, "待办标题", 500);
            requireDate(date, "待办日期");
            requireTime(time, "待办时间");
            requireRange(priority, "优先级", 0, 2);
            requireEnum(repeatRule, "重复规则", Set.of("none", "daily", "weekly", "monthly"));
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record TodoUpdate(
            @Nullable String title,
            @Nullable String date,
            @Nullable String time,
            @Nullable String note,
            @Nullable String tag,
            @Nullable String category,
            @Nullable Integer priority,
            @JsonProperty("repeat_rule") @Nullable String repeatRule)
            implements Validatable {

        @Override
        public void validate() {
            requireAnyChange(title, date, time, note, tag, category, priority, repeatRule);
            if (title != null) {
                requireNonBlank(title, "待办标题", 500);
            }
            // 修改时传空字符串表示清除时间
            requireDate(date, "待办日期");
            requireTime(hasText(time) ? time : null, "待办时间");
            requireRange(priority, "优先级", 0, 2);
            requireEnum(repeatRule, "重复规则", Set.of("none", "daily", "weekly", "monthly"));
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record HabitCreate(
            String name,
            @Nullable String note,
            @Nullable String unit,
            @JsonProperty("daily_target") @Nullable Integer dailyTarget,
            @JsonProperty("reminder_time") @Nullable String reminderTime,
            @JsonProperty("input_mode") @Nullable String inputMode,
            @Nullable String icon)
            implements Validatable {

        public HabitCreate {
            name = trim(name);
            reminderTime = blankToNull(reminderTime);
        }

        @Override
        public void validate() {
            requireNonBlank(name, "习惯名称", 200);
            requireRange(dailyTarget, "每日目标", 1, 100000);
            requireTime(reminderTime, "提醒时间");
            requireEnum(inputMode, "打卡方式", Set.of("tap", "manual"));
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record HabitUpdate(
            @Nullable String name,
            @Nullable String note,
            @Nullable String unit,
            @JsonProperty("daily_target") @Nullable Integer dailyTarget,
            @JsonProperty("reminder_time") @Nullable String reminderTime,
            @JsonProperty("input_mode") @Nullable String inputMode,
            @Nullable String icon)
            implements Validatable {

        @Override
        public void validate() {
            requireAnyChange(name, note, unit, dailyTarget, reminderTime, inputMode, icon);
            if (name != null) {
                requireNonBlank(name, "习惯名称", 200);
            }
            requireRange(dailyTarget, "每日目标", 1, 100000);
            requireTime(hasText(reminderTime) ? reminderTime : null, "提醒时间");
            requireEnum(inputMode, "打卡方式", Set.of("tap", "manual"));
        }
    }

    public record HabitLog(@Nullable String date, @Nullable Integer value) implements Validatable {

        public HabitLog {
            date = blankToNull(date);
        }

        @Override
        public void validate() {
            requireDate(date, "打卡日期");
            requireRange(value, "打卡值", 1, 100000);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record SubscriptionCreate(
            String name,
            BigDecimal amount,
            @JsonProperty("next_renewal") String nextRenewal,
            @Nullable String cycle,
            @JsonProperty("bound_account") @Nullable String boundAccount,
            @JsonProperty("remind_days_before") @Nullable Integer remindDaysBefore,
            @Nullable String note)
            implements Validatable {

        public SubscriptionCreate {
            name = trim(name);
            nextRenewal = trim(nextRenewal);
            cycle = blankToNull(cycle);
        }

        @Override
        public void validate() {
            requireNonBlank(name, "订阅名称", 200);
            requireAmount(amount, "订阅金额", false);
            requireDate(requireNonBlankDate(nextRenewal, "下次续费日"), "下次续费日");
            requireEnum(cycle, "订阅周期", Set.of("month", "year", "custom"));
            requireRange(remindDaysBefore, "提前提醒天数", 0, 365);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record SubscriptionUpdate(
            @Nullable String name,
            @Nullable BigDecimal amount,
            @JsonProperty("next_renewal") @Nullable String nextRenewal,
            @Nullable String cycle,
            @JsonProperty("bound_account") @Nullable String boundAccount,
            @JsonProperty("remind_days_before") @Nullable Integer remindDaysBefore,
            @Nullable String note)
            implements Validatable {

        @Override
        public void validate() {
            requireAnyChange(name, amount, nextRenewal, cycle, boundAccount, remindDaysBefore, note);
            if (name != null) {
                requireNonBlank(name, "订阅名称", 200);
            }
            requireAmount(amount, "订阅金额", false);
            requireDate(nextRenewal, "下次续费日");
            requireRange(remindDaysBefore, "提前提醒天数", 0, 90);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ExpenseCreate(
            BigDecimal amount,
            String purpose,
            @Nullable String category,
            @Nullable String date) implements Validatable {

        public ExpenseCreate {
            purpose = trim(purpose);
            category = blankToNull(category);
            date = blankToNull(date);
        }

        @Override
        public void validate() {
            requireAmount(amount, "金额", true);
            requireNonBlank(purpose, "用途", 500);
            requireDate(date, "账目日期");
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ExpenseUpdate(
            @Nullable BigDecimal amount,
            @Nullable String purpose,
            @Nullable String category,
            @Nullable String date) implements Validatable {

        @Override
        public void validate() {
            requireAnyChange(amount, purpose, category, date);
            requireAmount(amount, "金额", true);
            if (purpose != null) {
                requireNonBlank(purpose, "用途", 500);
            }
            requireDate(date, "账目日期");
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AnniversaryCreate(
            String name,
            String date,
            @JsonProperty("yearly_repeat") @Nullable Boolean yearlyRepeat,
            @JsonProperty("remind_days_before") @Nullable Integer remindDaysBefore)
            implements Validatable {

        public AnniversaryCreate {
            name = trim(name);
            date = trim(date);
        }

        @Override
        public void validate() {
            requireNonBlank(name, "纪念日名称", 200);
            requireDate(requireNonBlankDate(date, "纪念日日期"), "纪念日日期");
            requireRange(remindDaysBefore, "提前提醒天数", 0, 365);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AnniversaryUpdate(
            @Nullable String name,
            @Nullable String date,
            @JsonProperty("yearly_repeat") @Nullable Boolean yearlyRepeat,
            @JsonProperty("remind_days_before") @Nullable Integer remindDaysBefore)
            implements Validatable {

        @Override
        public void validate() {
            requireAnyChange(name, date, yearlyRepeat, remindDaysBefore);
            if (name != null) {
                requireNonBlank(name, "纪念日名称", 200);
            }
            requireDate(date, "纪念日日期");
            requireRange(remindDaysBefore, "提前提醒天数", 0, 365);
        }
    }

    public record DailyAnswer(
            String date, String answer, @Nullable String question) implements Validatable {

        public DailyAnswer {
            date = trim(date);
            answer = trim(answer);
            question = blankToNull(question);
        }

        @Override
        public void validate() {
            requireDate(requireNonBlankDate(date, "回答日期"), "回答日期");
            requireNonBlank(answer, "回答内容", 20000);
        }
    }

    public record TimeCapsule(
            String content,
            @JsonProperty("open_at") String openAt,
            @Nullable String mood) implements Validatable {

        public TimeCapsule {
            content = trim(content);
            openAt = trim(openAt);
            mood = blankToNull(mood);
        }

        @Override
        public void validate() {
            requireNonBlank(content, "胶囊内容", 20000);
            requireDate(requireNonBlankDate(openAt, "开启日期"), "开启日期");
            if (LocalDate.parse(openAt).isBefore(LocalDate.now(STELLORA_ZONE).plusDays(1))) {
                throw StelloraException.badRequest("开启日期必须晚于今天");
            }
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CourseCreate(
            String name,
            Integer weekday,
            @JsonProperty("start_period") Integer startPeriod,
            @JsonProperty("end_period") Integer endPeriod,
            @JsonProperty("start_time") @Nullable String startTime,
            @JsonProperty("end_time") @Nullable String endTime,
            @Nullable String location,
            @Nullable String note,
            @JsonProperty("week_mode") @Nullable String weekMode,
            @JsonProperty("week_list") @Nullable List<Integer> weekList,
            @JsonProperty("color_index") @Nullable Integer colorIndex)
            implements Validatable {

        public CourseCreate {
            name = trim(name);
            startTime = blankToNull(startTime);
            endTime = blankToNull(endTime);
            weekMode = blankToNull(weekMode);
            weekList = weekList == null || weekList.isEmpty() ? null : weekList;
        }

        @Override
        public void validate() {
            requireNonBlank(name, "课程名称", 200);
            requireRange(weekday, "星期", 1, 7);
            requireRange(startPeriod, "起始节次", 1, 100);
            requireRange(endPeriod, "结束节次", 1, 100);
            if (startPeriod != null && endPeriod != null && endPeriod < startPeriod) {
                throw StelloraException.badRequest("结束节次不能早于起始节次");
            }
            requireTime(startTime, "开始时间");
            requireTime(endTime, "结束时间");
            requireEnum(weekMode, "周模式", Set.of("all", "odd", "even", "custom"));
            requireWeekList(weekMode, weekList);
            requireRange(colorIndex, "颜色索引", 0, 7);
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CourseUpdate(
            @Nullable String name,
            @Nullable Integer weekday,
            @JsonProperty("start_period") @Nullable Integer startPeriod,
            @JsonProperty("end_period") @Nullable Integer endPeriod,
            @JsonProperty("start_time") @Nullable String startTime,
            @JsonProperty("end_time") @Nullable String endTime,
            @Nullable String location,
            @Nullable String note,
            @JsonProperty("week_mode") @Nullable String weekMode,
            @JsonProperty("week_list") @Nullable List<Integer> weekList,
            @JsonProperty("color_index") @Nullable Integer colorIndex)
            implements Validatable {

        @Override
        public void validate() {
            requireAnyChange(
                    name,
                    weekday,
                    startPeriod,
                    endPeriod,
                    startTime,
                    endTime,
                    location,
                    note,
                    weekMode,
                    weekList,
                    colorIndex);
            if (name != null) {
                requireNonBlank(name, "课程名称", 200);
            }
            requireRange(weekday, "星期", 1, 7);
            requireRange(startPeriod, "起始节次", 1, 100);
            requireRange(endPeriod, "结束节次", 1, 100);
            requireTime(hasText(startTime) ? startTime : null, "开始时间");
            requireTime(hasText(endTime) ? endTime : null, "结束时间");
            requireEnum(weekMode, "周模式", Set.of("all", "odd", "even", "custom"));
            requireRange(colorIndex, "颜色索引", 0, 7);
        }
    }

    private static final java.time.ZoneId STELLORA_ZONE = java.time.ZoneId.of("Asia/Shanghai");

    private static void requireAmount(@Nullable BigDecimal amount, String label, boolean positive) {
        if (amount == null) {
            if (positive) {
                throw StelloraException.badRequest(label + "不能为空");
            }
            return;
        }
        if (positive ? amount.signum() <= 0 : amount.signum() < 0) {
            throw StelloraException.badRequest(positive ? label + "必须大于 0" : label + "不能为负数");
        }
        if (amount.scale() > 2) {
            throw StelloraException.badRequest(label + "最多保留两位小数");
        }
    }

    private static String requireNonBlankDate(String value, String label) {
        if (!hasText(value)) {
            throw StelloraException.badRequest(label + "不能为空");
        }
        return value;
    }

    private static void requireWeekList(@Nullable String weekMode, @Nullable List<Integer> weekList) {
        if (!"custom".equals(weekMode)) {
            return;
        }
        if (weekList == null || weekList.isEmpty()) {
            throw StelloraException.badRequest("周模式为「指定周」时必须填写上课周次");
        }
        for (Integer week : weekList) {
            if (week == null || week < 1 || week > 40) {
                throw StelloraException.badRequest("上课周次应在 1 到 40 之间");
            }
        }
    }
}

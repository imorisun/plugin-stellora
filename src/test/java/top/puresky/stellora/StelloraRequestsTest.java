package top.puresky.stellora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import top.puresky.stellora.StelloraRequests.MomentUpdate;
import top.puresky.stellora.StelloraRequests.TimeCapsule;
import top.puresky.stellora.StelloraRequests.TodoCreate;
import top.puresky.stellora.StelloraRequests.TodoUpdate;

/** 请求体是信任边界，这里覆盖转发前的参数校验。 */
class StelloraRequestsTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Test
    void shouldNormalizeAndSerializeCreateTodo() {
        var request = new TodoCreate(" 交电费 ", "  ", "09:00", "", null, 1, "weekly");

        request.validate();

        var json = MAPPER.valueToTree(request);
        assertThat(json.get("title").asText()).isEqualTo("交电费");
        assertThat(json.has("date")).isFalse();
        assertThat(json.has("time")).isTrue();
        assertThat(json.get("repeat_rule").asText()).isEqualTo("weekly");
    }

    @Test
    void shouldRejectInvalidTodoFields() {
        assertThatThrownBy(() -> new TodoCreate("", null, null, null, null, null, null).validate())
                .isInstanceOfSatisfying(StelloraException.class, error -> {
                    assertThat(error.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(error.getMessage()).contains("待办标题");
                });
        assertThatThrownBy(() -> new TodoCreate("a", "2026-13-01", null, null, null, null, null).validate())
                .hasMessageContaining("YYYY-MM-DD");
        assertThatThrownBy(() -> new TodoCreate("a", null, "25:00", null, null, null, null).validate())
                .hasMessageContaining("HH:mm");
        assertThatThrownBy(() -> new TodoCreate("a", null, null, null, null, 3, null).validate())
                .hasMessageContaining("优先级");
    }

    @Test
    void shouldRequireAtLeastOneFieldOnUpdateButAllowClearingTime() {
        assertThatThrownBy(() -> new TodoUpdate(null, null, null, null, null, null, null, null).validate())
                .hasMessageContaining("至少修改一个字段");

        var clearing = new TodoUpdate(null, null, "", null, null, null, null, null);
        clearing.validate();
        assertThat(MAPPER.valueToTree(clearing).get("time").asText()).isEmpty();
    }

    @Test
    void shouldAllowBlankMomentBodyOnlyWithImages() {
        var fileId = "a".repeat(64);
        new MomentUpdate("", List.of(), null, null, List.of(fileId)).validate();

        assertThatThrownBy(() -> new MomentUpdate("", List.of(), null, null, null).validate())
                .hasMessageContaining("瞬间正文不能为空");
        assertThatThrownBy(() -> new MomentUpdate(null, null, null, null, List.of("bad-id")).validate())
                .hasMessageContaining("图片文件 ID 无效");
    }

    @Test
    void shouldRejectTimeCapsuleThatIsNotInTheFuture() {
        assertThatThrownBy(() -> new TimeCapsule("内容", "2000-01-01", null).validate())
                .hasMessageContaining("晚于今天");
        assertThatThrownBy(() -> new TimeCapsule("内容", "not-a-date", null).validate())
                .hasMessageContaining("YYYY-MM-DD");
    }
}

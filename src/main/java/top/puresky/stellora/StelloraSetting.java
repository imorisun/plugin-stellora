package top.puresky.stellora;

/**
 * Stellora 插件设置项，对应 settings.yaml 中 group 为 {@code basic} 的表单。
 *
 * <p>这里只保存 Secret 的资源名称，密钥明文始终保存在 Halo Secret 中。
 */
public record StelloraSetting(String apiKeySecretName) {

    public static final String GROUP = "basic";

    /** Secret 中存放 Stellora 密钥的数据键。 */
    public static final String SECRET_DATA_KEY = "apiKey";
}

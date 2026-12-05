package top.puresky.stellora;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import run.halo.app.plugin.BasePlugin;
import run.halo.app.plugin.PluginContext;

/**
 * Plugin main class to manage the lifecycle of the plugin.
 *
 * <p>This class must be public and have a public constructor.
 *
 * <p>Only one main class extending {@link BasePlugin} is allowed per plugin.
 *
 * @author 晨阳
 * @since 1.0.0
 */
@Component
public class StelloraPlugin extends BasePlugin {

    private static final Logger log = LoggerFactory.getLogger(StelloraPlugin.class);

    public StelloraPlugin(PluginContext pluginContext) {
        super(pluginContext);
    }

    @Override
    public void start() {
        log.info("Stellora 插件已启动");
    }

    @Override
    public void stop() {
        log.info("Stellora 插件已停止");
    }
}

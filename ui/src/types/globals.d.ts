import type { DefineComponent } from 'vue'

/**
 * 由 Halo 控制台全局注册、但未随 npm 包提供类型声明的组件。
 * 这里只声明本插件用到的部分。
 */
declare module 'vue' {
  export interface GlobalComponents {
    FormKit: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
    SearchInput: DefineComponent<
      { modelValue?: string; placeholder?: string },
      Record<string, unknown>,
      unknown
    >
    FilterDropdown: DefineComponent<
      {
        modelValue?: string | number | boolean
        label: string
        items: { label: string; value?: string | boolean | number }[]
      },
      Record<string, unknown>,
      unknown
    >
    FilterCleanButton: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
    WidgetCard: DefineComponent<
      { title?: string; bodyClass?: string[] },
      Record<string, unknown>,
      unknown
    >
  }

  interface ComponentCustomProperties {
    $formkit: { submit(id: string): Promise<unknown> }
  }
}

export {}

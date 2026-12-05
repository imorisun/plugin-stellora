/**
 * 预览环境里的 FormKit 替身：控制台在真实环境里全局注册了 FormKit，
 * 这里用原生控件近似渲染，便于在没有 Halo 实例时检查弹窗的排版与间距。
 * 仅用于本地预览，不参与插件打包。
 */
import { defineComponent, h, ref, type PropType } from 'vue'

interface Option {
  label: string
  value: string | number
}

const fieldClass =
  'w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-[13px] text-gray-900 focus:border-secondary focus:outline-none'

export const FormKit = defineComponent({
  name: 'FormKit',
  props: {
    type: { type: String, default: 'text' },
    label: String,
    help: String,
    options: Array as PropType<Option[]>,
    rows: { type: [String, Number], default: 3 },
  },
  setup(props, { slots }) {
    if (props.type === 'form') {
      return () => h('div', { class: 'flex flex-col gap-4' }, slots.default?.())
    }

    const value = ref('')

    return () => {
      const label = props.label
        ? h('label', { class: 'mb-1.5 block text-[13px] font-medium text-gray-700' }, props.label)
        : null

      let control
      switch (props.type) {
        case 'textarea':
          control = h('textarea', {
            rows: props.rows,
            class: fieldClass,
            value: value.value,
            onInput: (event: Event) => {
              value.value = (event.target as HTMLTextAreaElement).value
            },
          })
          break
        case 'select':
          control = h(
            'select',
            {
              class: fieldClass,
              onChange: (event: Event) => {
                value.value = (event.target as HTMLSelectElement).value
              },
            },
            (props.options ?? []).map((option) => h('option', { value: option.value }, option.label)),
          )
          break
        case 'checkbox':
          control = h('input', { type: 'checkbox', class: 'h-4 w-4' })
          break
        default:
          control = h('input', {
            type: props.type === 'date' ? 'date' : props.type === 'time' ? 'time' : 'text',
            class: fieldClass,
            value: value.value,
            onInput: (event: Event) => {
              value.value = (event.target as HTMLInputElement).value
            },
          })
      }

      return h('div', [
        label,
        control,
        props.help ? h('p', { class: 'mt-1 text-xs text-gray-400' }, props.help) : null,
      ])
    }
  },
})

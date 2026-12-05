import { defineComponent, h } from 'vue'

/** 预览用的全局组件替身：控制台里由 Console 提供的 SearchInput / FilterDropdown / WidgetCard。 */

const inputStyle = {
  height: '36px',
  padding: '0 12px 0 32px',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  fontSize: '13px',
  color: '#111827',
  background: '#fff',
  outline: 'none',
  width: '100%',
} as const

export const SearchInput = defineComponent({
  props: { modelValue: String, placeholder: String },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h('div', { style: 'position:relative;flex:1 1 240px;min-width:200px' }, [
        h(
          'svg',
          {
            width: 16,
            height: 16,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: '#9ca3af',
            'stroke-width': 2,
            style: 'position:absolute;left:10px;top:10px',
          },
          [h('circle', { cx: 11, cy: 11, r: 7 }), h('path', { d: 'm20 20-3.5-3.5' })],
        ),
        h('input', {
          value: props.modelValue,
          placeholder: props.placeholder ?? '搜索',
          style: inputStyle,
          onInput: (event: Event) =>
            emit('update:modelValue', (event.target as HTMLInputElement).value),
        }),
      ])
  },
})

export const FilterDropdown = defineComponent({
  props: {
    modelValue: { type: [String, Number, Boolean], default: '' },
    label: String,
    items: { type: Array as () => { label: string; value: string | number }[], default: () => [] },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h(
        'div',
        { style: 'display:inline-flex;align-items:center;gap:6px' },
        [
          h(
            'span',
            { style: 'font-size:12px;color:#6b7280' },
            props.label ? `${props.label}:` : '',
          ),
          h(
            'select',
            {
              value: String(props.modelValue ?? ''),
              style:
                'height:36px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;padding:0 26px 0 10px;font-size:13px;color:#111827;appearance:none;background-image:linear-gradient(45deg,transparent 50%,#6b7280 50%),linear-gradient(135deg,#6b7280 50%,transparent 50%);background-position:calc(100% - 14px) 15px,calc(100% - 9px) 15px;background-size:5px 5px,5px 5px;background-repeat:no-repeat',
              onChange: (event: Event) =>
                emit('update:modelValue', (event.target as HTMLSelectElement).value),
            },
            props.items.map((item) =>
              h('option', { value: String(item.value), selected: String(item.value) === String(props.modelValue) }, item.label),
            ),
          ),
        ],
      )
  },
})

export const FilterCleanButton = defineComponent({
  emits: ['click'],
  setup(_, { emit }) {
    return () =>
      h(
        'button',
        {
          type: 'button',
          onClick: () => emit('click'),
          style:
            'height:36px;padding:0 12px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;font-size:13px;color:#6b7280',
        },
        '清除筛选',
      )
  },
})

export const WidgetCard = defineComponent({
  props: { title: String },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          style:
            'background:#fff;border:1px solid #ebebef;border-radius:14px;overflow:hidden;height:100%',
        },
        [
          h('div', { style: 'padding:14px 16px;font-size:13px;font-weight:600;color:#6b7280' }, props.title),
          slots.default?.(),
        ],
      )
  },
})

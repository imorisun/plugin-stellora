import { createApp } from 'vue'
import '@halo-dev/components/dist/style.css'
import '@/styles/tailwind.css'
import PreviewApp from './PreviewApp.vue'
import PreviewShell from './PreviewShell.vue'
import { SearchInput, FilterDropdown, FilterCleanButton, WidgetCard } from './stubs/globals'
import { FormKit } from './stubs/formkit'

// 控制台注入的主题色（RGB 三元组），组件内部通过 rgb(var(--colors-secondary)) 使用
document.documentElement.style.setProperty('--colors-secondary', '15 118 110')

const params = new URLSearchParams(location.search)
const page = params.get('page') ?? 'overview'

const app = createApp(PreviewShell, { page })
app.component('SearchInput', SearchInput)
app.component('FilterDropdown', FilterDropdown)
app.component('FilterCleanButton', FilterCleanButton)
app.component('WidgetCard', WidgetCard)
app.component('PreviewApp', PreviewApp)
// 控制台在真实环境里全局注册了 FormKit 与 $formkit，这里用替身近似渲染
app.component('FormKit', FormKit)
app.config.globalProperties.$formkit = { submit: () => {} }
app.mount('#preview')

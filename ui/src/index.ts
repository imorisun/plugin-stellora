import { markRaw } from 'vue'
import { definePlugin } from '@halo-dev/ui-shared'
import RiArchive2Line from '~icons/ri/archive-2-line'
import './styles/tailwind.css'
import RiCalendarScheduleLine from '~icons/ri/calendar-schedule-line'
import RiChat3Line from '~icons/ri/chat-3-line'
import RiCheckboxCircleLine from '~icons/ri/checkbox-circle-line'
import RiDashboardLine from '~icons/ri/dashboard-line'
import RiHandHeartLine from '~icons/ri/hand-heart-line'
import RiRepeat2Line from '~icons/ri/repeat-2-line'
import RiWallet3Line from '~icons/ri/wallet-3-line'
import StelloraWidget from './widgets/StelloraWidget.vue'

/** 侧边栏中的独立菜单分组。 */
const MENU_GROUP = 'Stellora'

function route(
  path: string,
  name: string,
  title: string,
  icon: typeof RiDashboardLine,
  priority: number,
  component: () => Promise<unknown>,
) {
  return {
    parentName: 'Root',
    route: {
      path,
      name,
      component,
      meta: {
        title,
        searchable: true,
        menu: { name: title, group: MENU_GROUP, icon: markRaw(icon), priority },
      },
    },
  }
}

export default definePlugin({
  routes: [
    route(
      '/stellora',
      'StelloraOverview',
      '概览',
      RiDashboardLine,
      0,
      () => import('./views/OverviewView.vue'),
    ),
    route(
      '/stellora/moments',
      'StelloraMoments',
      '瞬间',
      RiChat3Line,
      1,
      () => import('./views/MomentsView.vue'),
    ),
    route(
      '/stellora/todos',
      'StelloraTodos',
      '待办',
      RiCheckboxCircleLine,
      2,
      () => import('./views/TodosView.vue'),
    ),
    route(
      '/stellora/habits',
      'StelloraHabits',
      '习惯',
      RiRepeat2Line,
      3,
      () => import('./views/HabitsView.vue'),
    ),
    route(
      '/stellora/ledger',
      'StelloraLedger',
      '账本',
      RiWallet3Line,
      4,
      () => import('./views/LedgerView.vue'),
    ),
    route(
      '/stellora/memories',
      'StelloraMemories',
      '回顾',
      RiHandHeartLine,
      5,
      () => import('./views/MemoriesView.vue'),
    ),
    route(
      '/stellora/schedule',
      'StelloraSchedule',
      '课表',
      RiCalendarScheduleLine,
      6,
      () => import('./views/ScheduleView.vue'),
    ),
    route(
      '/stellora/inventory',
      'StelloraInventory',
      '物品',
      RiArchive2Line,
      7,
      () => import('./views/InventoryView.vue'),
    ),
  ],
  extensionPoints: {
    'console:dashboard:widgets:create': () => [
      {
        id: 'stellora-monthly-overview',
        component: markRaw(StelloraWidget),
        group: 'stellora',
        defaultSize: { w: 3, h: 5, minW: 3, minH: 4 },
        permissions: ['plugin:stellora:manage'],
      },
    ],
  },
})

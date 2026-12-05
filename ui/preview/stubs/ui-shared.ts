/** 预览环境里的 @halo-dev/ui-shared 替身。 */
export const definePlugin = <T>(plugin: T) => plugin

const currentUser = {
  currentUser: {
    user: {
      metadata: { name: 'admin' },
      spec: { displayName: '晨阳', avatar: '', email: 'hi@example.com' },
    },
  },
}

export const stores = {
  currentUser: () => currentUser,
}

export const events = { on: () => undefined, emit: () => undefined }

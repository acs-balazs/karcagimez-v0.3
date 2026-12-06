import { toastManager } from '@/components/coss/toast'

export const notify = {
  success: (title, description) => toastManager.add({ title, description, type: 'success' }),
  error: (title, description) => toastManager.add({ title, description, type: 'error', timeout: 8000 }),
  info: (title, description) => toastManager.add({ title, description, type: 'info' }),
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { IconPhotoPlus } from '@tabler/icons-react'
import { applyBackgroundRemoval } from '../../../utils/cropImage.js'
import ImageUploadCard from './ImageUploadCard.jsx'

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_FILE_SIZE = 25 * 1024 * 1024

let nextUploadId = 0

function createUploadId() {
  nextUploadId += 1
  return `upload-${Date.now()}-${nextUploadId}`
}

function validateFile(file) {
  if (!ACCEPTED_TYPES.has(file.type)) {
    return 'Csak JPG, PNG vagy WebP kép tölthető fel.'
  }
  if (file.size > MAX_FILE_SIZE) {
    return 'A kép legfeljebb 25 MB lehet.'
  }
  return ''
}

export default function ImageUploader({
  disabled = false,
  onUploadFile,
  onProcessingChange,
  aspectRatio = 4 / 3,
}) {
  const fileInputRef = useRef(null)
  const itemsRef = useRef([])
  const aiActiveRef = useRef(false)
  const aiQueueRef = useRef([])
  const controllersRef = useRef(new Map())
  const mountedRef = useRef(true)
  const [items, setItems] = useState([])
  const [isDragging, setIsDragging] = useState(false)

  const updateItem = useCallback((id, changes) => {
    const next = itemsRef.current.map((item) => (
      item.id === id ? { ...item, ...changes } : item
    ))
    itemsRef.current = next
    setItems(next)
  }, [])

  const removeItem = useCallback((id) => {
    controllersRef.current.get(id)?.abort()
    controllersRef.current.delete(id)
    aiQueueRef.current = aiQueueRef.current.filter((queuedId) => queuedId !== id)
    setItems((current) => {
      const removed = current.find((item) => item.id === id)
      if (removed?.objectUrl) URL.revokeObjectURL(removed.objectUrl)
      const next = current.filter((item) => item.id !== id)
      itemsRef.current = next
      return next
    })
  }, [])

  const addFiles = useCallback((fileList) => {
    const files = Array.from(fileList || [])
    if (files.length === 0) return

    setItems((current) => {
      const added = files.map((file) => {
        const error = validateFile(file)
        return {
          id: createUploadId(),
          file,
          name: file.name,
          size: file.size,
          objectUrl: error ? null : URL.createObjectURL(file),
          status: error ? 'error' : 'cropping',
          error,
          aspectRatio,
          crop: { x: 0, y: 0 },
          zoom: 1,
          progress: 0,
          croppedFile: null,
          croppedAreaPixels: null,
        }
      })
      const next = [...current, ...added]
      itemsRef.current = next
      return next
    })
  }, [aspectRatio])

  const uploadFile = useCallback(async (item, file) => {
    const controller = new AbortController()
    controllersRef.current.set(item.id, controller)
    updateItem(item.id, {
      status: 'uploading',
      progress: 100,
      error: '',
    })

    try {
      const url = await onUploadFile(file, item.name, controller.signal)
      if (!mountedRef.current) return
      const current = itemsRef.current.find((candidate) => candidate.id === item.id)
      if (current?.objectUrl) URL.revokeObjectURL(current.objectUrl)
      updateItem(item.id, {
        status: 'done',
        uploadedUrl: url,
        progress: 100,
        objectUrl: null,
      })
    } catch (error) {
      if (error.name !== 'AbortError' && mountedRef.current) {
        updateItem(item.id, {
          status: 'error',
          error: error.message || 'A kép feltöltése nem sikerült.',
        })
      }
    } finally {
      if (controllersRef.current.get(item.id) === controller) {
        controllersRef.current.delete(item.id)
      }
    }
  }, [onUploadFile, updateItem])

  async function pumpAiQueue() {
    if (aiActiveRef.current) return
    const itemId = aiQueueRef.current.shift()
    if (!itemId) return

    const item = itemsRef.current.find((candidate) => candidate.id === itemId)
    if (!item || item.status !== 'queued' || !item.croppedFile) {
      queueMicrotask(pumpAiQueue)
      return
    }

    aiActiveRef.current = true
    const controller = new AbortController()
    controllersRef.current.set(item.id, controller)
    updateItem(item.id, { status: 'processing', progress: 2, error: '' })

    try {
      const file = await applyBackgroundRemoval(
        item.croppedFile,
        0.85,
        (progress) => updateItem(item.id, { progress }),
        controller.signal,
      )
      if (!mountedRef.current) return
      void uploadFile(item, file)
    } catch (error) {
      if (error.name !== 'AbortError' && mountedRef.current) {
        updateItem(item.id, {
          status: 'error',
          error: error.message || 'A háttér eltávolítása nem sikerült.',
        })
      }
    } finally {
      if (controllersRef.current.get(item.id) === controller) {
        controllersRef.current.delete(item.id)
      }
      aiActiveRef.current = false
      if (mountedRef.current) queueMicrotask(pumpAiQueue)
    }
  }

  function chooseBackgroundRemoval(id, enabled) {
    const item = itemsRef.current.find((candidate) => candidate.id === id)
    if (!item?.croppedFile) return

    if (!enabled) {
      void uploadFile(item, item.croppedFile)
      return
    }

    updateItem(id, { status: 'queued', progress: 0, error: '' })
    aiQueueRef.current.push(id)
    queueMicrotask(pumpAiQueue)
  }

  function retryItem(id) {
    const item = itemsRef.current.find((candidate) => candidate.id === id)
    if (!item) return
    updateItem(id, item.croppedFile
      ? { status: 'ai-choice', error: '', progress: 0 }
      : { status: 'cropping', error: '', progress: 0 })
  }

  function cancelItem(id) {
    controllersRef.current.get(id)?.abort()
    controllersRef.current.delete(id)
    aiQueueRef.current = aiQueueRef.current.filter((queuedId) => queuedId !== id)
    updateItem(id, {
      status: itemsRef.current.find((item) => item.id === id)?.croppedFile
        ? 'ai-choice'
        : 'cropping',
      progress: 0,
      error: '',
    })
    if (aiActiveRef.current) {
      const active = itemsRef.current.find((item) => item.status === 'processing')
      if (active?.id === id) aiActiveRef.current = false
    }
    queueMicrotask(pumpAiQueue)
  }

  useEffect(() => {
    const active = items.some((item) => (
      ['cropping', 'ai-choice', 'saving-crop', 'queued', 'processing', 'uploading'].includes(item.status)
    ))
    onProcessingChange?.(active)
  }, [items, onProcessingChange])

  useEffect(() => {
    const controllers = controllersRef.current
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      controllers.forEach((controller) => controller.abort())
      itemsRef.current.forEach((item) => {
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl)
      })
    }
  }, [])

  return (
    <div className="grid gap-3">
      <div
        className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
          isDragging
            ? 'border-primary bg-primary/10'
            : 'border-border bg-muted/20 hover:border-primary/50'
        }`}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragging(false)
          if (!disabled) addFiles(event.dataTransfer.files)
        }}
      >
        <IconPhotoPlus aria-hidden className="mx-auto text-muted-foreground" size={24} />
        <p className="mb-2 mt-2 text-sm font-medium">Dobd ide a termékképeket</p>
        <p className="m-0 text-xs text-muted-foreground">
          Több JPG, PNG vagy WebP képet is kiválaszthatsz egyszerre.
        </p>
        <button
          className="mt-3 rounded-md border bg-background px-3 py-2 text-xs font-medium"
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          Képek tallózása
        </button>
        <input
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={disabled}
          multiple
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
          ref={fileInputRef}
          type="file"
        />
      </div>

      {items.length > 0 && (
        <div className="grid gap-3">
          {items.map((item, index) => (
            <ImageUploadCard
              item={item}
              key={item.id}
              onCancel={() => cancelItem(item.id)}
              onChooseAi={(enabled) => chooseBackgroundRemoval(item.id, enabled)}
              onRemove={() => removeItem(item.id)}
              onRetry={() => retryItem(item.id)}
              onUpdate={(changes) => updateItem(item.id, changes)}
              position={index + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

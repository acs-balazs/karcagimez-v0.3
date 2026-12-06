import { useCallback, useEffect, useRef, useState } from 'react'
import { Mark, mergeAttributes } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { IconImageInPicture, IconPencil, IconTrash } from '@tabler/icons-react'
import { Badge } from '@/components/coss/badge'
import { Button } from '@/components/coss/button'
import { Dialog, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle, DialogDescription } from '@/components/coss/dialog'
import { Field, FieldLabel } from '@/components/coss/field'
import { Input } from '@/components/coss/input'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/coss/tabs'
import { api, getImageUrl } from '../../../services/api.js'
import { notify } from '../lib/notify.js'
import { useConfirm } from './ConfirmProvider.jsx'

const StoryImageMark = Mark.create({
  name: 'storyImage',
  inclusive: false,
  addAttributes() {
    return {
      imageId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-story-image-id'),
        renderHTML: (attributes) => ({ 'data-story-image-id': attributes.imageId }),
      },
    }
  },
  parseHTML() {
    return [{ tag: 'span[data-story-image-id]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-story-image': 'true' }), 0]
  },
})

const EMPTY_DOCUMENT = { type: 'doc', content: [{ type: 'paragraph' }] }

function parseContent(content) {
  try {
    const parsed = JSON.parse(content)
    return parsed?.type === 'doc' ? parsed : EMPTY_DOCUMENT
  } catch {
    return EMPTY_DOCUMENT
  }
}

function StoryPreview({ title, doc, images }) {
  return (
    <div className="rounded-md border bg-background p-4">
      {title && <h3 className="mb-2 mt-0 font-serif text-xl font-semibold">{title}</h3>}
      <div className="grid gap-2.5 text-[15px] leading-7 text-muted-foreground">
        {doc.content?.map((paragraph, index) => (
          <p className="m-0" key={index}>
            {paragraph.content?.map((node, nodeIndex) => {
              const mark = node.marks?.find((item) => item.type === 'storyImage')
              const image = mark && images.find((item) => item.id === mark.attrs?.imageId)
              return image
                ? <span className="rounded-sm bg-primary/15 text-foreground underline decoration-dotted underline-offset-4" key={nodeIndex} title={`Kép: ${image.alt}`}>{node.text}</span>
                : <span key={nodeIndex}>{node.text}</span>
            })}
          </p>
        ))}
      </div>
    </div>
  )
}

function useWideLayout() {
  const query = '(min-width: 1100px)'
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = (event) => setWide(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return wide
}

function StoryTextEditor({ block, token, onSaved, onCancel, onDirtyChange }) {
  const confirm = useConfirm()
  const wide = useWideLayout()
  const [title, setTitle] = useState(block.title || '')
  const [dirty, setDirty] = useState(false)
  const [hasSelection, setHasSelection] = useState(false)
  const [saving, setSaving] = useState(false)
  const [images, setImages] = useState(block.images || [])
  const [doc, setDoc] = useState(() => parseContent(block.content))
  const [dialog, setDialog] = useState(null)
  const [error, setError] = useState('')
  const saveRef = useRef(() => {})

  const markDirty = useCallback(() => {
    setDirty(true)
    onDirtyChange?.(true)
  }, [onDirtyChange])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bold: false, blockquote: false, bulletList: false, code: false, codeBlock: false, dropcursor: false,
        gapcursor: false, hardBreak: false, heading: false, horizontalRule: false, italic: false, link: false,
        listItem: false, orderedList: false, strike: false, textStyle: false, underline: false,
      }),
      StoryImageMark,
    ],
    content: parseContent(block.content),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'admin-editor min-h-48 rounded-md border border-input bg-background px-4 py-3 text-[15px] leading-7 text-foreground shadow-xs/5 outline-none focus:border-ring focus:ring-[3px] focus:ring-ring/24 [&_p+p]:mt-3 [&_span[data-story-image]]:rounded-sm [&_span[data-story-image]]:underline [&_span[data-story-image]]:decoration-dotted',
        'aria-label': 'Történet szövege',
      },
    },
    onUpdate: ({ editor: current }) => {
      setDoc(current.getJSON())
      markDirty()
    },
    onSelectionUpdate: ({ editor: current }) => setHasSelection(!current.state.selection.empty),
  })

  useEffect(() => {
    if (!dirty) return undefined
    const warn = (event) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        saveRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  async function save() {
    if (!editor || saving || !dirty) return
    setSaving(true)
    setError('')
    try {
      await api.updateStoryBlock(block.id, { title: title.trim() || null, content: JSON.stringify(editor.getJSON()) }, token)
      setDirty(false)
      onDirtyChange?.(false)
      notify.success('A blokk mentve')
      onSaved()
    } catch (saveError) {
      setError(saveError.message || 'A blokk mentése nem sikerült.')
    } finally {
      setSaving(false)
    }
  }
  saveRef.current = save

  async function cancel() {
    if (dirty && !(await confirm({
      title: 'Elveted a módosításokat?',
      description: 'A blokk nem mentett változtatásai elvesznek.',
      confirmLabel: 'Elvetés',
      destructive: true,
    }))) return
    onDirtyChange?.(false)
    onCancel()
  }

  function removeMarkFromEditor(imageId) {
    if (!editor) return
    const { state, view } = editor
    const markType = state.schema.marks.storyImage
    const transaction = state.tr
    state.doc.descendants((node, position) => {
      if (node.marks.some((mark) => mark.type === markType && mark.attrs.imageId === imageId)) {
        transaction.removeMark(position, position + node.nodeSize, markType.create({ imageId }))
      }
    })
    view.dispatch(transaction)
    setDoc(editor.getJSON())
  }

  async function attachImage(event) {
    event.preventDefault()
    const form = event.currentTarget
    const file = form.elements.image.files?.[0]
    if (!file || !editor) return
    setDialog((current) => ({ ...current, busy: true }))
    try {
      const url = await api.uploadImage(file, token)
      const image = await api.createStoryImage(block.id, { url, alt: dialog.alt, caption: dialog.caption }, token)
      setImages((current) => [...current, image])
      editor.chain().focus().setMark('storyImage', { imageId: image.id }).run()
      markDirty()
      setDialog(null)
    } catch (uploadError) {
      setDialog((current) => ({ ...current, busy: false, error: uploadError.message || 'A kép csatolása nem sikerült.' }))
    }
  }

  async function saveImageMeta(event) {
    event.preventDefault()
    setDialog((current) => ({ ...current, busy: true }))
    try {
      const updated = await api.updateStoryImage(dialog.image.id, { alt: dialog.alt, caption: dialog.caption }, token)
      setImages((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      notify.success('Kép adatai mentve')
      setDialog(null)
    } catch (updateError) {
      setDialog((current) => ({ ...current, busy: false, error: updateError.message || 'A kép mentése nem sikerült.' }))
    }
  }

  async function removeImage(image) {
    const confirmed = await confirm({
      title: 'Törlöd ezt a képet?',
      description: 'A szövegből a hozzá kapcsolt jelölés is eltűnik.',
      confirmLabel: 'Törlés',
      destructive: true,
    })
    if (!confirmed) return
    try {
      await api.deleteStoryImage(image.id, token)
      removeMarkFromEditor(image.id)
      setImages((current) => current.filter((item) => item.id !== image.id))
      notify.success('Kép törölve')
    } catch (deleteError) {
      notify.error('A kép törlése nem sikerült', deleteError.message)
    }
  }

  const editorPane = (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-sm">Szöveg</span>
        <div className="flex gap-2">
          <Button disabled={!editor || !hasSelection} onClick={() => setDialog({ mode: 'attach', alt: '', caption: '' })} onMouseDown={(event) => event.preventDefault()} size="sm" variant="outline">
            <IconImageInPicture aria-hidden size={15} /> Kép a kijelölt részhez
          </Button>
          {editor?.isActive('storyImage') && (
            <Button onClick={() => { editor.chain().focus().unsetMark('storyImage').run(); markDirty() }} onMouseDown={(event) => event.preventDefault()} size="sm" variant="ghost">Jelölés eltávolítása</Button>
          )}
        </div>
      </div>
      <EditorContent editor={editor} />
      <p className="admin-muted m-0 text-xs leading-5">Jelölj ki egy szövegrészt, majd csatolj hozzá képet. A jelölés szerkesztéskor is a kijelölt részhez tartozik.</p>
    </div>
  )

  return (
    <div className="mt-4 grid gap-4 border-t pt-4">
      <Field>
        <FieldLabel>Blokk címe <span className="font-normal text-muted-foreground text-xs">Nem kötelező</span></FieldLabel>
        <Input maxLength={180} onChange={(event) => { setTitle(event.target.value); markDirty() }} value={title} />
      </Field>

      {wide ? (
        <div className="grid grid-cols-2 gap-4">
          {editorPane}
          <div className="grid content-start gap-2">
            <span className="font-semibold text-sm">Előnézet</span>
            <StoryPreview doc={doc} images={images} title={title} />
          </div>
        </div>
      ) : (
        <Tabs defaultValue="edit">
          <TabsList>
            <TabsTab value="edit">Szerkesztés</TabsTab>
            <TabsTab value="preview">Előnézet</TabsTab>
          </TabsList>
          <TabsPanel keepMounted value="edit">{editorPane}</TabsPanel>
          <TabsPanel value="preview"><StoryPreview doc={doc} images={images} title={title} /></TabsPanel>
        </Tabs>
      )}

      {images.length > 0 && (
        <div className="grid gap-2">
          <span className="font-semibold text-sm">Képek ({images.length})</span>
          <ul className="m-0 grid list-none gap-2 p-0">
            {images.map((image) => (
              <li className="flex items-center gap-3 rounded-md border p-2" key={image.id}>
                <img alt="" className="size-12 shrink-0 rounded object-cover" src={getImageUrl(image.url)} />
                <div className="min-w-0 flex-1">
                  <strong className="block overflow-hidden text-ellipsis whitespace-nowrap font-medium text-sm">{image.alt}</strong>
                  <span className="block overflow-hidden text-ellipsis whitespace-nowrap text-muted-foreground text-xs">{image.caption || 'Nincs képaláírás'}</span>
                </div>
                <Button aria-label={`${image.alt} szerkesztése`} onClick={() => setDialog({ mode: 'edit', image, alt: image.alt, caption: image.caption || '' })} size="icon-sm" variant="ghost"><IconPencil aria-hidden size={16} /></Button>
                <Button aria-label={`${image.alt} törlése`} onClick={() => removeImage(image)} size="icon-sm" variant="ghost"><IconTrash aria-hidden className="text-destructive-foreground" size={16} /></Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="admin-error m-0 rounded-md p-3 text-sm" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {dirty && <Badge variant="warning">Nem mentett változások</Badge>}
        <Button onClick={cancel} variant="ghost">Mégse</Button>
        <Button disabled={!dirty} loading={saving} onClick={save}>
          Mentés <span aria-hidden="true" className="ms-1 hidden text-[11px] opacity-70 sm:inline">Ctrl S</span>
        </Button>
      </div>

      <Dialog onOpenChange={(open) => { if (!open) setDialog(null) }} open={Boolean(dialog)}>
        <DialogPopup>
          <form className="contents" onSubmit={dialog?.mode === 'edit' ? saveImageMeta : attachImage}>
            <DialogHeader>
              <DialogTitle>{dialog?.mode === 'edit' ? 'Kép adatai' : 'Kép csatolása'}</DialogTitle>
              <DialogDescription>{dialog?.mode === 'edit' ? 'Az alternatív szöveg a képernyőolvasóknak szól.' : 'A kijelölt szöveg a kép hivatkozása lesz.'}</DialogDescription>
            </DialogHeader>
            <DialogPanel>
              <div className="grid gap-4">
                {dialog?.mode === 'attach' && (
                  <Field>
                    <FieldLabel>Kép fájlja</FieldLabel>
                    <input accept="image/jpeg,image/png,image/webp" className="admin-file min-w-0 text-xs" name="image" required type="file" />
                  </Field>
                )}
                <Field>
                  <FieldLabel>Alternatív szöveg</FieldLabel>
                  <Input maxLength={200} onChange={(event) => setDialog((current) => ({ ...current, alt: event.target.value }))} required value={dialog?.alt ?? ''} />
                </Field>
                <Field>
                  <FieldLabel>Képaláírás <span className="font-normal text-muted-foreground text-xs">Nem kötelező</span></FieldLabel>
                  <Input maxLength={250} onChange={(event) => setDialog((current) => ({ ...current, caption: event.target.value }))} value={dialog?.caption ?? ''} />
                </Field>
                {dialog?.error && <p className="admin-error m-0 rounded-md p-3 text-sm" role="alert">{dialog.error}</p>}
              </div>
            </DialogPanel>
            <DialogFooter>
              <Button onClick={() => setDialog(null)} type="button" variant="ghost">Mégse</Button>
              <Button disabled={!dialog?.alt?.trim()} loading={dialog?.busy} type="submit">{dialog?.mode === 'edit' ? 'Mentés' : 'Kép csatolása'}</Button>
            </DialogFooter>
          </form>
        </DialogPopup>
      </Dialog>
    </div>
  )
}

export default StoryTextEditor

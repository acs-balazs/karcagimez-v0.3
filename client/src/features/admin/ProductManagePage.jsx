import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IconGripVertical, IconPencil, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react'
import { Button } from '@/components/coss/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/coss/empty'
import { Input } from '@/components/coss/input'
import { Sheet, SheetDescription, SheetHeader, SheetPopup, SheetTitle } from '@/components/coss/sheet'
import { Skeleton } from '@/components/coss/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/coss/table'
import ProductForm from './components/ProductForm.jsx'
import { useConfirm } from './components/ConfirmProvider.jsx'
import { SortableItem, SortableList } from './components/SortableDnd.jsx'
import { useProductCrud } from './hooks/useProductCrud.js'
import { notify } from './lib/notify.js'
import { useAuth } from '../../context/useAuth.js'
import { formatPrice, getImageUrl } from '../../services/api.js'

function ProductManagePage() {
  const { token } = useAuth()
  const confirm = useConfirm()
  const { products, loading, error, reload, saveProduct, deleteProduct, reorderProducts } = useProductCrud(token)
  const [params, setParams] = useSearchParams()
  const [editingProduct, setEditingProduct] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(() => params.get('uj') === '1')
  const dirtyRef = useRef(false)
  const savingCloseRef = useRef(false)

  function updateDirty(nextDirty) {
    dirtyRef.current = nextDirty
  }
  const [search, setSearch] = useState('')
  const [columnWidths, setColumnWidths] = useState([])
  const tableWrapperRef = useRef(null)

  const isFiltered = search.trim().length > 0

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return term ? products.filter((product) => product.name.toLowerCase().includes(term)) : products
  }, [products, search])

  function openSheet(product = null) {
    savingCloseRef.current = false
    setEditingProduct(product)
    updateDirty(false)
    setSheetOpen(true)
  }

  async function closeSheet() {
    if (savingCloseRef.current) return
    if (dirtyRef.current && !(await confirm({
      title: 'Elveted a módosításokat?',
      description: 'A nem mentett változtatások elvesznek.',
      confirmLabel: 'Elvetés',
      destructive: true,
    }))) return

    updateDirty(false)
    setSheetOpen(false)
    if (params.has('uj')) setParams({}, { replace: true })
  }

  async function handleSave(values, id) {
    await saveProduct(values, id)
    savingCloseRef.current = true
    updateDirty(false)
    notify.success(id ? 'Termék mentve' : 'Termék létrehozva', values.name)
    setSheetOpen(false)
    if (params.has('uj')) setParams({}, { replace: true })
  }

  async function handleDelete(product) {
    const confirmed = await confirm({
      title: `Törlöd ezt a terméket: ${product.name}?`,
      description: 'A törlés nem vonható vissza.',
      confirmLabel: 'Törlés',
      destructive: true,
    })
    if (!confirmed) return

    try {
      await deleteProduct(product.id)
      notify.success('Termék törölve', product.name)
    } catch (deleteError) {
      notify.error('A törlés nem sikerült', deleteError.message)
    }
  }

  function captureColumnWidths() {
    const rowEl = tableWrapperRef.current?.querySelector('tbody tr')
    if (rowEl) {
      setColumnWidths(Array.from(rowEl.children).map((cell) => cell.getBoundingClientRect().width))
    }
  }

  async function handleReorder(reordered) {
    try {
      await reorderProducts(reordered)
    } catch (reorderError) {
      notify.error('A sorrend mentése nem sikerült', reorderError.message)
    }
  }

  return (
    <section className="min-w-0">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 max-[600px]:mb-5">
        <div>
          <p className="admin-honey mb-2 mt-0 text-[11px] font-semibold uppercase tracking-[0.16em]">Katalógus</p>
          <h1 className="admin-heading admin-page-title m-0 font-serif text-[34px] font-semibold">Termékek</h1>
          <p className="admin-muted mb-0 mt-2 text-sm leading-6">Termékeid adatainak és megjelenési sorrendjének kezelése.</p>
        </div>
        <Button onClick={() => openSheet()}><IconPlus aria-hidden size={16} /> Új termék</Button>
      </div>

      {error && (
        <div className="admin-error mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md p-4 text-sm" role="alert">
          <span>{error}</span>
          <Button onClick={reload} size="sm" variant="outline">Újrapróbálom</Button>
        </div>
      )}

      {!error && (
        <div className="grid gap-3">
          <div className="relative max-w-sm">
            <IconSearch aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
            <Input aria-label="Keresés a termékek között" className="[&_input]:ps-9" onChange={(event) => setSearch(event.target.value)} placeholder="Keresés név szerint…" type="search" value={search} />
          </div>

          <div className="admin-panel overflow-hidden rounded-lg" ref={tableWrapperRef}>
            {loading ? (
              <div className="grid gap-3 p-4">
                {[0, 1, 2].map((row) => <Skeleton className="h-12 w-full" key={row} />)}
              </div>
            ) : visibleProducts.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{products.length === 0 ? 'Még nincs terméked' : 'Nincs találat'}</EmptyTitle>
                  <EmptyDescription>{products.length === 0 ? 'Hozd létre az elsőt az „Új termék” gombbal.' : 'Próbálj másik keresőszót.'}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <SortableList
                disabled={isFiltered}
                items={visibleProducts}
                onDragStart={captureColumnWidths}
                onReorder={handleReorder}
                renderOverlay={(activeProduct) => (
                  <ProductOverlayPreview columnWidths={columnWidths} product={activeProduct} />
                )}
                restrictVertical
              >
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"><span className="sr-only">Sorrend</span></TableHead>
                      <TableHead>Termék</TableHead>
                      <TableHead className="max-sm:hidden">Ár (1 kg)</TableHead>
                      <TableHead className="max-sm:hidden">Ár (500 g)</TableHead>
                      <TableHead className="w-0"><span className="sr-only">Műveletek</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleProducts.map((product) => (
                      <SortableItem disabled={isFiltered} id={product.id} key={product.id}>
                        {({ setNodeRef, style, isDragging, handleProps }) => (
                          <TableRow
                            className={isDragging ? 'opacity-0' : undefined}
                            ref={setNodeRef}
                            style={style}
                          >
                            <ProductRowCells
                              dragDisabled={isFiltered}
                              dragHandleProps={handleProps}
                              onDelete={handleDelete}
                              onEdit={openSheet}
                              product={product}
                            />
                          </TableRow>
                        )}
                      </SortableItem>
                    ))}
                  </TableBody>
                </Table>
              </SortableList>
            )}
          </div>
          {!loading && products.length > 0 && (
            <p className="admin-muted m-0 text-xs">
              {visibleProducts.length} / {products.length} termék
              {isFiltered ? ' · A sorrend módosításához töröld a keresést.' : ' · A sorok bal oldali fogantyújával átrendezheted a megjelenési sorrendet.'}
            </p>
          )}
        </div>
      )}

      <Sheet onOpenChange={(open) => { if (!open) closeSheet() }} open={sheetOpen}>
        <SheetPopup>
          <SheetHeader>
            <SheetTitle>{editingProduct ? 'Termék módosítása' : 'Új termék'}</SheetTitle>
            <SheetDescription>{editingProduct ? editingProduct.name : 'Add meg a termék adatait.'}</SheetDescription>
          </SheetHeader>
          {sheetOpen && (
            <ProductForm
              key={editingProduct?.id || 'new'}
              onCancel={closeSheet}
              onDirtyChange={updateDirty}
              onSave={handleSave}
              product={editingProduct}
              token={token}
            />
          )}
        </SheetPopup>
      </Sheet>
    </section>
  )
}

function ProductRowCells({ product, dragDisabled, dragHandleProps, onEdit, onDelete, columnWidths }) {
  const imageUrl = getImageUrl(product.image)
  const cellStyle = (idx) => (columnWidths?.[idx] ? { width: `${columnWidths[idx]}px` } : undefined)

  return (
    <>
      <TableCell className="w-10 pr-0" style={cellStyle(0)}>
        <button
          aria-label={`${product.name} átrendezése`}
          className={`inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors ${
            dragDisabled
              ? 'cursor-not-allowed opacity-30'
              : 'cursor-grab hover:bg-muted hover:text-foreground active:cursor-grabbing'
          }`}
          disabled={dragDisabled}
          type="button"
          {...dragHandleProps}
        >
          <IconGripVertical aria-hidden size={16} />
        </button>
      </TableCell>
      <TableCell style={cellStyle(1)}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md bg-muted text-muted-foreground text-xs">
            {imageUrl ? <img alt="" className="size-full object-cover" src={imageUrl} /> : 'KM'}
          </div>
          <div className="min-w-0">
            <strong className="block max-w-[28ch] overflow-hidden text-ellipsis whitespace-nowrap font-medium">{product.name}</strong>
            <span className="text-muted-foreground text-xs sm:hidden">
              1 kg: {formatPrice(product.price1kg)} · 500 g: {formatPrice(product.price500g)}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell className="max-sm:hidden tabular-nums" style={cellStyle(2)}>{formatPrice(product.price1kg)}</TableCell>
      <TableCell className="max-sm:hidden tabular-nums" style={cellStyle(3)}>{formatPrice(product.price500g)}</TableCell>
      <TableCell style={cellStyle(4)}>
        <div className="flex justify-end gap-1">
          <Button aria-label={`${product.name} szerkesztése`} onClick={() => onEdit?.(product)} size="icon-sm" variant="ghost"><IconPencil aria-hidden size={16} /></Button>
          <Button aria-label={`${product.name} törlése`} onClick={() => onDelete?.(product)} size="icon-sm" variant="ghost"><IconTrash aria-hidden className="text-destructive-foreground" size={16} /></Button>
        </div>
      </TableCell>
    </>
  )
}

function ProductOverlayPreview({ product, columnWidths }) {
  return (
    <div className="admin-panel overflow-hidden rounded-lg border border-primary/40 shadow-xl">
      <Table>
        <TableBody>
          <TableRow className="border-0 hover:bg-transparent">
            <ProductRowCells
              columnWidths={columnWidths}
              dragDisabled={false}
              product={product}
            />
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

export default ProductManagePage

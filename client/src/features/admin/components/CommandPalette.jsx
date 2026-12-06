import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconBook2, IconExternalLink, IconPackages, IconPlus } from '@tabler/icons-react'
import {
  CommandCollection,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPanel,
  Command,
} from '@/components/coss/command'

export default function CommandPalette({ initialOpen = false }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(initialOpen)

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((current) => !current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const groups = useMemo(() => [
    {
      value: 'Ugrás',
      items: [
        { id: 'products', label: 'Termékek', icon: IconPackages, run: () => navigate('/admin/products') },
        { id: 'story', label: 'Történet', icon: IconBook2, run: () => navigate('/admin/story') },
        { id: 'shop', label: 'Webáruház megnyitása', icon: IconExternalLink, run: () => navigate('/') },
      ],
    },
    {
      value: 'Gyors műveletek',
      items: [
        { id: 'new-product', label: 'Új termék', icon: IconPlus, run: () => navigate('/admin/products?uj=1') },
        { id: 'new-year', label: 'Új év a történetben', icon: IconPlus, run: () => navigate('/admin/story?uj-ev=1') },
      ],
    },
  ], [navigate])

  return (
    <CommandDialog onOpenChange={setOpen} open={open}>
      <CommandDialogPopup>
        <Command items={groups} itemToStringValue={(item) => item.label}>
          <CommandInput placeholder="Keress oldalt vagy műveletet…" />
          <CommandPanel>
            <CommandEmpty>Nincs találat.</CommandEmpty>
            <CommandList>
              {(group) => (
                <CommandGroup items={group.items} key={group.value}>
                  <CommandGroupLabel>{group.value}</CommandGroupLabel>
                  <CommandCollection>
                    {(item) => (
                      <CommandItem key={item.id} onClick={() => { setOpen(false); item.run() }} value={item}>
                        <item.icon aria-hidden size={16} />
                        <span className="flex-1">{item.label}</span>
                      </CommandItem>
                    )}
                  </CommandCollection>
                </CommandGroup>
              )}
            </CommandList>
          </CommandPanel>
        </Command>
      </CommandDialogPopup>
    </CommandDialog>
  )
}

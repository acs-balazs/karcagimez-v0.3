import { NavLink } from 'react-router-dom'
import { IconBook2, IconLogout2, IconPackages } from '@tabler/icons-react'

function AdminSidebar({ onLogout }) {
  return (
    <aside className="admin-nav flex flex-col gap-1 self-start rounded-lg p-2 max-[820px]:flex-row max-[820px]:items-center">
      <strong className="admin-faint mb-1 px-2 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] max-[820px]:hidden">Tartalom</strong>
      <NavLink className="admin-nav-link flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium no-underline max-[820px]:shrink-0 max-[820px]:px-3 max-[380px]:px-2 max-[380px]:text-xs" to="/admin/products">
        <IconPackages aria-hidden size={18} /> Termékek
      </NavLink>
      <NavLink className="admin-nav-link flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium no-underline max-[820px]:shrink-0 max-[820px]:px-3 max-[380px]:px-2 max-[380px]:text-xs" to="/admin/story">
        <IconBook2 aria-hidden size={18} /> Történet
      </NavLink>
      <div className="mt-3 border-t border-[var(--admin-line)] pt-3 max-[820px]:ml-auto max-[820px]:mt-0 max-[820px]:border-0 max-[820px]:pt-0">
        <button className="admin-button-quiet flex min-h-9 items-center gap-2 rounded-md px-3 text-xs font-medium max-[380px]:px-2" onClick={onLogout} type="button">
          <IconLogout2 aria-hidden size={16} /> Kilépés
        </button>
      </div>
    </aside>
  )
}

export default AdminSidebar

import { createClient } from '@/lib/supabase/server'
import { logoutAction } from '@/app/(auth)/login/actions'
import { Button } from '@/components/ui/button'
import { Bell, LogOut, User } from 'lucide-react'

interface HeaderProps {
  title: string
  subtitle?: string
}

export async function Header({ title, subtitle }: HeaderProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <header className="flex items-center justify-between px-8 py-4 bg-white border-b border-slate-200">
      {/* Page title */}
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        {/* Notifications placeholder */}
        <Button variant="ghost" size="icon" className="text-slate-500 relative">
          <Bell className="w-4 h-4" />
        </Button>

        {/* User */}
        <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100">
            <User className="w-4 h-4 text-slate-500" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-slate-700 leading-tight">
              {user?.email?.split('@')[0] ?? 'User'}
            </p>
            <p className="text-xs text-slate-400 leading-tight">
              {user?.email ?? ''}
            </p>
          </div>
          <form action={logoutAction} className="ml-2">
            <Button variant="ghost" size="icon" type="submit" className="text-slate-400 hover:text-red-500">
              <LogOut className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </header>
  )
}

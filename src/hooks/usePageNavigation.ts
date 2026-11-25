import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const titles: Record<string, string> = {
  '/': 'Form & Field | Everyday essentials',
  '/products': 'Shop all | Form & Field',
  '/checkout': 'Checkout | Form & Field',
  '/order-confirmation': 'Order confirmation | Form & Field',
}

export function usePageNavigation() {
  const { pathname, search } = useLocation()
  const focusSearch = pathname === '/products' && new URLSearchParams(search).has('search')

  useEffect(() => {
    const main = document.getElementById('main-content')
    const title = main?.querySelector('h1')?.textContent
    document.title = titles[pathname] ?? (title ? `${title} | Form & Field` : 'Form & Field')
    window.scrollTo(0, 0)
    if (focusSearch) document.getElementById('catalog-search')?.focus({ preventScroll: true })
    else main?.focus({ preventScroll: true })
  }, [pathname, focusSearch])
}

import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { CreateProductRequest } from '../../api/adminProducts'
import type { Product } from '../../types/product'
import { categories } from '../../data/categories'
import { imageUploadError, isImageUrl, uploadProductImage, validateProductImage } from '../../api/adminImages'
import { getStoredToken } from '../../api/client'
import { ProductImageFields } from './ProductImageFields'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

export function stockQuantity(value: string): number | undefined {
  const quantity = Number(value)
  return /^\d+$/.test(value) && Number.isInteger(quantity) && quantity <= 2147483647 ? quantity : undefined
}

export function ProductForm({ product, busy, disabled, onSave }: {
  product?: Product
  busy?: boolean
  disabled?: boolean
  onSave?: (request: CreateProductRequest, initialStock?: number) => Promise<void>
}) {
  const [image, setImage] = useState(product?.imageUrl ?? '')
  const [error, setError] = useState('')

  const [mode, setMode] = useState<'url' | 'upload'>(product?.imageUrl ? 'url' : 'upload')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [phase, setPhase] = useState<'uploading' | 'saving'>()
  const pending = useRef<AbortController | undefined>(undefined)
  const uploaded = useRef<{ file: File; url: string } | undefined>(undefined)
  const locked = Boolean(busy || disabled || phase)
  useEffect(() => () => pending.current?.abort(), [])

  function selectFile(next: File | null) {
    if (locked || pending.current) return
    const invalid = next ? validateProductImage(next) : undefined
    setFileError(invalid ?? '')
    setFile(invalid ? null : next)
    uploaded.current = undefined
    setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!onSave || locked || pending.current) return
    const data = new FormData(event.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    const sku = field('sku')
    const name = field('name')
    const price = field('price')
    const currency = field('currency').toUpperCase()
    const categoryId = field('category')
    let imageUrl = image.trim()
    const selected = mode === 'upload' ? file : null
    const stock = field('stock')
    const initialStock = stockQuantity(stock)

    if (!sku || sku.length > 64 || !name || name.length > 255) return setError('Enter a valid SKU and product name.')
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(price)) return setError('Enter a price from 0 to 9,999,999,999.99 with up to two decimal places.')
    if (!/^[A-Z]{3}$/.test(currency)) return setError('Enter a three-letter currency code.')
    if (categoryId.length > 64) return setError('Category IDs can contain up to 64 characters.')
    if (!selected && imageUrl && !isImageUrl(imageUrl)) return setError('Enter an HTTP or HTTPS image URL.')
    if (stock && initialStock === undefined) return setError('Initial stock must be a whole number from 0 to 2,147,483,647.')
    if (mode === 'upload' && fileError) return
    setError('')
    const controller = new AbortController()
    const token = getStoredToken()
    pending.current = controller
    try {
      if (selected) {
        const cached = uploaded.current
        if (cached?.file === selected) imageUrl = cached.url
        else {
          setPhase('uploading')
          const result = await uploadProductImage(selected, controller.signal)
          if (controller.signal.aborted) return
          uploaded.current = { file: selected, url: result.imageUrl }
          imageUrl = result.imageUrl
        }
      }
      if (controller.signal.aborted || getStoredToken() !== token) return
      setPhase('saving')
      await onSave({ sku, name, price: Number(price), currency, categoryId: categoryId || (product ? null : undefined),
        description: field('description') || (product ? null : undefined), imageUrl: imageUrl || (product ? null : undefined),
        isFeatured: data.has('featured') }, initialStock)
    } catch (failure) {
      if (!controller.signal.aborted) setError(imageUploadError(failure))
    } finally {
      pending.current = undefined
      if (!controller.signal.aborted) setPhase(undefined)
    }
  }

  return <form onSubmit={submit} className="portal-fields">
    <fieldset disabled={locked} className="portal-panel portal-tile portal-form-grid min-w-0">
      <legend className="font-bold px-2">Product details</legend>
      <Input id="product-sku" name="sku" label="SKU" required maxLength={64} defaultValue={product?.sku} />
      <Input id="product-name" name="name" label="Name" required maxLength={255} defaultValue={product?.name} />
      <label className="col-span-full text-sm font-bold">Description
        <textarea name="description" className="field mt-1" rows={4} defaultValue={product?.description} />
      </label>
      <Input id="product-price" name="price" label="Price" inputMode="decimal" required defaultValue={product?.price} />
      <Input id="product-currency" name="currency" label="Currency" required maxLength={3} defaultValue={product?.currency ?? 'MAD'} />
      <Input id="product-category" name="category" label="Category ID" list="product-categories" maxLength={64} defaultValue={product?.categoryId} />
      <datalist id="product-categories">{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</datalist>
      <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={product?.featured} /> Featured</label>
    </fieldset>
    <fieldset disabled={locked} className="portal-panel portal-tile portal-fields min-w-0">
      <legend className="font-bold px-2">Image and inventory</legend>
      <ProductImageFields mode={mode} onMode={next => { setMode(next); setError('') }}
        url={image} onUrl={setImage} file={file} onFile={selectFile} fileError={fileError} disabled={locked} />
      {!product && <Input id="product-stock" name="stock" label="Initial stock (optional)" type="number" min={0} max={2147483647} step={1} />}
    </fieldset>
    {phase && <p role="status">{phase === 'uploading' ? 'Uploading image…' : 'Saving product…'}</p>}
    {error && <p role="alert" className="text-danger">{error}</p>}
    <Button className="justify-self-start" type="submit" disabled={locked}>{phase === 'uploading' ? 'Uploading image…' : busy || phase ? 'Saving…' : product ? 'Save changes' : 'Create draft'}</Button>
  </form>
}


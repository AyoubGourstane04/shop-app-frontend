import { useEffect, useRef, useState } from 'react'
import { isImageUrl } from '../../api/adminImages'
import { ProductImage } from '../catalog/ProductImage'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

export function ProductImageFields({ mode, onMode, url, onUrl, file, onFile, fileError, disabled }: {
  mode: 'url' | 'upload'
  onMode: (mode: 'url' | 'upload') => void
  url: string
  onUrl: (url: string) => void
  file: File | null
  onFile: (file: File | null) => void
  fileError: string
  disabled: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ file: File; url: string }>()
  useEffect(() => {
    if (mode !== 'upload' || !file) return
    const objectUrl = URL.createObjectURL(file)
    setPreview({ file, url: objectUrl })
    return () => URL.revokeObjectURL(objectUrl)
  }, [file, mode])

  return <>
    <fieldset className="flex flex-wrap gap-4">
      <legend className="font-bold mb-2">Image source</legend>
      <label><input type="radio" name="image-source" checked={mode === 'upload'} onChange={() => onMode('upload')} /> Upload an image</label>
      <label><input type="radio" name="image-source" checked={mode === 'url'} onChange={() => onMode('url')} /> Use an image URL</label>
    </fieldset>
    {mode === 'url' ? <Input id="product-image" type="url" label="Image URL" value={url} onChange={event => onUrl(event.target.value)} /> :
      <div className="grid gap-2 rounded border border-dashed p-3" onDragOver={event => event.preventDefault()} onDrop={event => {
        event.preventDefault()
        if (!disabled && event.dataTransfer.files[0]) onFile(event.dataTransfer.files[0])
      }}>
        <label htmlFor="product-image-file" className="font-bold">Product image file</label>
        <input ref={input} id="product-image-file" type="file" accept="image/jpeg,image/png,image/webp"
          aria-describedby={fileError ? 'product-image-hint product-image-error' : 'product-image-hint'}
          aria-invalid={fileError ? true : undefined} className="w-full min-w-0 text-sm" onChange={event => {
            if (event.target.files?.[0]) onFile(event.target.files[0])
            event.target.value = ''
          }} />
        <p id="product-image-hint" className="text-muted text-sm">Choose or drop a JPEG, PNG or WebP image up to 5 MiB.</p>
        {file && <p className="break-all text-sm">{file.name} · {(file.size / 1024).toFixed(1)} KiB</p>}
        {fileError && <p id="product-image-error" role="alert" className="text-danger">{fileError}</p>}
        {(file || fileError) && <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => input.current?.click()}>Replace file</Button>
          <Button variant="secondary" onClick={() => onFile(null)}>Remove file</Button>
        </div>}
      </div>}
    <ProductImage src={mode === 'upload' && file && preview?.file === file ? preview.url : isImageUrl(url.trim()) ? url.trim() : ''}
      alt="Product preview" className="aspect-square w-28 rounded object-cover" />
    {url && <Button className="justify-self-start" variant="secondary" onClick={() => onUrl('')}>Clear image URL</Button>}
  </>
}

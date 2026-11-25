import { ProductImage } from './ProductImage'

interface ProductGalleryProps {
  name: string
  images: string[]
  active: number
  onSelect: (index: number) => void
}

export function ProductGallery({ name, images, active, onSelect }: ProductGalleryProps) {
  return <div>
    <div className="product-photo gallery-main"><ProductImage src={images[active]} alt={active === 0 ? name : `${name}, alternate view ${active}`} eager /></div>
    {images.length > 1 && <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label="Product images">
      {images.map((image, index) => <button type="button" key={image} aria-pressed={active === index} aria-label={`View image ${index + 1} of ${name}`} className="gallery-thumb" onClick={() => onSelect(index)}>
        <ProductImage src={image} alt="" />
      </button>)}
    </div>}
  </div>
}

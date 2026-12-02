import fallback from '../../assets/product-fallback.svg'

interface ProductImageProps {
  src: string
  alt: string
  className?: string
  eager?: boolean
}

export function ProductImage({ src, alt, className = '', eager }: ProductImageProps) {
  return <img key={src} src={src || fallback} alt={alt} className={className} loading={eager ? 'eager' : 'lazy'} decoding="async"
    onError={({ currentTarget }) => {
      if (currentTarget.getAttribute('src') !== fallback) currentTarget.src = fallback
    }} />
}

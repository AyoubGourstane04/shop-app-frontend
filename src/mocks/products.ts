import type { Product } from '../types/product'
import { storeCurrency } from '../utils/formatCurrency'

export const unsplash = (id: string, width = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=85`

export const products: Product[] = [
  { id: 'everyday-tee', sku: 'FF-101', name: 'The Everyday Tee', categoryId: 'tops', price: 38, stock: 18, featured: true, imageUrl: unsplash('1521572163474-6864f9cf17ab'), images: [unsplash('1583743814966-8936f5b7be1a')], description: 'A soft cotton crewneck with a relaxed shoulder and an easy straight hem. Wear it tucked under tailoring or loose over denim.' },
  { id: 'field-jacket', sku: 'FF-201', name: 'The Field Jacket', categoryId: 'layers', price: 128, stock: 3, featured: true, imageUrl: unsplash('1551028719-00167b16eac5'), description: 'A structured everyday layer with an easy fit through the body. Roomy enough for a light knit underneath.' },
  { id: 'straight-jean', sku: 'FF-301', name: 'The Straight Jean', categoryId: 'bottoms', price: 94, stock: 12, featured: true, imageUrl: unsplash('1542272604-787c3835535d'), description: 'Classic straight-leg denim with a mid-rise waist and a lived-in wash. The rigid cotton softens with wear.' },
  { id: 'day-tote', sku: 'FF-401', name: 'The Day Tote', categoryId: 'accessories', price: 68, stock: 14, featured: true, imageUrl: unsplash('1544816155-12df9643f363'), description: 'A roomy carryall with a comfortable handle drop and space for the things you take everywhere.' },
  { id: 'studio-shirt', sku: 'FF-102', name: 'The Studio Shirt', categoryId: 'tops', price: 72, stock: 8, imageUrl: unsplash('1598033129183-c4f50c736f10'), description: 'A crisp button-through shirt with a curved hem and generous sleeves you can roll back.' },
  { id: 'soft-knit', sku: 'FF-202', name: 'The Soft Knit', categoryId: 'layers', price: 89, stock: 7, imageUrl: unsplash('1576566588028-4147f3842f27'), description: 'An easy midweight knit with soft edges and a comfortable neckline for days between seasons.' },
  { id: 'weekend-denim', sku: 'FF-302', name: 'The Weekend Denim', categoryId: 'bottoms', price: 98, stock: 6, imageUrl: unsplash('1582418702059-97ebafb35d09'), description: 'Relaxed through the leg with an easy rise and a washed finish. Built for slow mornings and long afternoons.' },
  { id: 'city-bag', sku: 'FF-402', name: 'The City Bag', categoryId: 'accessories', price: 112, stock: 0, imageUrl: unsplash('1584917865442-de89df76afd3'), description: 'A compact bag with a structured shape and enough room for a phone, wallet, and keys.' },
  { id: 'ribbed-top', sku: 'FF-103', name: 'The Ribbed Top', categoryId: 'tops', price: 44, stock: 10, imageUrl: unsplash('1503342217505-b0a15ec3261c'), description: 'A close-fitting top in a soft stretch fabric. A comfortable first layer with a clean neckline.' },
  { id: 'transit-coat', sku: 'FF-203', name: 'The Transit Coat', categoryId: 'layers', price: 158, stock: 2, imageUrl: unsplash('1539533018447-63fcce2678e3'), description: 'A longline layer with a generous silhouette and practical pockets. Cut for easy movement over winter layers.' },
  { id: 'relaxed-trouser', sku: 'FF-303', name: 'The Relaxed Trouser', categoryId: 'bottoms', price: 86, stock: 10, imageUrl: unsplash('1473966968600-fa801b869a1a'), description: 'A gently tapered trouser with an easy fit and a clean front. Designed to work with both sneakers and loafers.' },
  { id: 'weekend-pack', sku: 'FF-403', name: 'The Weekend Pack', categoryId: 'accessories', price: 76, stock: 9, imageUrl: unsplash('1553062407-98eeb64c6a62'), description: 'A practical everyday pack with adjustable straps and space for a light layer and your daily essentials.' },
].map(product => ({ ...product, currency: storeCurrency, status: 'PUBLISHED' }))

export const publishedProducts = products.filter(product => product.status === 'PUBLISHED')

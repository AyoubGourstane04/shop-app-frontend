import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let request
let catalogApi
let ordersApi
let payOrder
let adminOrdersApi
let adminReportingApi
let authApi
let inventoryApi
let adminProductsApi
let recovery
const tokenKey = 'form-field-auth-token'
const local = new Map()
const session = new Map()
const storage = map => ({
  getItem: key => map.get(key) ?? null,
  setItem: (key, value) => map.set(key, value),
  removeItem: key => map.delete(key),
})

before(async () => {
  globalThis.localStorage = storage(local)
  globalThis.sessionStorage = storage(session)
  globalThis.window = new EventTarget()
  window.location = { hostname: 'localhost' }
  process.env.VITE_LOCAL_PAYMENT_ENABLED = 'true'
  server = await createServer({ server: { middlewareMode: true, hmr: false }, logLevel: 'error' })
  ;[
    { request }, { catalogApi }, { ordersApi, payOrder }, { inventoryApi }, { adminProductsApi }, recovery, { adminOrdersApi }, { adminReportingApi }, { authApi },
  ] = await Promise.all([
    '/src/api/client.ts', '/src/api/catalog.ts', '/src/api/orders.ts', '/src/api/inventory.ts',
    '/src/api/adminProducts.ts', '/src/utils/checkoutRecovery.ts', '/src/api/adminOrders.ts', '/src/api/adminReporting.ts', '/src/api/auth.ts',
  ].map(path => server.ssrLoadModule(path)))
})

after(async () => {
  await server?.close()
  delete globalThis.localStorage
  delete globalThis.sessionStorage
  delete globalThis.window
  delete process.env.VITE_LOCAL_PAYMENT_ENABLED
})

function withFetch(mock, run) {
  const original = globalThis.fetch
  globalThis.fetch = mock
  return Promise.resolve().then(run).finally(() => { globalThis.fetch = original; local.clear() })
}

const productDto = {
  id: 'p-1', sku: 'FF-1', name: 'Field Shirt', description: null, price: '100.25',
  currency: 'MAD', status: 'PUBLISHED', categoryId: null, imageUrl: null,
  isFeatured: true, createdAt: '2026-11-20T00:00:00Z',
}

test('catalog follows every page and maps optional fields and numeric strings', () => {
  const pages = []
  return withFetch(async url => {
    const page = new URL(url, 'https://example.test').searchParams.get('page')
    pages.push(page)
    return Response.json({ totalPages: 2, content: [{ ...productDto, id: `p-${page}` }] })
  }, async () => {
    const products = await catalogApi.getAllProducts()
    assert.deepEqual(pages, ['0', '1'])
    assert.equal(products.length, 2)
    assert.equal(products[0].price, 100.25)
    assert.equal(products[0].imageUrl, '')
    assert.equal(products[0].categoryId, '')
    assert.equal(products[0].featured, true)
  })
})

test('checkout retries use the supplied key and exact request, with server-derived identity', () => {
  const attempts = []
  const payload = {
    currency: 'MAD',
    items: [{ productId: 'p-1', quantity: 1 }],
    shipping: { firstName: 'Test', lastName: 'Customer', email: 'test@example.test', phone: '0123456789',
      address: '1 Test Street', city: 'Rabat', postalCode: '10000', country: 'Morocco' },
  }
  const orderDto = {
    id: 'order-1', orderNumber: 'FF-01', customerId: 'user-1', status: 'PENDING', currency: 'MAD',
    totalAmount: '100.25', items: [{ productId: 'p-1', productName: 'Field Shirt', unitPrice: '100.25', quantity: 1 }],
    createdAt: '2026-11-20T00:00:00Z',
  }
  local.set(tokenKey, 'stub-jwt')
  return withFetch(async (url, init) => {
    assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer stub-jwt')
    if (url === '/api/v1/orders/my-orders') return Response.json([{ ...orderDto, status: 'PAID' }])
    assert.equal(url, '/api/v1/orders/checkout')
    assert.equal(init.method, 'POST')
    attempts.push({ key: new Headers(init.headers).get('Idempotency-Key'), payload: JSON.parse(init.body) })
    if (attempts.length === 1) throw new TypeError('Lost response')
    return Response.json(orderDto, { status: 201 })
  }, async () => {
    await assert.rejects(ordersApi.checkout(payload, 'checkout-key', 'stub-jwt'), { status: 0 })
    assert.equal(attempts.length, 1)
    const order = await ordersApi.checkout(payload, 'checkout-key', 'stub-jwt')
    assert.deepEqual(attempts, [{ key: 'checkout-key', payload }, { key: 'checkout-key', payload }])
    assert.equal(order.order.items[0].unitPrice, 100.25)
    assert.equal((await ordersApi.getMyOrders())[0].status, 'PAID')
  })
})

test('inventory preserves confirmed zero and accepts empty initialization responses', () => withFetch(async (url, init) => {
  if (url.endsWith('/batch-check')) return Response.json({ 'p-1': 0 })
  if (url.includes('/initialize')) {
    assert.equal(url, '/api/v1/inventory/p-1/initialize?quantity=0')
    assert.equal(init.body, undefined)
    return new Response(null, { status: 201, headers: { 'Content-Length': '0' } })
  }
  return Response.json({ title: 'Not Found', detail: 'No inventory record for product p-1' }, { status: 404 })
}, async () => {
  const stock = await inventoryApi.getBatchStock(['p-1', 'p-2'])
  assert.equal(stock['p-1'], 0)
  assert.equal(stock['p-2'], undefined)
  assert.equal(await inventoryApi.getRecord('p-1'), null)
  await inventoryApi.initialize('p-1', 0)
}))

test('draft creation sends only product fields and preserves backend validation errors', () => {
  local.set(tokenKey, 'admin-jwt')
  const payload = { sku: 'FF-1', name: 'Field Shirt', price: 100.25, currency: 'MAD', isFeatured: true }
  return withFetch(async (url, init) => {
    assert.equal(url, '/api/v1/products')
    assert.deepEqual(JSON.parse(init.body), payload)
    assert.ok(new Headers(init.headers).get('X-Correlation-Id'))
    return Response.json({ title: 'Conflict', detail: 'SKU already exists' }, { status: 409 })
  }, async () => {
    await assert.rejects(adminProductsApi.create(payload), { status: 409, message: 'SKU already exists' })
  })
})

test('malformed server prices produce an error', () => withFetch(
  async () => Response.json({ ...productDto, price: '' }),
  async () => assert.rejects(catalogApi.getProductById('p-1'), /invalid amount/),
))

test('empty API response resolves and recovery markers are partitioned by identity', () => withFetch(
  async () => new Response(null, { status: 204 }),
  async () => {
    await request('/api/v1/example')
    recovery.markRecovery('account-A', 'FF-01')
    assert.equal(recovery.readRecovery('account-A'), 'FF-01')
    assert.equal(recovery.readRecovery('account-B'), null)
    recovery.markRecovery('guest')
    assert.equal(recovery.readRecovery('guest'), '')
    recovery.clearRecovery('account-A')
    recovery.clearRecovery('guest')
    assert.equal(session.size, 0)
  },
))

test('guest checkout replays the exact UUID v4 key and body to recover a fresh guest token', () => {
  const key = crypto.randomUUID()
  const payload = { currency: 'MAD', items: [{ productId: 'p-1', quantity: 1 }], shipping: {} }
  const attempts = []
  local.set(tokenKey, 'unrelated-jwt')
  return withFetch(async (_, init) => {
    assert.equal(init.headers.has('Authorization'), false)
    const sentKey = init.headers.get('Idempotency-Key')
    assert.match(sentKey, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
    attempts.push([sentKey, init.body])
    if (attempts.length === 1) throw new TypeError('Lost response')
    return Response.json({ id: 'order-1', totalAmount: 100, items: [] }, {
      status: 201, headers: { 'X-Guest-Checkout-Token': 'signed-proof' },
    })
  }, async () => {
    await assert.rejects(ordersApi.checkout(payload, key, null), { status: 0 })
    const recovered = await ordersApi.checkout(payload, key, null)
    assert.deepEqual(attempts, [[key, JSON.stringify(payload)], [key, JSON.stringify(payload)]])
    assert.equal(recovered.order.id, 'order-1')
    assert.equal(recovered.guestToken, 'signed-proof')
    assert.equal(session.size, 0)
  })
})

test('payment uses exactly one owner credential and preserves the same key and method on replay', () => {
  const seen = []
  local.set(tokenKey, 'unrelated-jwt')
  return withFetch(async (url, init) => {
    seen.push([url, init.headers.get('Authorization'), init.headers.get('X-Guest-Checkout-Token'),
      init.headers.get('Idempotency-Key'), JSON.parse(init.body)])
    if (seen.length === 1) return Response.json({ title: 'Unavailable' }, { status: 503 })
    return Response.json({ orderId: 'order-1', amount: '100.00', status: 'SUCCESS' })
  }, async () => {
    await assert.rejects(payOrder('order-1', 'CARD', 'stable-key', { kind: 'guest', token: 'initial-proof' }), { status: 503 })
    await payOrder('order-1', 'CARD', 'stable-key', { kind: 'guest', token: 'renewed-proof' })
    await payOrder('order-2', 'CARD', 'other-key', { kind: 'customer', jwt: 'owner-jwt' })
    assert.deepEqual(seen, [
      ['/api/v1/payments/order-1', null, 'initial-proof', 'stable-key', { paymentMethod: 'CARD' }],
      ['/api/v1/payments/order-1', null, 'renewed-proof', 'stable-key', { paymentMethod: 'CARD' }],
      ['/api/v1/payments/order-2', 'Bearer owner-jwt', null, 'other-key', { paymentMethod: 'CARD' }],
    ])
  })
})

test('401 on authenticated checkout never falls back to guest or silently retries', () => {
  let requests = 0
  return withFetch(async (_, init) => {
    requests++
    assert.equal(init.headers.get('Authorization'), 'Bearer expired-jwt')
    return Response.json({ title: 'Unauthorized' }, { status: 401 })
  }, async () => {
    await assert.rejects(ordersApi.checkout({}, crypto.randomUUID(), 'expired-jwt'), { status: 401 })
    assert.equal(requests, 1)
    await assert.rejects(ordersApi.checkout({}, crypto.randomUUID(), ''), { status: 401 })
    assert.equal(requests, 1)
  })
})

test('admin product list uses approved query names and omits empty filters', () => {
  const urls = []
  local.set(tokenKey, 'admin-jwt')
  return withFetch(async (url, init) => {
    assert.equal(init.headers.get('Authorization'), 'Bearer admin-jwt')
    urls.push(url)
    return Response.json({ content: [{ ...productDto, status: 'ARCHIVED' }], totalPages: 2 })
  }, async () => {
    await adminProductsApi.list({ query: ' ', category: '' })
    const page = await adminProductsApi.list({ page: 1, query: ' wool ', category: 'tops', status: 'ARCHIVED', sort: 'price-desc' })
    assert.equal(page.content[0].status, 'ARCHIVED')
    assert.equal(page.totalPages, 2)
    assert.deepEqual(urls, [
      '/api/v1/admin/products?page=0&size=20',
      '/api/v1/admin/products?page=1&size=20&query=wool&category=tops&status=ARCHIVED&sort=price-desc',
    ])
  })
})

test('admin detail, complete update and lifecycle use protected product paths', () => {
  const requests = []
  const write = { sku: 'FF-1', name: 'Field Shirt', price: 100.25, currency: 'MAD',
    description: null, imageUrl: null, categoryId: null, isFeatured: false }
  local.set(tokenKey, 'admin-jwt')
  return withFetch(async (url, init) => {
    assert.equal(init.headers.get('Authorization'), 'Bearer admin-jwt')
    const body = init.body && JSON.parse(init.body)
    requests.push([url, init.method, body])
    return Response.json({ ...productDto, status: body?.status ?? 'DRAFT' })
  }, async () => {
    assert.equal((await adminProductsApi.detail('p-1')).status, 'DRAFT')
    await adminProductsApi.update('p-1', write)
    assert.equal((await adminProductsApi.updateStatus('p-1', 'PUBLISHED')).status, 'PUBLISHED')
    assert.deepEqual(requests, [
      ['/api/v1/admin/products/p-1', 'GET', undefined],
      ['/api/v1/admin/products/p-1', 'PUT', write],
      ['/api/v1/admin/products/p-1/status', 'PATCH', { status: 'PUBLISHED' }],
    ])
  })
})

test('stock adjustment repeats the same ADMIN request and can refresh beyond the replay snapshot', () => {
  const key = crypto.randomUUID()
  const payload = { delta: -3, reason: 'Damaged stock' }
  const sent = []
  return withFetch(async (url, init) => {
    if (init.method === 'GET') {
      assert.equal(url, '/api/v1/inventory/p-1')
      return Response.json({ productId: 'inventory-row-id', availableQuantity: 24, reservedQuantity: 5 })
    }
    assert.equal(url, '/api/v1/admin/inventory/p-1/adjust')
    assert.equal(init.method, 'POST')
    assert.equal(init.headers.get('Authorization'), 'Bearer admin-jwt')
    assert.equal(init.headers.get('Content-Type'), 'application/json')
    sent.push([init.headers.get('Idempotency-Key'), init.body])
    if (sent.length === 1) throw new TypeError('Lost response')
    return Response.json({ productId: 'p-1', availableQuantity: 27, reservedQuantity: 5 })
  }, async () => {
    await assert.rejects(inventoryApi.adjust('p-1', payload, key, 'admin-jwt'), { status: 0 })
    assert.equal(sent.length, 1)
    const replay = await inventoryApi.adjust('p-1', payload, key, 'admin-jwt')
    assert.deepEqual(sent, [[key, JSON.stringify(payload)], [key, JSON.stringify(payload)]])
    const current = await inventoryApi.getRecord('p-1')
    assert.equal(replay.availableQuantity, 27)
    assert.equal(current.productId, 'p-1')
    assert.equal(current.availableQuantity, 24)
    assert.equal(current.reservedQuantity, 5)
  })
})

test('order detail and cancellation send only the original owner credential', () => {
  const sent = []
  local.set(tokenKey, 'unrelated-jwt')
  return withFetch(async (url, init) => {
    sent.push([url, init.method, init.headers.get('Authorization'), init.headers.get('X-Guest-Checkout-Token'), init.body])
    return Response.json({ id: 'o-1', items: [], totalAmount: '20.00', guest: true, payment: null })
  }, async () => {
    const guest = { kind: 'guest', token: 'guest-proof' }
    const detail = await ordersApi.detail('o-1', guest)
    assert.equal(detail.payment, null)
    assert.equal(detail.totalAmount, 20)
    await ordersApi.cancel('o-1', guest)
    await ordersApi.detail('o-1', { kind: 'customer', jwt: 'owner-jwt' })
    assert.deepEqual(sent, [
      ['/api/v1/orders/o-1', 'GET', null, 'guest-proof', undefined],
      ['/api/v1/orders/o-1/cancel', 'POST', null, 'guest-proof', undefined],
      ['/api/v1/orders/o-1', 'GET', 'Bearer owner-jwt', null, undefined],
    ])
  })
})

test('admin order list and detail use ADMIN request headers and approved routes', () => {
  const urls = []
  const dto = { id: 'o-1', items: [], totalAmount: '20.00', guest: false, customer: null }
  local.set(tokenKey, 'admin-jwt')
  return withFetch(async (url, init) => {
    assert.equal(init.method, 'GET')
    assert.equal(init.headers.get('Authorization'), 'Bearer admin-jwt')
    urls.push(url)
    return Response.json(url.includes('?') ? { content: [dto], totalPages: 2 } : { ...dto, shipping: null, payment: null })
  }, async () => {
    assert.equal((await adminOrdersApi.list(0, '')).content[0].totalAmount, 20)
    await adminOrdersApi.list(1, ' reference ', 'PAID')
    assert.equal((await adminOrdersApi.detail('o-1')).payment, null)
    assert.deepEqual(urls, ['/api/v1/admin/orders?page=0&size=20',
      '/api/v1/admin/orders?page=1&size=20&query=reference&status=PAID', '/api/v1/admin/orders/o-1'])
  })
})

test('dashboard uses server counts and keeps revenue separated by currency', () => {
  local.set(tokenKey, 'admin-jwt')
  let requests = 0
  return withFetch(async (url, init) => {
    assert.equal(url, '/api/v1/admin/dashboard')
    assert.equal(init.headers.get('Authorization'), 'Bearer admin-jwt')
    return Response.json({
      products: { total: 24, published: 18, draft: 4, archived: 2 },
      inventory: { lowStock: 5, soldOut: 2 },
      orders: { pending: 6, confirmed: 0, paid: 32, cancelled: 4 },
      paidRevenue: requests++ ? [] : [{ currency: 'MAD', amount: '12450.00' }, { currency: 'USD', amount: 42 }],
    })
  }, async () => {
    const result = await adminReportingApi.dashboard()
    assert.equal(result.inventory.lowStock, 5)
    assert.equal(result.orders.confirmed, 0)
    assert.deepEqual(result.paidRevenue, [{ currency: 'MAD', amount: 12450 }, { currency: 'USD', amount: 42 }])
    assert.deepEqual((await adminReportingApi.dashboard()).paidRevenue, [])
  })
})

test('payment monitoring pages and looks up by payment UUID without retaining credentials', () => {
  local.set(tokenKey, 'admin-jwt')
  const urls = []
  return withFetch(async (url, init) => {
    assert.equal(init.method, 'GET')
    assert.equal(init.headers.get('Authorization'), 'Bearer admin-jwt')
    urls.push(url)
    const dto = { id: 'payment-1', orderId: 'order-2', orderNumber: null, amount: '29.99',
      currency: 'USD', method: 'CARD', status: 'SUCCESS', createdAt: '2026-12-02T00:00:00Z',
      externalTransactionId: null, idempotencyKey: 'ignored', guestToken: 'ignored' }
    return Response.json(url.includes('?') ? { content: [dto], totalPages: 2 } : dto)
  }, async () => {
    const page = await adminReportingApi.payments(1)
    const payment = await adminReportingApi.payment(page.content[0].id)
    assert.equal(payment.amount, 29.99)
    assert.equal(payment.orderNumber, null)
    assert.equal('idempotencyKey' in payment, false)
    assert.equal('guestToken' in payment, false)
    assert.deepEqual(urls, ['/api/v1/admin/payments?page=1&size=20', '/api/v1/admin/payments/payment-1'])
  })
})

test('profile PATCH sends only changed fields and supports clearing the phone', () => withFetch(async (url, init) => {
  assert.equal(url, '/api/v1/users/me')
  assert.equal(init.method, 'PATCH')
  assert.equal(init.headers.get('Authorization'), 'Bearer owner-jwt')
  assert.deepEqual(JSON.parse(init.body), { firstName: 'Updated', phone: null })
  return Response.json({ id: 'owner', email: 'owner@example.test', firstName: 'Updated', lastName: 'Customer', phone: null, role: 'CUSTOMER' })
}, async () => {
  const profile = await authApi.updateProfile({ firstName: 'Updated', phone: null }, 'owner-jwt')
  assert.equal(profile.lastName, 'Customer')
  assert.equal(profile.phone, null)
}))

test('password change sends only the two passwords and does not read a 204 response body', () => withFetch(async (url, init) => {
  assert.equal(url, '/api/v1/users/me/password')
  assert.equal(init.method, 'POST')
  assert.equal(init.headers.get('Authorization'), 'Bearer owner-jwt')
  assert.deepEqual(JSON.parse(init.body), { currentPassword: 'old-password', newPassword: 'new-password' })
  const response = new Response(null, { status: 204 })
  response.text = () => { throw new Error('204 body should not be read') }
  return response
}, async () => {
  assert.equal(await authApi.changePassword({ currentPassword: 'old-password', newPassword: 'new-password' }, 'owner-jwt'), undefined)
}))

test('admin image uploads retain multipart files and let fetch set the boundary', async () => {
  const { uploadProductImage } = await server.ssrLoadModule('/src/api/adminImages.ts')
  local.set(tokenKey, 'admin-jwt')
  const methods = ['jpeg', 'png', 'webp']
  const sent = []
  await withFetch(async (url, init) => {
    assert.equal(url, '/api/v1/admin/images')
    assert.equal(init.method, 'POST')
    assert.equal(init.headers.get('Authorization'), 'Bearer admin-jwt')
    assert.equal(init.headers.has('Content-Type'), false)
    assert.ok(init.body instanceof FormData)
    const file = init.body.get('file')
    assert.equal(await file.text(), 'fixture')
    sent.push(file.type)
    const wire = new Request('https://example.test' + url, init)
    assert.match(wire.headers.get('Content-Type'), /^multipart\/form-data; boundary=/)
    return Response.json({ key: 'products/image', imageUrl: 'https://images.example.test/products/image' }, { status: 201 })
  }, async () => {
    for (const type of methods) {
      const result = await uploadProductImage(new File(['fixture'], 'test.' + type, { type: 'image/' + type }))
      assert.equal(result.imageUrl, 'https://images.example.test/products/image')
    }
  })
  assert.deepEqual(sent, methods.map(type => 'image/' + type))
})

test('image upload validates size and MIME and reports server ProblemDetail failures', async () => {
  const { uploadProductImage, validateProductImage, imageUploadError } = await server.ssrLoadModule('/src/api/adminImages.ts')
  const valid = new File(['fixture'], 'image.png', { type: 'image/png' })
  assert.equal(validateProductImage(valid), undefined)
  assert.match(validateProductImage(new File(['gif'], 'image.gif', { type: 'image/gif' })), /JPEG/)
  assert.match(validateProductImage(new File([new Uint8Array(5_242_881)], 'large.png', { type: 'image/png' })), /5 MiB/)
  assert.match(validateProductImage(new File([], 'empty.png', { type: 'image/png' })), /nonempty/)
  for (const status of [400, 401, 403, 413, 415, 502]) {
    local.set(tokenKey, 'admin-jwt')
    await withFetch(async () => Response.json({ detail: 'Image failure ' + status }, { status }), async () => {
      await assert.rejects(uploadProductImage(valid), error => error.status === status && imageUploadError(error) === 'Image failure ' + status)
    })
  }
})

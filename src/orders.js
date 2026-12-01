const express = require("express");
const router = express.Router();
const pool = require('./db')

async function addOrderItems(client, orderId, items) {
    for (const item of items) {

        const product = await client.query('SELECT id, name, price, stockquantity FROM products WHERE id = $1 FOR UPDATE', [item.productId])

        if (product.rows.length === 0) {
            return { status: 404, message: `Product ${item.productId} not found` }
        }

        const quantity = Number(item.quantity)
        if (product.rows[0].stockquantity < quantity) {
            return { status: 400, message: `Not enough stock for ${product.rows[0].name}` }
        }

        await client.query('UPDATE products SET stockquantity = stockquantity - $1 WHERE id = $2', [quantity, item.productId])

        await client.query('INSERT INTO order_items ("orderId", "productId", quantity, "unitPrice") VALUES ($1, $2, $3, $4)', [orderId, item.productId, quantity, product.rows[0].price])
    }
}

router.get('/', async (req, res) => {
    try {
        const data = await pool.query('SELECT orders.id, orders."customerId", customers.name AS "customerName", (SELECT COALESCE(SUM(quantity * "unitPrice"), 0) FROM order_items WHERE "orderId" = orders.id) AS total FROM orders JOIN customers ON orders."customerId" = customers.id ORDER BY orders.id')
        res.status(200).send(data.rows)
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.get('/:id', async (req, res) => {
    try {
        const order = await pool.query('SELECT orders.id, orders."customerId", customers.name AS "customerName", (SELECT COALESCE(SUM(quantity * "unitPrice"), 0) FROM order_items WHERE "orderId" = orders.id) AS total FROM orders JOIN customers ON orders."customerId" = customers.id WHERE orders.id = $1', [req.params.id])
        if (order.rows.length === 0) return res.sendStatus(404)

        const items = await pool.query('SELECT order_items."productId", products.name, order_items.quantity, order_items."unitPrice", order_items.quantity * order_items."unitPrice" AS subtotal FROM order_items JOIN products ON order_items."productId" = products.id WHERE order_items."orderId" = $1', [req.params.id])
        res.status(200).send({ ...order.rows[0], items: items.rows })
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.get('/:orderId/products', async (req, res) => {
    const { orderId } = req.params
    try {
        const data = await pool.query('SELECT order_items."productId", products.name, order_items.quantity, order_items."unitPrice", order_items.quantity * order_items."unitPrice" AS subtotal FROM order_items JOIN products ON order_items."productId" = products.id WHERE order_items."orderId" = $1', [orderId])
        if (data.rows.length === 0) return res.status(404).send({ error: "No products found for this order" })
        res.status(200).send(data.rows)
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.post('/', async (req, res) => {
    const { customerId, items } = req.body || {}
    if (!Number.isInteger(customerId) || customerId <= 0) {
        return res.status(400).send({ error: "customerId must be a positive integer" })
    }
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).send({ error: "Add at least one product to the order" })
    }
    if (items.some(item => !item || !Number.isInteger(item.productId) || item.productId <= 0 ||
        !Number.isInteger(item.quantity) || item.quantity <= 0)) {
        return res.status(400).send({ error: "Each order item needs a positive productId and whole quantity" })
    }

    const client = await pool.connect()
    try {
        await client.query('BEGIN')
        const customer = await client.query('SELECT id FROM customers WHERE id = $1', [customerId])

        if (customer.rows.length === 0) {
            await client.query('ROLLBACK')
            return res.sendStatus(404)
        }

        const order = await client.query('INSERT INTO orders ("customerId") VALUES ($1) RETURNING id, "customerId"', [customerId])
        const itemError = await addOrderItems(client, order.rows[0].id, items)

        if (itemError) {
            await client.query('ROLLBACK')
            return res.status(itemError.status).send({ error: itemError.message })
        }

        const total = await client.query('UPDATE orders SET total = (SELECT COALESCE(SUM(quantity * "unitPrice"), 0) FROM order_items WHERE "orderId" = $1) WHERE id = $1 RETURNING id, "customerId", total', [order.rows[0].id])
        await client.query('COMMIT')
        res.status(201).send(total.rows[0])
    } catch (err) {
        await client.query('ROLLBACK')
        console.log(err)
        res.sendStatus(500)
    } finally {
        client.release()
    }
})

module.exports = router

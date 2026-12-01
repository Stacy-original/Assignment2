const express = require("express");
const router = express.Router();
const pool = require('./db')
const { isText } = require('./validation')

router.get('/', async (req, res) => {
    const { name, price, stockQuantity, type } = req.query
    try {
        const data = await pool.query(
            'SELECT id, name, price, stockquantity AS "stockQuantity", type FROM products WHERE name = COALESCE($1, name) AND price = COALESCE($2, price) AND stockquantity = COALESCE($3, stockquantity) AND type = COALESCE($4, type)',
            [name, price, stockQuantity, type]
        )
        res.status(200).send(data.rows)
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})
router.get('/:id', async (req, res) => {
    try {
        const data = await pool.query('SELECT id, name, price, stockquantity AS "stockQuantity", type FROM products WHERE id = $1', [req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.post('/', async (req, res) => {
    const { name, price, stockQuantity, type } = req.body || {}
    if (!isText(name) || !Number.isFinite(price) || price < 0 ||
        !Number.isInteger(stockQuantity) || stockQuantity < 0 ||
        (type !== undefined && type !== null && typeof type !== 'string')) {
        return res.status(400).send({ error: "Enter a valid product name, non-negative price, and whole stock quantity" })
    }
    try {
        const data = await pool.query('INSERT INTO products (name, price, stockquantity, type) VALUES ($1, $2, $3, $4) RETURNING id, name, price, stockquantity AS "stockQuantity", type', [name, price, stockQuantity, type])
        res.status(201).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.put("/:id", async (req, res) => {
    if (!Number.isInteger(Number(req.params.id)) || Number(req.params.id) <= 0) {
        return res.status(400).send({ error: "Product ID must be a positive integer" })
    }
    const { name, price, stockQuantity, type } = req.body || {}
    if (!isText(name) || !Number.isFinite(price) || price < 0 ||
        !Number.isInteger(stockQuantity) || stockQuantity < 0 ||
        (type !== undefined && type !== null && typeof type !== 'string')) {
        return res.status(400).send({ error: "Enter a valid product name, non-negative price, and whole stock quantity" })
    }
    try {
        const data = await pool.query('UPDATE products SET name = $1, price = $2, stockquantity = $3, type = $4 WHERE id = $5 RETURNING id, name, price, stockquantity AS "stockQuantity", type', [name, price, stockQuantity, type, req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
});

router.patch("/:id", async (req, res) => {
    if (!Number.isInteger(Number(req.params.id)) || Number(req.params.id) <= 0) {
        return res.status(400).send({ error: "Product ID must be a positive integer" })
    }
    const { name, price, stockQuantity, type } = req.body || {}
    if ((name !== undefined && !isText(name)) ||
        (price !== undefined && (!Number.isFinite(price) || price < 0)) ||
        (stockQuantity !== undefined && (!Number.isInteger(stockQuantity) || stockQuantity < 0)) ||
        (type !== undefined && type !== null && typeof type !== 'string')) {
        return res.status(400).send({ error: "Enter valid product fields" })
    }
    try {
        const data = await pool.query('UPDATE products SET name = COALESCE($1, name), price = COALESCE($2, price), stockquantity = COALESCE($3, stockquantity), type = COALESCE($4, type) WHERE id = $5 RETURNING id, name, price, stockquantity AS "stockQuantity", type', [name, price, stockQuantity, type, req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const data = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id, name, price, stockquantity AS "stockQuantity", type', [req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        if (err.code === '23503') return res.status(409).send({ error: "Product is used by an order and cannot be removed" })
        res.sendStatus(500)
    }
});

module.exports = router

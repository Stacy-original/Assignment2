const express = require("express");
const router = express.Router();
const pool = require('./db')
const { isText, isEmail } = require('./validation')

router.get('/', async (req, res) => {
    const { name, email, phoneNumber } = req.query
    try {
        const data = await pool.query('SELECT id, name, email, phonenumber AS "phoneNumber" FROM customers WHERE name = COALESCE($1, name) AND email = COALESCE($2, email) AND phonenumber = COALESCE($3, phonenumber)', [name, email, phoneNumber])
        res.status(200).send(data.rows)
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})
router.get('/:id', async (req, res) => {
    try {
        const data = await pool.query('SELECT id, name, email, phonenumber AS "phoneNumber" FROM customers WHERE id = $1', [req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.post('/', async (req, res) => {
    const { name, email, password, phoneNumber } = req.body || {}
    if (!isText(name) || !isEmail(email) || !isText(password)) {
        return res.status(400).send({ error: "Enter valid customer details" })
    }
    try {
        const data = await pool.query('INSERT INTO customers (name, email, password, phonenumber) VALUES ($1, $2, $3, $4) RETURNING id, name, email, phonenumber AS "phoneNumber"', [name, email, password, phoneNumber])
        res.status(201).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.put("/:id", async (req, res) => {
    if (!Number.isInteger(Number(req.params.id)) || Number(req.params.id) <= 0) {
        return res.status(400).send({ error: "Customer ID must be a positive integer" })
    }
    const { name, email, password, phoneNumber } = req.body || {}
    if (!isText(name) || !isEmail(email) || !isText(password)) {
        return res.status(400).send({ error: "Enter valid customer details" })
    }
    try {
        const data = await pool.query('UPDATE customers SET name = $1, email = $2, password = $3, phonenumber = $4 WHERE id = $5 RETURNING id, name, email, phonenumber AS "phoneNumber"', [name, email, password, phoneNumber, req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
});

router.patch("/:id", async (req, res) => {
    if (!Number.isInteger(Number(req.params.id)) || Number(req.params.id) <= 0) {
        return res.status(400).send({ error: "Customer ID must be a positive integer" })
    }
    const { name, email, password, phoneNumber } = req.body || {}
    if ((name !== undefined && !isText(name)) ||
        (email !== undefined && !isEmail(email)) ||
        (password !== undefined && !isText(password))) {
        return res.status(400).send({ error: "Enter valid customer fields" })
    }
    try {
        const data = await pool.query('UPDATE customers SET name = COALESCE($1, name), email = COALESCE($2, email), password = COALESCE($3, password), phonenumber = COALESCE($4, phonenumber) WHERE id = $5 RETURNING id, name, email, phonenumber AS "phoneNumber"', [name, email, password, phoneNumber, req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const data = await pool.query('DELETE FROM customers WHERE id = $1 RETURNING id, name, email, phonenumber AS "phoneNumber"', [req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        if (err.code === '23503') return res.status(409).send({ error: "Customer has orders and cannot be removed" })
        res.sendStatus(500)
    }
});

module.exports = router

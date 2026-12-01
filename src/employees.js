const express = require("express");
const router = express.Router();
const pool = require('./db')
const { isText, isEmail } = require('./validation')

router.get('/', async (req, res) => {
    const { name, email, department, role } = req.query
    try {
        const data = await pool.query('SELECT id, name, email, department, role FROM employees WHERE name = COALESCE($1, name) AND email = COALESCE($2, email) AND department = COALESCE($3, department) AND role = COALESCE($4, role)', [name, email, department, role])
        res.status(200).send(data.rows)
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})
router.get('/:id', async (req, res) => {
    try {
        const data = await pool.query('SELECT id, name, email, department, role FROM employees WHERE id = $1', [req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.post('/', async (req, res) => {
    const { name, email, password, department, role } = req.body || {}
    if (!isText(name) || !isEmail(email) || !isText(password)) {
        return res.status(400).send({ error: "Enter a valid employee name, email, and password" })
    }
    try {
        const data = await pool.query('INSERT INTO employees (name, email, password, department, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, department, role', [name, email, password, department, role])
        res.status(201).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
})

router.put("/:id", async (req, res) => {
    if (!Number.isInteger(Number(req.params.id)) || Number(req.params.id) <= 0) {
        return res.status(400).send({ error: "Employee ID must be a positive integer" })
    }
    const { name, email, password, department, role } = req.body || {}
    if (!isText(name) || !isEmail(email) || !isText(password)) {
        return res.status(400).send({ error: "Enter a valid employee name, email, and password" })
    }
    try {
        const data = await pool.query('UPDATE employees SET name = $1, email = $2, password = $3, department = $4, role = $5 WHERE id = $6 RETURNING id, name, email, department, role', [name, email, password, department, role, req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
});

router.patch("/:id", async (req, res) => {
    if (!Number.isInteger(Number(req.params.id)) || Number(req.params.id) <= 0) {
        return res.status(400).send({ error: "Employee ID must be a positive integer" })
    }
    const { name, email, password, department, role } = req.body || {}
    if ((name !== undefined && !isText(name)) ||
        (email !== undefined && !isEmail(email)) ||
        (password !== undefined && !isText(password))) {
        return res.status(400).send({ error: "Enter valid employee fields" })
    }
    try {
        const data = await pool.query('UPDATE employees SET name = COALESCE($1, name), email = COALESCE($2, email), password = COALESCE($3, password), department = COALESCE($4, department), role = COALESCE($5, role) WHERE id = $6 RETURNING id, name, email, department, role', [name, email, password, department, role, req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const data = await pool.query('DELETE FROM employees WHERE id = $1 RETURNING id, name, email, department, role', [req.params.id])
        if (data.rows.length === 0) return res.sendStatus(404)
        res.status(200).send(data.rows[0])
    } catch (err) {
        console.log(err)
        res.sendStatus(500)
    }
});

module.exports = router

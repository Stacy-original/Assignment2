const express = require('express')
const path = require('path')
const pool = require('./src/db')
const port = 3000
const customerRouter = require('./src/customers')
const employeeRouter = require('./src/employees')
const productRouter = require('./src/products')
const orderRouter = require('./src/orders')
const app = express()
app.use(express.json())


app.use('/api/customers', customerRouter)
app.use('/api/employees', employeeRouter)
app.use('/api/products', productRouter)
app.use('/api/orders', orderRouter)
app.use(express.static(path.join(__dirname, 'public')))

app.get('/setup', async (req, res) => {
    try {
        await pool.query(`CREATE TABLE IF NOT EXISTS customers( id SERIAL PRIMARY KEY, name VARCHAR(100), email VARCHAR(100), password VARCHAR(100), phonenumber VARCHAR(100))`)
        await pool.query(`CREATE TABLE IF NOT EXISTS employees( id SERIAL PRIMARY KEY, name VARCHAR(100), email VARCHAR(100), password VARCHAR(100), department VARCHAR(100), role VARCHAR(100))`)
        await pool.query(`CREATE TABLE IF NOT EXISTS products( id SERIAL PRIMARY KEY, name VARCHAR(100), price DOUBLE PRECISION, stockquantity INT, type VARCHAR(100))`)
        await pool.query(`CREATE TABLE IF NOT EXISTS orders( id SERIAL PRIMARY KEY, "customerId" INT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT, total DOUBLE PRECISION NOT NULL DEFAULT 0)`)
        await pool.query(`CREATE TABLE IF NOT EXISTS order_items( id SERIAL PRIMARY KEY, "orderId" INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, "productId" INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT, quantity INT NOT NULL CHECK (quantity > 0), "unitPrice" DOUBLE PRECISION NOT NULL CHECK ("unitPrice" >= 0))`)
        res.status(200).send({message: "Successfully created tables"})
    } catch (error) {
        console.log(error)
        res.sendStatus(500)
    }
})

app.get('/mayhem', async (req, res) => {
    try {
        await pool.query(`DROP TABLE IF EXISTS order_items`)
        await pool.query(`DROP TABLE IF EXISTS orders`)
        await pool.query(`DROP TABLE IF EXISTS customers`)
        await pool.query(`DROP TABLE IF EXISTS employees`)
        await pool.query(`DROP TABLE IF EXISTS products`)
        res.status(200).send({message: "Successfully deleted tables"})
    } catch (error) {
        console.log(error)
        res.sendStatus(500)
    }
})

app.listen(port, () => console.log(`http://localhost:${port}`))

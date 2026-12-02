const popupMessage = document.querySelector("#popup-message")
let lastStatusCode = 0
let popupTimer

async function request(url, options) {
    const response = await fetch(url, options)
    lastStatusCode = response.status
    const text = await response.text()

    let data = text
    try {
        data = text ? JSON.parse(text) : null
    } catch (error) { }

    if (!response.ok) {
        const error = new Error(data && data.error ? data.error : (typeof data === "string" && data ? data : "Request failed"))
        error.status = response.status
        throw error
    }
    return data
}

function jsonOptions(method, data) {
    return {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    }
}

function showMessage(text, statusCode) {
    const code = statusCode === undefined ? lastStatusCode : statusCode
    popupMessage.textContent = code === null ? text :  code + ": " + text
    popupMessage.hidden = false
    clearTimeout(popupTimer)
    popupTimer = setTimeout(function () {
        popupMessage.hidden = true
    }, 6000)
}

function showError(error) {
    showMessage(error.message, error.status === undefined ? null : error.status)
}

async function showList(url, elementId, successMessage) {
    try {
        const data = await request(url)
        document.querySelector(elementId).textContent = JSON.stringify(data, null, 2)
        if (successMessage) showMessage(successMessage)
    } catch (error) {
        showError(error)
    }
}

document.querySelector("#setup-button").addEventListener("click", async function () {
    try {
        const result = await request("/setup")
        showMessage(result.message)
    } catch (error) {
        showError(error)
    }
})

document.querySelector("#customer-form").addEventListener("submit", async function (event) {
    event.preventDefault()
    try {
        const customer = await request("/api/customers", jsonOptions("POST", {
            name: document.querySelector("#customer-name").value,
            email: document.querySelector("#customer-email").value,
            password: document.querySelector("#customer-password").value,
            phoneNumber: document.querySelector("#customer-phone").value
        }))
        showMessage("Customer added. ID: " + customer.id)
        this.reset()
        showList("/api/customers", "#customers-list")
    } catch (error) {
        showError(error)
    }
})

document.querySelector("#customers-button").addEventListener("click", function () {
    showList("/api/customers", "#customers-list", "Customers loaded")
})

document.querySelector("#employee-form").addEventListener("submit", async function (event) {
    event.preventDefault()
    try {
        const employee = await request("/api/employees", jsonOptions("POST", {
            name: document.querySelector("#employee-name").value,
            email: document.querySelector("#employee-email").value,
            password: document.querySelector("#employee-password").value,
            department: document.querySelector("#employee-department").value,
            role: document.querySelector("#employee-role").value
        }))
        showMessage("Employee added. ID: " + employee.id)
        this.reset()
        showList("/api/employees", "#employees-list")
    } catch (error) {
        showError(error)
    }
})

document.querySelector("#employees-button").addEventListener("click", function () {
    showList("/api/employees", "#employees-list", "Employees loaded")
})

document.querySelector("#product-form").addEventListener("submit", async function (event) {
    event.preventDefault()
    try {
        const product = await request("/api/products", jsonOptions("POST", {
            name: document.querySelector("#product-name").value,
            price: Number(document.querySelector("#product-price").value),
            stockQuantity: Number(document.querySelector("#product-stock").value),
            type: document.querySelector("#product-type").value
        }))
        showMessage("Product added. ID: " + product.id)
        this.reset()
        showList("/api/products", "#products-list")
    } catch (error) {
        showError(error)
    }
})

document.querySelector("#products-button").addEventListener("click", function () {
    showList("/api/products", "#products-list", "Products loaded")
})

document.querySelector("#add-order-item").addEventListener("click", function () {
    const row = document.createElement("div")
    row.className = "order-item"
    row.innerHTML = '<input class="order-product" type="number" min="1" placeholder="Product ID" required><input class="order-quantity" type="number" min="1" placeholder="Quantity" required><button class="secondary remove-item" type="button">Remove</button>'
    row.querySelector(".remove-item").addEventListener("click", function () {
        row.remove()
    })
    document.querySelector("#order-items").append(row)
})

document.querySelector("#order-form").addEventListener("submit", async function (event) {
    event.preventDefault()
    const items = []
    document.querySelectorAll(".order-item").forEach(function (row) {
        items.push({
            productId: Number(row.querySelector(".order-product").value),
            quantity: Number(row.querySelector(".order-quantity").value)
        })
    })

    try {
        const order = await request("/api/orders", jsonOptions("POST", {
            customerId: Number(document.querySelector("#order-customer").value),
            items: items
        }))
        showMessage("Order placed. ID: " + order.id + ", total: " + order.total)
        this.reset()
        document.querySelector("#order-items").innerHTML = '<div class="order-item"><input class="order-product" type="number" min="1" placeholder="Product ID" required><input class="order-quantity" type="number" min="1" placeholder="Quantity" required></div>'
        showList("/api/orders", "#orders-list")
    } catch (error) {
        showError(error)
    }
})

document.querySelector("#orders-button").addEventListener("click", function () {
    showList("/api/orders", "#orders-list", "Orders loaded")
})

document.querySelector("#order-details-form").addEventListener("submit", async function (event) {
    event.preventDefault()
    const id = document.querySelector("#order-id").value
    try {
        const order = await request("/api/orders/" + id)
        document.querySelector("#order-details").textContent = JSON.stringify(order, null, 2)
        showMessage("Order details loaded")
    } catch (error) {
        showError(error)
    }
})

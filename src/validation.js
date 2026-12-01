const isText = (v) => typeof v === "string" && v.trim().length > 0
const isEmail = (v) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

module.exports = { isText, isEmail }

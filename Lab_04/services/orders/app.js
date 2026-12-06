require("dotenv").config();

const express = require("express");
const axios = require("axios");
const { DataTypes } = require("sequelize");
const jwt = require("jsonwebtoken");

const sequelize = require("./database");

const app = express();

app.use(express.json());

const Order = sequelize.define("Order", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    bookId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: "orders",
    timestamps: false
});

function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            error: "Access token required"
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                error: "Invalid or expired token"
            });
        }

        req.user = user;
        next();
    });
}

app.get("/api/orders/:userId", async (req, res) => {
    try {
        const orders = await Order.findAll({
            where: {
                userId: req.params.userId
            }
        });

        res.status(200).json(orders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/orders", authenticateToken, async (req, res) => {
    try {
        const { userId, bookId, quantity } = req.body;

        if (
            !Number.isInteger(userId) ||
            !Number.isInteger(bookId) ||
            !Number.isInteger(quantity) ||
            userId <= 0 ||
            bookId <= 0 ||
            quantity <= 0
        ) {
            return res.status(400).json({
                error: "Valid userId, bookId and positive quantity are required"
            });
        }

        try {
            await axios.get(
                `${process.env.BOOKS_SERVICE_URL}/api/books/${bookId}`
            );
        } catch (error) {
            if (error.response && error.response.status === 404) {
                return res.status(400).json({
                    error: "Book does not exist"
                });
            }

            return res.status(503).json({
                error: "Books service is unavailable"
            });
        }

        const order = await Order.create({
            userId,
            bookId,
            quantity
        });

        res.status(201).json({
            id: order.id
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/orders/:orderId", authenticateToken, async (req, res) => {
    try {
        const deleted = await Order.destroy({
            where: {
                id: req.params.orderId
            }
        });

        if (!deleted) {
            return res.status(404).json({
                error: "Order not found"
            });
        }

        res.status(200).json({
            message: "Order deleted"
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.patch("/api/orders/:orderId", authenticateToken, async (req, res) => {
    try {
        const { quantity } = req.body;

        if (!Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                error: "Quantity must be a positive integer"
            });
        }

        const order = await Order.findByPk(req.params.orderId);

        if (!order) {
            return res.status(404).json({
                error: "Order not found"
            });
        }

        await order.update({ quantity });

        res.status(200).json(order);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});



const PORT = process.env.PORT || 3002;

sequelize.sync()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Orders service running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error("Database connection error:", error);
    });
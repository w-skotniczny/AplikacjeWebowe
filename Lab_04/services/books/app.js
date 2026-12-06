require("dotenv").config();

const express = require("express");
const { DataTypes } = require("sequelize");
const jwt = require("jsonwebtoken");

const sequelize = require("./database");

const app = express();

app.use(express.json());

const Book = sequelize.define("Book", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    author: {
        type: DataTypes.STRING,
        allowNull: false
    },
    year: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: "books",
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

app.get("/api/books", async (req, res) => {
    try {
        const books = await Book.findAll();

        res.status(200).json(books);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


app.get("/api/books/:bookId", async (req, res) => {
    try {
        const book = await Book.findByPk(req.params.bookId);

        if (!book) {
            return res.status(404).json({
                error: "Book not found"
            });
        }

        res.status(200).json(book);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/api/books", authenticateToken, async (req, res) => {
    try {
        const { title, author, year } = req.body;

        if (!title || !author || !Number.isInteger(year)) {
            return res.status(400).json({
                error: "Title, author and integer year are required"
            });
        }

        const book = await Book.create({
            title,
            author,
            year
        });

        res.status(201).json({
            id: book.id
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete("/api/books/:bookId", authenticateToken, async (req, res) => {
    try {
        const deleted = await Book.destroy({
            where: {
                id: req.params.bookId
            }
        });

        if (!deleted) {
            return res.status(404).json({
                error: "Book not found"
            });
        }

        res.status(200).json({
            message: "Book deleted"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


const PORT = process.env.PORT || 3001;

sequelize.sync()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Books service running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error("Database connection error:", error);
    });
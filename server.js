const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();


const allowedOrigins = ["http://localhost:5173", "http://localhost:5174"];
app.use(
  cors({
    origin: function (origin, callback) {
     
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1) {
        return callback(null, true);
      }
      return callback(new Error("CORS policy: Origin not allowed"));
    },
    credentials: true,
  })
);

app.use(bodyParser.json());


const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Irfan@2007",
  database: "Todo",
});


let dbTextColumn = "title";

db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err);
  } else {
    console.log(" Connected to MySQL Database.");
    
    db.query("SHOW COLUMNS FROM todos", (err2, cols) => {
      if (err2) {
        console.warn("Could not read todos table columns:", err2.message || err2);
      } else {
        const fields = cols.map((c) => c.Field);
        console.log("todos table columns:", fields);
        if (fields.includes("task")) dbTextColumn = "task";
        else if (fields.includes("title")) dbTextColumn = "title";
        else {
          const textField = cols.find((c) => /char|text|varchar/i.test(c.Type));
          if (textField) dbTextColumn = textField.Field;
        }
        console.log("Using DB text column:", dbTextColumn);
      }
    });
  }
});


app.post("/post", (req, res) => {
  const { task } = req.body;
  if (!task) return res.status(400).json({ error: "Missing 'task' in request body" });

  const sql = `INSERT INTO todos (\`${dbTextColumn}\`) VALUES (?)`;

  db.query(sql, [task], (err, result) => {
    if (err) {
      console.error(" Error adding todo:", err);
      return res.status(500).json({ error: err.message || String(err) });
    }
   
    res.status(201).json({ id: result.insertId, task });
  });
});


app.get("/get", (req, res) => {
  const sql = `SELECT id, \`${dbTextColumn}\` as title FROM todos`;
  db.query(sql, (err, result) => {
    if (err) {

      console.error(" Error fetching todos:", err);
      return res.status(500).json({ error: err.message || String(err) });
    }
    // map DB title -> frontend task
    const mapped = result.map(({ id, title }) => ({ id, task: title }));
    res.status(200).json(mapped);
  });
});


app.put("/put/:id", (req, res) => {
  const { id } = req.params;
  // frontend sends { task }
  const { task } = req.body;
  const sql = `UPDATE todos SET \`${dbTextColumn}\`=? WHERE id=?`;

  db.query(sql, [task, id], (err, result) => {
    if (err) {
      console.error("Error in updating todo", err);
      return res.status(500).json({ error: err.message || String(err) });
    }
    res.status(200).json({ id: Number(id), task });
  });
});


app.delete("/delete/:id", (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM todos WHERE id=?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error("Error in deleting todo", err);
      return res.status(500).json({ error: err.message || String(err) });
    } else {
      res.status(200).json({ success: true });
    }
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
});
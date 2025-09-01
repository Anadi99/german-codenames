const express = require("express");
const app = express();
const PORT = process.env.PORT || 3002;

const words = [
  "Apfel", "Haus", "Baum", "Hund", "Katze", "Buch", "Auto"
];

app.get("/api/words", (req, res) => {
  res.json(words);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});


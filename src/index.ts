import express from 'express';

const app = express();
const PORT = 8000;

app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).send("hello world")
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

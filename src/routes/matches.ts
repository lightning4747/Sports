import { Router } from "express";
import { createMatchSchema } from "../validation/matches";

export const matchRouter = Router();

matchRouter.get('/', (req,res)=> {
    res.status(200).json({ message: "Matches list"})
})

matchRouter.post('/', (req, res)=> {
    const parsed = createMatchSchema.safeParse(req.body);

    if(!parsed.success) {
        return res.status(400).json({ error: "Invalid payload.", details: JSON.stringify(parsed.error)});
    }
})
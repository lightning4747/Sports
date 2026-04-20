import { Router } from 'express';
import { db } from '../db/db.js';
import { commentary } from '../db/schema.js';
import { matchIdParamSchema } from '../validation/matches.js';
import { createCommentarySchema } from '../validation/commentary.js';

export const commentaryRouter = Router({ mergeParams: true });

commentaryRouter.post('/', async (req, res) => {
  const parsedParams = matchIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    return res.status(400).json({
      error: 'Invalid match id.',
      details: parsedParams.error.issues,
    });
  }

  const parsedBody = createCommentarySchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({
      error: 'Invalid payload.',
      details: parsedBody.error.issues,
    });
  }

try {
    const [entry] = await db
      .insert(commentary)
      .values({
        ...parsedBody.data,
        matchId: parsedParams.data.id,
        tags: parsedBody.data.tags.join(','),
      })
      .returning();

    if (req.app.locals.broadCastMatchCreated) {
        req.app.locals.broadCastMatchCreated(entry);
    }

    return res.status(201).json({ data: entry });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Failed to create commentary.' });
  }
});

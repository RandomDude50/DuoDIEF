// API REST, montate sotto /api.
import { Router } from 'express';
import { authRouter } from './auth.js';
import { playerRouter } from './player.js';
import { adminRouter } from './admin.js';

export const apiRouter = Router();
apiRouter.use('/auth', authRouter);
apiRouter.use(playerRouter);
apiRouter.use('/admin', adminRouter);

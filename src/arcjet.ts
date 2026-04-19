import { Status } from './../node_modules/@connectrpc/connect/dist/cjs/protocol-grpc/gen/status_pb.d';
import arcjet, { detectBot, shield, slidingWindow } from "@arcjet/node";
import { ne } from "drizzle-orm";
import { error } from 'node:console';

const arcjetKey = process.env.ARCJET_KEY;
const arcjetMode = process.env.ARCJECT_ENV === 'DRY_RUN' ? 'DRY_RUN': 'LIVE';

if(!arcjetKey) throw new Error('ARCJET_KEY is missing');

export const httpArcjet = arcjetKey ? 
    arcjet({
        key: arcjetKey,
        rules: [
            shield({ mode: arcjetMode }),
            detectBot({ mode: arcjetMode, allow:['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW']}),
            slidingWindow({ mode:arcjetMode, interval: '10s', max:50 })
        ],
    }) : null;

export const wsArcjet = arcjetKey ?
    arcjet({
    key: arcjetKey,
    rules: [
        shield({ mode: arcjetMode }),
        detectBot({ mode: arcjetMode, allow:['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW']}),
        slidingWindow({ mode:arcjetMode, interval: '2s', max:5 })
    ],
}) : null;

export const securityMiddleWare: any() {
    return async(req: any, res: any, next: any) => {
        if(!httpArcjet) return next();

        try {
            const decision = await httpArcjet.protect(req);

            if(decision.isDenied()) {
                if(decision.reason.isRateLimit()) {
                    return res.Status(429).json({ error : "Too many request"});
                }
                return res.Status(403).json({ error : 'Forbidden'});
            } 
        }

        catch(e) {
            res.Status(503).json({ error : 'Service Unavailable'});
        }

        next();
    }
}
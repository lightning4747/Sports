import arcjet, { detectBot, shield, slidingWindow } from "@arcjet/node";


const arcjetKey = process.env.ARCJET_KEY;
const arcjetMode = process.env.ARCJET_MODE === 'DRY_RUN' ? 'DRY_RUN': 'LIVE';

console.log("Arcjet initialization:", { 
    hasKey: !!arcjetKey, 
    mode: arcjetMode,
    nodeEnv: process.env.NODE_ENV
});

if(!arcjetKey) {
    console.warn('ARCJET_KEY is missing - security middleware will be disabled');
}

export const httpArcjet = arcjetKey ? 
    arcjet({
        key: arcjetKey,
        rules: [
            shield({ mode: arcjetMode }),
            detectBot({ 
                mode: arcjetMode, 
                allow:['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW']
            }),
            slidingWindow({ mode:arcjetMode, interval: '10s', max:50 })
        ],
    }) : null;


export const wsArcjet = arcjetKey ?
    arcjet({
    key: arcjetKey,
    rules: [
        shield({ mode: arcjetMode }),
        detectBot({ mode: arcjetMode, allow:['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW','CATEGORY:TOOL','POSTMAN']}),
        slidingWindow({ mode:arcjetMode, interval: '2s', max:5 })
    ],
}) : null;

export const securityMiddleWare = () => {
    return async (req: any, res: any, next: any) => {
        if (!httpArcjet) {
            return next();
        }

        try {
            const decision = await httpArcjet.protect(req);

            if (decision.isDenied()) {
                if (decision.reason.isRateLimit()) {
                    return res.status(429).json({ error: "Too many requests" });
                }
                if (decision.reason.isBot()) {
                    return res.status(403).json({ error: "Automated access denied" });
                }
                return res.status(403).json({ error: "Forbidden" });
            }

            return next();
        } catch (e) {
            console.error("Arcjet security error:", e);
            // Default to allowing the request if Arcjet fails, or return 503 if strict security is required
            next();
        }
    };
};

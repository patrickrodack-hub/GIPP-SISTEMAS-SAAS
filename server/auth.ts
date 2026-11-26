import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const SESSION_SIGNING_SECRET = (process.env.SESSION_SECRET || "").trim() || crypto.randomBytes(32).toString("hex");
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 horas
const revokedAdminTokenIds = new Set<string>();
const authLoginAttempts = new Map<string, { count: number; resetAt: number }>();

export function verifyConstantTimeString(a: string, b: string): boolean {
    const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
    const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
    return crypto.timingSafeEqual(hashA, hashB);
}

export function getAllowedOrigins(req: express.Request, port: number | string): Set<string> {
    const allowed = new Set<string>();
    const addOrigin = (raw?: string | string[]) => {
        if (!raw) return;
        const str = Array.isArray(raw) ? raw[0] : raw;
        if (!str) return;
        try {
            const parsed = new URL(str.trim());
            allowed.add(parsed.origin.toLowerCase());
        } catch {
            // ignore malformed origin
        }
    };

    const appUrl = (process.env.APP_URL || "").trim();
    if (appUrl) addOrigin(appUrl);

    const extra = (process.env.ALLOWED_ORIGINS || "").split(",");
    extra.forEach((item) => addOrigin(item));

    const forwardedHost = ((req.headers["x-forwarded-host"] as string) || "").split(",")[0].trim();
    const host = forwardedHost || (req.headers.host || "").trim();
    if (host) {
        addOrigin(`https://${host}`);
        addOrigin(`http://${host}`);
    }

    if (process.env.NODE_ENV !== "production") {
        allowed.add("http://localhost:3000");
        allowed.add("http://127.0.0.1:3000");
        allowed.add(`http://localhost:${port}`);
        allowed.add(`http://127.0.0.1:${port}`);
    }

    return allowed;
}

export function isAllowedOrigin(origin: string | undefined, req: express.Request, port: number | string): boolean {
    if (!origin) return true; // Same-origin ou chamada server-to-server
    try {
        const normalized = new URL(origin).origin.toLowerCase();
        return getAllowedOrigins(req, port).has(normalized);
    } catch {
        return false;
    }
}

function getAdminAuthFilePath(): string {
    const dataDir = path.join(process.cwd(), "data");
    return path.join(dataDir, "admin-auth.json");
}

function readStoredAdminHash(): { salt: string; hash: string } | null {
    try {
        const filePath = getAdminAuthFilePath();
        if (!fs.existsSync(filePath)) return null;
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (parsed && typeof parsed.salt === "string" && typeof parsed.hash === "string") {
            return { salt: parsed.salt, hash: parsed.hash };
        }
    } catch {
        return null;
    }
    return null;
}

function isAdminPasscodeConfigured(): { configured: boolean; envOverride: boolean } {
    const envSecret = (process.env.ADMIN_API_SECRET || "").trim();
    if (envSecret.length > 0) {
        return { configured: true, envOverride: true };
    }
    return { configured: Boolean(readStoredAdminHash()), envOverride: false };
}

function verifyAdminPasscode(candidate: string): boolean {
    if (!candidate || typeof candidate !== "string") return false;
    const envSecret = (process.env.ADMIN_API_SECRET || "").trim();
    if (envSecret.length > 0) {
        return verifyConstantTimeString(candidate, envSecret);
    }
    const stored = readStoredAdminHash();
    if (!stored) return false;
    try {
        const derived = crypto.scryptSync(candidate, stored.salt, 64);
        const expected = Buffer.from(stored.hash, "hex");
        if (derived.length !== expected.length) return false;
        return crypto.timingSafeEqual(derived, expected);
    } catch {
        return false;
    }
}

function issueAdminToken(): { token: string; expiresAt: string } {
    const now = Date.now();
    const exp = now + ADMIN_SESSION_TTL_MS;
    const payload = {
        role: "admin",
        jti: crypto.randomBytes(16).toString("hex"),
        iat: now,
        exp
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = crypto.createHmac("sha256", SESSION_SIGNING_SECRET).update(payloadB64).digest("base64url");
    return {
        token: `${payloadB64}.${sig}`,
        expiresAt: new Date(exp).toISOString()
    };
}

export function verifyAdminToken(authHeader?: string): { role: string; jti: string; exp: number } | null {
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto.createHmac("sha256", SESSION_SIGNING_SECRET).update(payloadB64).digest("base64url");
    if (!verifyConstantTimeString(sigB64, expectedSig)) return null;
    try {
        const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
        if (!parsed || parsed.role !== "admin" || typeof parsed.exp !== "number" || typeof parsed.jti !== "string") {
            return null;
        }
        if (Date.now() > parsed.exp) return null;
        if (revokedAdminTokenIds.has(parsed.jti)) return null;
        return parsed;
    } catch {
        return null;
    }
}

function authLoginRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
    const ip = req.ip || (req.headers["x-forwarded-for"] as string) || "unknown";
    const now = Date.now();
    const windowMs = 15 * 60 * 1000;
    const maxAttempts = 12;
    let record = authLoginAttempts.get(ip);
    if (!record || now > record.resetAt) {
        record = { count: 1, resetAt: now + windowMs };
        authLoginAttempts.set(ip, record);
    } else {
        record.count += 1;
    }
    if (record.count > maxAttempts) {
        res.status(429).json({
            success: false,
            error: "Muitas tentativas de autenticação. Aguarde alguns minutos antes de tentar novamente."
        });
        return;
    }
    next();
}

export function createAdminAuthMiddleware(port: number | string) {
    const requireAdminAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
        const origin = req.headers.origin as string | undefined;
        if (origin && !isAllowedOrigin(origin, req, port)) {
            res.status(403).json({ success: false, error: "Origem não autorizada para esta operação." });
            return;
        }
        const verified = verifyAdminToken(req.headers.authorization);
        if (!verified) {
            res.status(401).json({
                success: false,
                code: "ADMIN_AUTH_REQUIRED",
                error: "Autenticação administrativa do servidor necessária para esta operação."
            });
            return;
        }
        (req as any).adminSession = verified;
        next();
    };

    const strictApiCorsMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction) => {
        const origin = req.headers.origin as string | undefined;
        res.setHeader("Vary", "Origin");
        if (origin && isAllowedOrigin(origin, req, port)) {
            res.setHeader("Access-Control-Allow-Origin", origin);
            res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS, DELETE");
            res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
        } else if (origin) {
            const isProtectedPath =
                req.path.startsWith("/admin") ||
                req.path.startsWith("/tenants") ||
                req.path.startsWith("/auth") ||
                req.path.startsWith("/financeiro/pix") ||
                req.path.startsWith("/push/send");
            if (isProtectedPath) {
                res.status(403).json({ success: false, error: "Origem cross-origin não autorizada." });
                return;
            }
        }
        if (req.method === "OPTIONS") {
            res.status(origin && !isAllowedOrigin(origin, req, port) ? 403 : 204).end();
            return;
        }
        next();
    };

    const authRouter = express.Router();

    authRouter.get("/admin-status", (req, res) => {
        const cfg = isAdminPasscodeConfigured();
        const session = verifyAdminToken(req.headers.authorization);
        res.json({
            configured: cfg.configured,
            envOverride: cfg.envOverride,
            authenticated: Boolean(session),
            role: session?.role || null
        });
    });

    authRouter.post("/admin-claim", authLoginRateLimiter, (req, res) => {
        const cfg = isAdminPasscodeConfigured();
        if (cfg.configured) {
            res.status(409).json({
                success: false,
                error: "A senha administrativa do servidor já foi configurada."
            });
            return;
        }
        const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
        if (passcode.length < 8 || passcode.length > 128) {
            res.status(400).json({
                success: false,
                error: "A senha administrativa inicial deve ter entre 8 e 128 caracteres."
            });
            return;
        }
        try {
            const dataDir = path.join(process.cwd(), "data");
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }
            const salt = crypto.randomBytes(16).toString("hex");
            const hash = crypto.scryptSync(passcode, salt, 64).toString("hex");
            const filePath = getAdminAuthFilePath();
            fs.writeFileSync(
                filePath,
                JSON.stringify({ salt, hash, createdAt: new Date().toISOString() }, null, 2),
                { encoding: "utf8", flag: "wx" }
            );
            const issued = issueAdminToken();
            res.json({ success: true, token: issued.token, expiresAt: issued.expiresAt });
        } catch (err: any) {
            if (err?.code === "EEXIST") {
                res.status(409).json({ success: false, error: "A senha administrativa já foi configurada." });
                return;
            }
            res.status(500).json({ success: false, error: "Erro ao registrar senha administrativa no servidor." });
        }
    });

    authRouter.post("/admin-login", authLoginRateLimiter, (req, res) => {
        const cfg = isAdminPasscodeConfigured();
        if (!cfg.configured) {
            res.status(400).json({
                success: false,
                code: "ADMIN_NOT_CONFIGURED",
                error: "Configure a senha administrativa inicial antes de autenticar."
            });
            return;
        }
        const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
        if (!verifyAdminPasscode(passcode)) {
            res.status(401).json({ success: false, error: "Senha administrativa inválida." });
            return;
        }
        const issued = issueAdminToken();
        res.json({ success: true, token: issued.token, expiresAt: issued.expiresAt });
    });

    authRouter.post("/admin-logout", (req, res) => {
        const session = verifyAdminToken(req.headers.authorization);
        if (session?.jti) {
            revokedAdminTokenIds.add(session.jti);
        }
        res.json({ success: true });
    });

    return {
        requireAdminAuth,
        strictApiCorsMiddleware,
        authRouter
    };
}

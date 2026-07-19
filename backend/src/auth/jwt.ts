import { SignJWT, jwtVerify } from 'jose';
import { config } from '../config';

const encoder = new TextEncoder();
const secretKey = encoder.encode(config.jwt.secret);
const refreshSecretKey = encoder.encode(config.jwt.refreshSecret);

export interface TokenPayload {
  userId: string;
  workspaceId: string;
  email: string;
  role: string;
}

export async function generateTokens(user: { id: string; email: string; role: string; workspaceId: string }, workspaceId?: string) {
  const payload: TokenPayload = {
    userId: user.id,
    workspaceId: workspaceId || user.workspaceId,
    email: user.email,
    role: user.role,
  };

  const accessToken = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(config.jwt.expiresIn)
    .sign(secretKey);

  const refreshToken = await new SignJWT({ ...payload, type: 'refresh' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(config.jwt.refreshExpiresIn)
    .sign(refreshSecretKey);

  return { accessToken, refreshToken };
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, secretKey);
  return payload as unknown as TokenPayload;
}

export async function verifyRefreshToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, refreshSecretKey);
  return payload as unknown as TokenPayload;
}

export async function decodeToken(token: string): Promise<TokenPayload | null> {
  try {
    return await verifyToken(token);
  } catch {
    return null;
  }
}
import bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'node:crypto';
import { ensureDatabaseSchema, pool } from '@/server/database';

export async function POST(request: Request) {
  try {
    await ensureDatabaseSchema();
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return Response.json({ error: 'Введите email и пароль' }, { status: 400 });
    }

    const result = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [email],
    );
    const user = result.rows[0];
    const valid =
      user && (await bcrypt.compare(password, user.password_hash));

    if (!valid) {
      return Response.json({ error: 'Неверный email или пароль' }, { status: 401 });
    }

    const token = randomUUID();
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await pool.query(
      `INSERT INTO sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
      [user.id, tokenHash],
    );

    return Response.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error('Login failed:', error);
    return Response.json({ error: 'Не удалось выполнить вход' }, { status: 500 });
  }
}

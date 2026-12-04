import bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'node:crypto';
import { ensureDatabaseSchema, pool } from '@/server/database';

export async function POST(request: Request) {
  try {
    await ensureDatabaseSchema();
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || !email || !password) {
      return Response.json({ error: 'Заполните имя, email и пароль' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: 'Введите корректный email' }, { status: 400 });
    }
    if (password.length < 8) {
      return Response.json(
        { error: 'Пароль должен содержать не менее 8 символов' },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      const existing = await client.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rowCount) {
        await client.query('ROLLBACK');
        return Response.json({ error: 'Пользователь с таким email уже существует' }, {
          status: 409,
        });
      }

      const userResult = await client.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        [name, email, passwordHash],
      );
      const user = userResult.rows[0];
      const token = randomUUID();
      const tokenHash = createHash('sha256').update(token).digest('hex');

      await client.query(
        `INSERT INTO sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
        [user.id, tokenHash],
      );
      await client.query('COMMIT');

      return Response.json({
        token,
        user: { id: user.id, name: user.name, email: user.email },
      }, { status: 201 });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Registration failed:', error);
    return Response.json({ error: 'Не удалось создать аккаунт' }, { status: 500 });
  }
}

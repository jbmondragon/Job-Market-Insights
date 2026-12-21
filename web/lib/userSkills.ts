import 'server-only';
import { Pool, type PoolClient } from 'pg';

let pool: Pool | undefined;

/**
 * Runs queries as one user. Row-level security in the database hides every other
 * user's rows, see migrations/006_user_skills.sql.
 */
async function asUser<T>(userId: string, run: (client: PoolClient) => Promise<T>) {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.USER_SKILLS_DATABASE_URL, max: 3 });
    // The database closes idle connections. Without a handler that would stop the server.
    pool.on('error', (error) => console.error('Database connection closed:', error.message));
  }
  const client = await pool.connect();
  let failure: Error | undefined;
  try {
    await client.query('begin');
    await client.query("select set_config('app.user_id', $1, true)", [userId]);
    const result = await run(client);
    await client.query('commit');
    return result;
  } catch (error) {
    failure = error as Error;
    throw error;
  } finally {
    client.release(failure); // after an error the connection is closed, which also undoes the changes
  }
}

export const readSkills = (userId: string) =>
  asUser(userId, async (client) => {
    const { rows } = await client.query<{ skill: string }>('select skill from public.user_skills order by skill');
    return rows.map((row) => row.skill);
  });

export const saveSkills = (userId: string, skills: string[]) =>
  asUser(userId, async (client) => {
    await client.query('delete from public.user_skills');
    await client.query(
      'insert into public.user_skills (user_id, skill) select $1, unnest($2::text[])',
      [userId, skills],
    );
  });

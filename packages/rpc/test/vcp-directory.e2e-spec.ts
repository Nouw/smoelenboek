import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { CreateVcpDirectory1770000000000 } from '../src/database/migrations/1770000000000-CreateVcpDirectory';
import { VcpEntity } from '../src/vcp/vcp.entity';

const databaseUrl = process.env.TEST_VCP_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;

suite('VCP directory PostgreSQL migration and persistence', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    if (
      !databaseUrl ||
      !/^\/vcp_.*(?:test|validation)/.test(new URL(databaseUrl).pathname)
    ) {
      throw new Error(
        'TEST_VCP_DATABASE_URL must point to a dedicated vcp_*test or vcp_*validation database.',
      );
    }
    dataSource = new DataSource({
      type: 'postgres',
      url: databaseUrl,
      entities: [VcpEntity],
      migrations: [CreateVcpDirectory1770000000000],
      synchronize: false,
    });
    await dataSource.initialize();
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) await dataSource.destroy();
  });

  it('persists and updates contact details and pictures with database timestamps', async () => {
    const repository = dataSource.getRepository(VcpEntity);
    const id = randomUUID();
    await repository.insert({
      id,
      name: 'Example VCP',
      phone: '+31 6 12345678',
      email: 'vcp@example.org',
    });
    expect(await repository.findOneByOrFail({ id })).toMatchObject({
      name: 'Example VCP',
      imageUrl: null,
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
    await repository.update(
      { id },
      {
        name: 'Updated VCP',
        imageUrl: 'http://localhost/media/objects/vcp-images/example.png',
      },
    );
    expect(await repository.findOneByOrFail({ id })).toMatchObject({
      name: 'Updated VCP',
      imageUrl: expect.stringContaining('vcp-images/'),
    });
    await repository.delete({ id });
    expect(await repository.count()).toBe(0);
  });

  it('enforces required contact names and length constraints in PostgreSQL', async () => {
    const repository = dataSource.getRepository(VcpEntity);
    for (const name of ['', ' ', 'x'.repeat(101)]) {
      await expect(
        repository.insert({
          id: randomUUID(),
          name,
          phone: '0612345678',
          email: 'vcp@example.org',
        }),
      ).rejects.toThrow();
    }
  });

  it('reverts only its own migration and can apply it again', async () => {
    await dataSource.undoLastMigration();
    expect(
      await dataSource.query(
        "SELECT to_regclass('public.vcp_contacts') AS name",
      ),
    ).toEqual([{ name: null }]);
    await dataSource.runMigrations();
    expect(await dataSource.getRepository(VcpEntity).count()).toBe(0);
  });
});

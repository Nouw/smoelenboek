import { describe, expect, it, jest } from '@jest/globals';
import { CreateVcpDirectory1770000000000 } from './migrations/1770000000000-CreateVcpDirectory';
import { createDataSourceOptions } from './typeorm.config';
import { VcpEntity } from '../vcp/vcp.entity';

describe('VCP directory migration', () => {
  it('creates constrained contact storage registered for runtime and CLI', async () => {
    const query = jest.fn<(sql: string) => Promise<void>>(
      async () => undefined,
    );
    await new CreateVcpDirectory1770000000000().up({ query } as never);
    const sql = query.mock.calls.map(([statement]) => statement).join('\n');
    for (const value of [
      'CREATE TABLE "vcp_contacts"',
      '"name" varchar(100) NOT NULL',
      '"phone" varchar(40) NOT NULL',
      '"email" varchar(254) NOT NULL',
      '"imageUrl" varchar NULL',
      '"PK_vcp_contacts"',
      '"CHK_vcp_name"',
    ])
      expect(sql).toContain(value);
    const options = createDataSourceOptions({
      DATABASE_URL: 'postgresql://test:test@localhost/test',
    });
    expect(options.entities).toContain(VcpEntity);
    expect(options.synchronize).toBe(false);
  });

  it('can reverse the new table', async () => {
    const query = jest.fn<(sql: string) => Promise<void>>(
      async () => undefined,
    );
    await new CreateVcpDirectory1770000000000().down({ query } as never);
    expect(query).toHaveBeenCalledWith('DROP TABLE "vcp_contacts"');
  });
});

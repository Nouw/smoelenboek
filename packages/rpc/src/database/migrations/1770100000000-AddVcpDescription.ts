import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVcpDescription1770100000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "vcp_contacts" ADD COLUMN "description" varchar(2000) NULL',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "vcp_contacts" DROP COLUMN "description"',
    );
  }
}

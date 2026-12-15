import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateVcpDirectory1770000000000 implements MigrationInterface {
  name = 'CreateVcpDirectory1770000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "vcp_contacts" (
        "id" uuid NOT NULL,
        "name" varchar(100) NOT NULL,
        "phone" varchar(40) NOT NULL,
        "email" varchar(254) NOT NULL,
        "imageUrl" varchar NULL,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_vcp_contacts" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_vcp_name" CHECK (length(trim("name")) > 0),
        CONSTRAINT "CHK_vcp_phone" CHECK (length(trim("phone")) >= 5),
        CONSTRAINT "CHK_vcp_email" CHECK (length(trim("email")) > 0)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "vcp_contacts"');
  }
}

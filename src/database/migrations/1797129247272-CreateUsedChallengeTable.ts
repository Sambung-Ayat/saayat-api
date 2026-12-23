import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsedChallengeTable1797129247272 implements MigrationInterface {
  name = 'CreateUsedChallengeTable1797129247272';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "used_challenge" ("jti" uuid NOT NULL, "expiresAt" TIMESTAMP NOT NULL, CONSTRAINT "PK_used_challenge_jti" PRIMARY KEY ("jti"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_used_challenge_expiresAt" ON "used_challenge" ("expiresAt")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_used_challenge_expiresAt"`);
    await queryRunner.query(`DROP TABLE "used_challenge"`);
  }
}

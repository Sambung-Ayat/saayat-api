import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

// One row per consumed quiz challenge token; the primary key makes reuse fail.
@Entity('used_challenge')
export class UsedChallenge {
  @PrimaryColumn('uuid')
  jti: string;

  @Index()
  @Column({ type: 'timestamp' })
  expiresAt: Date;
}

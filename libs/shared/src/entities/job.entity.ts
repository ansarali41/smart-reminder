import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Job Entity - Represents a scheduled job in the database
 * Stores information about EventBridge schedules
 */
@Entity('jobs')
export class Job {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'timestamp' })
  triggerAt: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  scheduleArn: string; // ARN of the EventBridge schedule

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: string; // pending, scheduled, completed, failed

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

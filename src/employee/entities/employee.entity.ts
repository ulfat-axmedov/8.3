import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from "typeorm";
import { Factory } from "../../factory/entities/factory.entity";

@Entity()
export class Employee {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  fullName: string;

  @Column()
  position: string;

  @ManyToOne(() => Factory, (factory) => factory.employees, { onDelete: "CASCADE" })
  factory: Factory;
}

import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from "typeorm";
import { Employee } from "../../employee/entities/employee.entity";

@Entity()
export class Factory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  location?: string;

  @OneToMany(() => Employee, (employee) => employee.factory)
  employees: Employee[];
}

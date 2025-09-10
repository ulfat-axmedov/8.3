import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { Employee } from './entities/employee.entity';
import { Factory } from '../factory/entities/factory.entity';

@Injectable()
export class EmployeeService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(Factory)
    private readonly factoryRepository: Repository<Factory>,
  ) {}

  async create(createEmployeeDto: CreateEmployeeDto){
    const factory = await this.factoryRepository.findOne({ where: { id: createEmployeeDto.factoryId } });
    if (!factory) {
      throw new NotFoundException(`Factory with ID "${createEmployeeDto.factoryId}" not found`);
    }
    const employee = this.employeeRepository.create({ ...createEmployeeDto, factory });
    return this.employeeRepository.save(employee);
  }

  async findAll() {
    return this.employeeRepository.find({ relations: ['factory'] });
  }

  async findOne(id: number){
    const employee = await this.employeeRepository.findOne({ where: { id }, relations: ['factory'] });
    if (!employee) {
      throw new NotFoundException(`Employee with ID "${id}" not found`);
    }
    return employee;
  }

  async update(id: number, updateEmployeeDto: UpdateEmployeeDto){
    const employee = await this.findOne(id);
    if (updateEmployeeDto.factoryId) {
      const factory = await this.factoryRepository.findOne({ where: { id: updateEmployeeDto.factoryId } });
      if (!factory) {
        throw new NotFoundException(`Factory with ID "${updateEmployeeDto.factoryId}" not found`);
      }
      employee.factory = factory;
    }
    this.employeeRepository.merge(employee, updateEmployeeDto);
    return this.employeeRepository.save(employee);
  }

  async remove(id: number) {
    const result = await this.employeeRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Employee with ID "${id}" not found`);
    }
  }
}

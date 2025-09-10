import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EmployeeModule } from '../../src/employee/employee.module';
import { Employee } from '../../src/employee/entities/employee.entity';
import { Factory } from '../../src/factory/entities/factory.entity';
import { EmployeeService } from '../../src/employee/employee.service';
import { CreateEmployeeDto } from '../../src/employee/dto/create-employee.dto';
import { UpdateEmployeeDto } from '../../src/employee/dto/update-employee.dto';
import { NotFoundException } from '@nestjs/common';

describe('Employee Integration Tests', () => {
  let app: INestApplication;
  let employeeService: EmployeeService;
  let employeeRepository: Repository<Employee>;
  let factoryRepository: Repository<Factory>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Employee, Factory],
          synchronize: true,
          dropSchema: true,
        }),
        EmployeeModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    employeeService = moduleFixture.get<EmployeeService>(EmployeeService);
    employeeRepository = moduleFixture.get<Repository<Employee>>(getRepositoryToken(Employee));
    factoryRepository = moduleFixture.get<Repository<Factory>>(getRepositoryToken(Factory));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await employeeRepository.clear();
    await factoryRepository.clear();
  });

  describe('Employee Service Integration', () => {
    let testFactory: Factory;

    beforeEach(async () => {
      testFactory = await factoryRepository.save({
        name: 'Test Factory',
        location: 'Test Location'
      });
    });

    it('should create an employee with factory relationship', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: testFactory.id
      };

      const createdEmployee = await employeeService.create(createEmployeeDto);

      expect(createdEmployee).toBeDefined();
      expect(createdEmployee.id).toBeDefined();
      expect(createdEmployee.fullName).toBe(createEmployeeDto.fullName);
      expect(createdEmployee.position).toBe(createEmployeeDto.position);
      expect(createdEmployee.factory).toBeDefined();
      expect(createdEmployee.factory.id).toBe(testFactory.id);

      // Verify it's actually in the database with relations
      const foundEmployee = await employeeRepository.findOne({
        where: { id: createdEmployee.id },
        relations: ['factory']
      });
      expect(foundEmployee).toBeDefined();
      expect(foundEmployee.factory.id).toBe(testFactory.id);
    });

    it('should throw NotFoundException when creating employee with non-existent factory', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 999
      };

      await expect(employeeService.create(createEmployeeDto)).rejects.toThrow(NotFoundException);
    });

    it('should find all employees with factory relations', async () => {
      // Create test data
      const employee1 = await employeeRepository.save({
        fullName: 'Employee 1',
        position: 'Position 1',
        factory: testFactory
      });
      const employee2 = await employeeRepository.save({
        fullName: 'Employee 2',
        position: 'Position 2',
        factory: testFactory
      });

      const employees = await employeeService.findAll();

      expect(employees).toHaveLength(2);
      expect(employees[0].factory).toBeDefined();
      expect(employees[1].factory).toBeDefined();
      expect(employees.map(e => e.id)).toContain(employee1.id);
      expect(employees.map(e => e.id)).toContain(employee2.id);
    });

    it('should find one employee by id with factory relation', async () => {
      const savedEmployee = await employeeRepository.save({
        fullName: 'Test Employee',
        position: 'Test Position',
        factory: testFactory
      });

      const foundEmployee = await employeeService.findOne(savedEmployee.id);

      expect(foundEmployee).toBeDefined();
      expect(foundEmployee.id).toBe(savedEmployee.id);
      expect(foundEmployee.fullName).toBe(savedEmployee.fullName);
      expect(foundEmployee.factory).toBeDefined();
      expect(foundEmployee.factory.id).toBe(testFactory.id);
    });

    it('should throw NotFoundException when employee not found', async () => {
      await expect(employeeService.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('should update employee in database', async () => {
      const savedEmployee = await employeeRepository.save({
        fullName: 'Original Employee',
        position: 'Original Position',
        factory: testFactory
      });

      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'Updated Employee'
      };

      const updatedEmployee = await employeeService.update(savedEmployee.id, updateEmployeeDto);

      expect(updatedEmployee.fullName).toBe('Updated Employee');
      expect(updatedEmployee.position).toBe('Original Position'); // Should remain unchanged

      // Verify in database
      const foundEmployee = await employeeRepository.findOne({
        where: { id: savedEmployee.id },
        relations: ['factory']
      });
      expect(foundEmployee.fullName).toBe('Updated Employee');
    });

    it('should update employee factory relationship', async () => {
      const newFactory = await factoryRepository.save({
        name: 'New Factory',
        location: 'New Location'
      });

      const savedEmployee = await employeeRepository.save({
        fullName: 'Test Employee',
        position: 'Test Position',
        factory: testFactory
      });

      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: newFactory.id
      };

      const updatedEmployee = await employeeService.update(savedEmployee.id, updateEmployeeDto);

      expect(updatedEmployee.factory.id).toBe(newFactory.id);

      // Verify in database
      const foundEmployee = await employeeRepository.findOne({
        where: { id: savedEmployee.id },
        relations: ['factory']
      });
      expect(foundEmployee.factory.id).toBe(newFactory.id);
    });

    it('should throw NotFoundException when updating with non-existent factory', async () => {
      const savedEmployee = await employeeRepository.save({
        fullName: 'Test Employee',
        position: 'Test Position',
        factory: testFactory
      });

      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 999
      };

      await expect(employeeService.update(savedEmployee.id, updateEmployeeDto)).rejects.toThrow(NotFoundException);
    });

    it('should remove employee from database', async () => {
      const savedEmployee = await employeeRepository.save({
        fullName: 'Employee to Delete',
        position: 'Delete Position',
        factory: testFactory
      });

      await employeeService.remove(savedEmployee.id);

      // Verify it's removed from database
      const foundEmployee = await employeeRepository.findOne({ where: { id: savedEmployee.id } });
      expect(foundEmployee).toBeNull();
    });

    it('should throw NotFoundException when trying to remove non-existent employee', async () => {
      await expect(employeeService.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('Database Constraints and Relationships', () => {
    let testFactory: Factory;

    beforeEach(async () => {
      testFactory = await factoryRepository.save({
        name: 'Test Factory',
        location: 'Test Location'
      });
    });

    it('should handle cascade delete when factory is deleted', async () => {
      const savedEmployee = await employeeRepository.save({
        fullName: 'Test Employee',
        position: 'Test Position',
        factory: testFactory
      });

      // Delete the factory
      await factoryRepository.delete(testFactory.id);

      // Employee should be deleted due to CASCADE
      const foundEmployee = await employeeRepository.findOne({ where: { id: savedEmployee.id } });
      expect(foundEmployee).toBeNull();
    });

    it('should handle concurrent employee operations', async () => {
      const createPromises = Array.from({ length: 5 }, (_, i) =>
        employeeService.create({
          fullName: `Concurrent Employee ${i}`,
          position: `Position ${i}`,
          factoryId: testFactory.id
        })
      );

      const createdEmployees = await Promise.all(createPromises);

      expect(createdEmployees).toHaveLength(5);
      createdEmployees.forEach((employee, index) => {
        expect(employee.fullName).toBe(`Concurrent Employee ${index}`);
        expect(employee.factory.id).toBe(testFactory.id);
      });

      // Verify all are in database
      const allEmployees = await employeeService.findAll();
      expect(allEmployees).toHaveLength(5);
    });

    it('should maintain referential integrity', async () => {
      const employee = await employeeService.create({
        fullName: 'Test Employee',
        position: 'Test Position',
        factoryId: testFactory.id
      });

      // Verify the relationship is properly established
      const foundEmployee = await employeeRepository.findOne({
        where: { id: employee.id },
        relations: ['factory']
      });

      expect(foundEmployee.factory).toBeDefined();
      expect(foundEmployee.factory.id).toBe(testFactory.id);
      expect(foundEmployee.factory.name).toBe(testFactory.name);
    });
  });
});
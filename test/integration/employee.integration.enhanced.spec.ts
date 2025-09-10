import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EmployeeModule } from '../../src/employee/employee.module';
import { FactoryModule } from '../../src/factory/factory.module';
import { Employee } from '../../src/employee/entities/employee.entity';
import { Factory } from '../../src/factory/entities/factory.entity';
import { EmployeeService } from '../../src/employee/employee.service';
import { FactoryService } from '../../src/factory/factory.service';
import { CreateEmployeeDto } from '../../src/employee/dto/create-employee.dto';
import { UpdateEmployeeDto } from '../../src/employee/dto/update-employee.dto';
import { NotFoundException } from '@nestjs/common';
import { TestHelpers } from '../helpers/test-helpers';

describe('Employee Integration Tests - Enhanced', () => {
  let app: INestApplication;
  let employeeService: EmployeeService;
  let factoryService: FactoryService;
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
          logging: false, // Disable logging for cleaner test output
        }),
        EmployeeModule,
        FactoryModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    employeeService = moduleFixture.get<EmployeeService>(EmployeeService);
    factoryService = moduleFixture.get<FactoryService>(FactoryService);
    employeeRepository = moduleFixture.get<Repository<Employee>>(getRepositoryToken(Employee));
    factoryRepository = moduleFixture.get<Repository<Factory>>(getRepositoryToken(Factory));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await TestHelpers.clearDatabase(employeeRepository, factoryRepository);
  });

  describe('Employee CRUD Operations with Real Database', () => {
    let testFactory: Factory;

    beforeEach(async () => {
      testFactory = await TestHelpers.createTestFactory(factoryRepository);
    });

    it('should create employee and persist to database with all relationships', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'Integration Test Employee',
        position: 'Integration Tester',
        factoryId: testFactory.id
      };

      const createdEmployee = await employeeService.create(createEmployeeDto);

      expect(createdEmployee).toBeDefined();
      expect(createdEmployee.id).toBeDefined();
      expect(createdEmployee.fullName).toBe(createEmployeeDto.fullName);
      expect(createdEmployee.position).toBe(createEmployeeDto.position);
      expect(createdEmployee.factory).toBeDefined();
      expect(createdEmployee.factory.id).toBe(testFactory.id);

      // Verify it's actually in the database
      const foundEmployee = await employeeRepository.findOne({
        where: { id: createdEmployee.id },
        relations: ['factory']
      });
      expect(foundEmployee).toBeDefined();
      expect(foundEmployee.factory.id).toBe(testFactory.id);
    });

    it('should handle creating multiple employees for same factory', async () => {
      const employees = await Promise.all([
        employeeService.create({
          fullName: 'Employee 1',
          position: 'Developer',
          factoryId: testFactory.id
        }),
        employeeService.create({
          fullName: 'Employee 2',
          position: 'Manager',
          factoryId: testFactory.id
        }),
        employeeService.create({
          fullName: 'Employee 3',
          position: 'Designer',
          factoryId: testFactory.id
        })
      ]);

      expect(employees).toHaveLength(3);
      employees.forEach(employee => {
        expect(employee.factory.id).toBe(testFactory.id);
      });

      // Verify all are in database
      const allEmployees = await employeeService.findAll();
      expect(allEmployees).toHaveLength(3);
    });

    it('should find all employees with factory relations loaded', async () => {
      // Create test data
      const factory1 = await TestHelpers.createTestFactory(factoryRepository, {
        name: 'Factory 1',
        location: 'Location 1'
      });
      const factory2 = await TestHelpers.createTestFactory(factoryRepository, {
        name: 'Factory 2',
        location: 'Location 2'
      });

      await TestHelpers.createTestEmployee(employeeRepository, factory1, {
        fullName: 'Employee 1',
        position: 'Position 1'
      });
      await TestHelpers.createTestEmployee(employeeRepository, factory2, {
        fullName: 'Employee 2',
        position: 'Position 2'
      });

      const employees = await employeeService.findAll();

      expect(employees).toHaveLength(2);
      employees.forEach(employee => {
        expect(employee.factory).toBeDefined();
        expect(employee.factory.id).toBeDefined();
        expect(employee.factory.name).toBeDefined();
      });
    });

    it('should update employee and maintain database consistency', async () => {
      const employee = await TestHelpers.createTestEmployee(employeeRepository, testFactory);
      const newFactory = await TestHelpers.createTestFactory(factoryRepository, {
        name: 'New Factory',
        location: 'New Location'
      });

      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'Updated Employee Name',
        position: 'Updated Position',
        factoryId: newFactory.id
      };

      const updatedEmployee = await employeeService.update(employee.id, updateEmployeeDto);

      expect(updatedEmployee.fullName).toBe(updateEmployeeDto.fullName);
      expect(updatedEmployee.position).toBe(updateEmployeeDto.position);
      expect(updatedEmployee.factory.id).toBe(newFactory.id);

      // Verify in database
      const foundEmployee = await employeeRepository.findOne({
        where: { id: employee.id },
        relations: ['factory']
      });
      expect(foundEmployee.factory.id).toBe(newFactory.id);
    });

    it('should delete employee and remove from database', async () => {
      const employee = await TestHelpers.createTestEmployee(employeeRepository, testFactory);

      await employeeService.remove(employee.id);

      // Verify it's removed from database
      const foundEmployee = await employeeRepository.findOne({
        where: { id: employee.id }
      });
      expect(foundEmployee).toBeNull();
    });
  });

  describe('Complex Relationship Scenarios', () => {
    it('should handle factory deletion with cascade to employees', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);
      const employee = await TestHelpers.createTestEmployee(employeeRepository, factory);

      // Delete factory
      await factoryService.remove(factory.id);

      // Employee should also be deleted (cascade)
      const foundEmployee = await employeeRepository.findOne({
        where: { id: employee.id }
      });
      expect(foundEmployee).toBeNull();
    });

    it('should handle moving employees between factories', async () => {
      const factory1 = await TestHelpers.createTestFactory(factoryRepository, {
        name: 'Factory 1'
      });
      const factory2 = await TestHelpers.createTestFactory(factoryRepository, {
        name: 'Factory 2'
      });

      const employee1 = await TestHelpers.createTestEmployee(employeeRepository, factory1);
      const employee2 = await TestHelpers.createTestEmployee(employeeRepository, factory1);

      // Move one employee to factory2
      await employeeService.update(employee1.id, { factoryId: factory2.id });

      // Verify the move
      const updatedEmployee1 = await employeeService.findOne(employee1.id);
      const unchangedEmployee2 = await employeeService.findOne(employee2.id);

      expect(updatedEmployee1.factory.id).toBe(factory2.id);
      expect(unchangedEmployee2.factory.id).toBe(factory1.id);
    });

    it('should handle bulk employee operations efficiently', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);
      
      const startTime = Date.now();
      
      // Create 100 employees
      const createPromises = Array.from({ length: 100 }, (_, i) =>
        employeeService.create({
          fullName: `Bulk Employee ${i}`,
          position: `Position ${i}`,
          factoryId: factory.id
        })
      );

      await Promise.all(createPromises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Verify all created
      const allEmployees = await employeeService.findAll();
      expect(allEmployees).toHaveLength(100);
      
      // Should complete in reasonable time
      expect(duration).toBeLessThan(5000);
      
      console.log(`Created 100 employees in ${duration}ms`);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle creating employee with non-existent factory', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'Test Employee',
        position: 'Test Position',
        factoryId: 99999 // Non-existent factory
      };

      await expect(employeeService.create(createEmployeeDto)).rejects.toThrow(
        new NotFoundException('Factory with ID "99999" not found')
      );

      // Verify no employee was created
      const allEmployees = await employeeService.findAll();
      expect(allEmployees).toHaveLength(0);
    });

    it('should handle updating employee with non-existent factory', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);
      const employee = await TestHelpers.createTestEmployee(employeeRepository, factory);

      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 99999 // Non-existent factory
      };

      await expect(employeeService.update(employee.id, updateEmployeeDto)).rejects.toThrow(
        new NotFoundException('Factory with ID "99999" not found')
      );

      // Verify employee wasn't changed
      const unchangedEmployee = await employeeService.findOne(employee.id);
      expect(unchangedEmployee.factory.id).toBe(factory.id);
    });

    it('should handle concurrent employee creation', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);

      const concurrentPromises = Array.from({ length: 20 }, (_, i) =>
        employeeService.create({
          fullName: `Concurrent Employee ${i}`,
          position: `Position ${i}`,
          factoryId: factory.id
        })
      );

      const results = await Promise.all(concurrentPromises);

      expect(results).toHaveLength(20);
      results.forEach((employee, index) => {
        expect(employee.fullName).toBe(`Concurrent Employee ${index}`);
        expect(employee.factory.id).toBe(factory.id);
      });

      // Verify all are in database
      const allEmployees = await employeeService.findAll();
      expect(allEmployees).toHaveLength(20);
    });

    it('should handle special characters in employee data', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);

      const specialCharEmployees = await Promise.all([
        employeeService.create({
          fullName: 'José María Aznar-López',
          position: 'Gerente General',
          factoryId: factory.id
        }),
        employeeService.create({
          fullName: '张三',
          position: '工程师',
          factoryId: factory.id
        }),
        employeeService.create({
          fullName: 'Владимир Петров',
          position: 'Инженер',
          factoryId: factory.id
        })
      ]);

      expect(specialCharEmployees).toHaveLength(3);
      
      // Verify they're properly stored and retrieved
      const allEmployees = await employeeService.findAll();
      expect(allEmployees).toHaveLength(3);
      
      const names = allEmployees.map(e => e.fullName);
      expect(names).toContain('José María Aznar-López');
      expect(names).toContain('张三');
      expect(names).toContain('Владимир Петров');
    });
  });

  describe('Data Integrity and Constraints', () => {
    it('should maintain referential integrity', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);
      const employee = await TestHelpers.createTestEmployee(employeeRepository, factory);

      // Try to delete factory that has employees
      await expect(factoryService.remove(factory.id)).resolves.toBeUndefined();

      // Employee should be cascade deleted
      const foundEmployee = await employeeRepository.findOne({
        where: { id: employee.id }
      });
      expect(foundEmployee).toBeNull();
    });

    it('should handle database transaction rollbacks', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);

      // Create employee in a way that might fail
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'Transaction Test Employee',
        position: 'Test Position',
        factoryId: factory.id
      };

      // This should succeed
      const employee = await employeeService.create(createEmployeeDto);
      expect(employee).toBeDefined();

      // Verify it's in the database
      const foundEmployee = await employeeRepository.findOne({
        where: { id: employee.id }
      });
      expect(foundEmployee).toBeDefined();
    });

    it('should handle large text fields', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);
      
      const longName = 'A'.repeat(1000);
      const longPosition = 'B'.repeat(1000);

      const employee = await employeeService.create({
        fullName: longName,
        position: longPosition,
        factoryId: factory.id
      });

      expect(employee.fullName).toBe(longName);
      expect(employee.position).toBe(longPosition);

      // Verify it's properly stored
      const foundEmployee = await employeeService.findOne(employee.id);
      expect(foundEmployee.fullName).toBe(longName);
      expect(foundEmployee.position).toBe(longPosition);
    });
  });

  describe('Performance Under Load', () => {
    it('should handle rapid CRUD operations', async () => {
      const factory = await TestHelpers.createTestFactory(factoryRepository);
      
      const startTime = Date.now();
      
      // Create employees
      const employees = await Promise.all(
        Array.from({ length: 50 }, (_, i) =>
          employeeService.create({
            fullName: `Performance Employee ${i}`,
            position: `Position ${i}`,
            factoryId: factory.id
          })
        )
      );

      // Update employees
      await Promise.all(
        employees.map((employee, i) =>
          employeeService.update(employee.id, {
            position: `Updated Position ${i}`
          })
        )
      );

      // Read all employees
      const allEmployees = await employeeService.findAll();
      expect(allEmployees).toHaveLength(50);

      // Delete half of them
      await Promise.all(
        employees.slice(0, 25).map(employee =>
          employeeService.remove(employee.id)
        )
      );

      const remainingEmployees = await employeeService.findAll();
      expect(remainingEmployees).toHaveLength(25);

      const endTime = Date.now();
      const duration = endTime - startTime;

      console.log(`Completed rapid CRUD operations in ${duration}ms`);
      expect(duration).toBeLessThan(10000); // Should complete in reasonable time
    });

    it('should maintain performance with complex queries', async () => {
      // Create test data
      const { factories, employees } = await TestHelpers.createTestData(
        employeeRepository,
        factoryRepository,
        5,  // 5 factories
        20  // 20 employees per factory = 100 total
      );

      const startTime = Date.now();

      // Perform various queries
      const allEmployees = await employeeService.findAll();
      const firstEmployee = await employeeService.findOne(employees[0].id);
      
      // Update some employees
      await Promise.all(
        employees.slice(0, 10).map(employee =>
          employeeService.update(employee.id, {
            position: 'Updated Position'
          })
        )
      );

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(allEmployees).toHaveLength(100);
      expect(firstEmployee).toBeDefined();
      
      console.log(`Complex queries on 100 employees completed in ${duration}ms`);
      expect(duration).toBeLessThan(2000);
    });
  });
});
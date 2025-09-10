import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AppModule } from '../../src/app.module';
import { Factory } from '../../src/factory/entities/factory.entity';
import { Employee } from '../../src/employee/entities/employee.entity';
import { FactoryService } from '../../src/factory/factory.service';
import { EmployeeService } from '../../src/employee/employee.service';
import { TestHelpers } from '../helpers/test-helpers';

describe('Performance Tests', () => {
  let app: INestApplication;
  let factoryService: FactoryService;
  let employeeService: EmployeeService;
  let factoryRepository: Repository<Factory>;
  let employeeRepository: Repository<Employee>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [Factory, Employee],
          synchronize: true,
          dropSchema: true,
        }),
        AppModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    factoryService = moduleFixture.get<FactoryService>(FactoryService);
    employeeService = moduleFixture.get<EmployeeService>(EmployeeService);
    factoryRepository = moduleFixture.get<Repository<Factory>>(getRepositoryToken(Factory));
    employeeRepository = moduleFixture.get<Repository<Employee>>(getRepositoryToken(Employee));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await TestHelpers.clearDatabase(employeeRepository, factoryRepository);
  });

  describe('Factory Performance Tests', () => {
    it('should handle creating 100 factories quickly', async () => {
      const startTime = Date.now();
      const promises: Promise<Factory>[] = [];

      for (let i = 0; i < 100; i++) {
        const factoryData = TestHelpers.generateRandomFactoryData();
        promises.push(factoryService.create(factoryData));
      }

      const factories = await Promise.all(promises);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(factories).toHaveLength(100);
      expect(duration).toBeLessThan(5000); // Should complete in less than 5 seconds
      
      console.log(`Created 100 factories in ${duration}ms`);
    });

    it('should handle finding all factories with large dataset', async () => {
      // Create test data
      await TestHelpers.createMultipleFactories(factoryRepository, 500);

      const startTime = Date.now();
      const factories = await factoryService.findAll();
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(factories).toHaveLength(500);
      expect(duration).toBeLessThan(1000); // Should complete in less than 1 second
      
      console.log(`Retrieved 500 factories in ${duration}ms`);
    });

    it('should handle concurrent factory operations', async () => {
      const startTime = Date.now();
      
      // Create concurrent operations
      const createPromises = Array.from({ length: 50 }, (_, i) =>
        factoryService.create({
          name: `Concurrent Factory ${i}`,
          location: `Location ${i}`
        })
      );

      const readPromises = Array.from({ length: 50 }, () =>
        factoryService.findAll()
      );

      await Promise.all([...createPromises, ...readPromises]);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(3000); // Should complete in less than 3 seconds
      
      console.log(`Completed 100 concurrent operations in ${duration}ms`);
    });
  });

  describe('Employee Performance Tests', () => {
    let testFactory: Factory;

    beforeEach(async () => {
      testFactory = await TestHelpers.createTestFactory(factoryRepository);
    });

    it('should handle creating 200 employees quickly', async () => {
      const startTime = Date.now();
      const promises: Promise<Employee>[] = [];

      for (let i = 0; i < 200; i++) {
        const employeeData = {
          ...TestHelpers.generateRandomEmployeeData(),
          factoryId: testFactory.id
        };
        promises.push(employeeService.create(employeeData));
      }

      const employees = await Promise.all(promises);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(employees).toHaveLength(200);
      expect(duration).toBeLessThan(8000); // Should complete in less than 8 seconds
      
      console.log(`Created 200 employees in ${duration}ms`);
    });

    it('should handle finding all employees with relations efficiently', async () => {
      // Create test data
      const { employees } = await TestHelpers.createTestData(
        employeeRepository,
        factoryRepository,
        10, // 10 factories
        50  // 50 employees per factory = 500 total
      );

      const startTime = Date.now();
      const allEmployees = await employeeService.findAll();
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(allEmployees).toHaveLength(500);
      expect(duration).toBeLessThan(2000); // Should complete in less than 2 seconds
      
      console.log(`Retrieved 500 employees with relations in ${duration}ms`);
    });

    it('should handle bulk employee updates efficiently', async () => {
      // Create test employees
      const employees = await TestHelpers.createMultipleEmployees(
        employeeRepository,
        testFactory,
        100
      );

      const startTime = Date.now();
      
      const updatePromises = employees.map((employee, index) =>
        employeeService.update(employee.id, {
          position: `Updated Position ${index}`
        })
      );

      await Promise.all(updatePromises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(5000); // Should complete in less than 5 seconds
      
      console.log(`Updated 100 employees in ${duration}ms`);
    });
  });

  describe('Complex Performance Scenarios', () => {
    it('should handle mixed operations under load', async () => {
      const startTime = Date.now();
      
      // Create initial data
      const factories = await TestHelpers.createMultipleFactories(factoryRepository, 10);
      
      // Mixed operations
      const operations: Promise<any>[] = [];
      
      // Create operations
      for (let i = 0; i < 50; i++) {
        const randomFactory = factories[Math.floor(Math.random() * factories.length)];
        operations.push(
          employeeService.create({
            ...TestHelpers.generateRandomEmployeeData(),
            factoryId: randomFactory.id
          })
        );
      }
      
      // Read operations
      for (let i = 0; i < 30; i++) {
        operations.push(factoryService.findAll());
        operations.push(employeeService.findAll());
      }
      
      // Update operations
      for (let i = 0; i < 20; i++) {
        const randomFactory = factories[Math.floor(Math.random() * factories.length)];
        operations.push(
          factoryService.update(randomFactory.id, {
            name: `Updated Factory ${i}`
          })
        );
      }

      await Promise.all(operations);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(10000); // Should complete in less than 10 seconds
      
      console.log(`Completed 100 mixed operations in ${duration}ms`);
    });

    it('should maintain performance with large dataset', async () => {
      // Create large dataset
      await TestHelpers.createTestData(
        employeeRepository,
        factoryRepository,
        20,  // 20 factories
        100  // 100 employees per factory = 2000 total
      );

      // Test various operations on large dataset
      const startTime = Date.now();
      
      const operations = [
        factoryService.findAll(),
        employeeService.findAll(),
        factoryService.findOne(1),
        employeeService.findOne(1),
        factoryService.create({
          name: 'New Factory',
          location: 'New Location'
        }),
        employeeService.create({
          fullName: 'New Employee',
          position: 'New Position',
          factoryId: 1
        })
      ];

      await Promise.all(operations);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(3000); // Should complete in less than 3 seconds
      
      console.log(`Completed operations on large dataset (2000+ records) in ${duration}ms`);
    });
  });

  describe('Memory Usage Tests', () => {
    it('should not have memory leaks during bulk operations', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Perform bulk operations
      for (let batch = 0; batch < 10; batch++) {
        const factories = await TestHelpers.createMultipleFactories(factoryRepository, 50);
        
        for (const factory of factories) {
          await TestHelpers.createMultipleEmployees(employeeRepository, factory, 10);
        }
        
        // Clear data to simulate cleanup
        await TestHelpers.clearDatabase(employeeRepository, factoryRepository);
        
        // Force garbage collection if available
        if (global.gc) {
          global.gc();
        }
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      const memoryIncreaseInMB = memoryIncrease / 1024 / 1024;
      
      console.log(`Memory increase: ${memoryIncreaseInMB.toFixed(2)} MB`);
      
      // Memory increase should be reasonable (less than 50MB)
      expect(memoryIncreaseInMB).toBeLessThan(50);
    });
  });
});
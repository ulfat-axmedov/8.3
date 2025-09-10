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
import { AdvancedTestHelpers } from '../helpers/advanced-test-helpers';

describe('Enhanced Performance Tests', () => {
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
          logging: false, // Disable logging for performance tests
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
    await AdvancedTestHelpers.resetDatabase(employeeRepository, factoryRepository);
  });

  describe('Scalability Tests', () => {
    it('should handle creating 1000 factories efficiently', async () => {
      const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(async () => {
        const operations = Array.from({ length: 1000 }, () => 
          () => factoryService.create(AdvancedTestHelpers.generateRandomFactoryData())
        );

        return await AdvancedTestHelpers.performConcurrentOperations(operations, 50);
      });

      expect(result.results).toHaveLength(1000);
      expect(executionTime).toBeLessThan(10000); // Should complete in less than 10 seconds
      expect(result.metrics.operationsPerSecond).toBeGreaterThan(50); // At least 50 ops/sec

      console.log(`Created 1000 factories in ${executionTime}ms (${result.metrics.operationsPerSecond.toFixed(2)} ops/sec)`);
    });

    it('should handle creating 5000 employees across 100 factories', async () => {
      // First create factories
      const { factories } = await AdvancedTestHelpers.createLargeDataset(
        employeeRepository,
        factoryRepository,
        100,
        0 // No employees yet
      );

      const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(async () => {
        const operations = Array.from({ length: 5000 }, (_, i) => {
          const randomFactory = factories[Math.floor(Math.random() * factories.length)];
          const employeeData = AdvancedTestHelpers.generateRandomEmployeeData();
          
          return () => employeeService.create({
            ...employeeData,
            factoryId: randomFactory.id
          });
        });

        return await AdvancedTestHelpers.performConcurrentOperations(operations, 100);
      });

      expect(result.results).toHaveLength(5000);
      expect(executionTime).toBeLessThan(30000); // Should complete in less than 30 seconds
      
      console.log(`Created 5000 employees in ${executionTime}ms (${result.metrics.operationsPerSecond.toFixed(2)} ops/sec)`);
    });

    it('should efficiently query large datasets', async () => {
      // Create large dataset
      const { factories, employees } = await AdvancedTestHelpers.createLargeDataset(
        employeeRepository,
        factoryRepository,
        50,  // 50 factories
        100  // 100 employees per factory = 5000 total
      );

      const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(async () => {
        const operations = [
          () => factoryService.findAll(),
          () => employeeService.findAll(),
          () => factoryService.findOne(factories[0].id),
          () => employeeService.findOne(employees[0].id),
          () => factoryService.findOne(factories[25].id),
          () => employeeService.findOne(employees[2500].id)
        ];

        return await Promise.all(operations.map(op => op()));
      });

      expect(result[0]).toHaveLength(50); // All factories
      expect(result[1]).toHaveLength(5000); // All employees
      expect(executionTime).toBeLessThan(3000); // Should complete in less than 3 seconds

      console.log(`Queried large dataset (5000+ records) in ${executionTime}ms`);
    });
  });

  describe('Concurrent Operations Stress Tests', () => {
    it('should handle 200 concurrent read operations', async () => {
      // Create test data
      const { factories, employees } = await AdvancedTestHelpers.createComprehensiveTestData(
        employeeRepository,
        factoryRepository,
        { factoryCount: 10, employeePerFactory: 20 }
      );

      const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(async () => {
        const operations = Array.from({ length: 200 }, (_, i) => {
          if (i % 4 === 0) {
            return () => factoryService.findAll();
          } else if (i % 4 === 1) {
            return () => employeeService.findAll();
          } else if (i % 4 === 2) {
            const randomFactory = factories[Math.floor(Math.random() * factories.length)];
            return () => factoryService.findOne(randomFactory.id);
          } else {
            const randomEmployee = employees[Math.floor(Math.random() * employees.length)];
            return () => employeeService.findOne(randomEmployee.id);
          }
        });

        return await AdvancedTestHelpers.performConcurrentOperations(operations, 50);
      });

      expect(result.results).toHaveLength(200);
      expect(executionTime).toBeLessThan(5000); // Should complete in less than 5 seconds

      console.log(`Completed 200 concurrent read operations in ${executionTime}ms`);
    });

    it('should handle mixed CRUD operations under high load', async () => {
      // Create initial data
      const { factories } = await AdvancedTestHelpers.createComprehensiveTestData(
        employeeRepository,
        factoryRepository,
        { factoryCount: 20, employeePerFactory: 10 }
      );

      const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(async () => {
        const operations: (() => Promise<any>)[] = [];

        // Create operations (40%)
        for (let i = 0; i < 40; i++) {
          if (i % 2 === 0) {
            operations.push(() => factoryService.create(AdvancedTestHelpers.generateRandomFactoryData()));
          } else {
            const randomFactory = factories[Math.floor(Math.random() * factories.length)];
            operations.push(() => employeeService.create({
              ...AdvancedTestHelpers.generateRandomEmployeeData(),
              factoryId: randomFactory.id
            }));
          }
        }

        // Read operations (40%)
        for (let i = 0; i < 40; i++) {
          if (i % 2 === 0) {
            operations.push(() => factoryService.findAll());
          } else {
            operations.push(() => employeeService.findAll());
          }
        }

        // Update operations (20%)
        for (let i = 0; i < 20; i++) {
          if (i % 2 === 0) {
            const randomFactory = factories[Math.floor(Math.random() * factories.length)];
            operations.push(() => factoryService.update(randomFactory.id, {
              name: `Updated Factory ${Date.now()}`
            }));
          } else {
            operations.push(() => {
              // We'll update the first employee we can find
              return employeeService.findAll().then(employees => {
                if (employees.length > 0) {
                  return employeeService.update(employees[0].id, {
                    position: `Updated Position ${Date.now()}`
                  });
                }
                return Promise.resolve();
              });
            });
          }
        }

        return await AdvancedTestHelpers.performConcurrentOperations(operations, 25);
      });

      expect(result.results).toHaveLength(100);
      expect(executionTime).toBeLessThan(15000); // Should complete in less than 15 seconds

      console.log(`Completed 100 mixed CRUD operations in ${executionTime}ms`);
    });

    it('should handle database connection pool stress', async () => {
      const testResult = await AdvancedTestHelpers.testConnectionPool(
        () => factoryService.findAll(),
        50, // 50 concurrent connections
        20  // 20 operations per connection
      );

      expect(testResult.success).toBe(true);
      expect(testResult.completedOperations).toBe(1000); // 50 * 20
      expect(testResult.errors).toHaveLength(0);
      expect(testResult.averageResponseTime).toBeLessThan(100); // Less than 100ms average

      console.log(`Connection pool test: ${testResult.completedOperations} operations, avg response time: ${testResult.averageResponseTime.toFixed(2)}ms`);
    });
  });

  describe('Memory Management Tests', () => {
    it('should not have memory leaks during bulk operations', async () => {
      const leakTest = await AdvancedTestHelpers.detectMemoryLeaks(
        async () => {
          // Create and delete data repeatedly
          const factory = await factoryService.create({
            name: `Memory Test Factory ${Date.now()}`,
            location: 'Memory Test Location'
          });

          const employees = await Promise.all(
            Array.from({ length: 10 }, (_, i) =>
              employeeService.create({
                fullName: `Memory Test Employee ${i}`,
                position: `Position ${i}`,
                factoryId: factory.id
              })
            )
          );

          // Read operations
          await factoryService.findAll();
          await employeeService.findAll();

          // Update operations
          await factoryService.update(factory.id, { name: `Updated ${Date.now()}` });
          
          // Delete operations
          for (const employee of employees) {
            await employeeService.remove(employee.id);
          }
          await factoryService.remove(factory.id);
        },
        50, // 50 iterations
        30 * 1024 * 1024 // 30MB threshold
      );

      expect(leakTest.hasLeak).toBe(false);
      expect(leakTest.iterationsCompleted).toBe(50);

      console.log(`Memory leak test: ${leakTest.memoryIncrease / 1024 / 1024}MB increase over ${leakTest.iterationsCompleted} iterations`);
    });

    it('should handle large object creation without excessive memory usage', async () => {
      const initialMemory = process.memoryUsage().heapUsed;

      // Create large dataset
      const { metrics } = await AdvancedTestHelpers.createLargeDataset(
        employeeRepository,
        factoryRepository,
        100,  // 100 factories
        50    // 50 employees per factory = 5000 total
      );

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      expect(memoryIncrease).toBeLessThan(100 * 1024 * 1024); // Less than 100MB
      expect(metrics.operationsPerSecond).toBeGreaterThan(10); // At least 10 ops/sec

      console.log(`Created 5100 objects using ${memoryIncrease / 1024 / 1024}MB memory in ${metrics.duration}ms`);
    });
  });

  describe('Data Integrity Under Load', () => {
    it('should maintain data consistency during concurrent operations', async () => {
      const initialStats = await AdvancedTestHelpers.getDatabaseStats(
        employeeRepository,
        factoryRepository
      );

      // Perform many concurrent operations
      const operations = Array.from({ length: 100 }, (_, i) => {
        if (i % 3 === 0) {
          return () => factoryService.create({
            name: `Consistency Test Factory ${i}`,
            location: `Location ${i}`
          });
        } else if (i % 3 === 1) {
          return async () => {
            const factories = await factoryService.findAll();
            if (factories.length > 0) {
              const randomFactory = factories[Math.floor(Math.random() * factories.length)];
              return employeeService.create({
                fullName: `Consistency Test Employee ${i}`,
                position: `Position ${i}`,
                factoryId: randomFactory.id
              });
            }
          };
        } else {
          return () => factoryService.findAll();
        }
      });

      await AdvancedTestHelpers.performConcurrentOperations(operations, 20);

      const finalStats = await AdvancedTestHelpers.getDatabaseStats(
        employeeRepository,
        factoryRepository
      );

      // Verify data integrity
      expect(finalStats.orphanedEmployees).toBe(0); // No orphaned employees
      expect(finalStats.factoryCount).toBeGreaterThan(initialStats.factoryCount);
      expect(finalStats.employeeCount).toBeGreaterThan(initialStats.employeeCount);

      console.log(`Data integrity maintained: ${finalStats.factoryCount} factories, ${finalStats.employeeCount} employees, ${finalStats.orphanedEmployees} orphaned`);
    });

    it('should handle transaction rollbacks correctly', async () => {
      const initialStats = await AdvancedTestHelpers.getDatabaseStats(
        employeeRepository,
        factoryRepository
      );

      // Try to create employees with non-existent factories (should fail)
      const failingOperations = Array.from({ length: 50 }, (_, i) => 
        () => employeeService.create({
          fullName: `Failing Employee ${i}`,
          position: `Position ${i}`,
          factoryId: 99999 // Non-existent factory
        }).catch(() => null) // Catch and ignore errors
      );

      await AdvancedTestHelpers.performConcurrentOperations(failingOperations, 10);

      const finalStats = await AdvancedTestHelpers.getDatabaseStats(
        employeeRepository,
        factoryRepository
      );

      // Database should be unchanged
      expect(finalStats.factoryCount).toBe(initialStats.factoryCount);
      expect(finalStats.employeeCount).toBe(initialStats.employeeCount);
      expect(finalStats.orphanedEmployees).toBe(0);

      console.log('Transaction rollback test passed: database state unchanged after failed operations');
    });
  });

  describe('Query Performance Optimization', () => {
    it('should efficiently handle complex queries with relations', async () => {
      // Create test data with relations
      await AdvancedTestHelpers.createComprehensiveTestData(
        employeeRepository,
        factoryRepository,
        { factoryCount: 50, employeePerFactory: 40 } // 2000 employees
      );

      const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(async () => {
        // Complex query: find all employees with their factories
        return await employeeService.findAll();
      });

      expect(result).toHaveLength(2000);
      expect(executionTime).toBeLessThan(2000); // Should complete in less than 2 seconds
      
      // Verify relations are loaded
      result.forEach(employee => {
        expect(employee.factory).toBeDefined();
        expect(employee.factory.id).toBeDefined();
      });

      console.log(`Complex query with relations completed in ${executionTime}ms for 2000 records`);
    });

    it('should handle batch operations efficiently', async () => {
      const factoryData = Array.from({ length: 100 }, (_, i) => ({
        name: `Batch Factory ${i}`,
        location: `Batch Location ${i}`
      }));

      const { result, executionTime } = await AdvancedTestHelpers.measureExecutionTime(async () => {
        return await AdvancedTestHelpers.executeBatch(
          factoryData,
          (data) => factoryService.create(data),
          20 // Batch size of 20
        );
      });

      expect(result).toHaveLength(100);
      expect(executionTime).toBeLessThan(5000); // Should complete in less than 5 seconds

      console.log(`Batch operations completed in ${executionTime}ms for 100 items`);
    });
  });

  describe('Resource Utilization Tests', () => {
    it('should efficiently utilize CPU during intensive operations', async () => {
      const startTime = process.hrtime.bigint();
      const startCpuUsage = process.cpuUsage();

      // CPU-intensive operations
      const operations = Array.from({ length: 500 }, (_, i) => 
        () => factoryService.create({
          name: `CPU Test Factory ${i}`,
          location: `CPU Test Location ${i}`
        })
      );

      await AdvancedTestHelpers.performConcurrentOperations(operations, 50);

      const endTime = process.hrtime.bigint();
      const endCpuUsage = process.cpuUsage(startCpuUsage);

      const wallClockTime = Number(endTime - startTime) / 1000000; // Convert to milliseconds
      const cpuTime = (endCpuUsage.user + endCpuUsage.system) / 1000; // Convert to milliseconds

      const cpuUtilization = (cpuTime / wallClockTime) * 100;

      expect(cpuUtilization).toBeLessThan(200); // Should not exceed 200% (2 cores)
      expect(wallClockTime).toBeLessThan(10000); // Should complete in less than 10 seconds

      console.log(`CPU utilization: ${cpuUtilization.toFixed(2)}% over ${wallClockTime.toFixed(2)}ms`);
    });

    it('should handle database connection limits gracefully', async () => {
      // Test with many concurrent connections
      const connectionPromises = Array.from({ length: 100 }, () =>
        factoryService.findAll()
      );

      const startTime = Date.now();
      const results = await Promise.all(connectionPromises);
      const endTime = Date.now();

      expect(results).toHaveLength(100);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete in reasonable time

      console.log(`100 concurrent connections handled in ${endTime - startTime}ms`);
    });
  });
});
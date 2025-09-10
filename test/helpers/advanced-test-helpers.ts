import { Repository } from 'typeorm';
import { Factory } from '../../src/factory/entities/factory.entity';
import { Employee } from '../../src/employee/entities/employee.entity';
import { CreateFactoryDto } from '../../src/factory/dto/create-factory.dto';
import { CreateEmployeeDto } from '../../src/employee/dto/create-employee.dto';

export interface TestDataOptions {
  factoryCount?: number;
  employeePerFactory?: number;
  useRandomData?: boolean;
  includeSpecialCharacters?: boolean;
}

export interface PerformanceMetrics {
  duration: number;
  memoryUsed: number;
  operationsPerSecond: number;
}

export class AdvancedTestHelpers {
  /**
   * Keng qamrovli test ma'lumotlarini yaratish
   */
  static async createComprehensiveTestData(
    employeeRepository: Repository<Employee>,
    factoryRepository: Repository<Factory>,
    options: TestDataOptions = {}
  ): Promise<{ factories: Factory[], employees: Employee[] }> {
    const {
      factoryCount = 3,
      employeePerFactory = 5,
      useRandomData = false,
      includeSpecialCharacters = false
    } = options;

    const factories: Factory[] = [];
    const employees: Employee[] = [];

    for (let i = 0; i < factoryCount; i++) {
      let factoryData: CreateFactoryDto;
      
      if (useRandomData) {
        factoryData = this.generateRandomFactoryData();
      } else if (includeSpecialCharacters) {
        factoryData = this.generateSpecialCharacterFactoryData(i);
      } else {
        factoryData = {
          name: `Test Factory ${i + 1}`,
          location: `Test Location ${i + 1}`
        };
      }

      const factory = await factoryRepository.save(factoryData);
      factories.push(factory);

      // Har bir factory uchun employeelar yaratish
      for (let j = 0; j < employeePerFactory; j++) {
        let employeeData: Partial<Employee>;
        
        if (useRandomData) {
          const randomData = this.generateRandomEmployeeData();
          employeeData = {
            fullName: randomData.fullName,
            position: randomData.position,
            factory
          };
        } else if (includeSpecialCharacters) {
          employeeData = this.generateSpecialCharacterEmployeeData(i, j, factory);
        } else {
          employeeData = {
            fullName: `Employee ${i + 1}-${j + 1}`,
            position: `Position ${i + 1}-${j + 1}`,
            factory
          };
        }

        const employee = await employeeRepository.save(employeeData);
        employees.push(employee);
      }
    }

    return { factories, employees };
  }

  /**
   * Maxsus belgilar bilan factory ma'lumotlari
   */
  static generateSpecialCharacterFactoryData(index: number): CreateFactoryDto {
    const specialFactories = [
      { name: 'José & María Factory', location: 'São Paulo, Brazil' },
      { name: '北京工厂', location: '中国北京市' },
      { name: 'Завод "Прогресс"', location: 'Москва, Россия' },
      { name: 'Factory Müller & Co.', location: 'München, Deutschland' },
      { name: 'مصنع الأمل', location: 'الرياض، السعودية' }
    ];

    return specialFactories[index % specialFactories.length];
  }

  /**
   * Maxsus belgilar bilan employee ma'lumotlari
   */
  static generateSpecialCharacterEmployeeData(
    factoryIndex: number,
    employeeIndex: number,
    factory: Factory
  ): Partial<Employee> {
    const specialEmployees = [
      { fullName: 'José María Aznar-López', position: 'Gerente General' },
      { fullName: '张三', position: '工程师' },
      { fullName: 'Владимир Петров', position: 'Инженер' },
      { fullName: 'François Müller', position: 'Ingénieur' },
      { fullName: 'أحمد محمد', position: 'مهندس' },
      { fullName: 'Søren Kierkegaard', position: 'Filosof' },
      { fullName: 'Ñoño Pérez', position: 'Técnico' },
      { fullName: 'Łukasz Kowalski', position: 'Programista' }
    ];

    const employeeData = specialEmployees[(factoryIndex + employeeIndex) % specialEmployees.length];
    return {
      ...employeeData,
      factory
    };
  }

  /**
   * Performance testlari uchun katta hajmdagi ma'lumotlar
   */
  static async createLargeDataset(
    employeeRepository: Repository<Employee>,
    factoryRepository: Repository<Factory>,
    factoryCount: number,
    employeePerFactory: number
  ): Promise<{ factories: Factory[], employees: Employee[], metrics: PerformanceMetrics }> {
    const startTime = Date.now();
    const initialMemory = process.memoryUsage().heapUsed;

    const factories: Factory[] = [];
    const employees: Employee[] = [];

    // Batch yaratish - performance uchun
    const factoryBatch = Array.from({ length: factoryCount }, (_, i) => ({
      name: `Performance Factory ${i + 1}`,
      location: `Performance Location ${i + 1}`
    }));

    const createdFactories = await factoryRepository.save(factoryBatch);
    factories.push(...createdFactories);

    // Employeelarni batch bo'lib yaratish
    const batchSize = 100;
    for (let i = 0; i < createdFactories.length; i++) {
      const factory = createdFactories[i];
      
      for (let j = 0; j < employeePerFactory; j += batchSize) {
        const currentBatchSize = Math.min(batchSize, employeePerFactory - j);
        const employeeBatch = Array.from({ length: currentBatchSize }, (_, k) => ({
          fullName: `Performance Employee ${i + 1}-${j + k + 1}`,
          position: `Performance Position ${i + 1}-${j + k + 1}`,
          factory
        }));

        const createdEmployees = await employeeRepository.save(employeeBatch);
        employees.push(...createdEmployees);
      }
    }

    const endTime = Date.now();
    const finalMemory = process.memoryUsage().heapUsed;

    const metrics: PerformanceMetrics = {
      duration: endTime - startTime,
      memoryUsed: finalMemory - initialMemory,
      operationsPerSecond: (factoryCount + employees.length) / ((endTime - startTime) / 1000)
    };

    return { factories, employees, metrics };
  }

  /**
   * Stress test uchun concurrent operatsiyalar
   */
  static async performConcurrentOperations<T>(
    operations: (() => Promise<T>)[],
    concurrencyLimit: number = 10
  ): Promise<{ results: T[], metrics: PerformanceMetrics }> {
    const startTime = Date.now();
    const initialMemory = process.memoryUsage().heapUsed;

    const results: T[] = [];
    
    // Concurrent operatsiyalarni batch bo'lib bajarish
    for (let i = 0; i < operations.length; i += concurrencyLimit) {
      const batch = operations.slice(i, i + concurrencyLimit);
      const batchResults = await Promise.all(batch.map(op => op()));
      results.push(...batchResults);
    }

    const endTime = Date.now();
    const finalMemory = process.memoryUsage().heapUsed;

    const metrics: PerformanceMetrics = {
      duration: endTime - startTime,
      memoryUsed: finalMemory - initialMemory,
      operationsPerSecond: operations.length / ((endTime - startTime) / 1000)
    };

    return { results, metrics };
  }

  /**
   * Ma'lumotlar bazasini to'liq tozalash va qayta tiklash
   */
  static async resetDatabase(
    employeeRepository: Repository<Employee>,
    factoryRepository: Repository<Factory>
  ): Promise<void> {
    // Foreign key constraint'larni hisobga olgan holda o'chirish
    await employeeRepository.query('PRAGMA foreign_keys = OFF');
    await employeeRepository.clear();
    await factoryRepository.clear();
    await employeeRepository.query('PRAGMA foreign_keys = ON');
    
    // Auto-increment'ni qayta tiklash
    await employeeRepository.query('DELETE FROM sqlite_sequence WHERE name="employee"');
    await factoryRepository.query('DELETE FROM sqlite_sequence WHERE name="factory"');
  }

  /**
   * Ma'lumotlar bazasi holatini tekshirish
   */
  static async getDatabaseStats(
    employeeRepository: Repository<Employee>,
    factoryRepository: Repository<Factory>
  ): Promise<{
    factoryCount: number;
    employeeCount: number;
    orphanedEmployees: number;
    averageEmployeesPerFactory: number;
  }> {
    const factoryCount = await factoryRepository.count();
    const employeeCount = await employeeRepository.count();
    
    // Orphaned employees (factory'si yo'q employeelar)
    const orphanedEmployees = await employeeRepository
      .createQueryBuilder('employee')
      .leftJoin('employee.factory', 'factory')
      .where('factory.id IS NULL')
      .getCount();

    const averageEmployeesPerFactory = factoryCount > 0 ? employeeCount / factoryCount : 0;

    return {
      factoryCount,
      employeeCount,
      orphanedEmployees,
      averageEmployeesPerFactory
    };
  }

  /**
   * Test ma'lumotlarini validatsiya qilish
   */
  static validateTestData(
    factories: Factory[],
    employees: Employee[]
  ): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Factory validatsiyasi
    factories.forEach((factory, index) => {
      if (!factory.id) {
        errors.push(`Factory ${index} has no ID`);
      }
      if (!factory.name || factory.name.trim() === '') {
        errors.push(`Factory ${index} has empty name`);
      }
    });

    // Employee validatsiyasi
    employees.forEach((employee, index) => {
      if (!employee.id) {
        errors.push(`Employee ${index} has no ID`);
      }
      if (!employee.fullName || employee.fullName.trim() === '') {
        errors.push(`Employee ${index} has empty fullName`);
      }
      if (!employee.factory) {
        errors.push(`Employee ${index} has no factory relation`);
      }
    });

    // Relationship validatsiyasi
    const factoryIds = new Set(factories.map(f => f.id));
    employees.forEach((employee, index) => {
      if (employee.factory && !factoryIds.has(employee.factory.id)) {
        warnings.push(`Employee ${index} references non-existent factory ${employee.factory.id}`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Memory leak detection
   */
  static async detectMemoryLeaks(
    operation: () => Promise<void>,
    iterations: number = 100,
    threshold: number = 50 * 1024 * 1024 // 50MB
  ): Promise<{
    hasLeak: boolean;
    initialMemory: number;
    finalMemory: number;
    memoryIncrease: number;
    iterationsCompleted: number;
  }> {
    // Force garbage collection if available
    if (global.gc) {
      global.gc();
    }

    const initialMemory = process.memoryUsage().heapUsed;
    let iterationsCompleted = 0;

    try {
      for (let i = 0; i < iterations; i++) {
        await operation();
        iterationsCompleted++;

        // Har 10 iteratsiyada memory'ni tekshirish
        if (i % 10 === 0 && global.gc) {
          global.gc();
        }
      }
    } catch (error) {
      console.warn(`Memory leak test stopped at iteration ${iterationsCompleted}:`, error);
    }

    // Final garbage collection
    if (global.gc) {
      global.gc();
    }

    const finalMemory = process.memoryUsage().heapUsed;
    const memoryIncrease = finalMemory - initialMemory;

    return {
      hasLeak: memoryIncrease > threshold,
      initialMemory,
      finalMemory,
      memoryIncrease,
      iterationsCompleted
    };
  }

  /**
   * Database connection pool testing
   */
  static async testConnectionPool(
    operation: () => Promise<any>,
    concurrentConnections: number = 20,
    operationsPerConnection: number = 10
  ): Promise<{
    success: boolean;
    completedOperations: number;
    errors: string[];
    averageResponseTime: number;
  }> {
    const errors: string[] = [];
    let completedOperations = 0;
    const responseTimes: number[] = [];

    const connectionPromises = Array.from({ length: concurrentConnections }, async () => {
      for (let i = 0; i < operationsPerConnection; i++) {
        try {
          const startTime = Date.now();
          await operation();
          const endTime = Date.now();
          responseTimes.push(endTime - startTime);
          completedOperations++;
        } catch (error) {
          errors.push(error.message);
        }
      }
    });

    await Promise.all(connectionPromises);

    const averageResponseTime = responseTimes.length > 0 
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
      : 0;

    return {
      success: errors.length === 0,
      completedOperations,
      errors,
      averageResponseTime
    };
  }

  /**
   * Random test data generators
   */
  static generateRandomFactoryData(): CreateFactoryDto {
    const names = [
      'Tech Innovations Factory',
      'Green Energy Plant',
      'Automotive Assembly',
      'Food Processing Center',
      'Textile Manufacturing',
      'Electronics Production',
      'Chemical Processing',
      'Pharmaceutical Lab'
    ];

    const locations = [
      'New York, USA',
      'London, UK',
      'Tokyo, Japan',
      'Berlin, Germany',
      'Sydney, Australia',
      'Toronto, Canada',
      'Mumbai, India',
      'São Paulo, Brazil'
    ];

    return {
      name: names[Math.floor(Math.random() * names.length)] + ` ${Math.floor(Math.random() * 1000)}`,
      location: locations[Math.floor(Math.random() * locations.length)]
    };
  }

  static generateRandomEmployeeData(): { fullName: string; position: string } {
    const firstNames = [
      'John', 'Jane', 'Michael', 'Sarah', 'David', 'Emily',
      'Robert', 'Lisa', 'William', 'Jennifer', 'James', 'Mary'
    ];

    const lastNames = [
      'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia',
      'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez'
    ];

    const positions = [
      'Software Engineer', 'Project Manager', 'Data Analyst', 'UX Designer',
      'DevOps Engineer', 'Quality Assurance', 'Business Analyst', 'Product Manager',
      'System Administrator', 'Database Administrator', 'Security Specialist', 'Technical Writer'
    ];

    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const position = positions[Math.floor(Math.random() * positions.length)];

    return {
      fullName: `${firstName} ${lastName}`,
      position
    };
  }

  /**
   * Test execution time measurement
   */
  static async measureExecutionTime<T>(
    operation: () => Promise<T>
  ): Promise<{ result: T; executionTime: number }> {
    const startTime = process.hrtime.bigint();
    const result = await operation();
    const endTime = process.hrtime.bigint();
    
    const executionTime = Number(endTime - startTime) / 1000000; // Convert to milliseconds

    return { result, executionTime };
  }

  /**
   * Batch operations helper
   */
  static async executeBatch<T, R>(
    items: T[],
    operation: (item: T) => Promise<R>,
    batchSize: number = 10
  ): Promise<R[]> {
    const results: R[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(operation));
      results.push(...batchResults);
    }

    return results;
  }
}
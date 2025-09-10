import { Repository } from 'typeorm';
import { Factory } from '../../src/factory/entities/factory.entity';
import { Employee } from '../../src/employee/entities/employee.entity';

export class TestHelpers {
  /**
   * Factory yaratish uchun helper funksiya
   */
  static async createTestFactory(
    factoryRepository: Repository<Factory>,
    data: Partial<Factory> = {}
  ): Promise<Factory> {
    const defaultData = {
      name: 'Test Factory',
      location: 'Test Location',
      ...data
    };
    
    return await factoryRepository.save(defaultData);
  }

  /**
   * Employee yaratish uchun helper funksiya
   */
  static async createTestEmployee(
    employeeRepository: Repository<Employee>,
    factory: Factory,
    data: Partial<Employee> = {}
  ): Promise<Employee> {
    const defaultData = {
      fullName: 'Test Employee',
      position: 'Test Position',
      factory,
      ...data
    };
    
    return await employeeRepository.save(defaultData);
  }

  /**
   * Bir nechta factory yaratish
   */
  static async createMultipleFactories(
    factoryRepository: Repository<Factory>,
    count: number
  ): Promise<Factory[]> {
    const factories: Factory[] = [];
    
    for (let i = 0; i < count; i++) {
      const factory = await this.createTestFactory(factoryRepository, {
        name: `Factory ${i + 1}`,
        location: `Location ${i + 1}`
      });
      factories.push(factory);
    }
    
    return factories;
  }

  /**
   * Bir nechta employee yaratish
   */
  static async createMultipleEmployees(
    employeeRepository: Repository<Employee>,
    factory: Factory,
    count: number
  ): Promise<Employee[]> {
    const employees: Employee[] = [];
    
    for (let i = 0; i < count; i++) {
      const employee = await this.createTestEmployee(employeeRepository, factory, {
        fullName: `Employee ${i + 1}`,
        position: `Position ${i + 1}`
      });
      employees.push(employee);
    }
    
    return employees;
  }

  /**
   * Database tozalash
   */
  static async clearDatabase(
    employeeRepository: Repository<Employee>,
    factoryRepository: Repository<Factory>
  ): Promise<void> {
    await employeeRepository.clear();
    await factoryRepository.clear();
  }

  /**
   * Test ma'lumotlarini yaratish (factory va employeelar)
   */
  static async createTestData(
    employeeRepository: Repository<Employee>,
    factoryRepository: Repository<Factory>,
    factoryCount: number = 2,
    employeePerFactory: number = 3
  ): Promise<{ factories: Factory[], employees: Employee[] }> {
    const factories = await this.createMultipleFactories(factoryRepository, factoryCount);
    const employees: Employee[] = [];
    
    for (const factory of factories) {
      const factoryEmployees = await this.createMultipleEmployees(
        employeeRepository,
        factory,
        employeePerFactory
      );
      employees.push(...factoryEmployees);
    }
    
    return { factories, employees };
  }

  /**
   * Random test ma'lumotlari yaratish
   */
  static generateRandomFactoryData(): { name: string; location: string } {
    const names = ['Tech Factory', 'Auto Factory', 'Food Factory', 'Textile Factory'];
    const locations = ['Tashkent', 'Samarkand', 'Bukhara', 'Fergana'];
    
    return {
      name: names[Math.floor(Math.random() * names.length)],
      location: locations[Math.floor(Math.random() * locations.length)]
    };
  }

  /**
   * Random employee ma'lumotlari yaratish
   */
  static generateRandomEmployeeData(): { fullName: string; position: string } {
    const firstNames = ['John', 'Jane', 'Ali', 'Fatima', 'Ahmed', 'Zara'];
    const lastNames = ['Smith', 'Johnson', 'Karimov', 'Usmanov', 'Toshev'];
    const positions = ['Developer', 'Manager', 'Designer', 'Analyst', 'Engineer'];
    
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const position = positions[Math.floor(Math.random() * positions.length)];
    
    return {
      fullName: `${firstName} ${lastName}`,
      position
    };
  }

  /**
   * Test uchun delay yaratish
   */
  static async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Array elementlarini tasodifiy tartibda aralashtirish
   */
  static shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}
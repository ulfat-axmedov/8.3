import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeService } from './employee.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Employee } from './entities/employee.entity';
import { Factory } from '../factory/entities/factory.entity';
import { Repository } from 'typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

describe('EmployeeService - Enhanced Tests', () => {
  let service: EmployeeService;
  let employeeRepository: Repository<Employee>;
  let factoryRepository: Repository<Factory>;

  const mockFactory = {
    id: 1,
    name: 'Test Factory',
    location: 'Test Location',
    employees: []
  };

  const mockEmployee = {
    id: 1,
    fullName: 'John Doe',
    position: 'Developer',
    factory: mockFactory
  };

  const mockEmployeeRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    merge: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockFactoryRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeeService,
        {
          provide: getRepositoryToken(Employee),
          useValue: mockEmployeeRepository,
        },
        {
          provide: getRepositoryToken(Factory),
          useValue: mockFactoryRepository,
        },
      ],
    }).compile();

    service = module.get<EmployeeService>(EmployeeService);
    employeeRepository = module.get<Repository<Employee>>(getRepositoryToken(Employee));
    factoryRepository = module.get<Repository<Factory>>(getRepositoryToken(Factory));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create - Edge Cases', () => {
    it('should handle creating employee with very long name', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'A'.repeat(255), // Very long name
        position: 'Developer',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue({ ...mockEmployee, fullName: createEmployeeDto.fullName });
      mockEmployeeRepository.save.mockResolvedValue({ ...mockEmployee, fullName: createEmployeeDto.fullName });

      const result = await service.create(createEmployeeDto);

      expect(result.fullName).toBe(createEmployeeDto.fullName);
    });

    it('should handle creating employee with special characters in name', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'José María Aznar-López',
        position: 'Manager',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue({ ...mockEmployee, fullName: createEmployeeDto.fullName });
      mockEmployeeRepository.save.mockResolvedValue({ ...mockEmployee, fullName: createEmployeeDto.fullName });

      const result = await service.create(createEmployeeDto);

      expect(result.fullName).toBe(createEmployeeDto.fullName);
    });

    it('should handle creating employee with unicode characters', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'Алексей Петров',
        position: 'Инженер',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue({ ...mockEmployee, fullName: createEmployeeDto.fullName });
      mockEmployeeRepository.save.mockResolvedValue({ ...mockEmployee, fullName: createEmployeeDto.fullName });

      const result = await service.create(createEmployeeDto);

      expect(result.fullName).toBe(createEmployeeDto.fullName);
    });

    it('should handle database connection errors during create', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockRejectedValue(new Error('Database connection failed'));

      await expect(service.create(createEmployeeDto)).rejects.toThrow('Database connection failed');
    });
  });

  describe('findAll - Advanced Scenarios', () => {
    it('should handle empty database', async () => {
      mockEmployeeRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
      expect(mockEmployeeRepository.find).toHaveBeenCalledWith({ relations: ['factory'] });
    });

    it('should handle large number of employees', async () => {
      const largeEmployeeList = Array.from({ length: 1000 }, (_, i) => ({
        ...mockEmployee,
        id: i + 1,
        fullName: `Employee ${i + 1}`
      }));

      mockEmployeeRepository.find.mockResolvedValue(largeEmployeeList);

      const result = await service.findAll();

      expect(result).toHaveLength(1000);
    });

    it('should handle employees with null factory relations', async () => {
      const employeesWithNullFactory = [
        { ...mockEmployee, factory: null },
        { ...mockEmployee, id: 2, factory: mockFactory }
      ];

      mockEmployeeRepository.find.mockResolvedValue(employeesWithNullFactory);

      const result = await service.findAll();

      expect(result).toHaveLength(2);
      expect(result[0].factory).toBeNull();
      expect(result[1].factory).toBeDefined();
    });
  });

  describe('findOne - Error Handling', () => {
    it('should handle negative ID', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(-1)).rejects.toThrow(
        new NotFoundException('Employee with ID "-1" not found')
      );
    });

    it('should handle zero ID', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(0)).rejects.toThrow(
        new NotFoundException('Employee with ID "0" not found')
      );
    });

    it('should handle very large ID', async () => {
      const largeId = Number.MAX_SAFE_INTEGER;
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(largeId)).rejects.toThrow(
        new NotFoundException(`Employee with ID "${largeId}" not found`)
      );
    });

    it('should handle database timeout during findOne', async () => {
      mockEmployeeRepository.findOne.mockRejectedValue(new Error('Query timeout'));

      await expect(service.findOne(1)).rejects.toThrow('Query timeout');
    });
  });

  describe('update - Complex Scenarios', () => {
    it('should handle partial updates without factory change', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        position: 'Senior Developer'
      };

      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockEmployeeRepository.merge.mockReturnValue({ ...mockEmployee, position: updateEmployeeDto.position });
      mockEmployeeRepository.save.mockResolvedValue({ ...mockEmployee, position: updateEmployeeDto.position });

      const result = await service.update(1, updateEmployeeDto);

      expect(result.position).toBe('Senior Developer');
      expect(mockFactoryRepository.findOne).not.toHaveBeenCalled();
    });

    it('should handle updating to same factory', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 1 // Same factory
      };

      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.merge.mockReturnValue(mockEmployee);
      mockEmployeeRepository.save.mockResolvedValue(mockEmployee);

      const result = await service.update(1, updateEmployeeDto);

      expect(result.factory.id).toBe(1);
    });

    it('should handle concurrent updates', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'Updated Name'
      };

      // Simulate concurrent modification
      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockEmployeeRepository.save.mockRejectedValue(new Error('Optimistic lock exception'));

      await expect(service.update(1, updateEmployeeDto)).rejects.toThrow('Optimistic lock exception');
    });

    it('should handle updating with empty object', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {};

      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockEmployeeRepository.merge.mockReturnValue(mockEmployee);
      mockEmployeeRepository.save.mockResolvedValue(mockEmployee);

      const result = await service.update(1, updateEmployeeDto);

      expect(result).toEqual(mockEmployee);
      expect(mockFactoryRepository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('remove - Edge Cases', () => {
    it('should handle removing employee that was already deleted', async () => {
      mockEmployeeRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(1)).rejects.toThrow(
        new NotFoundException('Employee with ID "1" not found')
      );
    });

    it('should handle database constraint violations during delete', async () => {
      mockEmployeeRepository.delete.mockRejectedValue(new Error('Foreign key constraint violation'));

      await expect(service.remove(1)).rejects.toThrow('Foreign key constraint violation');
    });

    it('should handle successful deletion', async () => {
      mockEmployeeRepository.delete.mockResolvedValue({ affected: 1 });

      await expect(service.remove(1)).resolves.toBeUndefined();
      expect(mockEmployeeRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should handle deleting multiple employees with same ID simultaneously', async () => {
      // First call succeeds
      mockEmployeeRepository.delete.mockResolvedValueOnce({ affected: 1 });
      // Second call fails (already deleted)
      mockEmployeeRepository.delete.mockResolvedValueOnce({ affected: 0 });

      await expect(service.remove(1)).resolves.toBeUndefined();
      await expect(service.remove(1)).rejects.toThrow(
        new NotFoundException('Employee with ID "1" not found')
      );
    });
  });

  describe('Performance and Memory Tests', () => {
    it('should handle creating many employees efficiently', async () => {
      const startTime = Date.now();
      
      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue(mockEmployee);
      mockEmployeeRepository.save.mockResolvedValue(mockEmployee);

      const promises = Array.from({ length: 100 }, (_, i) =>
        service.create({
          fullName: `Employee ${i}`,
          position: 'Developer',
          factoryId: 1
        })
      );

      await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(1000); // Should complete in less than 1 second
    });

    it('should not leak memory during bulk operations', async () => {
      const initialMemory = process.memoryUsage().heapUsed;

      mockEmployeeRepository.find.mockResolvedValue([mockEmployee]);

      // Perform many operations
      for (let i = 0; i < 1000; i++) {
        await service.findAll();
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be minimal (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });
  });

  describe('Data Validation and Sanitization', () => {
    it('should handle SQL injection attempts in employee name', async () => {
      const maliciousDto: CreateEmployeeDto = {
        fullName: "'; DROP TABLE employees; --",
        position: 'Hacker',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue({ ...mockEmployee, fullName: maliciousDto.fullName });
      mockEmployeeRepository.save.mockResolvedValue({ ...mockEmployee, fullName: maliciousDto.fullName });

      const result = await service.create(maliciousDto);

      // Should treat as regular string, not execute SQL
      expect(result.fullName).toBe(maliciousDto.fullName);
    });

    it('should handle XSS attempts in employee data', async () => {
      const xssDto: CreateEmployeeDto = {
        fullName: '<script>alert("XSS")</script>',
        position: '<img src=x onerror=alert("XSS")>',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue({ 
        ...mockEmployee, 
        fullName: xssDto.fullName,
        position: xssDto.position
      });
      mockEmployeeRepository.save.mockResolvedValue({ 
        ...mockEmployee, 
        fullName: xssDto.fullName,
        position: xssDto.position
      });

      const result = await service.create(xssDto);

      // Should store as-is, sanitization should happen at presentation layer
      expect(result.fullName).toBe(xssDto.fullName);
      expect(result.position).toBe(xssDto.position);
    });
  });

  describe('Transaction and Consistency Tests', () => {
    it('should handle transaction rollback on save failure', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue(mockEmployee);
      mockEmployeeRepository.save.mockRejectedValue(new Error('Save failed'));

      await expect(service.create(createEmployeeDto)).rejects.toThrow('Save failed');
    });

    it('should maintain data consistency during factory updates', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 2
      };

      const newFactory = { ...mockFactory, id: 2, name: 'New Factory' };

      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockFactoryRepository.findOne.mockResolvedValue(newFactory);
      
      // Simulate factory being deleted between findOne and save
      mockEmployeeRepository.save.mockRejectedValue(new Error('Foreign key constraint'));

      await expect(service.update(1, updateEmployeeDto)).rejects.toThrow('Foreign key constraint');
    });
  });
});
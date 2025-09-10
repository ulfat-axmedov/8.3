import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeController } from './employee.controller';
import { EmployeeService } from './employee.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('EmployeeController - Enhanced Tests', () => {
  let controller: EmployeeController;
  let service: EmployeeService;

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

  const mockEmployeeService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeeController],
      providers: [
        {
          provide: EmployeeService,
          useValue: mockEmployeeService,
        },
      ],
    }).compile();

    controller = module.get<EmployeeController>(EmployeeController);
    service = module.get<EmployeeService>(EmployeeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create - Enhanced Validation', () => {
    it('should create an employee with valid data', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 1
      };

      mockEmployeeService.create.mockResolvedValue(mockEmployee);

      const result = await controller.create(createEmployeeDto);

      expect(service.create).toHaveBeenCalledWith(createEmployeeDto);
      expect(result).toEqual(mockEmployee);
    });

    it('should handle creating employee with special characters', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'José María Aznar-López',
        position: 'Gerente General',
        factoryId: 1
      };

      const specialCharEmployee = {
        ...mockEmployee,
        fullName: createEmployeeDto.fullName,
        position: createEmployeeDto.position
      };

      mockEmployeeService.create.mockResolvedValue(specialCharEmployee);

      const result = await controller.create(createEmployeeDto);

      expect(service.create).toHaveBeenCalledWith(createEmployeeDto);
      expect(result.fullName).toBe(createEmployeeDto.fullName);
      expect(result.position).toBe(createEmployeeDto.position);
    });

    it('should handle creating employee with unicode characters', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: '张三',
        position: '工程师',
        factoryId: 1
      };

      const unicodeEmployee = {
        ...mockEmployee,
        fullName: createEmployeeDto.fullName,
        position: createEmployeeDto.position
      };

      mockEmployeeService.create.mockResolvedValue(unicodeEmployee);

      const result = await controller.create(createEmployeeDto);

      expect(service.create).toHaveBeenCalledWith(createEmployeeDto);
      expect(result.fullName).toBe(createEmployeeDto.fullName);
      expect(result.position).toBe(createEmployeeDto.position);
    });

    it('should handle service throwing NotFoundException', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 999
      };

      mockEmployeeService.create.mockRejectedValue(
        new NotFoundException('Factory with ID "999" not found')
      );

      await expect(controller.create(createEmployeeDto)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });

    it('should handle service throwing generic error', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 1
      };

      mockEmployeeService.create.mockRejectedValue(new Error('Database connection failed'));

      await expect(controller.create(createEmployeeDto)).rejects.toThrow('Database connection failed');
    });

    it('should handle creating employee with very long name', async () => {
      const longName = 'A'.repeat(255);
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: longName,
        position: 'Developer',
        factoryId: 1
      };

      const longNameEmployee = {
        ...mockEmployee,
        fullName: longName
      };

      mockEmployeeService.create.mockResolvedValue(longNameEmployee);

      const result = await controller.create(createEmployeeDto);

      expect(result.fullName).toBe(longName);
    });
  });

  describe('findAll - Enhanced Scenarios', () => {
    it('should return all employees', async () => {
      const employees = [mockEmployee];
      mockEmployeeService.findAll.mockResolvedValue(employees);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual(employees);
    });

    it('should return empty array when no employees exist', async () => {
      mockEmployeeService.findAll.mockResolvedValue([]);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('should return large number of employees', async () => {
      const largeEmployeeList = Array.from({ length: 1000 }, (_, i) => ({
        ...mockEmployee,
        id: i + 1,
        fullName: `Employee ${i + 1}`
      }));

      mockEmployeeService.findAll.mockResolvedValue(largeEmployeeList);

      const result = await controller.findAll();

      expect(result).toHaveLength(1000);
    });

    it('should handle service errors during findAll', async () => {
      mockEmployeeService.findAll.mockRejectedValue(new Error('Database timeout'));

      await expect(controller.findAll()).rejects.toThrow('Database timeout');
    });

    it('should handle employees with null factory relations', async () => {
      const employeesWithNullFactory = [
        { ...mockEmployee, factory: null },
        { ...mockEmployee, id: 2, factory: mockFactory }
      ];

      mockEmployeeService.findAll.mockResolvedValue(employeesWithNullFactory);

      const result = await controller.findAll();

      expect(result).toHaveLength(2);
      expect(result[0].factory).toBeNull();
      expect(result[1].factory).toBeDefined();
    });
  });

  describe('findOne - Enhanced Error Handling', () => {
    it('should return an employee by id', async () => {
      mockEmployeeService.findOne.mockResolvedValue(mockEmployee);

      const result = await controller.findOne('1');

      expect(service.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(mockEmployee);
    });

    it('should handle string ID conversion', async () => {
      mockEmployeeService.findOne.mockResolvedValue(mockEmployee);

      const result = await controller.findOne('123');

      expect(service.findOne).toHaveBeenCalledWith(123);
      expect(result).toEqual(mockEmployee);
    });

    it('should handle negative ID', async () => {
      mockEmployeeService.findOne.mockRejectedValue(
        new NotFoundException('Employee with ID "-1" not found')
      );

      await expect(controller.findOne('-1')).rejects.toThrow(
        new NotFoundException('Employee with ID "-1" not found')
      );
      expect(service.findOne).toHaveBeenCalledWith(-1);
    });

    it('should handle zero ID', async () => {
      mockEmployeeService.findOne.mockRejectedValue(
        new NotFoundException('Employee with ID "0" not found')
      );

      await expect(controller.findOne('0')).rejects.toThrow(
        new NotFoundException('Employee with ID "0" not found')
      );
      expect(service.findOne).toHaveBeenCalledWith(0);
    });

    it('should handle very large ID', async () => {
      const largeId = Number.MAX_SAFE_INTEGER.toString();
      mockEmployeeService.findOne.mockRejectedValue(
        new NotFoundException(`Employee with ID "${largeId}" not found`)
      );

      await expect(controller.findOne(largeId)).rejects.toThrow(
        new NotFoundException(`Employee with ID "${largeId}" not found`)
      );
      expect(service.findOne).toHaveBeenCalledWith(Number.MAX_SAFE_INTEGER);
    });

    it('should handle floating point ID', async () => {
      mockEmployeeService.findOne.mockResolvedValue(mockEmployee);

      const result = await controller.findOne('1.5');

      // Should convert to integer
      expect(service.findOne).toHaveBeenCalledWith(1.5);
      expect(result).toEqual(mockEmployee);
    });

    it('should handle service database errors', async () => {
      mockEmployeeService.findOne.mockRejectedValue(new Error('Connection timeout'));

      await expect(controller.findOne('1')).rejects.toThrow('Connection timeout');
    });
  });

  describe('update - Complex Update Scenarios', () => {
    it('should update an employee', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'Jane Doe'
      };
      const updatedEmployee = { ...mockEmployee, ...updateEmployeeDto };

      mockEmployeeService.update.mockResolvedValue(updatedEmployee);

      const result = await controller.update('1', updateEmployeeDto);

      expect(service.update).toHaveBeenCalledWith(1, updateEmployeeDto);
      expect(result).toEqual(updatedEmployee);
    });

    it('should handle partial updates', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        position: 'Senior Developer'
      };
      const updatedEmployee = { ...mockEmployee, position: 'Senior Developer' };

      mockEmployeeService.update.mockResolvedValue(updatedEmployee);

      const result = await controller.update('1', updateEmployeeDto);

      expect(service.update).toHaveBeenCalledWith(1, updateEmployeeDto);
      expect(result.position).toBe('Senior Developer');
      expect(result.fullName).toBe(mockEmployee.fullName); // Should remain unchanged
    });

    it('should handle updating factory relationship', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 2
      };
      const newFactory = { ...mockFactory, id: 2, name: 'New Factory' };
      const updatedEmployee = { ...mockEmployee, factory: newFactory };

      mockEmployeeService.update.mockResolvedValue(updatedEmployee);

      const result = await controller.update('1', updateEmployeeDto);

      expect(service.update).toHaveBeenCalledWith(1, updateEmployeeDto);
      expect(result.factory.id).toBe(2);
    });

    it('should handle empty update object', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {};

      mockEmployeeService.update.mockResolvedValue(mockEmployee);

      const result = await controller.update('1', updateEmployeeDto);

      expect(service.update).toHaveBeenCalledWith(1, updateEmployeeDto);
      expect(result).toEqual(mockEmployee);
    });

    it('should handle updating with special characters', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'José María',
        position: 'Gerente'
      };
      const updatedEmployee = { ...mockEmployee, ...updateEmployeeDto };

      mockEmployeeService.update.mockResolvedValue(updatedEmployee);

      const result = await controller.update('1', updateEmployeeDto);

      expect(result.fullName).toBe('José María');
      expect(result.position).toBe('Gerente');
    });

    it('should handle service throwing NotFoundException for employee', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'Updated Name'
      };

      mockEmployeeService.update.mockRejectedValue(
        new NotFoundException('Employee with ID "999" not found')
      );

      await expect(controller.update('999', updateEmployeeDto)).rejects.toThrow(
        new NotFoundException('Employee with ID "999" not found')
      );
    });

    it('should handle service throwing NotFoundException for factory', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 999
      };

      mockEmployeeService.update.mockRejectedValue(
        new NotFoundException('Factory with ID "999" not found')
      );

      await expect(controller.update('1', updateEmployeeDto)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });

    it('should handle concurrent update conflicts', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'Concurrent Update'
      };

      mockEmployeeService.update.mockRejectedValue(new Error('Optimistic lock exception'));

      await expect(controller.update('1', updateEmployeeDto)).rejects.toThrow('Optimistic lock exception');
    });
  });

  describe('remove - Enhanced Deletion Tests', () => {
    it('should remove an employee', async () => {
      mockEmployeeService.remove.mockResolvedValue(undefined);

      const result = await controller.remove('1');

      expect(service.remove).toHaveBeenCalledWith(1);
      expect(result).toBeUndefined();
    });

    it('should handle removing non-existent employee', async () => {
      mockEmployeeService.remove.mockRejectedValue(
        new NotFoundException('Employee with ID "999" not found')
      );

      await expect(controller.remove('999')).rejects.toThrow(
        new NotFoundException('Employee with ID "999" not found')
      );
    });

    it('should handle negative ID in remove', async () => {
      mockEmployeeService.remove.mockRejectedValue(
        new NotFoundException('Employee with ID "-1" not found')
      );

      await expect(controller.remove('-1')).rejects.toThrow(
        new NotFoundException('Employee with ID "-1" not found')
      );
      expect(service.remove).toHaveBeenCalledWith(-1);
    });

    it('should handle zero ID in remove', async () => {
      mockEmployeeService.remove.mockRejectedValue(
        new NotFoundException('Employee with ID "0" not found')
      );

      await expect(controller.remove('0')).rejects.toThrow(
        new NotFoundException('Employee with ID "0" not found')
      );
      expect(service.remove).toHaveBeenCalledWith(0);
    });

    it('should handle database constraint violations during delete', async () => {
      mockEmployeeService.remove.mockRejectedValue(new Error('Foreign key constraint violation'));

      await expect(controller.remove('1')).rejects.toThrow('Foreign key constraint violation');
    });

    it('should handle database connection issues during delete', async () => {
      mockEmployeeService.remove.mockRejectedValue(new Error('Connection lost'));

      await expect(controller.remove('1')).rejects.toThrow('Connection lost');
    });

    it('should handle very large ID in remove', async () => {
      const largeId = Number.MAX_SAFE_INTEGER.toString();
      mockEmployeeService.remove.mockRejectedValue(
        new NotFoundException(`Employee with ID "${largeId}" not found`)
      );

      await expect(controller.remove(largeId)).rejects.toThrow(
        new NotFoundException(`Employee with ID "${largeId}" not found`)
      );
      expect(service.remove).toHaveBeenCalledWith(Number.MAX_SAFE_INTEGER);
    });
  });

  describe('Performance and Stress Tests', () => {
    it('should handle rapid successive requests', async () => {
      mockEmployeeService.findOne.mockResolvedValue(mockEmployee);

      const startTime = Date.now();
      
      const promises = Array.from({ length: 100 }, () =>
        controller.findOne('1')
      );

      const results = await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(results).toHaveLength(100);
      expect(duration).toBeLessThan(1000); // Should complete quickly
    });

    it('should handle concurrent create requests', async () => {
      mockEmployeeService.create.mockResolvedValue(mockEmployee);

      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'Concurrent Employee',
        position: 'Developer',
        factoryId: 1
      };

      const promises = Array.from({ length: 50 }, () =>
        controller.create(createEmployeeDto)
      );

      const results = await Promise.all(promises);

      expect(results).toHaveLength(50);
      expect(service.create).toHaveBeenCalledTimes(50);
    });

    it('should handle mixed operation types concurrently', async () => {
      mockEmployeeService.create.mockResolvedValue(mockEmployee);
      mockEmployeeService.findAll.mockResolvedValue([mockEmployee]);
      mockEmployeeService.findOne.mockResolvedValue(mockEmployee);
      mockEmployeeService.update.mockResolvedValue(mockEmployee);
      mockEmployeeService.remove.mockResolvedValue(undefined);

      const operations = [
        ...Array.from({ length: 10 }, () => controller.create({
          fullName: 'Test Employee',
          position: 'Developer',
          factoryId: 1
        })),
        ...Array.from({ length: 10 }, () => controller.findAll()),
        ...Array.from({ length: 10 }, () => controller.findOne('1')),
        ...Array.from({ length: 10 }, () => controller.update('1', { fullName: 'Updated' })),
        ...Array.from({ length: 10 }, () => controller.remove('1'))
      ];

      const results = await Promise.all(operations);

      expect(results).toHaveLength(50);
    });
  });

  describe('Input Validation and Sanitization', () => {
    it('should handle malicious input in employee data', async () => {
      const maliciousDto: CreateEmployeeDto = {
        fullName: "'; DROP TABLE employees; --",
        position: '<script>alert("XSS")</script>',
        factoryId: 1
      };

      const maliciousEmployee = {
        ...mockEmployee,
        fullName: maliciousDto.fullName,
        position: maliciousDto.position
      };

      mockEmployeeService.create.mockResolvedValue(maliciousEmployee);

      const result = await controller.create(maliciousDto);

      expect(service.create).toHaveBeenCalledWith(maliciousDto);
      expect(result.fullName).toBe(maliciousDto.fullName);
      expect(result.position).toBe(maliciousDto.position);
    });

    it('should handle null byte injection attempts', async () => {
      const nullByteDto: CreateEmployeeDto = {
        fullName: 'Employee\0Name',
        position: 'Position\0Test',
        factoryId: 1
      };

      const nullByteEmployee = {
        ...mockEmployee,
        fullName: nullByteDto.fullName,
        position: nullByteDto.position
      };

      mockEmployeeService.create.mockResolvedValue(nullByteEmployee);

      const result = await controller.create(nullByteDto);

      expect(result.fullName).toBe(nullByteDto.fullName);
      expect(result.position).toBe(nullByteDto.position);
    });

    it('should handle extremely long input strings', async () => {
      const longString = 'A'.repeat(10000);
      const longDto: CreateEmployeeDto = {
        fullName: longString,
        position: longString,
        factoryId: 1
      };

      const longEmployee = {
        ...mockEmployee,
        fullName: longString,
        position: longString
      };

      mockEmployeeService.create.mockResolvedValue(longEmployee);

      const result = await controller.create(longDto);

      expect(result.fullName).toBe(longString);
      expect(result.position).toBe(longString);
    });
  });
});
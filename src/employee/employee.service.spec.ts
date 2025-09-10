import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeService } from './employee.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Employee } from './entities/employee.entity';
import { Factory } from '../factory/entities/factory.entity';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

describe('EmployeeService', () => {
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

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new employee', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 1
      };

      mockFactoryRepository.findOne.mockResolvedValue(mockFactory);
      mockEmployeeRepository.create.mockReturnValue(mockEmployee);
      mockEmployeeRepository.save.mockResolvedValue(mockEmployee);

      const result = await service.create(createEmployeeDto);

      expect(mockFactoryRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(mockEmployeeRepository.create).toHaveBeenCalledWith({ ...createEmployeeDto, factory: mockFactory });
      expect(mockEmployeeRepository.save).toHaveBeenCalledWith(mockEmployee);
      expect(result).toEqual(mockEmployee);
    });

    it('should throw NotFoundException when factory not found', async () => {
      const createEmployeeDto: CreateEmployeeDto = {
        fullName: 'John Doe',
        position: 'Developer',
        factoryId: 999
      };

      mockFactoryRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createEmployeeDto)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });
  });

  describe('findAll', () => {
    it('should return an array of employees with factory relations', async () => {
      const employees = [mockEmployee];
      mockEmployeeRepository.find.mockResolvedValue(employees);

      const result = await service.findAll();

      expect(mockEmployeeRepository.find).toHaveBeenCalledWith({ relations: ['factory'] });
      expect(result).toEqual(employees);
    });
  });

  describe('findOne', () => {
    it('should return an employee by id', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);

      const result = await service.findOne(1);

      expect(mockEmployeeRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 }, relations: ['factory'] });
      expect(result).toEqual(mockEmployee);
    });

    it('should throw NotFoundException when employee not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(
        new NotFoundException('Employee with ID "999" not found')
      );
    });
  });

  describe('update', () => {
    it('should update an employee', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        fullName: 'Jane Doe'
      };

      const updatedEmployee = { ...mockEmployee, ...updateEmployeeDto };

      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockEmployeeRepository.merge.mockReturnValue(updatedEmployee);
      mockEmployeeRepository.save.mockResolvedValue(updatedEmployee);

      const result = await service.update(1, updateEmployeeDto);

      expect(mockEmployeeRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 }, relations: ['factory'] });
      expect(mockEmployeeRepository.merge).toHaveBeenCalledWith(mockEmployee, updateEmployeeDto);
      expect(mockEmployeeRepository.save).toHaveBeenCalledWith(updatedEmployee);
      expect(result).toEqual(updatedEmployee);
    });

    it('should update employee with new factory', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 2
      };

      const newFactory = { ...mockFactory, id: 2, name: 'New Factory' };
      const updatedEmployee = { ...mockEmployee, factory: newFactory };

      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockFactoryRepository.findOne.mockResolvedValue(newFactory);
      mockEmployeeRepository.merge.mockReturnValue(updatedEmployee);
      mockEmployeeRepository.save.mockResolvedValue(updatedEmployee);

      const result = await service.update(1, updateEmployeeDto);

      expect(mockFactoryRepository.findOne).toHaveBeenCalledWith({ where: { id: 2 } });
      expect(mockEmployee.factory).toEqual(newFactory);
      expect(result).toEqual(updatedEmployee);
    });

    it('should throw NotFoundException when factory not found during update', async () => {
      const updateEmployeeDto: UpdateEmployeeDto = {
        factoryId: 999
      };

      mockEmployeeRepository.findOne.mockResolvedValue(mockEmployee);
      mockFactoryRepository.findOne.mockResolvedValue(null);

      await expect(service.update(1, updateEmployeeDto)).rejects.toThrow(
        new NotFoundException('Factory with ID "999" not found')
      );
    });

    it('should throw NotFoundException when employee not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.update(999, {})).rejects.toThrow(
        new NotFoundException('Employee with ID "999" not found')
      );
    });
  });

  describe('remove', () => {
    it('should remove an employee', async () => {
      mockEmployeeRepository.delete.mockResolvedValue({ affected: 1 });

      await service.remove(1);

      expect(mockEmployeeRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when employee not found', async () => {
      mockEmployeeRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(999)).rejects.toThrow(
        new NotFoundException('Employee with ID "999" not found')
      );
    });
  });
});

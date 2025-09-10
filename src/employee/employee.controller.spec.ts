import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeController } from './employee.controller';
import { EmployeeService } from './employee.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

describe('EmployeeController', () => {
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

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create an employee', async () => {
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
  });

  describe('findAll', () => {
    it('should return all employees', async () => {
      const employees = [mockEmployee];
      mockEmployeeService.findAll.mockResolvedValue(employees);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual(employees);
    });
  });

  describe('findOne', () => {
    it('should return an employee by id', async () => {
      mockEmployeeService.findOne.mockResolvedValue(mockEmployee);

      const result = await controller.findOne('1');

      expect(service.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(mockEmployee);
    });
  });

  describe('update', () => {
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
  });

  describe('remove', () => {
    it('should remove an employee', async () => {
      mockEmployeeService.remove.mockResolvedValue(undefined);

      const result = await controller.remove('1');

      expect(service.remove).toHaveBeenCalledWith(1);
      expect(result).toBeUndefined();
    });
  });
});
